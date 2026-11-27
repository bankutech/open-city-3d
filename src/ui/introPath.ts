import * as THREE from 'three';
import { ensureCollisionGrid, queryNearbyColliders } from '../physics/cityCollision';

const LOOP_POINTS: ReadonlyArray<readonly [x: number, alt: number, z: number]> = [
  [60, 170, -150],
  [60, 150, 260],
  [150, 90, 500],
  [-120, 60, 620],
  [-330, 46, 560],
  [-520, 140, 330],
  [-520, 150, -260],
  [-300, 150, -420],
];

const SAMPLE_COUNT = 1100;
const DURATION_SECONDS = 74;

const SCAN_RADIUS = 30;

const ROOF_MARGIN = 24;

const MIN_TOWER_HEIGHT = 14;

const MAX_CLIMB_SLOPE = 0.42;

const LOOK_AHEAD_SAMPLES = 16;
const LOOK_DROP = 16;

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

  const curve = new THREE.CatmullRomCurve3(
    LOOP_POINTS.map(([x, alt, z]) => new THREE.Vector3(x, alt, z)),
    true,
    'centripetal',
  );
  const length = curve.getLength();
  const ds = length / SAMPLE_COUNT;

  const points: THREE.Vector3[] = [];
  const need = new Float32Array(SAMPLE_COUNT);
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const p = curve.getPointAt(i / SAMPLE_COUNT);
    points.push(p);
    need[i] = towerClearance(p.x, p.z);
  }

  const envelope = Float32Array.from(need);
  const step = MAX_CLIMB_SLOPE * ds;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < SAMPLE_COUNT; i++) {
      envelope[i] = Math.max(envelope[i], envelope[i - 1] - step);
    }
    for (let i = SAMPLE_COUNT - 2; i >= 0; i--) {
      envelope[i] = Math.max(envelope[i], envelope[i + 1] - step);
    }
    envelope[SAMPLE_COUNT - 1] = Math.max(envelope[SAMPLE_COUNT - 1], envelope[0] - step);
    envelope[0] = Math.max(envelope[0], envelope[SAMPLE_COUNT - 1] - step);
  }

  const altitude = new Float32Array(SAMPLE_COUNT);
  const position = new Float32Array(SAMPLE_COUNT * 3);
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const p = points[i];
    const y = Math.max(p.y, envelope[i]);
    altitude[i] = y;
    position[i * 3] = p.x;
    position[i * 3 + 1] = y;
    position[i * 3 + 2] = p.z;
  }

  const look = new Float32Array(SAMPLE_COUNT * 3);
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const j = (i + LOOK_AHEAD_SAMPLES) % SAMPLE_COUNT;
    const ahead = points[j];
    look[i * 3] = ahead.x;
    look[i * 3 + 1] = Math.max(2, altitude[j] - LOOK_DROP);
    look[i * 3 + 2] = ahead.z;
  }

  return { count: SAMPLE_COUNT, durationSeconds: DURATION_SECONDS, position, look };
}
