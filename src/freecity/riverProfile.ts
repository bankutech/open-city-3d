import type { Pt } from './geom';
import { WATERCOURSES } from './worldSpec';

const WATER_LEVEL_M = -2.2;
const BANK_SLOPE = 0.35;
const SAMPLES_PER_SEGMENT = 12;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function catmullRom(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}

export interface RiverSample {
  x: number;
  z: number;
  width: number;
}

export function riverCentreline(riverId: string, seed = 7): RiverSample[] {
  const river = WATERCOURSES.find((w) => w.id === riverId);
  if (!river) throw new Error(`unknown river ${riverId}`);
  const rnd = mulberry32(seed);
  const pts = river.pts;
  const ext = [pts[0], ...pts, pts[pts.length - 1]];
  const phase = rnd() * Math.PI * 2;
  const samples: RiverSample[] = [];
  let travelled = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      const t = s / SAMPLES_PER_SEGMENT;
      const [x, z] = catmullRom(ext[i], ext[i + 1], ext[i + 2], ext[i + 3], t);
      const next = catmullRom(ext[i], ext[i + 1], ext[i + 2], ext[i + 3], Math.min(1, t + 0.01));
      const tx = next[0] - x;
      const tz = next[1] - z;
      const tl = Math.hypot(tx, tz) || 1;
      const nx = -tz / tl;
      const nz = tx / tl;
      const meander = 18 * Math.sin(travelled * 0.035 + phase);
      const width = river.width * (0.85 + 0.25 * Math.sin(travelled * 0.021 + phase * 2));
      samples.push({ x: x + nx * meander, z: z + nz * meander, width });
      travelled += Math.hypot(tx, tz);
    }
  }
  samples.push({ x: pts[pts.length - 1][0], z: pts[pts.length - 1][1], width: river.width });
  return samples;
}

export function distanceToRiver(samples: RiverSample[], x: number, z: number): { d: number; width: number } {
  let best = Infinity;
  let width = 0;
  for (const s of samples) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < best) {
      best = d;
      width = s.width;
    }
  }
  return { d: best, width };
}

export function riverBankHeight(d: number, width: number): number {
  const half = width / 2;
  if (d <= half) return WATER_LEVEL_M;
  return WATER_LEVEL_M + BANK_SLOPE * (d - half);
}
