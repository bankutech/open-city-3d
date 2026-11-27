import {
  BAYVIEW_ISLAND_CENTER,
  BAYVIEW_ISLAND_RADIUS,
  BEACH_START_Z,
  BLOCK_COORDS,
  HIGHWAY_Z,
  OFFSHORE_ISLETS,
  ROAD_COORDS,
  ROAD_WIDTH,
  SIDEWALK_OUTER,
  WATER_START_Z,
  sampleSmoothCoastline,
} from '../config/cityLayout';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { getCityBlueprint } from '../world/cityData';

export const MAP_WORLD_MIN_X = -790;
export const MAP_WORLD_MAX_X = 790;
export const MAP_WORLD_MIN_Z = -640;
export const MAP_WORLD_MAX_Z = 940;
export const MAP_WORLD_SPAN = MAP_WORLD_MAX_X - MAP_WORLD_MIN_X; // Exact 1580 x 1580 m square
export const MAP_CANVAS_SIZE = 1536;

export function worldToMapPx(wx: number, wz: number): [number, number] {
  const x = ((wx - MAP_WORLD_MIN_X) / MAP_WORLD_SPAN) * MAP_CANVAS_SIZE;
  const y = ((wz - MAP_WORLD_MIN_Z) / MAP_WORLD_SPAN) * MAP_CANVAS_SIZE;
  return [x, y];
}

export function mapPxToWorld(px: number, py: number): [number, number] {
  const wx = MAP_WORLD_MIN_X + (px / MAP_CANVAS_SIZE) * MAP_WORLD_SPAN;
  const wz = MAP_WORLD_MIN_Z + (py / MAP_CANVAS_SIZE) * MAP_WORLD_SPAN;
  return [wx, wz];
}

/** Building-height range shown in the legend (metres). */
export const BUILDING_HEIGHT_MIN_M = 6;
export const BUILDING_HEIGHT_MAX_M = 184;
/** Buildings at or above this height get an outline so towers read at a glance. */
export const TALL_BUILDING_M = 120;

/** Normalised building height in [0, 1] across the legend range. */
export function buildingHeightT(heightM: number): number {
  const t = (heightM - BUILDING_HEIGHT_MIN_M) / (BUILDING_HEIGHT_MAX_M - BUILDING_HEIGHT_MIN_M);
  return Math.max(0, Math.min(1, t));
}

/** Map pixels per metre of the square world atlas (1580 m across 1536 px). */
export const MAP_PX_PER_METER = MAP_CANVAS_SIZE / MAP_WORLD_SPAN;

/**
 * Chooses a round scale-bar length whose on-screen width is close to `targetPx`.
 * `cssPxPerMeter` is the number of CSS pixels one real metre occupies at the current zoom,
 * so the bar is geographically accurate rather than a fixed decoration.
 */
export function pickScaleBar(
  cssPxPerMeter: number,
  targetPx = 110,
): { meters: number; widthPx: number } {
  const steps = [50, 100, 200, 250, 500, 1000, 2000];
  let best = { meters: steps[0], widthPx: steps[0] * cssPxPerMeter };
  let bestDiff = Infinity;
  for (const meters of steps) {
    const widthPx = meters * cssPxPerMeter;
    if (widthPx < 40 || widthPx > 220) continue;
    const diff = Math.abs(widthPx - targetPx);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = { meters, widthPx };
    }
  }
  return best;
}

/**
 * Keeps the map from being dragged off screen. `view` is the viewport size in CSS px and
 * `mapSize` is the rendered map size in CSS px. When the map is smaller than the view it stays
 * centred, otherwise it may move only until its edge reaches the viewport edge.
 */
export function clampPanToMap(
  pan: readonly [number, number],
  view: { width: number; height: number },
  mapSize: number,
): [number, number] {
  const maxX = Math.max(0, (mapSize - view.width) / 2);
  const maxY = Math.max(0, (mapSize - view.height) / 2);
  // `|| 0` turns a negative zero into a plain zero so CSS transforms stay clean.
  return [
    Math.max(-maxX, Math.min(maxX, pan[0])) || 0,
    Math.max(-maxY, Math.min(maxY, pan[1])) || 0,
  ];
}

let cachedMapCanvas: HTMLCanvasElement | null = null;

function traceScaledPolygon(
  ctx: CanvasRenderingContext2D,
  poly: readonly [number, number][],
  scaleFactor = 1,
) {
  ctx.beginPath();
  poly.forEach(([wx, wz], idx) => {
    const [mx, my] = worldToMapPx(wx * scaleFactor, wz * scaleFactor);
    if (idx === 0) ctx.moveTo(mx, my);
    else ctx.lineTo(mx, my);
  });
  ctx.closePath();
}

export function getSatelliteCityMap(): HTMLCanvasElement {
  if (cachedMapCanvas) return cachedMapCanvas;

  const canvas = document.createElement('canvas');
  canvas.width = MAP_CANVAS_SIZE;
  canvas.height = MAP_CANVAS_SIZE;
  const ctx = canvas.getContext('2d')!;

  const scale = MAP_CANVAS_SIZE / MAP_WORLD_SPAN;
  const coastPoly = sampleSmoothCoastline();

  // 1. Vibrant Pacific Ocean gradient (bright turquoise coastal shelf -> sapphire bay)
  const oceanGrad = ctx.createRadialGradient(
    MAP_CANVAS_SIZE * 0.5,
    MAP_CANVAS_SIZE * 0.44,
    MAP_CANVAS_SIZE * 0.14,
    MAP_CANVAS_SIZE * 0.5,
    MAP_CANVAS_SIZE * 0.55,
    MAP_CANVAS_SIZE * 0.8,
  );
  oceanGrad.addColorStop(0, '#17879b');
  oceanGrad.addColorStop(0.55, '#0b526d');
  oceanGrad.addColorStop(1, '#062c44');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, MAP_CANVAS_SIZE, MAP_CANVAS_SIZE);

  // Subtle bathymetry ripple contour lines
  ctx.strokeStyle = 'rgba(165, 243, 252, 0.1)';
  ctx.lineWidth = 2;
  for (let rad = 540; rad <= 960; rad += 65) {
    const [cx, cy] = worldToMapPx(0, 20);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rad * scale, rad * 0.9 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 2. Organic Coastal Island Peninsula + Turquoise Reef Glow + Sandy Beaches
  ctx.save();
  ctx.shadowColor = 'rgba(34, 211, 238, 0.34)';
  ctx.shadowBlur = 34;
  ctx.fillStyle = '#178397';
  traceScaledPolygon(ctx, coastPoly, 1.055);
  ctx.fill();
  ctx.restore();

  // Outer golden sandy shoreline perimeter
  ctx.fillStyle = '#d4bf8d';
  traceScaledPolygon(ctx, coastPoly, 1.028);
  ctx.fill();

  // Sculpted South Oceanfront curved beach coves
  const [, beachY] = worldToMapPx(0, BEACH_START_Z);
  const [beachX0] = worldToMapPx(-560, 0);
  const [beachX1] = worldToMapPx(560, 0);
  ctx.fillStyle = '#dcc898';
  ctx.beginPath();
  ctx.moveTo(beachX0, beachY - 6);
  for (let wx = -560; wx <= 560; wx += 22) {
    const coveZ = WATER_START_Z + Math.sin(wx * 0.011) * 7.5 + Math.cos(wx * 0.029) * 3.5;
    const [sx, sy] = worldToMapPx(wx, coveZ + 4);
    ctx.lineTo(sx, sy);
  }
  ctx.lineTo(beachX1, beachY - 6);
  ctx.closePath();
  ctx.fill();

  // Lush coastal island green upland fill
  ctx.fillStyle = '#36503a';
  traceScaledPolygon(ctx, coastPoly, 0.985);
  ctx.fill();

  // Curved perimeter coastal scenic avenue silhouette wrapping Palmwood & Midtown
  ctx.strokeStyle = '#252e3a';
  ctx.lineWidth = 10 * scale;
  traceScaledPolygon(ctx, coastPoly, 0.955);
  ctx.stroke();

  // Urban grid core asphalt under-layer
  const [cityX0, cityY0] = worldToMapPx(-548, -548);
  const [cityX1, cityY1] = worldToMapPx(548, 434);
  ctx.fillStyle = '#26303d';
  ctx.beginPath();
  ctx.roundRect(cityX0, cityY0, cityX1 - cityX0, cityY1 - cityY0, 12);
  ctx.fill();

  // Lush parkland zones: Palmwood Suburbs (NW) & Open University (SE)
  const [subX0, subY0] = worldToMapPx(-545, -545);
  const [subX1, subY1] = worldToMapPx(-175, -175);
  ctx.fillStyle = '#2f4934';
  ctx.fillRect(subX0, subY0, subX1 - subX0, subY1 - subY0);

  const [uniX0, uniY0] = worldToMapPx(175, 175);
  const [uniX1, uniY1] = worldToMapPx(545, 430);
  ctx.fillStyle = '#314c36';
  ctx.fillRect(uniX0, uniY0, uniX1 - uniX0, uniY1 - uniY0);

  // Subtle Neon Mile & Arts district magenta/amber glow
  const [neonCx, neonCy] = worldToMapPx(0, 240);
  const neonGlow = ctx.createRadialGradient(neonCx, neonCy, 20, neonCx, neonCy, 240 * scale);
  neonGlow.addColorStop(0, 'rgba(192, 132, 252, 0.34)');
  neonGlow.addColorStop(0.55, 'rgba(255, 123, 84, 0.16)');
  neonGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = neonGlow;
  ctx.beginPath();
  ctx.arc(neonCx, neonCy, 245 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Harbor Industrial NE quay apron & three eastern dock piers
  const [portX0, portY0] = worldToMapPx(540, -560);
  const [portX1, portY1] = worldToMapPx(634, -280);
  ctx.fillStyle = '#4e5866';
  ctx.fillRect(portX0, portY0, portX1 - portX0, portY1 - portY0);
  for (const pz of [-510, -420, -330]) {
    const [px0, py0] = worldToMapPx(622, pz - 7);
    ctx.fillStyle = '#647082';
    ctx.fillRect(px0, py0, 62 * scale, 14 * scale);
  }

  // Crisp surf foam contour outside coastline
  ctx.strokeStyle = 'rgba(224, 247, 250, 0.42)';
  ctx.lineWidth = 2.4;
  traceScaledPolygon(ctx, coastPoly, 1.032);
  ctx.stroke();

  // Boardwalk Promenade & Curved Oceanfront Marina Basin
  const [, bwY] = worldToMapPx(0, 526);
  ctx.fillStyle = '#7e6045';
  ctx.fillRect(beachX0 + 30, bwY - 4, beachX1 - beachX0 - 60, 8);

  const [marCx, marCy] = worldToMapPx(180, 556);
  ctx.fillStyle = '#0e5b73';
  ctx.beginPath();
  ctx.arc(marCx, marCy, 140 * scale, 0.1, Math.PI - 0.1);
  ctx.fill();

  ctx.strokeStyle = '#6c7788';
  ctx.lineWidth = 10 * scale;
  ctx.beginPath();
  ctx.arc(marCx, marCy, 144 * scale, 0.14, Math.PI * 0.43);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(marCx, marCy, 144 * scale, Math.PI * 0.57, Math.PI - 0.14);
  ctx.stroke();

  for (const px of [100, 180, 260]) {
    const [mx, my0] = worldToMapPx(px, 545);
    const [, my1] = worldToMapPx(px, 675);
    ctx.fillStyle = '#8b6a4b';
    ctx.fillRect(mx - 3, my0, 6, my1 - my0);
  }

  // Boardwalk Ferris Wheel circle marker at (14, 552)
  const [fwX, fwY] = worldToMapPx(14, 552);
  ctx.fillStyle = '#715e4b';
  ctx.fillRect(fwX - 12 * scale, fwY - 8 * scale, 24 * scale, 16 * scale);
  ctx.strokeStyle = '#ffc23a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(fwX, fwY, 13 * scale, 0, Math.PI * 2);
  ctx.stroke();

  // 3. Bayview Offshore Island & Southeast Tropical Islets
  const [islX, islY] = worldToMapPx(BAYVIEW_ISLAND_CENTER[0], BAYVIEW_ISLAND_CENTER[1]);
  ctx.save();
  ctx.shadowColor = 'rgba(34, 211, 238, 0.36)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#198699';
  ctx.beginPath();
  ctx.arc(islX, islY, (BAYVIEW_ISLAND_RADIUS + 10) * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#d4bf8d';
  ctx.beginPath();
  ctx.arc(islX, islY, BAYVIEW_ISLAND_RADIUS * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#366442';
  ctx.beginPath();
  ctx.arc(islX, islY, (BAYVIEW_ISLAND_RADIUS - 18) * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b4ab9c';
  ctx.beginPath();
  ctx.arc(islX, islY - 6 * scale, 28 * scale, 0, Math.PI * 2);
  ctx.fill();

  for (const islet of OFFSHORE_ISLETS) {
    const [ix, iy] = worldToMapPx(islet.x, islet.z);
    ctx.fillStyle = '#188194';
    ctx.beginPath();
    ctx.arc(ix, iy, (islet.r + 6) * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d4bf8d';
    ctx.beginPath();
    ctx.arc(ix, iy, islet.r * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#386c43';
    ctx.beginPath();
    ctx.arc(ix, iy, islet.r * 0.66 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. City Blocks, Sidewalks & Parks
  const blueprint = getCityBlueprint();
  for (const bx of BLOCK_COORDS) {
    for (const bz of BLOCK_COORDS) {
      const [x0, y0] = worldToMapPx(bx - SIDEWALK_OUTER, bz - SIDEWALK_OUTER);
      ctx.fillStyle = '#333e4c';
      ctx.fillRect(x0, y0, SIDEWALK_OUTER * 2 * scale, SIDEWALK_OUTER * 2 * scale);
    }
  }
  for (const p of blueprint.parkBlocks) {
    const [x0, y0] = worldToMapPx(p.x - 43, p.z - 43);
    ctx.fillStyle = '#366b43';
    ctx.fillRect(x0, y0, 86 * scale, 86 * scale);
  }

  // 5. Streets & Crosswalks
  ctx.fillStyle = '#161c25';
  for (const rx of ROAD_COORDS) {
    const [x0, y0] = worldToMapPx(rx - ROAD_WIDTH / 2, -560);
    const [, y1] = worldToMapPx(rx, 440);
    ctx.fillRect(x0, y0, ROAD_WIDTH * scale, y1 - y0);
  }
  for (const rz of ROAD_COORDS) {
    if (rz > 440) continue;
    const [x0, y0] = worldToMapPx(-560, rz - ROAD_WIDTH / 2);
    const [x1] = worldToMapPx(560, rz);
    ctx.fillRect(x0, y0, x1 - x0, ROAD_WIDTH * scale);
  }

  ctx.strokeStyle = 'rgba(229, 184, 66, 0.4)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([6, 6]);
  for (const rx of ROAD_COORDS) {
    const [mx, my0] = worldToMapPx(rx, -540);
    const [, my1] = worldToMapPx(rx, 430);
    ctx.beginPath();
    ctx.moveTo(mx, my0);
    ctx.lineTo(mx, my1);
    ctx.stroke();
  }
  for (const rz of ROAD_COORDS) {
    if (rz > 430) continue;
    const [mx0, my] = worldToMapPx(-540, rz);
    const [mx1] = worldToMapPx(540, rz);
    ctx.beginPath();
    ctx.moveTo(mx0, my);
    ctx.lineTo(mx1, my);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Central HWY 1 Rotary Circle at (0, -180)
  const [rotX, rotY] = worldToMapPx(0, HIGHWAY_Z);
  ctx.fillStyle = '#404855';
  ctx.beginPath();
  ctx.arc(rotX, rotY, 44 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#366b43';
  ctx.beginPath();
  ctx.arc(rotX, rotY, 27 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Bayview Causeway Main Bridge & South Twin Causeway Span
  const [brX0, brY0] = worldToMapPx(-310, 430);
  const [, brY1] = worldToMapPx(-300, 756);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(brX0 + 5, brY0 + 3, 20 * scale, brY1 - brY0);
  ctx.fillStyle = '#5c6676';
  ctx.fillRect(brX0, brY0, 20 * scale, brY1 - brY0);

  // South Twin Causeway extending south from Bayview Key Island
  const [tcX0, tcY0] = worldToMapPx(-308, 900);
  const [, tcY1] = worldToMapPx(-300, 1460);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(tcX0 + 5, tcY0 + 3, 16 * scale, tcY1 - tcY0);
  ctx.fillStyle = '#586272';
  ctx.fillRect(tcX0, tcY0, 16 * scale, tcY1 - tcY0);

  // HWY 1 Coast Line Elevated Deck + Eastern Coastal Bridge Extension
  const [hwX0, hwY] = worldToMapPx(-560, HIGHWAY_Z - 9);
  const [hwX1] = worldToMapPx(910, HIGHWAY_Z);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(hwX0, hwY + 5, hwX1 - hwX0, 18 * scale);
  ctx.fillStyle = '#475160';
  ctx.fillRect(hwX0, hwY, hwX1 - hwX0, 17 * scale);
  // Carriageway edges, dashed lane divider and a dark median so the highway reads as a road.
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.7)';
  ctx.lineWidth = 1.2;
  for (const edge of [1.2, 15.8]) {
    ctx.beginPath();
    ctx.moveTo(hwX0, hwY + edge * scale);
    ctx.lineTo(hwX1, hwY + edge * scale);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 224, 130, 0.7)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([10 * scale, 8 * scale]);
  ctx.beginPath();
  ctx.moveTo(hwX0, hwY + 8.5 * scale);
  ctx.lineTo(hwX1, hwY + 8.5 * scale);
  ctx.stroke();
  ctx.setLineDash([]);

  // 6. Park Ponds, Open University Stadium Track & Maritime Ships
  for (const prop of blueprint.props) {
    const [px, py] = worldToMapPx(prop.x, prop.z);
    if (prop.kind === 'park-pond') {
      ctx.fillStyle = '#8b8376';
      ctx.beginPath();
      ctx.ellipse(px, py, 27 * scale, 19 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15829f';
      ctx.beginPath();
      ctx.ellipse(px, py, 24 * scale, 16.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'stadium-field') {
      ctx.fillStyle = '#9e4b35';
      ctx.beginPath();
      ctx.ellipse(px, py, 32 * scale, 38 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#337d46';
      ctx.beginPath();
      ctx.ellipse(px, py, 22 * scale, 28 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px - 17 * scale, py);
      ctx.lineTo(px + 17 * scale, py);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px, py, 6 * scale, 0, Math.PI * 2);
      ctx.stroke();
    } else if (prop.kind === 'cargo-ship') {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-prop.rotY);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(-7 * scale + 3, -28 * scale + 3, 14 * scale, 56 * scale);
      ctx.fillStyle = prop.color ?? '#1e3a8a';
      ctx.fillRect(-7 * scale, -28 * scale, 14 * scale, 56 * scale);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-5 * scale, 15 * scale, 10 * scale, 9 * scale);
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(-4 * scale, -18 * scale, 8 * scale, 26 * scale);
      ctx.restore();
    }
  }

  // 7. Procedural Buildings with 3D Extruded Drop Shadows
  for (const b of blueprint.buildings) {
    const [bx, by] = worldToMapPx(b.x, b.z);
    const bw = b.w * scale;
    const bd = b.d * scale;
    const shadowOff = Math.min(18, b.h * 0.09);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.fillRect(bx - bw / 2 + shadowOff, by - bd / 2 + shadowOff * 0.85, bw, bd);

    ctx.fillStyle = b.baseColor;
    ctx.fillRect(bx - bw / 2, by - bd / 2, bw, bd);

    if (b.hasSetback) {
      ctx.fillStyle = b.trimColor;
      ctx.fillRect(bx - bw * 0.34, by - bd * 0.34, bw * 0.68, bd * 0.68);
    } else if (b.hasRooftopUnit) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(bx - bw * 0.2, by - bd * 0.18, bw * 0.3, bd * 0.25);
    }

    // Height cue: low-rise footprints stay soft, towers get a crisp outline so the skyline reads.
    if (b.h < 20) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
      ctx.fillRect(bx - bw / 2, by - bd / 2, bw, bd);
    } else if (b.h >= TALL_BUILDING_M) {
      ctx.strokeStyle = `rgba(226, 232, 240, ${0.35 + buildingHeightT(b.h) * 0.4})`;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(bx - bw / 2, by - bd / 2, bw, bd);
    }
  }

  // 8. Landmark Footprints (Tech Observatory Dome & Personal HQ Helipad)
  for (const lm of BUILDING_DESTINATIONS) {
    const [lx, ly] = worldToMapPx(lm.position[0], lm.position[2]);
    const lw = lm.size[0] * scale;
    const ld = lm.size[2] * scale;
    const sh = Math.min(24, lm.size[1] * 0.1);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(lx - lw / 2 + sh, ly - ld / 2 + sh * 0.85, lw, ld);

    ctx.fillStyle = '#3b4e66';
    ctx.fillRect(lx - lw / 2, ly - ld / 2, lw, ld);
    ctx.strokeStyle = lm.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(lx - lw / 2, ly - ld / 2, lw, ld);

    if (lm.id === 'personal-hq') {
      ctx.strokeStyle = '#ffc23a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lx, ly, lw * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', lx, ly);
    } else if (lm.exteriorStyle === 'innovation-campus') {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(lx, ly, lw * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // Waterfront Bayview Heliport marker [240, 474] & Giant Skywatch Tower [-120, 474]
  {
    const [hx, hy] = worldToMapPx(240, 474);
    const hr = Math.max(7, 9 * scale);
    ctx.fillStyle = '#141e2e';
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#ffc23a';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', hx, hy);

    const [tx, ty] = worldToMapPx(-120, 474);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(tx, ty, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('T', tx, ty);
  }

  // 9. Foliage Canopies, Containers & Marina Boats
  for (const prop of blueprint.props) {
    const [px, py] = worldToMapPx(prop.x, prop.z);
    if (prop.kind === 'palm' || prop.kind === 'oak') {
      ctx.fillStyle = prop.kind === 'palm' ? 'rgba(68, 146, 76, 0.9)' : 'rgba(52, 114, 62, 0.92)';
      ctx.beginPath();
      ctx.arc(px, py, prop.kind === 'palm' ? 4.4 : 5.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'container') {
      ctx.fillStyle = prop.color ?? '#c2410c';
      ctx.fillRect(px - 6, py - 2, 12, 4);
    } else if (prop.kind === 'boat') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px - 3, py - 7, 6, 14);
    }
  }

  cachedMapCanvas = canvas;
  return canvas;
}
