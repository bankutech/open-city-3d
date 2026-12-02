import { sampleSmoothCoastline } from '../config/cityLayout';
import { distPointPolyEdge, pointInPoly, type Pt } from './geom';

const CORE_BASE_RADIUS = 440;
const CORE_STEPS = 120;

function buildCoreOutline(): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < CORE_STEPS; i++) {
    const t = (i / CORE_STEPS) * Math.PI * 2;
    const r = CORE_BASE_RADIUS * (1 + 0.1 * Math.sin(2 * t + 0.6) + 0.06 * Math.sin(3 * t + 1.4) + 0.03 * Math.sin(7 * t));
    pts.push([Math.cos(t) * r * 1.08, Math.sin(t) * r * 0.94]);
  }
  return pts;
}

export const CORE_POLY: readonly Pt[] = buildCoreOutline();

const COAST: readonly Pt[] = sampleSmoothCoastline();

export const inCore = (x: number, z: number): boolean => pointInPoly(x, z, CORE_POLY);

export function coreInsideCoast(): boolean {
  return CORE_POLY.every(([x, z]) => pointInPoly(x, z, COAST) && distPointPolyEdge(x, z, COAST) > 20);
}

export function nearestOnCoreEdge(x: number, z: number): Pt {
  let best: Pt = CORE_POLY[0];
  let bestD = Infinity;
  for (let i = 0; i < CORE_POLY.length; i++) {
    const a = CORE_POLY[i];
    const b = CORE_POLY[(i + 1) % CORE_POLY.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len2));
    const p: Pt = [a[0] + dx * t, a[1] + dz * t];
    const d = Math.hypot(x - p[0], z - p[1]);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function projectIntoCore(x: number, z: number, margin = 8): Pt {
  if (inCore(x, z) && distPointPolyEdge(x, z, CORE_POLY) >= margin) return [x, z];
  const [ex, ez] = nearestOnCoreEdge(x, z);
  const toCentre = Math.hypot(ex, ez) || 1;
  return [ex - (ex / toCentre) * margin, ez - (ez / toCentre) * margin];
}
