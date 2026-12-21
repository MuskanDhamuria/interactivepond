/**
 * Real-time 2D shallow-water wave heightfield solver.
 * Simulates smooth damped wave propagation for cursor wakes, splashes, and duck wakes,
 * packing height and gradients into an RGBA byte texture for WebGL refraction.
 */
export class WaterWaveField {
  readonly cols: number;
  readonly rows: number;
  private prev: Float32Array;
  private curr: Float32Array;
  private next: Float32Array;
  readonly textureData: Uint8Array;

  constructor(cols = 192, rows = 108) {
    this.cols = cols;
    this.rows = rows;
    const len = cols * rows;
    this.prev = new Float32Array(len);
    this.curr = new Float32Array(len);
    this.next = new Float32Array(len);
    this.textureData = new Uint8Array(len * 4);
  }

  /**
   * Injects a smooth Gaussian wave impulse at normalized coordinates [0..1].
   */
  dropImpulse(nx: number, ny: number, radiusCells: number, strength: number): void {
    const cx = nx * (this.cols - 1);
    const cy = ny * (this.rows - 1);
    const r = Math.ceil(radiusCells * 2);

    const x0 = Math.max(1, Math.floor(cx - r));
    const x1 = Math.min(this.cols - 2, Math.ceil(cx + r));
    const y0 = Math.max(1, Math.floor(cy - r));
    const y1 = Math.min(this.rows - 2, Math.ceil(cy + r));
    const invR2 = 1 / Math.max(0.5, radiusCells * radiusCells);

    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const d2 = dx * dx + dy * dy;
        const w = Math.exp(-d2 * invR2);
        const idx = y * this.cols + x;
        this.curr[idx] = Math.max(-1.2, Math.min(1.2, this.curr[idx] + strength * w));
      }
    }
  }

  /**
   * Injects an elongated, direction-aware disturbance for smooth pointer swipes.
   * The soft leading/trailing height difference bends the backdrop like a sheet
   * of glass instead of producing a tight circular ring.
   */
  swipeImpulse(
    nx: number,
    ny: number,
    dirX: number,
    dirY: number,
    lengthCells: number,
    widthCells: number,
    strength: number
  ): void {
    const cx = nx * (this.cols - 1);
    const cy = ny * (this.rows - 1);
    const aspect = this.cols / this.rows;
    const mag = Math.hypot(dirX * aspect, dirY) || 1;
    const tx = (dirX * aspect) / mag;
    const ty = dirY / mag;
    const extent = Math.ceil(lengthCells * 1.7);
    const x0 = Math.max(1, Math.floor(cx - extent));
    const x1 = Math.min(this.cols - 2, Math.ceil(cx + extent));
    const y0 = Math.max(1, Math.floor(cy - extent));
    const y1 = Math.min(this.rows - 2, Math.ceil(cy + extent));
    const invLength2 = 1 / Math.max(1, lengthCells * lengthCells);
    const invWidth2 = 1 / Math.max(0.5, widthCells * widthCells);

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const ox = x - cx;
        const oy = y - cy;
        const along = ox * tx + oy * ty;
        const across = -ox * ty + oy * tx;
        const envelope = Math.exp(
          -(along * along * invLength2 * 0.72 + across * across * invWidth2)
        );
        // A broad crest flowing into a shallow trough creates directional refraction.
        // The soft center ridge gives the swipe a visible glass-lens spine.
        const longitudinalFlow =
          Math.tanh(along / Math.max(1, lengthCells * 0.3)) * 0.28;
        const foldWidth = Math.max(1, widthCells * 0.34);
        const fold = (offset: number) => {
          const d = across - offset;
          return Math.exp(-(d * d) / (foldWidth * foldWidth));
        };
        // Three broad overlapping folds produce a silky ribbon without harsh striping.
        const ribbonFolds =
          fold(-widthCells * 0.58) * 0.48 -
          fold(0) * 0.58 +
          fold(widthCells * 0.58) * 0.46;
        const glassProfile = longitudinalFlow + ribbonFolds;
        const idx = y * this.cols + x;
        const value = strength * envelope * glassProfile;
        this.curr[idx] = Math.max(-1.2, Math.min(1.2, this.curr[idx] + value));
        // Share some displacement with the previous frame to suppress ring-like rebound.
        this.prev[idx] = Math.max(-1.2, Math.min(1.2, this.prev[idx] + value * 0.62));
      }
    }
  }

  step(): void {
    const cols = this.cols;
    const rows = this.rows;
    const prev = this.prev;
    const curr = this.curr;
    const next = this.next;
    const damping = 0.981;

    for (let y = 1; y < rows - 1; y++) {
      const rowOff = y * cols;
      for (let x = 1; x < cols - 1; x++) {
        const idx = rowOff + x;
        const avg =
          (curr[idx - 1] + curr[idx + 1] + curr[idx - cols] + curr[idx + cols]) *
          0.5;
        let val = (avg - prev[idx]) * damping;
        if (val > 1.2) val = 1.2;
        else if (val < -1.2) val = -1.2;
        next[idx] = val;
      }
    }

    // Swap buffers
    this.prev = curr;
    this.curr = next;
    this.next = prev;

    // Pack height & finite-difference surface slopes into RGBA texture
    const out = this.textureData;
    const active = this.curr;
    for (let y = 0; y < rows; y++) {
      const ym = Math.max(0, y - 1);
      const yp = Math.min(rows - 1, y + 1);
      for (let x = 0; x < cols; x++) {
        const xm = Math.max(0, x - 1);
        const xp = Math.min(cols - 1, x + 1);
        const idx = y * cols + x;

        const h = active[idx];
        const dhdx = (active[y * cols + xp] - active[y * cols + xm]) * 0.5;
        const dhdy = (active[yp * cols + x] - active[ym * cols + x]) * 0.5;

        const o = idx * 4;
        out[o] = Math.max(0, Math.min(255, Math.round(127.5 + h * 110)));
        out[o + 1] = Math.max(0, Math.min(255, Math.round(127.5 + dhdx * 220)));
        out[o + 2] = Math.max(0, Math.min(255, Math.round(127.5 + dhdy * 220)));
        out[o + 3] = 255;
      }
    }
  }
}
