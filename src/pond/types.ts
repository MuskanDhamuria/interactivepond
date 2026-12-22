export interface Vec2 {
  x: number;
  y: number;
}

export interface Ripple {
  x: number;
  y: number;
  startTime: number;
  strength: number;
}

export interface FoodPellet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  createdAt: number;
  radius: number;
  eaten: boolean;
}

export interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: string;
}

export interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface Rock {
  /** Normalized 0..1 position */
  nx: number;
  ny: number;
  /** Radius relative to min(width, height) */
  nr: number;
  rotation: number;
  lumps: number[];
  mossPatches: { angle: number; dist: number; rx: number; ry: number }[];
  submerged: boolean;
}
