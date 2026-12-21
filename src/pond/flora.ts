interface Firefly {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  phase: number;
  size: number;
}

interface FloatingPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  size: number;
  color: string;
}

/**
 * Renders subtle surface hydrangea petals and warm moonlit fireflies in Night Mode
 * over the photorealistic pond backdrop.
 */
export class PondAtmosphere {
  private fireflies: Firefly[];
  private petals: FloatingPetal[];

  constructor(width: number, height: number) {
    this.fireflies = Array.from({ length: 26 }, () => ({
      nx: 0.08 + Math.random() * 0.84,
      ny: 0.1 + Math.random() * 0.8,
      vx: (Math.random() - 0.5) * 0.016,
      vy: (Math.random() - 0.5) * 0.012,
      phase: Math.random() * Math.PI * 2,
      size: 2.2 + Math.random() * 2.5,
    }));

    const petalColors = ['#f6dcff', '#dce8ff', '#ffffff', '#edd8ff'];
    this.petals = Array.from({ length: 10 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 3 + Math.random() * 5,
      vy: 1 + Math.random() * 3,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.4,
      size: 3.5 + Math.random() * 3,
      color: petalColors[Math.floor(Math.random() * petalColors.length)],
    }));
  }

  update(dt: number, width: number, height: number): void {
    for (const p of this.petals) {
      p.x += p.vx * dt;
      p.y += p.vy * dt + Math.sin(p.angle) * 2.0 * dt;
      p.angle += p.spin * dt;
      if (p.x > width + 20) p.x = -20;
      if (p.y > height + 20) {
        p.y = -20;
        p.x = Math.random() * width;
      }
    }

    for (const f of this.fireflies) {
      f.phase += dt * 2.2;
      f.nx += f.vx * dt + Math.sin(f.phase * 0.7) * 0.004 * dt;
      f.ny += f.vy * dt + Math.cos(f.phase * 0.6) * 0.004 * dt;
      if (f.nx < 0.04 || f.nx > 0.96) f.vx *= -1;
      if (f.ny < 0.06 || f.ny > 0.94) f.vy *= -1;
    }
  }

  draw(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    nightAmount: number
  ): void {
    // Drifting tiny petals
    for (const p of this.petals) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = nightAmount > 0.5 ? 0.38 : 0.65;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.65, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    }

    // Night-mode glowing fireflies
    if (nightAmount > 0.02) {
      ctx.save();
      for (const f of this.fireflies) {
        const pulse = (Math.sin(f.phase) * 0.5 + 0.5) * nightAmount;
        if (pulse < 0.05) continue;
        const fx = f.nx * width;
        const fy = f.ny * height;
        const glowR = f.size * (6.5 + pulse * 5.5);
        const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, glowR);
        glow.addColorStop(0, `rgba(255, 245, 178, ${0.95 * pulse})`);
        glow.addColorStop(0.32, `rgba(210, 248, 128, ${0.42 * pulse})`);
        glow.addColorStop(1, 'rgba(180, 240, 100, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(fx, fy, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
