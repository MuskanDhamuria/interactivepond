import { useEffect, useRef } from 'react';
import { PondAudio } from '../pond/audio';
import { loadProcessedDuckSprite, type ProcessedDuckSprite } from '../pond/duckSprite';
import { PondDuck } from '../pond/ducks';
import { PondAtmosphere } from '../pond/flora';
import { KoiFish, type KoiPattern } from '../pond/koi';
import type { FoodPellet, SparkleParticle } from '../pond/types';
import { WaterShaderRenderer } from '../pond/waterShader';
import { WaterWaveField } from '../pond/waveField';

interface PondCanvasProps {
  isNight: boolean;
  audioRef: React.MutableRefObject<PondAudio | null>;
  onFirstInteract: () => void;
}

const KOI_PATTERNS: KoiPattern[] = [
  'kohaku',
  'yamabuki',
  'platinum',
  'sanke',
  'kohaku',
  'orange',
  'platinum',
  'kohaku',
  'yamabuki',
  'sanke',
];

export function PondCanvas({
  isNight,
  audioRef,
  onFirstInteract,
}: PondCanvasProps) {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isNightRef = useRef(isNight);
  const interactedRef = useRef(false);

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
      new PondDuck(width, height, 0.17, 0.76, true, 0.16),
      new PondDuck(width, height, 0.63, 0.84, false, -0.13),
    ];

    let duckSprite: ProcessedDuckSprite | null = null;
    void loadProcessedDuckSprite('/assets/duck-sprite.jpg')
      .then((loaded) => {
        duckSprite = loaded;
      })
      .catch(() => {
        // Ignore if asset fails
      });

    const bgImg = new Image();
    bgImg.crossOrigin = 'anonymous';
    bgImg.onload = () => {
      shader?.setBackdropImage(bgImg);
    };
    bgImg.src = '/assets/pond-backdrop-v2.png';

    const pellets: FoodPellet[] = [];
    const sparkles: SparkleParticle[] = [];
    let nextPelletId = 1;

    let nightAmount = isNightRef.current ? 1 : 0;
    const startTime = performance.now();
    let lastFrameTime = startTime;
    let lastMoveWaveTime = 0;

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

    const markInteracted = () => {
      if (!interactedRef.current) {
        interactedRef.current = true;
        onFirstInteract();
      }
    };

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

      if (dist > 4 && now - lastMoveWaveTime > 32) {
        lastMoveWaveTime = now;
        const strength = Math.min(0.42, 0.12 + dist * 0.008);
        waveField.dropImpulse(e.clientX / width, e.clientY / height, 2.2, strength);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-pond-ui="true"]')) {
        return;
      }

      markInteracted();
      const timeSec = (performance.now() - startTime) / 1000;
      const px = e.clientX;
      const py = e.clientY;

      let hitDuck = false;
      for (const duck of ducks) {
        if (duck.hitTest(px, py)) {
          duck.triggerHappy();
          waveField.dropImpulse(px / width, py / height, 3.6, 0.85);
          spawnSparkles(px, py - 10, 10, true);
          audioRef.current?.playDuckQuack();
          hitDuck = true;
          break;
        }
      }

      if (!hitDuck) {
        waveField.dropImpulse(px / width, py / height, 3.2, 0.95);
        spawnSparkles(px, py, 6, false);
        audioRef.current?.playWaterPlink();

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

    let lastAutoRipple = 0;
    let rafId = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
      lastFrameTime = now;
      const timeSec = (now - startTime) / 1000;

      const targetNight = isNightRef.current ? 1 : 0;
      nightAmount += (targetNight - nightAmount) * Math.min(1, dt * 3.5);
      pointer.speed *= Math.max(0, 1 - dt * 5);

      if (timeSec - lastAutoRipple > 2.4) {
        lastAutoRipple = timeSec;
        waveField.dropImpulse(
          0.22 + Math.random() * 0.56,
          0.22 + Math.random() * 0.56,
          2.6,
          0.22
        );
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
        ctx.beginPath();
        ctx.arc(p.x, p.y + bob, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = nightAmount > 0.5 ? '#e7c47a' : '#d98a42';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 250, 232, 0.75)';
        ctx.lineWidth = 0.85;
        ctx.stroke();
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
  }, [audioRef, onFirstInteract]);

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
