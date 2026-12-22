import type { FoodPellet, Vec2 } from './types';

export type KoiPattern = 'kohaku' | 'yamabuki' | 'platinum' | 'sanke' | 'orange' | 'pink';

interface KoiSpot {
  color: string;
  segIdx: number;
  rxScale: number;
  ryScale: number;
  sideOffset: number;
  angleOffset: number;
}

interface KoiStyle {
  bodyLight: string;
  bodyMid: string;
  bodyDark: string;
  finTint: string;
  spots: KoiSpot[];
}

const KOI_STYLES: Record<KoiPattern, KoiStyle> = {
  kohaku: {
    bodyLight: '#fffaf2',
    bodyMid: '#f3e9dc',
    bodyDark: '#b9a99a',
    finTint: 'rgba(248, 252, 255, 0.44)',
    spots: [
      { color: '#f02716', segIdx: 1, rxScale: 1.45, ryScale: 0.78, sideOffset: 0.08, angleOffset: 0.12 },
      { color: '#ff3b1f', segIdx: 2, rxScale: 1.2, ryScale: 0.68, sideOffset: -0.15, angleOffset: -0.18 },
      { color: '#e91d0c', segIdx: 5, rxScale: 1.35, ryScale: 0.72, sideOffset: 0.12, angleOffset: 0.1 },
    ],
  },
  yamabuki: {
    bodyLight: '#fff36b',
    bodyMid: '#f0c900',
    bodyDark: '#a86e00',
    finTint: 'rgba(252, 234, 165, 0.42)',
    spots: [
      { color: 'rgba(255, 246, 198, 0.55)', segIdx: 2, rxScale: 1.8, ryScale: 0.55, sideOffset: 0, angleOffset: 0 },
    ],
  },
  platinum: {
    bodyLight: '#e9fbff',
    bodyMid: '#8ed8ed',
    bodyDark: '#397d9b',
    finTint: 'rgba(168, 231, 250, 0.52)',
    spots: [
      { color: 'rgba(255, 255, 255, 0.88)', segIdx: 2, rxScale: 1.7, ryScale: 0.52, sideOffset: 0, angleOffset: 0 },
    ],
  },
  sanke: {
    bodyLight: '#fffdf5',
    bodyMid: '#ddd9ce',
    bodyDark: '#8d8b87',
    finTint: 'rgba(248, 248, 252, 0.44)',
    spots: [
      { color: '#ff2815', segIdx: 1, rxScale: 1.3, ryScale: 0.74, sideOffset: 0.1, angleOffset: 0.15 },
      { color: '#101820', segIdx: 3, rxScale: 0.85, ryScale: 0.56, sideOffset: -0.22, angleOffset: -0.2 },
      { color: '#ef1d0c', segIdx: 5, rxScale: 1.25, ryScale: 0.68, sideOffset: 0.06, angleOffset: 0.08 },
      { color: '#101820', segIdx: 7, rxScale: 0.65, ryScale: 0.42, sideOffset: 0.15, angleOffset: 0.2 },
    ],
  },
  orange: {
    bodyLight: '#fff0c7',
    bodyMid: '#ff7a18',
    bodyDark: '#e83f12',
    finTint: 'rgba(255, 174, 92, 0.58)',
    spots: [
      { color: 'rgba(255, 241, 203, 0.9)', segIdx: 2, rxScale: 1.6, ryScale: 0.55, sideOffset: 0, angleOffset: 0 },
    ],
  },
  pink: {
    bodyLight: '#fff0f8',
    bodyMid: '#ff7fbd',
    bodyDark: '#d93688',
    finTint: 'rgba(255, 170, 215, 0.58)',
    spots: [
      { color: 'rgba(255, 225, 243, 0.92)', segIdx: 2, rxScale: 1.35, ryScale: 0.62, sideOffset: -0.08, angleOffset: 0.12 },
      { color: '#f02d91', segIdx: 5, rxScale: 1.05, ryScale: 0.58, sideOffset: 0.12, angleOffset: -0.08 },
    ],
  },
};

const SEGMENT_COUNT = 12;
// Sleeker natural koi silhouette (snout -> caudal peduncle)
const WIDTH_PROFILE = [0.36, 0.76, 0.94, 0.92, 0.82, 0.68, 0.52, 0.38, 0.27, 0.18, 0.11, 0.06];

export class KoiFish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  baseSpeed: number;
  size: number;
  depth: number;
  pattern: KoiPattern;
  phase: number;
  wanderAngle: number;
  segments: Vec2[];

  constructor(width: number, height: number, pattern: KoiPattern, index: number) {
    this.pattern = pattern;
    // Natural slim pond koi proportions
    this.size = 11.3 + (index % 4) * 2.15 + Math.random() * 2.4;
    this.depth = (index % 3) * 0.22;
    this.baseSpeed = 30 + Math.random() * 20;
    this.speed = this.baseSpeed;

    const padX = Math.max(120, width * 0.2);
    const padY = Math.max(100, height * 0.18);
    this.x = padX + Math.random() * Math.max(80, width - padX * 2);
    this.y = padY + Math.random() * Math.max(80, height - padY * 2);
    this.angle = Math.random() * Math.PI * 2;
    this.wanderAngle = this.angle;
    this.vx = Math.cos(this.angle) * this.speed;
    this.vy = Math.sin(this.angle) * this.speed;
    this.phase = Math.random() * Math.PI * 2;

    const segLen = this.size * 0.66;
    this.segments = Array.from({ length: SEGMENT_COUNT }, (_, i) => ({
      x: this.x - Math.cos(this.angle) * segLen * i,
      y: this.y - Math.sin(this.angle) * segLen * i,
    }));
  }

  update(
    dt: number,
    width: number,
    height: number,
    pellets: FoodPellet[],
    pointer: { x: number; y: number; speed: number; active: boolean },
    onEatPellet: (pellet: FoodPellet) => void
  ): void {
    let targetAngle = this.angle;
    let desiredSpeed = this.baseSpeed;
    let chasing = false;

    // 1. Seek nearest uneaten food pellet
    let nearestPellet: FoodPellet | null = null;
    let nearestDist = 360;
    for (const p of pellets) {
      if (p.eaten) continue;
      const d = Math.hypot(p.x - this.x, p.y - this.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearestPellet = p;
      }
    }

    if (nearestPellet) {
      chasing = true;
      targetAngle = Math.atan2(nearestPellet.y - this.y, nearestPellet.x - this.x);
      desiredSpeed = this.baseSpeed * 2.0;
      if (nearestDist < this.size * 1.6) {
        nearestPellet.eaten = true;
        onEatPellet(nearestPellet);
      }
    } else {
      this.wanderAngle += (Math.random() - 0.5) * 1.25 * dt;
      targetAngle = this.wanderAngle;
    }

    // 2. Dart smoothly away from fast cursor sweeps
    if (pointer.active && pointer.speed > 240) {
      const dx = this.x - pointer.x;
      const dy = this.y - pointer.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 110 && dist > 1) {
        targetAngle = Math.atan2(dy, dx);
        desiredSpeed = this.baseSpeed * 2.3;
        this.wanderAngle = targetAngle;
      }
    }

    // 3. Keep within open oval pond basin (avoiding framing rocks & flowers)
    const cx = width * 0.5;
    const cy = height * 0.5;
    const rx = Math.max(120, width * 0.34);
    const ry = Math.max(100, height * 0.35);
    const normDx = (this.x - cx) / rx;
    const normDy = (this.y - cy) / ry;
    const ovalDist = Math.hypot(normDx, normDy);

    let steerX = Math.cos(targetAngle);
    let steerY = Math.sin(targetAngle);

    if (ovalDist > 0.85) {
      const push = (ovalDist - 0.85) * 5.2;
      steerX -= (normDx / ovalDist) * push;
      steerY -= (normDy / ovalDist) * push;
    }

    const desiredAngle = Math.atan2(steerY, steerX);
    let diff = desiredAngle - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const turnRate = chasing ? 3.9 : 1.7;
    this.angle += Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));
    if (!chasing) {
      this.wanderAngle = this.angle + (Math.random() - 0.5) * 0.14;
    }

    this.speed += (desiredSpeed - this.speed) * Math.min(1, dt * 3.2);
    this.vx = Math.cos(this.angle) * this.speed;
    this.vy = Math.sin(this.angle) * this.speed;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.phase += dt * (4.0 + (this.speed / this.baseSpeed) * 3.6);

    // Update articulated spine kinematics
    const segLen = this.size * 0.62;
    this.segments[0].x = this.x;
    this.segments[0].y = this.y;

    for (let i = 1; i < SEGMENT_COUNT; i++) {
      const prev = this.segments[i - 1];
      const curr = this.segments[i];
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const segAngle = Math.atan2(dy, dx);
      const t = i / SEGMENT_COUNT;
      const waveAmp = t * t * 0.24 + t * 0.04;
      const wave = Math.sin(this.phase - i * 0.52) * waveAmp;
      const finalAngle = segAngle + wave * dt * 15;

      curr.x = prev.x + Math.cos(finalAngle) * segLen;
      curr.y = prev.y + Math.sin(finalAngle) * segLen;
    }
  }

  draw(ctx: CanvasRenderingContext2D, nightAmount: number): void {
    const style = KOI_STYLES[this.pattern];
    const s = this.size;

    // 1. Soft blurred cast shadow on pond bed
    ctx.save();
    ctx.translate(10 + this.depth * 14, 14 + this.depth * 16);
    ctx.filter = `blur(${2.2 + this.depth * 2.5}px)`;
    ctx.fillStyle = nightAmount > 0.5
      ? 'rgba(2, 10, 26, 0.38)'
      : 'rgba(8, 52, 74, 0.24)';
    this.traceBodyPath(ctx, s * 0.96);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.92 - this.depth * 0.16;

    const headAngle = Math.atan2(
      this.segments[0].y - this.segments[2].y,
      this.segments[0].x - this.segments[2].x
    );

    // 2. Translucent sweeping pectoral fins & smaller pelvic fins
    const pectoralAnchor = this.segments[2];
    const finFlutter = Math.sin(this.phase * 0.85) * 0.18;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(pectoralAnchor.x, pectoralAnchor.y);
      ctx.rotate(headAngle + side * (1.06 + finFlutter));
      const finGrad = ctx.createRadialGradient(0, 0, s * 0.1, s * 0.65, side * s * 0.5, s * 1.45);
      finGrad.addColorStop(0, style.finTint);
      finGrad.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 1.05, side * s * 0.22, s * 1.35, side * s * 0.98);
      ctx.quadraticCurveTo(s * 0.48, side * s * 1.02, -s * 0.14, side * s * 0.24);
      ctx.closePath();
      ctx.fillStyle = finGrad;
      ctx.fill();
      ctx.restore();
    }

    const pelvicAnchor = this.segments[5];
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(pelvicAnchor.x, pelvicAnchor.y);
      ctx.rotate(headAngle + side * (1.22 + finFlutter * 0.6));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 0.55, side * s * 0.16, s * 0.68, side * s * 0.54);
      ctx.quadraticCurveTo(s * 0.2, side * s * 0.55, -s * 0.08, side * s * 0.15);
      ctx.closePath();
      ctx.fillStyle = style.finTint;
      ctx.fill();
      ctx.restore();
    }

    // 3. Flowing translucent forked caudal tail fin
    const tailTip = this.segments[SEGMENT_COUNT - 1];
    const beforeTail = this.segments[SEGMENT_COUNT - 2];
    const tailAngle = Math.atan2(tailTip.y - beforeTail.y, tailTip.x - beforeTail.x);
    ctx.save();
    ctx.translate(tailTip.x, tailTip.y);
    ctx.rotate(tailAngle);
    const tailGrad = ctx.createLinearGradient(0, 0, s * 1.55, 0);
    tailGrad.addColorStop(0, style.finTint);
    tailGrad.addColorStop(1, 'rgba(255, 255, 255, 0.06)');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * 0.72, -s * 0.68, s * 1.48, -s * 0.56);
    ctx.quadraticCurveTo(s * 0.78, 0, s * 1.48, s * 0.56);
    ctx.quadraticCurveTo(s * 0.72, s * 0.68, 0, 0);
    ctx.closePath();
    ctx.fillStyle = tailGrad;
    ctx.fill();
    ctx.restore();

    // 4. Main sculpted 3D cylindrical body clipped for organic markings
    ctx.save();
    this.traceBodyPath(ctx, s);
    ctx.fillStyle = style.bodyMid;
    ctx.fill();
    ctx.clip();

    // Cross-body cylindrical gradient (light dorsal ridge -> deeper flanks)
    const perpX = -Math.sin(headAngle);
    const perpY = Math.cos(headAngle);
    const midSeg = this.segments[3];
    const crossGrad = ctx.createLinearGradient(
      midSeg.x - perpX * s,
      midSeg.y - perpY * s,
      midSeg.x + perpX * s,
      midSeg.y + perpY * s
    );
    crossGrad.addColorStop(0, style.bodyDark);
    crossGrad.addColorStop(0.38, style.bodyLight);
    crossGrad.addColorStop(0.62, style.bodyLight);
    crossGrad.addColorStop(1, style.bodyDark);
    ctx.fillStyle = crossGrad;
    ctx.fillRect(this.x - s * 10, this.y - s * 10, s * 20, s * 20);

    // Organic feathered pattern spots
    for (const spot of style.spots) {
      const seg = this.segments[Math.min(SEGMENT_COUNT - 2, spot.segIdx)];
      const next = this.segments[Math.min(SEGMENT_COUNT - 1, spot.segIdx + 1)];
      const ang = Math.atan2(seg.y - next.y, seg.x - next.x) + spot.angleOffset;
      const sx = seg.x + Math.cos(ang + Math.PI / 2) * spot.sideOffset * s;
      const sy = seg.y + Math.sin(ang + Math.PI / 2) * spot.sideOffset * s;
      const rx = spot.rxScale * s;
      const ry = spot.ryScale * s;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang);
      const spotGrad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, Math.max(rx, ry));
      spotGrad.addColorStop(0, spot.color);
      spotGrad.addColorStop(0.75, spot.color);
      spotGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = spotGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Fine overlapping scale glints that follow the articulated body curve.
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = Math.max(0.45, s * 0.045);
    for (let i = 1; i <= 8; i++) {
      const seg = this.segments[i];
      const next = this.segments[Math.min(SEGMENT_COUNT - 1, i + 1)];
      const ang = Math.atan2(seg.y - next.y, seg.x - next.x);
      const width = WIDTH_PROFILE[i] * s * 0.58;
      for (const side of [-0.52, 0, 0.52]) {
        const sx = seg.x + Math.cos(ang + Math.PI / 2) * width * side;
        const sy = seg.y + Math.sin(ang + Math.PI / 2) * width * side;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.7, s * 0.15), ang - 0.8, ang + 0.8);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Wet specular ridge, broken into a soft highlight rather than a flat stripe.
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = s * 0.18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.segments[1].x, this.segments[1].y);
    for (let i = 2; i <= 6; i++) ctx.lineTo(this.segments[i].x, this.segments[i].y);
    ctx.stroke();
    ctx.restore();

    // Subtle undulating dorsal fin ribbon along segments 2..7
    ctx.beginPath();
    ctx.moveTo(this.segments[2].x, this.segments[2].y);
    for (let i = 3; i <= 7; i++) {
      ctx.lineTo(this.segments[i].x, this.segments[i].y);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = s * 0.22;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.restore();

    // 5. Gill plates, mouth, and delicate barbels give the head real koi anatomy.
    const headBase = this.segments[1];
    const snout = this.segments[0];
    const faceAngle = Math.atan2(snout.y - headBase.y, snout.x - headBase.x);
    const faceNx = -Math.sin(faceAngle);
    const faceNy = Math.cos(faceAngle);

    ctx.save();
    ctx.strokeStyle = 'rgba(80, 93, 100, 0.32)';
    ctx.lineWidth = Math.max(0.7, s * 0.075);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const gx = headBase.x + faceNx * side * s * 0.42;
      const gy = headBase.y + faceNy * side * s * 0.42;
      ctx.beginPath();
      ctx.arc(gx, gy, s * 0.34, faceAngle + side * 1.8, faceAngle + side * 2.85, side < 0);
      ctx.stroke();
    }

    const mouthX = snout.x + Math.cos(faceAngle) * s * 0.34;
    const mouthY = snout.y + Math.sin(faceAngle) * s * 0.34;
    ctx.beginPath();
    ctx.ellipse(mouthX, mouthY, s * 0.19, s * 0.1, faceAngle, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(95, 58, 48, 0.58)';
    ctx.stroke();

    ctx.strokeStyle = 'rgba(235, 224, 207, 0.72)';
    ctx.lineWidth = Math.max(0.5, s * 0.045);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(
        mouthX + faceNx * side * s * 0.13,
        mouthY + faceNy * side * s * 0.13
      );
      ctx.quadraticCurveTo(
        mouthX + Math.cos(faceAngle) * s * 0.38 + faceNx * side * s * 0.22,
        mouthY + Math.sin(faceAngle) * s * 0.38 + faceNy * side * s * 0.22,
        mouthX + Math.cos(faceAngle) * s * 0.5 + faceNx * side * s * 0.3,
        mouthY + Math.sin(faceAngle) * s * 0.5 + faceNy * side * s * 0.3
      );
      ctx.stroke();
    }
    ctx.restore();

    // 6. Eyes positioned naturally on the sides, with tiny reflected highlights.
    for (const side of [-1, 1]) {
      const ex =
        headBase.x +
        Math.cos(faceAngle) * s * 0.22 +
        Math.cos(faceAngle + side * 1.57) * s * 0.44;
      const ey =
        headBase.y +
        Math.sin(faceAngle) * s * 0.22 +
        Math.sin(faceAngle + side * 1.57) * s * 0.44;
      ctx.beginPath();
      ctx.arc(ex, ey, Math.max(1.0, s * 0.11), 0, Math.PI * 2);
      ctx.fillStyle = '#18212b';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex - s * 0.035, ey - s * 0.035, Math.max(0.35, s * 0.035), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fill();
    }

    ctx.restore();
  }

  private traceBodyPath(ctx: CanvasRenderingContext2D, s: number): void {
    const leftPts: Vec2[] = [];
    const rightPts: Vec2[] = [];

    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const curr = this.segments[i];
      const ref = i < SEGMENT_COUNT - 1 ? this.segments[i + 1] : this.segments[i - 1];
      const ang =
        i < SEGMENT_COUNT - 1
          ? Math.atan2(curr.y - ref.y, curr.x - ref.x)
          : Math.atan2(ref.y - curr.y, ref.x - curr.x);
      const halfW = WIDTH_PROFILE[i] * s * 0.72;
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      leftPts.push({ x: curr.x + nx * halfW, y: curr.y + ny * halfW });
      rightPts.push({ x: curr.x - nx * halfW, y: curr.y - ny * halfW });
    }

    ctx.beginPath();
    const head = this.segments[0];
    const next = this.segments[1];
    const headAng = Math.atan2(head.y - next.y, head.x - next.x);
    const snoutX = head.x + Math.cos(headAng) * s * 0.48;
    const snoutY = head.y + Math.sin(headAng) * s * 0.48;

    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    ctx.quadraticCurveTo(snoutX, snoutY, rightPts[0].x, rightPts[0].y);

    for (let i = 1; i < rightPts.length; i++) {
      const prev = rightPts[i - 1];
      const curr = rightPts[i];
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
    }
    const tail = this.segments[SEGMENT_COUNT - 1];
    ctx.lineTo(tail.x, tail.y);

    for (let i = leftPts.length - 1; i >= 1; i--) {
      const curr = leftPts[i];
      const prev = leftPts[i - 1];
      ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + prev.x) * 0.5, (curr.y + prev.y) * 0.5);
    }
    ctx.closePath();
  }
}
