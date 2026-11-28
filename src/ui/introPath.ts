import * as THREE from 'three';
import { ensureCollisionGrid, queryNearbyColliders } from '../physics/cityCollision';

export interface IntroShotCue {
  code: string;
  label: string;
  startNorm: number;
  endNorm: number;
}

const CINEMATIC_WAYPOINTS: ReadonlyArray<{
  pos: readonly [x: number, alt: number, z: number];
  look: readonly [x: number, y: number, z: number];
}> = [
  // 0: Low heroic sweep across West Mega-Airport Runway & widebody fleet
  { pos: [-985, 62, 195], look: [-855, 14, -55] },
  // 1: Passing low above gate jumbo jets, glass jetbridges & airport terminal
  { pos: [-785, 58, -225], look: [-840, 12, -65] },
  // 2: Banking across Airport Suspension Bridge toward FreeCity Airship & Downtown Towers
  { pos: [-440, 114, -110], look: [-150, 72, 85] },
  // 3: Dramatic Plaza Pass facing flat Coca-Cola & Athletic corner-wrap billboards
  { pos: [-45, 76, 232], look: [28, 30, 152] },
  // 4: Low coastal skim over Waterfront Yacht Marina, Pier & seagull flocks
  { pos: [220, 56, 560], look: [160, 8, 720] },
  // 5: Sweeping entry into East Coast Drift Raceway S-Chicanes & Racing Grid
  { pos: [610, 52, 230], look: [695, 5, 35] },
  // 6: Banking past Drift Raceway Pit Zone & Grandstand straightaway
  { pos: [648, 56, -125], look: [695, 6, 30] },
  // 7: Gliding past Coastal Airport Terminal & circling widebody sky airliner
  { pos: [295, 86, -295], look: [240, 18, -220] },
  // 8: High panoramic sweep across North Downtown skyline
  { pos: [-110, 138, -375], look: [10, 38, -20] },
  // 9: Descending smoothly toward Mega-Airport runways to close loop cleanly
  { pos: [-610, 118, 355], look: [-910, 16, 15] },
];

export const INTRO_SHOT_CUES: readonly IntroShotCue[] = [
  { code: 'REEL 01/05', label: 'MEGA-AIRPORT · WIDEBODY FLEET & RUNWAYS', startNorm: 0, endNorm: 0.2 },
  { code: 'REEL 02/05', label: 'TIMES SQUARE · CORNER WRAPS & AIRSHIP', startNorm: 0.2, endNorm: 0.4 },
  { code: 'REEL 03/05', label: 'HARBOR MARINA · YACHTS & COASTAL FLOCKS', startNorm: 0.4, endNorm: 0.56 },
  { code: 'REEL 04/05', label: 'EAST DRIFT RACEWAY · PRO CIRCUIT', startNorm: 0.56, endNorm: 0.76 },
  { code: 'REEL 05/05', label: 'COASTAL TERMINAL · SKYLINE APPROACH', startNorm: 0.76, endNorm: 1.0 },
];

export function getIntroShotCue(norm: number): IntroShotCue {
  const n = ((norm % 1) + 1) % 1;
  return (
    INTRO_SHOT_CUES.find((c) => n >= c.startNorm && n < c.endNorm) ?? INTRO_SHOT_CUES[0]
  );
}

const SAMPLE_COUNT = 1800;
const DURATION_SECONDS = 96;

const SCAN_RADIUS = 30;
const ROOF_MARGIN = 24;
const MIN_TOWER_HEIGHT = 14;
const MAX_CLIMB_SLOPE = 0.42;

export interface IntroPath {
  count: number;
  durationSeconds: number;
  position: Float32Array;
  look: Float32Array;
}

function towerClearance(x: number, z: number): number {
  let need = -Infinity;
  const nearby = queryNearbyColliders(x, z, SCAN_RADIUS + 12);
  for (const box of nearby) {
    if (box.maxY < MIN_TOWER_HEIGHT || box.blocksCamera === false) continue;
    const dx = Math.max(box.minX - x, 0, x - box.maxX);
    const dz = Math.max(box.minZ - z, 0, z - box.maxZ);
    if (Math.hypot(dx, dz) < SCAN_RADIUS) {
      need = Math.max(need, box.maxY + ROOF_MARGIN);
    }
  }
  return need;
}

export function buildIntroPath(): IntroPath {
  ensureCollisionGrid();

  const posCurve = new THREE.CatmullRomCurve3(
    CINEMATIC_WAYPOINTS.map((w) => new THREE.Vector3(w.pos[0], w.pos[1], w.pos[2])),
    true,
    'centripetal',
  );
  const lookCurve = new THREE.CatmullRomCurve3(
    CINEMATIC_WAYPOINTS.map((w) => new THREE.Vector3(w.look[0], w.look[1], w.look[2])),
    true,
    'centripetal',
  );

  const length = posCurve.getLength();
  const ds = length / SAMPLE_COUNT;

  const points: THREE.Vector3[] = [];
  const need = new Float32Array(SAMPLE_COUNT);
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const p = posCurve.getPointAt(i / SAMPLE_COUNT);
    points.push(p);
    need[i] = towerClearance(p.x, p.z);
  }

  const envelope = Float32Array.from(need);
  const step = MAX_CLIMB_SLOPE * ds;
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < SAMPLE_COUNT; i++) {
      envelope[i] = Math.max(envelope[i], envelope[i - 1] - step);
    }
    for (let i = SAMPLE_COUNT - 2; i >= 0; i--) {
      envelope[i] = Math.max(envelope[i], envelope[i + 1] - step);
    }
    envelope[SAMPLE_COUNT - 1] = Math.max(envelope[SAMPLE_COUNT - 1], envelope[0] - step);
    envelope[0] = Math.max(envelope[0], envelope[SAMPLE_COUNT - 1] - step);
  }

  const position = new Float32Array(SAMPLE_COUNT * 3);
  const look = new Float32Array(SAMPLE_COUNT * 3);
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const p = points[i];
    const y = Math.max(p.y, envelope[i]);
    position[i * 3] = p.x;
    position[i * 3 + 1] = y;
    position[i * 3 + 2] = p.z;

    const l = lookCurve.getPointAt(i / SAMPLE_COUNT);
    look[i * 3] = l.x;
    look[i * 3 + 1] = Math.max(2, l.y);
    look[i * 3 + 2] = l.z;
  }

  return { count: SAMPLE_COUNT, durationSeconds: DURATION_SECONDS, position, look };
}
