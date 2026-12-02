export type Pt = readonly [number, number];
export type Poly = readonly Pt[];

export interface Obb {
  cx: number;
  cz: number;
  w: number;
  d: number;
  rot: number;
}

export function pointInPoly(x: number, z: number, poly: Poly): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function distPointSeg(px: number, pz: number, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz;
  let t = len2 === 0 ? 0 : ((px - a[0]) * dx + (pz - a[1]) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz));
}

export function distPointPolyline(px: number, pz: number, line: Poly): number {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) best = Math.min(best, distPointSeg(px, pz, line[i], line[i + 1]));
  return best;
}

export function distPointPolyEdge(px: number, pz: number, poly: Poly): number {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) best = Math.min(best, distPointSeg(px, pz, poly[i], poly[(i + 1) % poly.length]));
  return best;
}

function orient(a: Pt, b: Pt, c: Pt): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

export function segsIntersect(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);
  return o1 * o2 < 0 && o3 * o4 < 0;
}

export function polyIsSimple(poly: Poly): boolean {
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(i - j) === 1 || (i === 0 && j === n - 1)) continue;
      if (segsIntersect(poly[i], poly[(i + 1) % n], poly[j], poly[(j + 1) % n])) return false;
    }
  }
  return true;
}

export function obbCorners(o: Obb, grow = 0): Pt[] {
  const c = Math.cos(o.rot);
  const s = Math.sin(o.rot);
  const hw = o.w / 2 + grow;
  const hd = o.d / 2 + grow;
  return ([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]] as const).map(
    ([lx, lz]) => [o.cx + lx * c - lz * s, o.cz + lx * s + lz * c] as Pt,
  );
}

function projectRange(pts: readonly Pt[], ax: number, az: number): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of pts) {
    const v = p[0] * ax + p[1] * az;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}

export function polysOverlap(a: Poly, b: Poly): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      const ax = -(q[1] - p[1]);
      const az = q[0] - p[0];
      const [a0, a1] = projectRange(a, ax, az);
      const [b0, b1] = projectRange(b, ax, az);
      if (a1 <= b0 || b1 <= a0) return false;
    }
  }
  return true;
}

export function obbOverlap(a: Obb, b: Obb, margin = 0): boolean {
  return polysOverlap(obbCorners(a, margin / 2), obbCorners(b, margin / 2));
}

export function obbInsidePoly(o: Obb, poly: Poly, grow = 0): boolean {
  return obbCorners(o, grow).every(([x, z]) => pointInPoly(x, z, poly));
}

export function obbTouchesPoly(o: Obb, poly: Poly, grow = 0): boolean {
  const c = obbCorners(o, grow);
  if (c.some(([x, z]) => pointInPoly(x, z, poly))) return true;
  if (poly.some(([x, z]) => pointInPoly(x, z, c))) return true;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < poly.length; j++) {
      if (segsIntersect(c[i], c[(i + 1) % 4], poly[j], poly[(j + 1) % poly.length])) return true;
    }
  }
  return false;
}

export function obbDistToPolyline(o: Obb, line: Poly): number {
  const c = obbCorners(o);
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    for (let k = 0; k < 4; k++) {
      if (segsIntersect(c[k], c[(k + 1) % 4], line[i], line[i + 1])) return 0;
    }
  }
  if (pointInPoly(line[0][0], line[0][1], c)) return 0;
  for (const [x, z] of c) best = Math.min(best, distPointPolyline(x, z, line));
  for (const p of line) best = Math.min(best, distPointPolyEdge(p[0], p[1], c));
  return best;
}

export function polylineLength(line: Poly): number {
  let sum = 0;
  for (let i = 0; i < line.length - 1; i++) sum += Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
  return sum;
}

export function polyArea(poly: Poly): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
}

export function polyBounds(poly: Poly): { minX: number; maxX: number; minZ: number; maxZ: number } {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of poly) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minZ, maxZ };
}

export function obbFromPlace(x: number, z: number, w: number, d: number): Obb {
  return { cx: x, cz: z, w, d, rot: 0 };
}

export function polygonArea(poly: readonly Pt[]): number {
  let total = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, z0] = poly[i];
    const [x1, z1] = poly[(i + 1) % poly.length];
    total += x0 * z1 - x1 * z0;
  }
  return Math.abs(total) / 2;
}
