interface Firefly {
  nx: number;
  ny: number;
  prevNx: number;
  prevNy: number;
  vx: number;
  vy: number;
  phase: number;
  driftPhase: number;
  flickerSpeed: number;
  depth: number;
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
    this.fireflies = Array.from({ length: 34 }, () => {
      const nx = 0.06 + Math.random() * 0.88;
      const ny = 0.08 + Math.random() * 0.84;
      return {
      nx,
      ny,
      prevNx: nx,
      prevNy: ny,
      vx: (Math.random() - 0.5) * 0.012,
      vy: (Math.random() - 0.5) * 0.009,
      phase: Math.random() * Math.PI * 2,
      driftPhase: Math.random() * Math.PI * 2,
      flickerSpeed: 1.1 + Math.random() * 2.5,
      depth: 0.35 + Math.random() * 0.65,
      size: 0.7 + Math.random() * 1.25,
    };
    });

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
      f.prevNx = f.nx;
      f.prevNy = f.ny;
      f.phase += dt * f.flickerSpeed;
      f.driftPhase += dt * (0.35 + f.depth * 0.45);

      // Layered curves avoid straight, mechanical movement.
      const curveX = Math.sin(f.driftPhase) * 0.004 + Math.sin(f.driftPhase * 2.37) * 0.0018;
      const curveY = Math.cos(f.driftPhase * 0.83) * 0.003 + Math.sin(f.driftPhase * 1.71) * 0.0014;
      f.nx += (f.vx + curveX) * dt;
      f.ny += (f.vy + curveY) * dt;

      if (f.nx < 0.035) { f.nx = 0.035; f.vx = Math.abs(f.vx); }
      if (f.nx > 0.965) { f.nx = 0.965; f.vx = -Math.abs(f.vx); }
      if (f.ny < 0.055) { f.ny = 0.055; f.vy = Math.abs(f.vy); }
      if (f.ny > 0.945) { f.ny = 0.945; f.vy = -Math.abs(f.vy); }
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
        // Two frequencies create irregular flashes with occasional bright peaks.
        const slowPulse = Math.sin(f.phase) * 0.5 + 0.5;
        const quickFlicker = Math.sin(f.phase * 2.73 + f.driftPhase) * 0.5 + 0.5;
        const pulse = Math.pow(slowPulse, 2.2) * (0.68 + quickFlicker * 0.32) * nightAmount;
        if (pulse < 0.025) continue;
        const fx = f.nx * width;
        const fy = f.ny * height;
        const px = f.prevNx * width;
        const py = f.prevNy * height;
        const visibleSize = f.size * (0.6 + f.depth * 0.65);
        const glowR = visibleSize * (3.8 + pulse * 4.8);

        // A faint trailing streak sells the floating motion at brighter moments.
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(fx, fy);
        ctx.strokeStyle = `rgba(255, 226, 163, ${pulse * f.depth * 0.2})`;
        ctx.lineWidth = Math.max(0.6, visibleSize * 0.55);
        ctx.lineCap = 'round';
        ctx.stroke();

        const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, glowR);
        glow.addColorStop(0, `rgba(255, 255, 235, ${0.95 * pulse})`);
        glow.addColorStop(0.22, `rgba(255, 225, 158, ${0.54 * pulse})`);
        glow.addColorStop(0.55, `rgba(255, 174, 92, ${0.14 * pulse})`);
        glow.addColorStop(1, 'rgba(255, 160, 80, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(fx, fy, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(fx, fy, Math.max(0.75, visibleSize * (0.42 + pulse * 0.16)), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 225, ${0.7 + pulse * 0.3})`;
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
