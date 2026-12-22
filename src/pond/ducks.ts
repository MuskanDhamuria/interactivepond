import type { ProcessedDuckSprite } from './duckSprite';

export class PondDuck {
  homeNx: number;
  homeNy: number;
  x: number;
  y: number;
  angle: number;
  facingRight: boolean;
  orbitPhase: number;
  orbitSpeed: number;
  bobPhase: number;
  scale: number;
  happyTimer = 0;
  lastWakeTime = 0;
  pathLane: number;

  constructor(
    width: number,
    height: number,
    homeNx: number,
    homeNy: number,
    facingRight: boolean,
    orbitSpeed: number
  ) {
    this.homeNx = homeNx;
    this.homeNy = homeNy;
    this.facingRight = facingRight;
    this.orbitPhase = Math.random() * Math.PI * 2;
    this.orbitSpeed = orbitSpeed;
    this.pathLane = orbitSpeed > 0 ? -1 : 1;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.angle = facingRight ? -0.2 : Math.PI + 0.2;
    this.scale = Math.max(0.7, Math.min(1.15, Math.min(width, height) / 860));
    this.x = homeNx * width;
    this.y = homeNy * height;
  }

  resize(width: number, height: number): void {
    this.scale = Math.max(0.68, Math.min(1.15, Math.min(width, height) / 860));
  }

  hitTest(px: number, py: number): boolean {
    const r = 78 * this.scale;
    return Math.hypot(px - this.x, py - this.y) <= r;
  }

  triggerHappy(): void {
    this.happyTimer = 1.4;
  }

  update(
    dt: number,
    timeSec: number,
    width: number,
    height: number,
    emitWakeRipple: (nx: number, ny: number, strength: number) => void
  ): void {
    this.orbitPhase += this.orbitSpeed * dt;
    this.bobPhase += dt * (this.happyTimer > 0 ? 7.8 : 2.1);
    if (this.happyTimer > 0) {
      this.happyTimer = Math.max(0, this.happyTimer - dt);
    }

    // Follow a broad, looping route across the open pond instead of circling
    // one fixed point. The second harmonic creates a natural figure-eight.
    const radiusX = Math.max(95, width * 0.3);
    const radiusY = Math.max(70, height * 0.27);
    const targetX = width * 0.5 + Math.cos(this.orbitPhase) * radiusX;
    const targetY =
      height * 0.52 +
      Math.sin(this.orbitPhase * 2 + this.pathLane * 0.7) * radiusY * 0.58 +
      this.pathLane * height * 0.055;

    const dx = targetX - this.x;
    const dy = targetY - this.y;
    this.x += dx * Math.min(1, dt * 0.75);
    this.y += dy * Math.min(1, dt * 0.75);
    if (Math.abs(dx) > 1) this.facingRight = dx > 0;
    this.angle = Math.max(-0.12, Math.min(0.12, Math.atan2(dy, Math.abs(dx)) * 0.22));

    if (timeSec - this.lastWakeTime > 0.45) {
      this.lastWakeTime = timeSec;
      emitWakeRipple(this.x / width, (this.y + 18 * this.scale) / height, 0.075);
    }
  }

  draw(
    ctx: CanvasRenderingContext2D,
    sprite: ProcessedDuckSprite | null,
    nightAmount: number
  ): void {
    const s = this.scale;
    const bob = Math.sin(this.bobPhase) * (this.happyTimer > 0 ? 4.2 : 1.7);
    const wiggle = this.happyTimer > 0 ? Math.sin(this.bobPhase * 2.1) * 0.1 : Math.sin(this.bobPhase * 0.7) * 0.025;

    ctx.save();
    ctx.translate(this.x, this.y + bob);

    // 1. Soft ambient shadow & underwater reflection beneath duck
    ctx.save();
    ctx.translate(0, 20 * s);
    ctx.scale(1, 0.48);
    const shadowGrad = ctx.createRadialGradient(0, 0, 8 * s, 0, 0, 56 * s);
    shadowGrad.addColorStop(
      0,
      nightAmount > 0.5 ? 'rgba(4, 14, 34, 0.52)' : 'rgba(14, 72, 96, 0.36)'
    );
    shadowGrad.addColorStop(0.65, nightAmount > 0.5 ? 'rgba(4, 14, 34, 0.22)' : 'rgba(18, 92, 118, 0.16)');
    shadowGrad.addColorStop(1, 'rgba(18, 92, 118, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 56 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Subtle water meniscus ring hugging duck chest
    ctx.save();
    ctx.translate(0, 19 * s);
    ctx.scale(1, 0.46);
    ctx.beginPath();
    ctx.arc(0, 0, (44 + Math.sin(this.bobPhase) * 2.5) * s, 0, Math.PI * 2);
    ctx.strokeStyle = nightAmount > 0.5
      ? 'rgba(168, 214, 255, 0.28)'
      : 'rgba(255, 255, 255, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // 3. Draw 3D-rendered duck sprite
    if (sprite) {
      const targetWidth = 170 * s;
      const targetHeight = (sprite.height / sprite.width) * targetWidth;

      ctx.save();
      if (!this.facingRight) {
        ctx.scale(-1, 1);
      }
      ctx.rotate((this.facingRight ? this.angle : -this.angle) + wiggle);
      if (nightAmount > 0.02) {
        ctx.filter = `brightness(${1 - nightAmount * 0.32}) saturate(${1 - nightAmount * 0.18}) hue-rotate(${nightAmount * 8}deg)`;
      }
      ctx.drawImage(
        sprite.canvas,
        -targetWidth / 2,
        -targetHeight * 0.56,
        targetWidth,
        targetHeight
      );
      ctx.restore();
    }

    ctx.restore();
  }
}
