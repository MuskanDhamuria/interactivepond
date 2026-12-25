import { useEffect, useRef } from 'react';
import { loadProcessedDuckSprite, type ProcessedDuckSprite } from '../pond/duckSprite';
import { PondDuck } from '../pond/ducks';
import { PondAtmosphere } from '../pond/flora';
import { KoiFish, type KoiPattern } from '../pond/koi';
import type { FoodPellet, SparkleParticle, SplashParticle } from '../pond/types';
import { WaterShaderRenderer } from '../pond/waterShader';
import { WaterWaveField } from '../pond/waveField';

interface PondCanvasProps {
  isNight: boolean;
}

const KOI_PATTERNS: KoiPattern[] = [
  'kohaku',
  'yamabuki',
  'platinum',
  'sanke',
  'pink',
  'orange',
  'platinum',
  'kohaku',
  'yamabuki',
  'sanke',
  'kohaku',
  'pink',
  'platinum',
  'orange',
];

export function PondCanvas({
  isNight,
}: PondCanvasProps) {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isNightRef = useRef(isNight);

  useEffect(() => {
    isNightRef.current = isNight;
  }, [isNight]);

  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!glCanvas || !overlayCanvas) return;

    const ctx = overlayCanvas.getContext('2d');
    if (!ctx) return;

    const shader = WaterShaderRenderer.create(glCanvas);
    const waveField = new WaterWaveField(192, 108);

    // Offscreen canvas for underwater koi (uploaded to WebGL so ripples & caustics render OVER the fish)
    const koiCanvas = document.createElement('canvas');
    const koiCtx = koiCanvas.getContext('2d');

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const atmosphere = new PondAtmosphere(width, height);
    const koiList = KOI_PATTERNS.map(
      (pattern, i) => new KoiFish(width, height, pattern, i)
    );
    const ducks = [
      new PondDuck(width, height, 0.46, 0.27, true, 0.14),
      new PondDuck(width, height, 0.57, 0.18, false, -0.12),
    ];

    let duckSprite: ProcessedDuckSprite | null = null;
    void loadProcessedDuckSprite()
      .then((loaded) => {
        duckSprite = loaded;
      })
      .catch(() => {
        // Ignore if asset fails
      });

    const dayBgImg = new Image();
    const nightBgImg = new Image();
    dayBgImg.crossOrigin = 'anonymous';
    nightBgImg.crossOrigin = 'anonymous';
    let appliedNightBackdrop: boolean | null = null;
    dayBgImg.onload = () => {
      if (!isNightRef.current) {
        shader?.setBackdropImage(dayBgImg);
        appliedNightBackdrop = false;
      }
    };
    nightBgImg.onload = () => {
      if (isNightRef.current) {
        shader?.setBackdropImage(nightBgImg);
        appliedNightBackdrop = true;
      }
    };
    dayBgImg.src = `${import.meta.env.BASE_URL}assets/pond-backdrop-v14.png`;
    nightBgImg.src = `${import.meta.env.BASE_URL}assets/pond-backdrop-night-v2.png`;

    const pellets: FoodPellet[] = [];
    const sparkles: SparkleParticle[] = [];
    const splashes: SplashParticle[] = [];
    const splashRings: { x: number; y: number; life: number; maxLife: number }[] = [];
    const rainRipples: { x: number; y: number; life: number; maxLife: number }[] = [];
    let nextPelletId = 1;

    let nightAmount = isNightRef.current ? 1 : 0;
    const startTime = performance.now();
    let lastFrameTime = startTime;
    let lastMoveWaveTime = 0;
    let nextRainDropAt = startTime + 250 + Math.random() * 350;

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      lastX: width * 0.5,
      lastY: height * 0.5,
      speed: 0,
      active: false,
    };

    const spawnSparkles = (x: number, y: number, count: number, warm: boolean) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 16 + Math.random() * 42;
        sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 8,
          life: 0,
          maxLife: 0.5 + Math.random() * 0.35,
          size: 1.8 + Math.random() * 2.2,
          hue: warm ? 'rgba(255, 224, 178,' : 'rgba(235, 252, 255,',
        });
      }
    };

    const spawnFoodSplash = (x: number, y: number) => {
      splashRings.push({ x, y, life: 0, maxLife: 0.9 });
      for (let i = 0; i < 28; i++) {
        const angle = -Math.PI * (0.18 + Math.random() * 0.64);
        const speed = 120 + Math.random() * 130;
        splashes.push({
          x,
          y: y - 2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.4,
          size: 3 + Math.random() * 3.8,
        });
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      glCanvas.width = Math.floor(width * dpr);
      glCanvas.height = Math.floor(height * dpr);
      glCanvas.style.width = `${width}px`;
      glCanvas.style.height = `${height}px`;
      shader?.resize(glCanvas.width, glCanvas.height);

      // Keep offscreen koi canvas at crisp 1x logical pixels for fast WebGL upload
      koiCanvas.width = Math.max(1, width);
      koiCanvas.height = Math.max(1, height);

      overlayCanvas.width = Math.floor(width * dpr);
      overlayCanvas.height = Math.floor(height * dpr);
      overlayCanvas.style.width = `${width}px`;
      overlayCanvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      for (const duck of ducks) duck.resize(width, height);
    };

    resize();
    window.addEventListener('resize', resize);

    const handlePointerMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-pond-ui="true"]')) {
        pointer.active = false;
        return;
      }

      const now = performance.now();
      const dx = e.clientX - pointer.lastX;
      const dy = e.clientY - pointer.lastY;
      const dist = Math.hypot(dx, dy);

      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.speed = Math.min(1200, dist * 24);
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
      pointer.active = true;

      if (dist > 2 && now - lastMoveWaveTime > 22) {
        lastMoveWaveTime = now;
        const strength = Math.min(0.34, 0.09 + dist * 0.005);
        // Scale the ribbon to the actual gesture instead of spanning the pond.
        const swipeLength = Math.min(22, 7 + dist * 0.38);
        waveField.swipeImpulse(
          e.clientX / width,
          e.clientY / height,
          dx / width,
          dy / height,
          swipeLength,
          8.4,
          strength
        );
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-pond-ui="true"]')) {
        return;
      }

      const timeSec = (performance.now() - startTime) / 1000;
      const px = e.clientX;
      const py = e.clientY;

      let hitDuck = false;
      for (const duck of ducks) {
        if (duck.hitTest(px, py)) {
          duck.triggerHappy();
          waveField.dropImpulse(px / width, py / height, 3.6, 0.85);
          spawnSparkles(px, py - 10, 10, true);
          hitDuck = true;
          break;
        }
      }

      if (!hitDuck) {
        waveField.dropImpulse(px / width, py / height, 3.2, 0.95);
        spawnSparkles(px, py, 6, false);
        spawnFoodSplash(px, py);

        const pelletCount = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < pelletCount; i++) {
          const ang = Math.random() * Math.PI * 2;
          const offset = i === 0 ? 0 : 8 + Math.random() * 14;
          pellets.push({
            id: nextPelletId++,
            x: px + Math.cos(ang) * offset,
            y: py + Math.sin(ang) * offset,
            vx: Math.cos(ang) * 10,
            vy: Math.sin(ang) * 10,
            createdAt: timeSec,
            radius: 2.8 + Math.random() * 0.9,
            eaten: false,
          });
        }
        if (pellets.length > 30) {
          pellets.splice(0, pellets.length - 30);
        }
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerdown', handlePointerDown);

    let rafId = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
      lastFrameTime = now;
      const timeSec = (now - startTime) / 1000;

      const targetNight = isNightRef.current ? 1 : 0;
      if (isNightRef.current !== appliedNightBackdrop) {
        const nextBackdrop = isNightRef.current ? nightBgImg : dayBgImg;
        if (nextBackdrop.complete && nextBackdrop.naturalWidth > 0) {
          shader?.setBackdropImage(nextBackdrop);
          appliedNightBackdrop = isNightRef.current;
        }
      }
      nightAmount += (targetNight - nightAmount) * Math.min(1, dt * 3.5);
      pointer.speed *= Math.max(0, 1 - dt * 5);

      // Very light rain: one isolated drop at an irregular interval, kept
      // inside the open oval so it does not land on the floral border.
      if (now >= nextRainDropAt) {
        const dropCount = Math.random() < 0.38 ? 2 : 1;
        for (let i = 0; i < dropCount; i++) {
          const angle = Math.random() * Math.PI * 2;
          const radius = Math.sqrt(Math.random()) * 0.8;
          const rainX = width * 0.5 + Math.cos(angle) * width * 0.34 * radius;
          const rainY = height * 0.5 + Math.sin(angle) * height * 0.31 * radius;
          rainRipples.push({ x: rainX, y: rainY, life: i * -0.08, maxLife: 1.05 });
          waveField.dropImpulse(rainX / width, rainY / height, 1.65, 0.28);
        }
        nextRainDropAt = now + 280 + Math.random() * 420;
      }

      // 1. Update koi & render them into offscreen underwater texture
      if (koiCtx) {
        koiCtx.clearRect(0, 0, width, height);
        for (const koi of koiList) {
          koi.update(dt, width, height, pellets, pointer, (eatenPellet) => {
            waveField.dropImpulse(
              eatenPellet.x / width,
              eatenPellet.y / height,
              2.6,
              0.55
            );
            spawnSparkles(eatenPellet.x, eatenPellet.y, 5, false);
          });
          koi.draw(koiCtx, nightAmount);
        }
      }

      // 2. Update ducks (adds gentle wake impulses to waveField)
      for (const duck of ducks) {
        duck.update(dt, timeSec, width, height, (nx, ny, strength) => {
          waveField.dropImpulse(nx, ny, 2.2, strength);
        });
      }

      // 3. Step 2D fluid wave solver & render refracting WebGL pond + underwater koi
      waveField.step();
      shader?.render(
        glCanvas.width,
        glCanvas.height,
        timeSec,
        nightAmount,
        koiCanvas,
        waveField
      );

      // 4. Render surface elements (pellets, ducks, sparkles, petals, night fireflies)
      ctx.clearRect(0, 0, width, height);

      // Floating food pellets
      for (let i = pellets.length - 1; i >= 0; i--) {
        const p = pellets[i];
        if (p.eaten || timeSec - p.createdAt > 18) {
          pellets.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.max(0, 1 - dt * 3);
        p.vy *= Math.max(0, 1 - dt * 3);

        const bob = Math.sin(timeSec * 4 + p.id) * 1.0;
        ctx.save();
        ctx.translate(p.x, p.y + bob);
        ctx.rotate(p.id * 1.73);

        // Soft contact shadow makes the pellet feel like it is resting on water.
        ctx.beginPath();
        ctx.ellipse(1.2, 2.2, p.radius * 1.25, p.radius * 0.62, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(48, 48, 28, 0.24)';
        ctx.fill();

        // Slightly irregular, grainy fish-food pellet.
        ctx.beginPath();
        ctx.moveTo(p.radius, 0);
        for (let n = 1; n <= 8; n++) {
          const a = (n / 8) * Math.PI * 2;
          const irregular = p.radius * (0.84 + ((p.id * 7 + n * 11) % 5) * 0.045);
          ctx.lineTo(Math.cos(a) * irregular, Math.sin(a) * irregular);
        }
        ctx.closePath();
        const pelletGradient = ctx.createRadialGradient(
          -p.radius * 0.35,
          -p.radius * 0.4,
          0.2,
          0,
          0,
          p.radius * 1.2
        );
        pelletGradient.addColorStop(0, nightAmount > 0.5 ? '#fff1b8' : '#fff5c9');
        pelletGradient.addColorStop(0.62, nightAmount > 0.5 ? '#d9b968' : '#e7c77c');
        pelletGradient.addColorStop(1, nightAmount > 0.5 ? '#a77d35' : '#bd9147');
        ctx.fillStyle = pelletGradient;
        ctx.fill();
        ctx.strokeStyle = 'rgba(126, 88, 34, 0.68)';
        ctx.lineWidth = 0.65;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(-p.radius * 0.3, -p.radius * 0.35, Math.max(0.45, p.radius * 0.18), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 225, 155, 0.7)';
        ctx.fill();
        ctx.restore();
      }

      // Bright expanding rings make the food impact readable against moving water.
      for (let i = splashRings.length - 1; i >= 0; i--) {
        const ring = splashRings[i];
        ring.life += dt;
        if (ring.life >= ring.maxLife) {
          splashRings.splice(i, 1);
          continue;
        }
        const progress = ring.life / ring.maxLife;
        const radius = 10 + progress * 75;
        ctx.save();
        ctx.translate(ring.x, ring.y);
        ctx.scale(1, 0.42);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(226, 252, 255, ${(1 - progress) * 0.9})`;
        ctx.lineWidth = 4.2 - progress * 2.2;
        ctx.stroke();
        ctx.restore();
      }

      // Small, widely spaced rain rings with a brief bright impact point.
      for (let i = rainRipples.length - 1; i >= 0; i--) {
        const drop = rainRipples[i];
        drop.life += dt;
        if (drop.life >= drop.maxLife) {
          rainRipples.splice(i, 1);
          continue;
        }
        if (drop.life < 0) continue;
        const progress = drop.life / drop.maxLife;
        const alpha = Math.sin(progress * Math.PI) * 0.72;
        ctx.save();
        ctx.translate(drop.x, drop.y);
        ctx.scale(1, 0.44);
        ctx.beginPath();
        ctx.arc(0, 0, 2 + progress * 27, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(225, 249, 255, ${alpha})`;
        ctx.lineWidth = 1.85 - progress * 0.55;
        ctx.stroke();
        if (progress > 0.2) {
          const innerProgress = (progress - 0.2) / 0.8;
          ctx.beginPath();
          ctx.arc(0, 0, 2 + innerProgress * 17, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(238, 253, 255, ${alpha * 0.58})`;
          ctx.lineWidth = 1.15;
          ctx.stroke();
        }
        if (progress < 0.22) {
          ctx.beginPath();
          ctx.arc(0, 0, 1.8 - progress * 4.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(245, 254, 255, ${(1 - progress / 0.22) * 0.72})`;
          ctx.fill();
        }
        ctx.restore();
      }

      // Brief arcing droplets created when food hits the pond.
      for (let i = splashes.length - 1; i >= 0; i--) {
        const drop = splashes[i];
        drop.life += dt;
        if (drop.life >= drop.maxLife) {
          splashes.splice(i, 1);
          continue;
        }
        drop.vy += 300 * dt;
        drop.x += drop.vx * dt;
        drop.y += drop.vy * dt;
        const alpha = 1 - drop.life / drop.maxLife;
        ctx.save();
        ctx.translate(drop.x, drop.y);
        ctx.rotate(Math.atan2(drop.vy, drop.vx));
        ctx.beginPath();
        ctx.ellipse(0, 0, drop.size * 1.9, drop.size * 0.72, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(234, 253, 255, ${alpha * 0.98})`;
        ctx.fill();
        ctx.restore();
      }

      // Floating 3D-rendered white ducks
      for (const duck of ducks) {
        duck.draw(ctx, duckSprite, nightAmount);
      }

      // Surface splash / sparkle particles
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const sp = sparkles[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sparkles.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= 0.95;
        sp.vy *= 0.95;
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * (0.6 + 0.4 * alpha), 0, Math.PI * 2);
        ctx.fillStyle = `${sp.hue} ${alpha * 0.9})`;
        ctx.fill();
      }

      // Drifting petals & Night Mode fireflies
      atmosphere.update(dt, width, height);
      atmosphere.draw(ctx, width, height, nightAmount);

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 overflow-hidden"
      style={{
        background: isNight
          ? 'radial-gradient(circle at 50% 50%, #0d3252 0%, #06182c 65%, #040d1b 100%)'
          : 'radial-gradient(circle at 50% 50%, #7ad6e4 0%, #389ab5 65%, #165973 100%)',
      }}
    >
      <canvas ref={glCanvasRef} className="absolute inset-0 block h-full w-full" />
      <canvas
        ref={overlayCanvasRef}
        className="pointer-events-none absolute inset-0 block h-full w-full"
      />
    </div>
  );
}
