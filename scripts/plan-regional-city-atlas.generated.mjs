// scripts/plan-regional-city-atlas.ts
import fs from "node:fs";

// src/freecity/geom.ts
function pointInPoly(x, z, poly2) {
  let inside = false;
  for (let i = 0, j = poly2.length - 1; i < poly2.length; j = i++) {
    const [xi, zi] = poly2[i];
    const [xj, zj] = poly2[j];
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
function distPointPolyEdge(px, pz, poly2) {
  let best = Infinity;
  for (let i = 0; i < poly2.length; i++) best = Math.min(best, distPointSeg(px, pz, poly2[i], poly2[(i + 1) % poly2.length]));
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
  for (const poly2 of [a, b]) {
    for (let i = 0; i < poly2.length; i++) {
      const p = poly2[i];
      const q = poly2[(i + 1) % poly2.length];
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

// scripts/plan-regional-city-atlas.ts
var out = "docs/freecity/regional-masterplan";
fs.mkdirSync(out, { recursive: true });
var free = JSON.parse(fs.readFileSync("docs/freecity/proposed-real-city-masterplan.json", "utf8"));
var D = (key, name, center, color, items) => ({ key, name, center, color, types: items.split("|").map((x) => x.trim()) });
var harbor = [
  D("docklands", "Port & Docklands", [-420, -420], "#8b9da2", "Container terminal|Customs house|Cargo inspection hall|Marine logistics command|Cold chain warehouse|Freight depot|Ship repair workshop|Dry dock|Port equipment workshop|Fish auction market|Ferry terminal|Water taxi pier|Harbor master office|Seafarers centre|Marine rescue station|Port clinic|Bulk cargo terminal|Container repair yard|Truck service plaza|Freight railway terminal|Docklands metro station|Maritime training school|Trade documentation centre|Harbor power plant|Public promenade"),
  D("civic", "Civic Centre", [55, -150], "#b0a890", "City hall|District court|Police station|Fire station|General hospital|Public library|Community hall|Post office|Central banking hall|Civil service office|City museum|Public square|Civic metro interchange|Regional railway station|Central bus terminal|Urgent care centre|Public park|Civic records office|Legal aid centre|Employment bureau|Emergency coordination centre|Water utility office|Public auditorium|Civic grocery|Clock tower"),
  D("trade", "Trade & Finance", [615, -285], "#9aa4aa", "Financial exchange|Maritime insurer|Tech office|Trade centre|Commercial bank|Business incubator|Corporate plaza|Conference centre|Business hotel|Serviced apartments|Retail arcade|Coworking centre|Accounting office|Shipping brokerage|Design studio|Engineering consultancy|Startup lab|Investment office|Data analytics centre|Public parking garage|Food court|Transit office|Trade district metro station|Office supply store|Rooftop restaurant"),
  D("marina", "Marina & Waterfront", [565, 365], "#b9b79c", "Marina yacht club|Seaside hotel|Boardwalk plaza|Seafood restaurant|Art gallery|Aquarium|Waterfront theatre|Public beach|Beach safety centre|Waterfront metro station|Ferry landing|Sailing school|Coastal visitor centre|Lighthouse museum|Maritime history museum|Fresh fish restaurant|Coastal cafe|Public swimming pool|Marina fitness club|Waterfront apartment tower|Marine market|Bicycle rental|Oceanview restaurant|Beachside resort|Sunset garden"),
  D("eastgate", "Eastgate Residential", [1030, 95], "#c2a78c", "Apartment courtyard|Family housing|Neighborhood clinic|Community garden|Eastgate metro station|Community school|Daycare|Supermarket|Pharmacy|Bakery|Barber shop|Laundry|Sports club|Pet clinic|Book shop|Residential community centre|Local bank|Bus terminal|Childrens playground|Hardware store|Dental clinic|Coffee house|Yoga studio|Home furnishing store|Retirement residence"),
  D("market", "Old Harbor Market", [-720, 190], "#c2a283", "Covered produce market|Spice bazaar|Street food court|Artisan bakery|Textile store|Ceramics workshop|Tea house|Coffee roastery|Butcher shop|Florist|Repair workshop|Traditional restaurant|Fishmonger|Community grocery|Organic market|Craft school|Public courtyard|Night market|Old Harbor metro station|Music store|Local cinema|Tailoring studio|Heritage house museum|Book cafe|Toy shop"),
  D("innovation", "Marine University", [105, -625], "#b0aa76", "Marine engineering faculty|Ocean research institute|University library|Student residence|University sports hall|Lecture theatre|Technical workshop|Hydrology laboratory|Robotics laboratory|Campus clinic|Student cafe|Campus bookstore|Aquaculture research|Ocean observation lab|Environmental studies centre|Campus metro station|Innovation incubator|Research data centre|Conference auditorium|Academic quad|Student services centre|Community college|Marine simulation centre|University swimming pool|Campus garden"),
  D("industry", "South Works", [-230, 570], "#a3aa9e", "Renewable energy centre|Water treatment plant|Recycling plant|Light industrial factory|Maintenance depot|Industrial training college|Battery storage facility|Solar farm|Utility control centre|Electrical workshop|Packaging factory|Furniture factory|Machine tool shop|Food processing plant|Delivery warehouse|Materials testing lab|Building supplies yard|Fleet service garage|EV charging plaza|Workers canteen|Industrial fire station|Occupational health clinic|Industrial bus hub|Service metro station|Logistics dispatch office")
];
var hill = [
  D("ridge", "Summit Ridge", [-550, -390], "#a6b18d", "Summit viewpoint|Mountain resort|Trailhead visitor centre|Hilltop cafe|Observatory|Mountain rescue station|Funicular summit station|Botanical garden|Forest lodge|Camping ground|Nature education centre|Mountain museum|Scenic picnic area|Wildlife interpretation centre|Adventure sports centre|Mountain cycling rental|Hiking supply store|Ridge restaurant|Eco resort|Ranger office|Mountain chapel|Photography viewpoint|Public rest area|Ridge base metro station|Art residency"),
  D("oldtown", "Old Town & Valley", [110, 25], "#bba48b", "Town hall|Historic market hall|Public library|Local cinema|Town theatre|Bakery|Town square|Antique store|Book cafe|Family restaurant|Farmers market|Old Town metro station|Regional railway station|Post office|Public bank|Pharmacy|Police station|Fire station|Public clinic|Craft workshop|Florist|Local grocery|Community hall|Heritage museum|Tourist information centre"),
  D("valley", "Valley Residential", [-650, 355], "#bba98b", "Terraced apartment community|Family housing estate|Neighborhood school|Daycare|Community garden|Valley metro station|Grocery store|Dental clinic|Fitness centre|Pet care clinic|Local cafe|Bus depot|Sports playground|Library branch|Swimming pool|Hardware shop|Community healthcare|Retirement home|Laundry|Bicycle workshop|Local bank|Youth centre|Pharmacy|Family restaurant|Residential park"),
  D("campus", "Hillcrest Campus", [585, -115], "#b8b17e", "University main building|Engineering school|Climate research institute|Campus library|Student dormitory|Academic quad|Sports stadium|University metro station|Community hospital|Medical college|Science laboratory|Geology museum|Lecture auditorium|Environmental observatory|Student centre|Cafeteria|Computer laboratory|Innovation hub|Music academy|Art school|School campus|Community training centre|University clinic|Botanical laboratory|University garden"),
  D("lakeside", "Lakeside & Tourism", [655, 445], "#abc1a5", "Lakeside park|Lake visitor centre|Boating club|Floating restaurant|Waterside hotel|Nature museum|Kayak rental|Ferry landing|Waterfront trailhead|Public garden|Lakeside cafe|Mountain crafts market|Eco learning centre|Wellness lodge|Public beach|Lakeside metro station|Tourism bus hub|Recreation pavilion|Birdwatching hide|Fishing lodge|Outdoor theatre|Farm stay|Lakeside bakery|Tourism clinic|Bike share terminal"),
  D("gateway", "North Gateway", [92, -465], "#a1a9a6", "Regional bus terminal|Hillcrest express logistics depot|North railway interchange|Gateway metro station|Funicular base station|Park and ride|Road service station|EV charging centre|Water treatment works|Renewable power site|Municipal maintenance depot|Mountain road control centre|Rescue coordination hub|Emergency supplies warehouse|Agricultural market|Food distribution centre|Public parking garage|Roadside hotel|Vehicle repair workshop|Postal distribution centre|Recycling collection centre|Utility administration|Transport training centre|Travel information office|Gateway public park")
];
for (const d of [...harbor, ...hill]) if (d.types.length !== 25) throw Error(d.name + " has " + d.types.length);
var slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
var size = (kind) => {
  const k = kind.toLowerCase();
  if (/container terminal|bulk cargo|solar farm|stadium|housing estate|general hospital|university main|trade centre|freight railway/.test(k)) return [54, 48, 18];
  if (/regional railway|railway interchange|railway terminal|interchange|bus terminal|hospital|museum|resort|park and ride|warehouse|factory|power plant|water treatment|ferry terminal|yard|university|college|conference|auditorium|hotel/.test(k)) return [40, 38, /hotel|tower/.test(k) ? 46 : 16];
  if (/park|garden|playground|beach|viewpoint|plaza|quad|square|camping|trailhead|picnic/.test(k)) return [42, 40, 7];
  if (/office|bank|school|lab|metro|clinic|community|centre|workshop|terminal|market|depot|apartment/.test(k)) return [27, 26, /office|apartment/.test(k) ? 30 : 9];
  return [18, 19, 7];
};
function createCity(id, name, center, land, water, districts, railPoints, stationTarget, metroNames) {
  const roads = [];
  const xs = [-1150, -910, -680, -430, -190, 65, 310, 575, 840, 1090], zs = [-700, -515, -300, -85, 130, 345, 570, 755];
  const warp = (x, z) => [x + 58 * Math.sin(z / 230 + x / 630) + 22 * Math.sin(z / 140), z + 45 * Math.sin(x / 280 + z / 590)];
  function edge(a, b, kind, name2) {
    const pts = Array.from({ length: 13 }, (_, i) => warp(a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12));
    if (!pts.every((p) => pointInPoly(p[0], p[1], land))) return;
    if (kind === "local" && pts.some((p) => distPointPolyline(p[0], p[1], water) < 36)) return;
    roads.push({ id: name2, kind, width: kind === "arterial" ? 20 : kind === "collector" ? 14 : 9, pts });
  }
  for (let i = 0; i < xs.length; i++) for (let j = 0; j < zs.length; j++) {
    if (i < xs.length - 1) edge([xs[i], zs[j]], [xs[i + 1], zs[j]], j === 2 || j === 4 ? "arterial" : j === 1 || j === 6 ? "collector" : "local", "ew-" + i + "-" + j);
    if (j < zs.length - 1) edge([xs[i], zs[j]], [xs[i], zs[j + 1]], i === 3 || i === 6 ? "arterial" : i === 1 || i === 8 ? "collector" : "local", "ns-" + i + "-" + j);
  }
  for (const [a, b, i] of [[[xs[1], zs[2]], [xs[3], zs[4]], 0], [[xs[5], zs[3]], [xs[7], zs[5]], 1], [[xs[6], zs[2]], [xs[8], zs[1]], 2]]) edge(a, b, "collector", "diagonal-" + i);
  const rail = { id: id + "-regional-rail", kind: "rail", width: 12, pts: railPoints, grade: "dedicated corridor; crossings grade-separated" };
  const length = (pts) => pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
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
  const slots = [];
  for (const r of roads) {
    for (let s = 22; s < length(r.pts) - 22; s += 26) {
      const p = sample(r.pts, s);
      for (const side of [-1, 1]) slots.push({ ...p, side, road: r });
    }
  }
  const places = [], unplaced2 = [];
  const priority = (k) => /regional railway station/i.test(k) ? 3 : /civic metro interchange|old town metro station/i.test(k) ? 2 : 0;
  const specs = districts.flatMap((d) => d.types.map((kind) => ({ d, kind, id: id + "-" + d.key + "-" + slug(kind), name: d.name + " " + kind, dim: size(kind) }))).sort((a, b) => priority(b.kind) - priority(a.kind) || b.dim[0] * b.dim[1] - a.dim[0] * a.dim[1]);
  for (const p of specs) {
    const [w, d, h] = p.dim, railStation = /regional railway station|freight railway terminal|north railway interchange/.test(p.kind.toLowerCase());
    const mainRail = places.find((x) => x.kind === "Regional railway station");
    const isTransfer = /civic metro interchange|old town metro station/i.test(p.kind);
    const target = railStation ? stationTarget : isTransfer && mainRail ? [mainRail.cx, mainRail.cz] : p.d.center;
    const options = slots.map((s) => {
      const offset = s.road.width / 2 + 5 + d / 2, b = { cx: s.x - Math.sin(s.angle) * s.side * offset, cz: s.z + Math.cos(s.angle) * s.side * offset, w, d, rot: s.angle };
      return { b, s, score: Math.hypot(b.cx - target[0], b.cz - target[1]) + (railStation ? distPointPolyline(b.cx, b.cz, rail.pts) * 1.8 : 0) };
    }).sort((a, b) => a.score - b.score);
    let placed = false;
    for (const { b, s } of options) {
      if (obbCorners(b, 2).some(([x, z]) => !pointInPoly(x, z, land) || distPointPolyline(x, z, water) < 36)) continue;
      if (places.some((q) => obbOverlap(b, q, 3))) continue;
      if (isTransfer && mainRail && Math.hypot(b.cx - mainRail.cx, b.cz - mainRail.cz) > 135) continue;
      if (obbDistToPolyline(b, rail.pts) < rail.width / 2 + 5) continue;
      if (roads.some((r) => distPointPolyline(b.cx, b.cz, r.pts) < Math.hypot(w, d) / 2 + r.width / 2 + 3 && obbDistToPolyline(b, r.pts) < r.width / 2 + 2)) continue;
      places.push({ ...b, id: p.id, name: p.name, kind: p.kind, city: id, district: p.d.key, road: s.road.id, h });
      placed = true;
      break;
    }
    if (!placed) unplaced2.push(p.id);
  }
  const infill = [];
  for (let sidx = 0; sidx < slots.length; sidx++) {
    if (infill.length >= (id === "harbor" ? 730 : 430)) break;
    if (sidx % 8 === 0) continue;
    const s = slots[sidx], w = 12 + sidx % 5 * 2, d = 14 + sidx % 7 * 1.2, off = s.road.width / 2 + 4.5 + d / 2;
    const b = { cx: s.x - Math.sin(s.angle) * s.side * off, cz: s.z + Math.cos(s.angle) * s.side * off, w, d, rot: s.angle };
    if (obbCorners(b, 1).some(([x, z]) => !pointInPoly(x, z, land) || distPointPolyline(x, z, water) < 36)) continue;
    if (places.some((p) => obbOverlap(b, p, 2.6)) || infill.some((p) => obbOverlap(b, p, 1.5))) continue;
    if (obbDistToPolyline(b, rail.pts) < rail.width / 2 + 4) continue;
    if (roads.some((r) => distPointPolyline(b.cx, b.cz, r.pts) < Math.hypot(w, d) / 2 + r.width / 2 + 2 && obbDistToPolyline(b, r.pts) < r.width / 2 + 1.5)) continue;
    infill.push(b);
  }
  const metro = metroNames.map((line, lineIdx) => {
    const nodes = line.pick.map((k) => places.find((p) => p.kind.toLowerCase() === k.toLowerCase())).filter((p) => !!p);
    if (nodes.length !== line.pick.length) throw Error("Missing metro station " + line.name);
    const pts = [];
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i], b = nodes[i + 1];
      for (let j = 0; j < 17; j++) {
        const t = j / 16, offset = 18 * Math.sin(t * Math.PI);
        const dx = b.cx - a.cx, dz = b.cz - a.cz, l = Math.hypot(dx, dz) || 1;
        pts.push([a.cx + dx * t - dz / l * offset, a.cz + dz * t + dx / l * offset]);
      }
    }
    return { name: line.name, color: line.color, stops: nodes.map((p) => p.id), pts, grade: "underground", depthM: lineIdx === 0 ? 14 : 20 };
  });
  const overlaps = [];
  for (let i = 0; i < places.length; i++) for (let j = i + 1; j < places.length; j++) if (obbOverlap(places[i], places[j])) overlaps.push([places[i].id, places[j].id]);
  return { id, name, center, land, water, roads, rail, places, districts, infill, metro, unplaced: unplaced2, overlaps };
}
var hc = createCity("harbor", "Harbor City", [3500, 1300], [[-1270, -500], [-1020, -800], [-570, -870], [-50, -785], [420, -850], [920, -740], [1210, -480], [1350, -70], [1240, 390], [1e3, 700], [450, 800], [-50, 720], [-440, 825], [-900, 650], [-1250, 300], [-1390, -140]], [[-1150, -740], [-825, -475], [-520, -300], [-150, -225], [170, -100], [450, -125], [810, 100], [1260, 365]], harbor, [[-1400, -480], [-1100, -460], [-670, -480], [-220, -510], [220, -495], [680, -450], [1270, -400]], [-160, -510], [{ name: "H1 Port Line", color: "#1976a9", pick: ["Docklands metro station", "Civic metro interchange", "Trade district metro station", "Waterfront metro station"] }, { name: "H2 Community Line", color: "#bb4f75", pick: ["Old Harbor metro station", "Civic metro interchange", "Campus metro station", "Eastgate metro station", "Service metro station"] }]);
var hillc = createCity("hillcrest", "Hillcrest", [-400, -2650], [[-1250, -460], [-1070, -720], [-650, -805], [-270, -725], [140, -820], [580, -750], [1030, -570], [1250, -210], [1180, 315], [940, 630], [560, 775], [80, 690], [-380, 790], [-850, 645], [-1170, 350], [-1320, -35]], [[-1210, 180], [-880, 100], [-580, -15], [-275, 70], [40, 260], [420, 310], [815, 460], [1170, 530]], hill, [[-1370, 520], [-1110, 475], [-720, 405], [-300, 340], [145, 385], [560, 415], [980, 510], [1320, 600]], [-200, 380], [{ name: "C1 Valley Metro", color: "#4f8070", pick: ["Valley metro station", "Old Town metro station", "University metro station", "Lakeside metro station"] }, { name: "C2 Gateway Line", color: "#915382", pick: ["Ridge base metro station", "Gateway metro station", "Old Town metro station"] }]);
var all = [...free.parcels, ...hc.places, ...hillc.places];
var ids = new Set(all.map((p) => p.id));
var unplaced = [...hc.unplaced, ...hillc.unplaced];
var registryOK = all.length === 650 && ids.size === 650 && unplaced.length === 0 && hc.overlaps.length === 0 && hillc.overlaps.length === 0;
console.log({ count: all.length, unique: ids.size, harbor: hc.places.length, hillcrest: hillc.places.length, unplaced, overlaps: hc.overlaps.length + hillc.overlaps.length, contextBuildings: free.infill.length + hc.infill.length + hillc.infill.length, registryOK });
var add = (p, c) => [p[0] + c[0], p[1] + c[1]];
var fc = [-3700, 1200];
function platformPoint(place, rail) {
  let closest = rail.pts[0], best = Infinity;
  for (let i = 1; i < rail.pts.length; i++) {
    const a = rail.pts[i - 1], b = rail.pts[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((place.cx - a[0]) * dx + (place.cz - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const p = [a[0] + dx * t, a[1] + dz * t], d = Math.hypot(place.cx - p[0], place.cz - p[1]);
    if (d < best) {
      best = d;
      closest = p;
    }
  }
  return closest;
}
function railHub(c) {
  const p = c.places.find((x) => x.kind === "Regional railway station"), metro = c.places.find((x) => /civic metro interchange|old town metro station/i.test(x.kind)), platform = platformPoint(p, c.rail);
  return { station: p.id, metro: metro.id, stationCenter: add([p.cx, p.cz], c.center), platform: add(platform, c.center), platformAccessM: Math.hypot(p.cx - platform[0], p.cz - platform[1]), metroTransferM: Math.hypot(p.cx - metro.cx, p.cz - metro.cz) };
}
var harborHub = railHub(hc);
var hillHub = railHub(hillc);
var fJ = free.parcels.find((p) => p.id === "fac-meridian-rail-junction");
var fY = free.parcels.find((p) => p.id === "fac-rail-platform-yard");
var fA = free.parcels.find((p) => p.id === "fac-freecity-intl-airport");
var fj = add([fJ.cx, fJ.cz], fc);
var fy = add([fY.cx, fY.cz], fc);
var fa = add([fA.cx, fA.cz], fc);
var junction = [-1200, 550];
var freePortal = [-2300, 120];
var harborPortal = add(hc.rail.pts[0], hc.center);
var hillPortal = add(hillc.rail.pts[0], hillc.center);
var globalRoutes = [
  { id: "r0-freecity-airport-express", kind: "regional rail", grade: "underground", depthM: 25, points: [fa, [-4850, 990], [-4050, 1050], [-3450, 950], fj, fy, freePortal] },
  { id: "r1-coastal-regional-rail", kind: "regional rail", grade: "dedicated right-of-way + bridges", points: [freePortal, [-1900, 210], junction, [-500, 560], [400, 510], [1360, 690], harborPortal, ...hc.rail.pts.slice(1).map((p) => add(p, hc.center))] },
  { id: "r2-highland-regional-rail", kind: "regional rail", grade: "surface / mountain tunnel", points: [junction, [-1130, -60], [-1060, -740], [-1240, -1200], [-1540, -1660], hillPortal, ...hillc.rail.pts.slice(1).map((p) => add(p, hillc.center))] },
  { id: "h1-coastal-motorway", kind: "highway", grade: "surface / bridges", points: [[-5600, 1130], [-4780, 400], [-4020, 95], [-3200, 130], [-2260, 340], [-1450, 440], [-450, 370], [500, 220], [1430, 310], [2430, 545], [3300, 480], [4400, 570], [5090, 990]] },
  { id: "h2-mountain-highway", kind: "highway", grade: "surface mountain pass and viaduct", points: [[-1450, 440], [-1100, -260], [-770, -720], [-700, -1230], [-1100, -1730], [-1550, -2110], [-900, -2560], [-200, -2865], [550, -2775], [900, -2340]] }
];
var freeMetro = free.metroLines.filter((line) => line.name.includes("Metro")).map((line, idx) => {
  const nodes = line.ids.map((id) => free.parcels.find((p) => p.id === id));
  const points = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i], b = nodes[i + 1], dx = b.cx - a.cx, dz = b.cz - a.cz, len = Math.hypot(dx, dz) || 1;
    for (let j = 0; j <= 20; j++) {
      const t = j / 20, off = Math.sin(t * Math.PI) * Math.min(70, len * 0.13);
      points.push([a.cx + dx * t - dz / len * off, a.cz + dz * t + dx / len * off]);
    }
  }
  return { name: line.name, color: line.color, stops: line.ids, points, grade: "underground", depthM: idx === 0 ? 14 : 20 };
});
var railValidation = { harborHub, hillHub, regionalStationLinks: [{ name: "FreeCity Meridian", point: fj }, { name: "FreeCity Union", point: fy }, { name: "FreeCity Airport", point: fa }, { name: "Harbor Regional", point: harborHub.platform }, { name: "Hillcrest Regional", point: hillHub.platform }], intercityRailConnected: globalRoutes[0].points.at(-1) === globalRoutes[1].points[0] && globalRoutes[1].points.includes(junction) && globalRoutes[2].points[0] === junction };
console.log("Interchange access", railValidation);
var result = { status: "proposed regional world, not runtime implementation", registryOK, counts: { freecity: free.parcels.length, harbor: hc.places.length, hillcrest: hillc.places.length, total: all.length }, freecityCenter: [-3700, 1200], freecity: free, harbor: hc, hillcrest: hillc, globalRoutes, freeMetro, railValidation, unplaced };
fs.writeFileSync(out + "/regional-world-plan.json", JSON.stringify(result, null, 2));
if (!registryOK) process.exitCode = 1;
var esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
var poly = (pts) => pts.map((p) => p.join(",")).join(" ");
function smoothClosed(pts) {
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].join(",");
  return "M" + m(pts[pts.length - 1], pts[0]) + pts.map((p, i) => " Q" + p.join(",") + " " + m(p, pts[(i + 1) % pts.length])).join("") + " Z";
}
function smoothOpen(pts) {
  let path = "M" + pts[0].join(",");
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1];
    path += " Q" + p.join(",") + " " + [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2].join(",");
  }
  return path + " L" + pts[pts.length - 1].join(",");
}
function topo(x, z, rx, rz, phase) {
  const pts = Array.from({ length: 48 }, (_, i) => {
    const a = i / 48 * 2 * Math.PI, r = 1 + 0.12 * Math.sin(a * 3 + phase) + 0.06 * Math.cos(a * 5 - 0.6);
    return [x + rx * Math.cos(a) * r, z + rz * Math.sin(a) * r];
  });
  return smoothClosed(pts);
}
function label(x, y, text, font = 28) {
  return `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial" font-size="${font}" font-weight="700" fill="#304f47" stroke="#f2eddd" paint-order="stroke" stroke-width="${font * 0.15}">${esc(text)}</text>`;
}
function mapCity(c, detail = false) {
  let svg = `<path d="${smoothClosed(c.land)}" fill="#dcded0" stroke="#f5e8ca" stroke-width="14" stroke-linejoin="round"/><path d="${smoothOpen(c.water)}" stroke="#96af8a" stroke-width="80" fill="none" stroke-linecap="round"/><path d="${smoothOpen(c.water)}" stroke="#8dbdc7" stroke-width="48" fill="none" stroke-linecap="round"/>`;
  for (const d of c.districts) svg += `<ellipse cx="${d.center[0]}" cy="${d.center[1]}" rx="260" ry="175" fill="${d.color}" opacity=".19"/>`;
  for (const r of c.roads) svg += `<polyline points="${poly(r.pts)}" fill="none" stroke="#aaa99f" stroke-width="${r.width + 4}" stroke-linejoin="round" stroke-linecap="round"/>`;
  for (const r of c.roads) svg += `<polyline points="${poly(r.pts)}" fill="none" stroke="${r.kind === "arterial" ? "#f3d398" : "#f5f1e7"}" stroke-width="${r.width}" stroke-linejoin="round" stroke-linecap="round"/>`;
  if (c.id === "hillcrest" && detail) {
    for (const [x, z, r] of [[-850, -650, 370], [400, -700, 420], [970, 110, 230]]) for (let n = 4; n > 0; n--) svg += `<path d="${topo(x, z, r * n / 4, r * n / 5, 1.1)}" stroke="#96ab84" stroke-width="2.5" fill="none" opacity=".6"/>`;
  }
  if (c.id === "harbor" && detail) {
    for (let i = 0; i < 4; i++) {
      const x = -1220 + i * 83, z = -490 - i * 25;
      svg += `<path d="M${x} ${z}q-35 -42 -70 -75" fill="none" stroke="#909f9e" stroke-width="20" stroke-linecap="square"/><rect x="${x - 73}" y="${z - 81}" width="63" height="18" fill="#737d78" transform="rotate(-25 ${x - 73} ${z - 81})"/>`;
    }
  }
  for (const [i, p] of c.infill.entries()) svg += `<g transform="translate(${p.cx.toFixed(1)} ${p.cz.toFixed(1)}) rotate(${p.rot * 180 / Math.PI})"><rect x="${-p.w / 2}" y="${-p.d / 2}" width="${p.w}" height="${p.d}" rx="1.2" stroke="#a4a99c" stroke-width=".6" fill="${["#c6c5b5", "#bcbba9", "#aeb8a9", "#c4b99f"][i % 4]}"/></g>`;
  for (const p of c.places) {
    const color = /park|garden|viewpoint|trail|camping|beach|playground/.test(p.kind.toLowerCase()) ? "#a7be96" : c.districts.find((d) => d.key === p.district)?.color ?? "#a7aaa0";
    svg += `<g transform="translate(${p.cx} ${p.cz}) rotate(${p.rot * 180 / Math.PI})"><rect x="${-p.w / 2}" y="${-p.d / 2}" width="${p.w}" height="${p.d}" rx="2" fill="${color}" stroke="#7c887f" stroke-width="1.3"/></g>`;
  }
  svg += `<polyline points="${poly(c.rail.pts)}" fill="none" stroke="#f4eddb" stroke-width="21" stroke-linejoin="round"/><polyline points="${poly(c.rail.pts)}" fill="none" stroke="#7f6348" stroke-width="11" stroke-linejoin="round"/><polyline points="${poly(c.rail.pts)}" fill="none" stroke="#f4e3c7" stroke-width="2" stroke-dasharray="8 12"/>`;
  for (const line of c.metro) {
    svg += `<polyline points="${poly(line.pts)}" fill="none" stroke="#fff9e8" stroke-width="12" stroke-linejoin="round"/><polyline points="${poly(line.pts)}" fill="none" stroke="${line.color}" stroke-width="6" stroke-dasharray="14 8" stroke-linejoin="round"/>`;
    for (const id of line.stops) {
      const p = c.places.find((p2) => p2.id === id);
      svg += `<circle cx="${p.cx}" cy="${p.cz}" r="9" stroke="${line.color}" stroke-width="4" fill="#fcf7e9"/>`;
      if (detail) svg += label(p.cx, p.cz - 14, p.kind.replace(" metro station", "").replace(" metro interchange", " Interchange"), 14);
    }
  }
  if (detail) {
    const hub = c.places.find((p) => p.kind === "Regional railway station"), m = c.places.find((p) => /civic metro interchange|old town metro station/i.test(p.kind)), pp = platformPoint(hub, c.rail);
    svg += `<path d="M${pp[0]},${pp[1]} L${hub.cx},${hub.cz} L${m.cx},${m.cz}" fill="none" stroke="#eaf3df" stroke-width="13"/><path d="M${pp[0]},${pp[1]} L${hub.cx},${hub.cz} L${m.cx},${m.cz}" stroke="#527b55" stroke-width="4" stroke-dasharray="4 5" fill="none"/><circle cx="${pp[0]}" cy="${pp[1]}" r="13" fill="#fbf6e8" stroke="#7f6348" stroke-width="5"/>`;
    svg += label(pp[0], pp[1] - 22, "REGIONAL RAIL PLATFORM", 17);
  }
  if (detail) for (const d of c.districts) svg += label(d.center[0], d.center[1] - 120, d.name.toUpperCase(), 22);
  return svg;
}
function mapFree() {
  let svg = `<polygon points="${poly(free.land)}" fill="#deded0" stroke="#f5e8ca" stroke-width="18"/><polyline points="${poly(free.river)}" fill="none" stroke="#95bfc3" stroke-width="65"/>`;
  for (const r of free.roads) svg += `<polyline points="${poly(r.pts)}" fill="none" stroke="${r.kind === "arterial" ? "#edcc8b" : "#faf2df"}" stroke-width="${r.width}" stroke-linecap="round"/>`;
  for (const p of free.infill) {
    svg += "<g transform='translate( ) rotate()'><rect x='' y='' width='' height='' fill='#bdbfaf'/></g>";
  }
  for (const p of free.parcels) {
    svg += `<g transform="translate(${p.cx} ${p.cz}) rotate(${p.rot * 180 / Math.PI})"><rect x="${-p.w / 2}" y="${-p.d / 2}" width="${p.w}" height="${p.d}" fill="#8f9e95" stroke="#75837a" stroke-width="1.3"/></g>`;
  }
  for (const l of freeMetro) {
    svg += `<polyline points="${poly(l.points)}" fill="none" stroke="#fef8e9" stroke-width="13"/><polyline points="${poly(l.points)}" fill="none" stroke="${l.color}" stroke-width="7" stroke-dasharray="15 9"/>`;
    for (const id of l.stops) {
      const p = free.parcels.find((q) => q.id === id);
      svg += `<circle cx="${p.cx}" cy="${p.cz}" r="10" fill="#fff8e8" stroke="${l.color}" stroke-width="4"/>`;
    }
  }
  return svg;
}
var header = (w, h, v) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${v}"><defs><pattern id="water" width="120" height="120" patternUnits="userSpaceOnUse"><path d="M0 45Q30 34 60 45T120 45" fill="none" stroke="#81b6c0" stroke-width="1.2" opacity=".3"/></pattern></defs>`;
var atlas = header(3e3, 2e3, "-6500 -4650 13000 8650") + '<rect x="-6500" y="-4650" width="13000" height="8650" fill="#9ac6cf"/><rect x="-6500" y="-4650" width="13000" height="8650" fill="url(#water)"/>';
var mainland = [[-5700, 1700], [-5950, -500], [-4850, -1900], [-3500, -3200], [-2050, -4150], [500, -4290], [2500, -3800], [4300, -3200], [5800, -1700], [6100, 400], [4850, 2200], [2900, 2360], [1800, 1600], [500, 1400], [-900, 1640], [-2200, 2450], [-4200, 2500]];
atlas += `<path d="${smoothClosed(mainland)}" fill="#c9d1b7" stroke="#dce0c9" stroke-width="70"/>`;
for (const [x, z, r] of [[-2400, -2700, 950], [400, -3700, 1250], [1700, -2450, 850], [-4200, -1100, 750], [3500, -1500, 1100]]) {
  for (let n = 5; n > 0; n--) atlas += `<path d="${topo(x, z, r * n / 5, r * n / 6, x * 2e-3)}" fill="none" stroke="#98ae86" stroke-width="8" opacity=".67"/>`;
}
atlas += `<g transform="translate(-3700 1200)">${mapFree()}</g><g transform="translate(${hc.center.join(" ")})">${mapCity(hc)}</g><g transform="translate(${hillc.center.join(" ")})">${mapCity(hillc)}</g>`;
for (const r of globalRoutes) {
  atlas += `<polyline points="${poly(r.points)}" stroke="#e9e5cd" stroke-width="${r.kind === "highway" ? 72 : 43}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${poly(r.points)}" stroke="${r.kind === "highway" ? "#c39857" : "#684e3b"}" stroke-width="${r.kind === "highway" ? 48 : 22}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${r.kind === "highway" ? "0" : "43 10"}"/>`;
}
for (const st of railValidation.regionalStationLinks) {
  atlas += `<circle cx="${st.point[0]}" cy="${st.point[1]}" r="35" stroke="#684e3b" stroke-width="12" fill="#fff9e7"/>`;
}
atlas += label(-2370, -2760, "PINEBACK RANGE", 70) + label(1680, -2440, "HIGH FOREST", 65) + label(3500, -1300, "HARBOR RIDGE", 64) + label(-4200, -1e3, "WEST HIGHLANDS", 64);
atlas += '<g transform="translate(6100,-2950)" fill="#294c44" font-family="Arial"><text x="0" y="-120" text-anchor="middle" font-size="120" font-weight="800">N</text><path d="M0 -70L-80 130L0 90L80 130Z"/></g>';
atlas += label(-3700, 2850, "FREECITY \xB7 300", 145) + label(3500, 2520, "HARBOR CITY \xB7 200", 145) + label(-400, -3580, "HILLCREST \xB7 150", 145);
atlas += `<g font-family="Arial" fill="#294c44"><rect x="-6300" y="-4470" width="4350" height="640" rx="55" fill="#f6f4e9" opacity=".97" stroke="#809c91" stroke-width="6"/><text x="-6150" y="-4240" font-size="225" font-weight="800" letter-spacing="12">FREECITY REGION</text><text x="-6140" y="-4055" font-size="96" font-weight="700" letter-spacing="6">OPEN-WORLD TRANSPORT MASTERPLAN</text><text x="-6140" y="-3910" font-size="95">${all.length} named locations \xB7 3 connected cities \xB7 2 intercity rail corridors \xB7 6 underground metro lines</text>
<rect x="3350" y="-4450" width="2900" height="890" rx="45" fill="#f6f4e9" opacity=".96"/><text x="3500" y="-4240" font-size="105" font-weight="800">REGIONAL CONNECTIONS</text><path d="M3500 -4110H3900" stroke="#c39857" stroke-width="50"/><text x="4050" y="-4075" font-size="95">Motorway \xB7 bridges &amp; viaducts</text><path d="M3500 -3925H3900" stroke="#684e3b" stroke-width="24" stroke-dasharray="43 10"/><text x="4050" y="-3890" font-size="95">Regional railway / tunneled airport approach</text><path d="M3500 -3740H3900" stroke="#1976a9" stroke-width="25" stroke-dasharray="40 25"/><text x="4050" y="-3700" font-size="95">Underground urban metro</text><text x="-6050" y="3700" font-size="95" font-weight="700">0                    1 km</text><path d="M-6050 3810h1000" stroke="#294c44" stroke-width="20"/><text x="-6050" y="3940" font-size="78">Design proposal \xB7 no new city geometry or physical railway is yet deployed.</text><text x="1950" y="3520" font-size="100" letter-spacing="25" font-style="italic" fill="#5b8e99">OCEAN &amp; ESTUARY</text></g></svg>`;
fs.writeFileSync(out + "/FreeCity_Regional_Atlas.svg", atlas);
for (const c of [hc, hillc]) {
  let a = header(2600, 1900, "-1550 -1050 3100 2260") + '<rect x="-1550" y="-1050" width="3100" height="2260" fill="#a3cad0"/>' + mapCity(c, true);
  a += `<g font-family="Arial" fill="#294c44"><rect x="-1500" y="-1000" width="1340" height="210" rx="18" fill="#f6f4e9"/><text x="-1450" y="-925" font-size="55" font-weight="800">${c.name.toUpperCase()}</text><text x="-1450" y="-872" font-size="24" letter-spacing="2" font-weight="700">${c.places.length} PROPOSED NAMED LOCATIONS \xB7 DISTRICT PLAN</text><text x="-1450" y="-825" font-size="21">Dedicated rail corridor \xB7 50m interchange walking links \xB7 metro lines vertically separated.</text></g>`;
  a += `<g font-family="Arial" fill="#294c44"><rect x="-1500" y="885" width="3000" height="270" rx="18" fill="#f6f4e9"/><text x="-1450" y="938" font-size="27" font-weight="800">CITY TRANSPORT</text><path d="M-1450 995h100" stroke="#7f6348" stroke-width="10"/><text x="-1320" y="1002" font-size="22">Regional rail \u2014 reserved corridor, grade-separated crossings</text>`;
  for (const [i, l] of c.metro.entries()) {
    a += `<path d="M-1450 ${1040 + i * 43}h100" stroke="${l.color}" stroke-width="7" stroke-dasharray="14 8"/><text x="-1320" y="${1047 + i * 43}" font-size="22">${l.name} \xB7 ${l.stops.length} stations \xB7 underground</text>`;
  }
  a += "</g></svg>";
  fs.writeFileSync(out + "/" + c.id + "_city_plan.svg", a);
}
