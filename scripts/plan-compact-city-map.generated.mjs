// scripts/plan-compact-city-map.ts
import fs from "node:fs";

// src/freecity/geom.ts
function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function distPointSeg(px, pz, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz;
  let t = len2 === 0 ? 0 : ((px - a[0]) * dx + (pz - a[1]) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz));
}
function distPointPolyline(px, pz, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) best = Math.min(best, distPointSeg(px, pz, line[i], line[i + 1]));
  return best;
}
function distPointPolyEdge(px, pz, poly) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) best = Math.min(best, distPointSeg(px, pz, poly[i], poly[(i + 1) % poly.length]));
  return best;
}
function orient(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
function segsIntersect(a, b, c, d) {
  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);
  return o1 * o2 < 0 && o3 * o4 < 0;
}
function obbCorners(o, grow = 0) {
  const c = Math.cos(o.rot);
  const s = Math.sin(o.rot);
  const hw = o.w / 2 + grow;
  const hd = o.d / 2 + grow;
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(
    ([lx, lz]) => [o.cx + lx * c - lz * s, o.cz + lx * s + lz * c]
  );
}
function projectRange(pts, ax, az) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of pts) {
    const v = p[0] * ax + p[1] * az;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}
function polysOverlap(a, b) {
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
function obbOverlap(a, b, margin = 0) {
  return polysOverlap(obbCorners(a, margin / 2), obbCorners(b, margin / 2));
}
function obbDistToPolyline(o, line) {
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

// scripts/plan-compact-city-map.ts
var folder = "docs/freecity/compact-masterplan";
fs.mkdirSync(folder, { recursive: true });
var r = JSON.parse(fs.readFileSync("docs/freecity/regional-masterplan/regional-world-plan.json", "utf8"));
var specs = [...r.freecity.parcels.map((p) => ({ ...p, kind: p.subType, city: "freecity", h: p.height })), ...r.harbor.places, ...r.hillcrest.places];
var land = [[-1650, -680], [-1400, -1e3], [-1050, -1190], [-710, -1210], [-390, -1090], [-120, -1230], [280, -1160], [640, -990], [970, -1040], [1310, -860], [1580, -650], [1720, -300], [1670, 100], [1550, 450], [1310, 730], [930, 880], [600, 1020], [250, 900], [-50, 1070], [-450, 930], [-810, 820], [-1130, 780], [-1440, 590], [-1660, 310], [-1780, -80]];
var river = [[-1080, -1180], [-900, -920], [-710, -690], [-500, -580], [-240, -450], [-30, -210], [220, -145], [490, -80], [760, 90], [930, 350], [1280, 700]];
var airport = { cx: -1460, cz: 340, w: 390, d: 760, rot: 0.18 };
var race = { cx: 1490, cz: 505, w: 140, d: 280, rot: -0.25 };
var roads = [];
var xs = [-1540, -1370, -1190, -1020, -850, -685, -520, -350, -185, -20, 145, 310, 480, 655, 825, 1e3, 1170, 1340, 1510];
var zs = [-1040, -870, -695, -520, -350, -175, 0, 170, 340, 515, 685, 850];
var warp = (x, z) => [x + 55 * Math.sin(z / 255 + x / 495) + 17 * Math.sin(z / 110), z + 41 * Math.sin(x / 250 + z / 490) + 17 * Math.cos(x / 110)];
var rail = { id: "T2-intercity", kind: "rail", width: 14, pts: [[-1160, -40], [-1140, -210], [-1060, -390], [-865, -585], [-625, -720], [-365, -745], [-140, -790], [130, -775], [410, -660], [665, -475], [840, -250], [1035, -80], [1150, 110]] };
function addRoad(a, b, kind, id) {
  const pts = Array.from({ length: 13 }, (_, i) => warp(a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12));
  if (!pts.every((p) => pointInPoly(p[0], p[1], land))) return;
  const reserved = (p, b2, margin) => {
    const dx = p[0] - b2.cx, dz = p[1] - b2.cz, ca = Math.cos(b2.rot), sa = Math.sin(b2.rot);
    return Math.abs(dx * ca + dz * sa) < b2.w / 2 + margin && Math.abs(-dx * sa + dz * ca) < b2.d / 2 + margin;
  };
  if (pts.some((p) => reserved(p, airport, 14) || reserved(p, race, 10))) return;
  if (kind === "local" && pts.some((p) => distPointPolyline(p[0], p[1], river) < 27)) return;
  roads.push({ id, kind, width: kind === "arterial" ? 18 : kind === "collector" ? 13 : 8.5, pts });
}
for (let i = 0; i < xs.length; i++) for (let j = 0; j < zs.length; j++) {
  if (i < xs.length - 1) addRoad([xs[i], zs[j]], [xs[i + 1], zs[j]], j === 3 || j === 6 || j === 9 ? "arterial" : j === 1 || j === 5 || j === 8 ? "collector" : "local", "E-" + i + "-" + j);
  if (j < zs.length - 1) addRoad([xs[i], zs[j]], [xs[i], zs[j + 1]], i === 4 || i === 9 || i === 14 ? "arterial" : i === 2 || i === 7 || i === 12 || i === 16 ? "collector" : "local", "N-" + i + "-" + j);
}
for (const [a, b, i] of [[[xs[4], zs[5]], [xs[5], zs[6]], 0], [[xs[8], zs[5]], [xs[10], zs[3]], 1], [[xs[10], zs[7]], [xs[12], zs[8]], 2], [[xs[11], zs[2]], [xs[13], zs[3]], 3], [[xs[2], zs[3]], [xs[4], zs[4]], 4]]) addRoad(a, b, "collector", "D-" + i);
var coast = [...land, land[0]].map(([x, z]) => [x * 0.925, z * 0.925]);
if (coast.every((p) => pointInPoly(p[0], p[1], land))) roads.push({ id: "coastal-scenic-drive", kind: "collector", width: 13, pts: coast });
var len = (p) => p.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - p[i][0], b[1] - p[i][1]), 0);
function sample(pts, s) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= l || i === pts.length - 1) {
      const t = Math.min(1, s / (l || 1));
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    }
    s -= l;
  }
  return { x: 0, z: 0, angle: 0 };
}
var slots = [];
for (const q of roads) for (let s = 14; s < len(q.pts) - 14; s += 19) {
  const p = sample(q.pts, s);
  for (const side of [-1, 1]) slots.push({ ...p, side, road: q });
}
var cityCenters = { freecity: [-650, 245], harbor: [835, 235], hillcrest: [-150, -680] };
var freeDist = { downtown: [-560, 165], technology: [-190, 190], residential: [-940, 115], entertainment: [-535, 600], waterfront: [-120, 735], university: [-130, 430], industrial: [-470, -160], suburbs: [-1e3, -290] };
var hcDist = { docklands: [1110, -180], civic: [745, -40], trade: [610, 170], marina: [1e3, 600], eastgate: [1360, 230], market: [415, 410], innovation: [700, 405], industry: [1140, 400] };
var hillDist = { ridge: [-590, -840], oldtown: [-160, -595], valley: [-540, -550], campus: [350, -680], lakeside: [220, -350], gateway: [-50, -970] };
var railStationTargets = { "fac-meridian-rail-junction": [-1140, -40], "hillcrest-oldtown-regional-railway-station": [-140, -790], "harbor-civic-regional-railway-station": [1150, 110] };
var mainIds = new Set(r.freecity.parcels.filter((p) => ["personal-hq", "youtube-studio", "ai-research-center", "project-lab", "tech-campus", "gaming-center", "grand-cinema", "social-hub", "soundstage", "open-university", "harbor-commerce"].includes(p.id)).map((p) => p.id));
var reservedIds = /* @__PURE__ */ new Set(["fac-freecity-intl-airport", "fac-freecity-drift-circuit"]);
var sites = [];
for (const [id, b] of [["fac-freecity-intl-airport", airport], ["fac-freecity-drift-circuit", race]]) {
  const p = specs.find((a) => a.id === id);
  sites.push({ ...b, id: p.id, name: p.name, kind: p.kind, city: p.city, district: p.district, h: p.h, road: "reserved site" });
}
var rank = (p) => railStationTargets[p.id] ? 3 : mainIds.has(p.id) ? 2 : 0;
var rest = specs.filter((p) => !reservedIds.has(p.id)).sort((a, b) => rank(b) - rank(a) || b.w * b.d - a.w * a.d);
var unplaced = [];
for (const p of rest) {
  const target = railStationTargets[p.id] ?? (p.city === "freecity" ? freeDist[p.district] : p.city === "harbor" ? hcDist[p.district] : hillDist[p.district]) ?? cityCenters[p.city];
  const isRailStation = Boolean(railStationTargets[p.id]);
  const opts = slots.map((s) => {
    const off = s.road.width / 2 + 5 + p.d / 2;
    const b = { cx: s.x - Math.sin(s.angle) * s.side * off, cz: s.z + Math.cos(s.angle) * s.side * off, w: p.w, d: p.d, rot: s.angle };
    return { s, b, score: Math.hypot(b.cx - target[0], b.cz - target[1]) + (isRailStation ? 2.2 * distPointPolyline(b.cx, b.cz, rail.pts) : 0) + (mainIds.has(p.id) && s.road.kind === "local" ? 70 : 0) };
  }).sort((a, b) => a.score - b.score);
  let placed = false;
  for (const { s, b } of opts) {
    if (obbCorners(b, 1.5).some(([x, z]) => !pointInPoly(x, z, land) || distPointPolyline(x, z, river) < 25)) continue;
    if (obbOverlap(b, airport, 4) || obbOverlap(b, race, 4) || sites.some((q) => obbOverlap(b, q, 2.8))) continue;
    if (obbDistToPolyline(b, rail.pts) < rail.width / 2 + 4) continue;
    if (isRailStation && (distPointPolyline(b.cx, b.cz, rail.pts) > 95 || Math.hypot(b.cx - target[0], b.cz - target[1]) > 155)) continue;
    if (roads.some((q) => distPointPolyline(b.cx, b.cz, q.pts) < Math.hypot(b.w, b.d) / 2 + q.width / 2 + 2 && obbDistToPolyline(b, q.pts) < q.width / 2 + 2)) continue;
    sites.push({ ...b, id: p.id, name: p.name, kind: p.kind, city: p.city, district: p.district, h: p.h, road: s.road.id });
    placed = true;
    break;
  }
  if (!placed) unplaced.push(p.id);
}
var byId = new Map(sites.map((p) => [p.id, p]));
function platform(p) {
  let best = rail.pts[0], d = Infinity;
  for (let i = 1; i < rail.pts.length; i++) {
    const a = rail.pts[i - 1], b = rail.pts[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p.cx - a[0]) * dx + (p.cz - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const q = [a[0] + dx * t, a[1] + dz * t];
    if (Math.hypot(p.cx - q[0], p.cz - q[1]) < d) {
      best = q;
      d = Math.hypot(p.cx - q[0], p.cz - q[1]);
    }
  }
  return best;
}
var intercityStops = Object.keys(railStationTargets).map((id) => {
  const p = byId.get(id);
  if (!p) throw Error("Intercity station not placed " + id);
  const q = platform(p);
  return { id, name: p.name, city: p.city, platform: q, entrance: [p.cx, p.cz], accessM: Math.hypot(q[0] - p.cx, q[1] - p.cz) };
});
var groups = [
  { id: "metro-neon-arts", name: "Neon Arts Station", ids: ["gaming-center", "soundstage", "grand-cinema", "youtube-studio", "social-hub"] },
  { id: "metro-tech", name: "Technology Quarter Station", ids: ["tech-campus", "ai-research-center", "project-lab"] },
  { id: "metro-university", name: "Open University Station", ids: ["open-university"] },
  { id: "metro-dream-house", name: "Dream House Plaza Station", ids: ["personal-hq"] },
  { id: "metro-commerce", name: "Commerce District Station", ids: ["harbor-commerce"] },
  ...Object.keys(railStationTargets).map((id) => ({ id: "metro-" + id, name: byId.get(id).city === "freecity" ? "FreeCity Central Interchange" : byId.get(id).city === "hillcrest" ? "Hillcrest Central Interchange" : "Harbor Central Interchange", ids: [id] }))
];
var metroSites = groups.map((g) => {
  const members = g.ids.map((id) => byId.get(id)).filter(Boolean);
  return { id: g.id, name: g.name, city: members[0].city, cx: members.reduce((s, p) => s + p.cx, 0) / members.length, cz: members.reduce((s, p) => s + p.cz, 0) / members.length, serves: g.ids };
});
var metroOrder = [metroSites.reduce((a, b) => a.cx < b.cx ? a : b)];
var left = metroSites.filter((p) => p !== metroOrder[0]);
while (left.length) {
  let current = metroOrder.at(-1);
  left.sort((a, b) => Math.hypot(a.cx - current.cx, a.cz - current.cz) - Math.hypot(b.cx - current.cx, b.cz - current.cz));
  metroOrder.push(left.shift());
}
var dd = (a, b) => Math.hypot(a.cx - b.cx, a.cz - b.cz);
for (let a = 1; a < metroOrder.length - 2; a++) for (let b = a + 1; b < metroOrder.length - 1; b++) {
  if (dd(metroOrder[a - 1], metroOrder[b]) + dd(metroOrder[a], metroOrder[b + 1]) + 1 < dd(metroOrder[a - 1], metroOrder[a]) + dd(metroOrder[b], metroOrder[b + 1])) metroOrder.splice(a, b - a + 1, ...metroOrder.slice(a, b + 1).reverse());
}
var metroPts = [];
var metroStops = metroOrder.map((p) => ({ id: p.id, name: p.name, city: p.city, platform: [p.cx, p.cz], serves: p.serves, maxWalkM: Math.max(...p.serves.map((id) => Math.hypot(byId.get(id).cx - p.cx, byId.get(id).cz - p.cz))), access: "Underground station with plaza entrance and pedestrian connections" }));
for (let i = 0; i < metroOrder.length - 1; i++) {
  const a = metroOrder[i], b = metroOrder[i + 1], dx = b.cx - a.cx, dz = b.cz - a.cz, l = Math.hypot(dx, dz) || 1;
  for (let j = 0; j <= 14; j++) {
    const t = j / 14, off = Math.sin(Math.PI * t) * Math.min(30, l * 0.12);
    metroPts.push([a.cx + dx * t - dz / l * off, a.cz + dz * t + dx / l * off]);
  }
}
var infill = [];
for (let i = 0; i < slots.length; i += 2) {
  if (infill.length >= 1400) break;
  const s = slots[i], w = 12 + i % 5 * 2, d = 13 + i % 6 * 2.2, off = s.road.width / 2 + 4 + d / 2, b = { cx: s.x - Math.sin(s.angle) * s.side * off, cz: s.z + Math.cos(s.angle) * s.side * off, w, d, rot: s.angle };
  if (obbCorners(b, 1).some(([x, z]) => !pointInPoly(x, z, land) || distPointPolyline(x, z, river) < 27) || obbOverlap(b, airport, 5) || obbOverlap(b, race, 5)) continue;
  if (sites.some((p) => obbOverlap(b, p, 2)) || infill.some((p) => obbOverlap(b, p, 1.4))) continue;
  if (obbDistToPolyline(b, rail.pts) < rail.width / 2 + 3 || roads.some((q) => distPointPolyline(b.cx, b.cz, q.pts) < Math.hypot(w, d) / 2 + q.width / 2 + 1 && obbDistToPolyline(b, q.pts) < q.width / 2 + 1.5)) continue;
  infill.push(b);
}
var overlaps = [];
for (let i = 0; i < sites.length; i++) for (let j = i + 1; j < sites.length; j++) if (obbOverlap(sites[i], sites[j])) overlaps.push([sites[i].id, sites[j].id]);
var map = { status: "Compact finite three-city masterplan; proposal, not live deployment", bounds: { minX: -2e3, maxX: 1950, minZ: -1350, maxZ: 1220 }, land, river, roads, rail, sites, infill, intercityStops, metro: { id: "T1-local-metro", depthM: 15, pts: metroPts, stops: metroStops, service: "single train terminal to terminal, reverses at each end" }, intercity: { id: rail.id, service: "single train FreeCity\u2013Hillcrest\u2013Harbor, reverses at termini" }, counts: { freecity: sites.filter((p) => p.city === "freecity").length, harbor: sites.filter((p) => p.city === "harbor").length, hillcrest: sites.filter((p) => p.city === "hillcrest").length }, unplaced, overlaps };
fs.writeFileSync(folder + "/compact-world-plan.json", JSON.stringify(map, null, 2));
console.log({ counts: map.counts, unique: new Set(sites.map((p) => p.id)).size, unplaced, overlaps: overlaps.length, roads: roads.length, infill: infill.length, metroStops: metroStops.length, intercityStops, metroKm: len(metroPts) / 1e3, intercityKm: len(rail.pts) / 1e3 });
if (sites.length !== 650 || overlaps.length || unplaced.length) process.exitCode = 1;
