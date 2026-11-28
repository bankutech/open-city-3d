import { CIVIC_LOTS } from '../config/civicLots';
import {
  BAYVIEW_ISLAND_CENTER,
  BAYVIEW_ISLAND_RADIUS,
  HIGHWAY_Z,
  WATER_START_Z,
} from '../config/cityLayout';
import {
  getAllLandmarkColliders,
  getCityBlueprint,
  getSuburbanFenceSegments,
  type CityPropSpec,
} from '../world/cityData';

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;

  blocksCamera?: boolean;

  stamp?: number;
}

const CELL_SIZE = 60;
const spatialGrid = new Map<string, BoxCollider[]>();
let initialized = false;
let queryStamp = 0;

const queryScratch: BoxCollider[] = [];

const PROP_COLLIDERS: Partial<Record<CityPropSpec['kind'], { r: number; maxY: number; blocksCamera: boolean }>> = {
  palm: { r: 0.55, maxY: 9, blocksCamera: false },
  oak: { r: 0.9, maxY: 6, blocksCamera: false },
  'park-fountain': { r: 2.6, maxY: 1.6, blocksCamera: true },
  billboard: { r: 0.9, maxY: 7, blocksCamera: true },
  'bus-shelter': { r: 1.6, maxY: 3.2, blocksCamera: true },
};

function cellKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

function insertCollider(box: BoxCollider) {
  const minCx = Math.floor(box.minX / CELL_SIZE);
  const maxCx = Math.floor(box.maxX / CELL_SIZE);
  const minCz = Math.floor(box.minZ / CELL_SIZE);
  const maxCz = Math.floor(box.maxZ / CELL_SIZE);
  for (let cx = minCx; cx <= maxCx; cx++) {
    for (let cz = minCz; cz <= maxCz; cz++) {
      const k = cellKey(cx, cz);
      const list = spatialGrid.get(k);
      if (list) list.push(box);
      else spatialGrid.set(k, [box]);
    }
  }
}

export function ensureCollisionGrid() {
  if (initialized) return;
  initialized = true;

  for (const lot of CIVIC_LOTS) {
    insertCollider({
      id: lot.id,
      minX: lot.blockX - lot.width / 2,
      maxX: lot.blockX + lot.width / 2,
      minZ: lot.blockZ - lot.depth / 2,
      maxZ: lot.blockZ + lot.depth / 2,
      maxY: 9.5,
      blocksCamera: false,
      stamp: 0,
    });
  }

  const { buildings, props, suburbanPlots } = getCityBlueprint();
  for (const b of buildings) {
    insertCollider({
      id: b.id,
      minX: b.x - b.w / 2,
      maxX: b.x + b.w / 2,
      minZ: b.z - b.d / 2,
      maxZ: b.z + b.d / 2,
      maxY: b.h,
      stamp: 0,
    });
  }

  for (const plot of suburbanPlots) {
    getSuburbanFenceSegments(plot).forEach((seg, sIdx) => {
      insertCollider({
        id: `${plot.id}-fence-${sIdx}`,
        minX: seg.x - seg.lenX * 0.5,
        maxX: seg.x + seg.lenX * 0.5,
        minZ: seg.z - seg.lenZ * 0.5,
        maxZ: seg.z + seg.lenZ * 0.5,
        maxY: 1.15,
        blocksCamera: false,
        stamp: 0,
      });
    });
  }

  for (const lm of getAllLandmarkColliders()) {
    insertCollider({ ...lm, stamp: 0 });
  }

  for (const p of props) {
    if (p.kind === 'container') {
      insertCollider({ id: p.id, minX: p.x - 6, maxX: p.x + 6, minZ: p.z - 2.2, maxZ: p.z + 2.2, maxY: 12, stamp: 0 });
    } else if (p.kind === 'gas-station') {
      insertCollider({ id: p.id, minX: p.x - 14, maxX: p.x + 14, minZ: p.z - 12, maxZ: p.z + 12, maxY: 8, stamp: 0 });
    } else {
      const spec = PROP_COLLIDERS[p.kind];
      if (!spec) continue;
      const r = spec.r * Math.max(0.6, p.scale || 1);
      insertCollider({
        id: p.id,
        minX: p.x - r,
        maxX: p.x + r,
        minZ: p.z - r,
        maxZ: p.z + r,
        maxY: spec.maxY,
        blocksCamera: spec.blocksCamera,
        stamp: 0,
      });
    }
  }

  // Ground structural pylon collider for Giant Skywatch Tower ([-120, 474], clear of North Ladder at z = 465.28)
  insertCollider({
    id: 'skywatch-tower-base',
    minX: -120 - 5.3,
    maxX: -120 + 5.3,
    minZ: 474 - 5.3,
    maxZ: 474 + 5.3,
    maxY: 138,
    blocksCamera: false,
    stamp: 0,
  });
}

export function queryNearbyColliders(x: number, z: number, radius: number): BoxCollider[] {
  ensureCollisionGrid();
  const minCx = Math.floor((x - radius) / CELL_SIZE);
  const maxCx = Math.floor((x + radius) / CELL_SIZE);
  const minCz = Math.floor((z - radius) / CELL_SIZE);
  const maxCz = Math.floor((z + radius) / CELL_SIZE);

  const stamp = ++queryStamp;
  queryScratch.length = 0;
  for (let cx = minCx; cx <= maxCx; cx++) {
    for (let cz = minCz; cz <= maxCz; cz++) {
      const list = spatialGrid.get(cellKey(cx, cz));
      if (!list) continue;
      for (const item of list) {
        if (item.stamp !== stamp) {
          item.stamp = stamp;
          queryScratch.push(item);
        }
      }
    }
  }
  return queryScratch;
}

export function pushOutOfCircle(
  x: number,
  z: number,
  radius: number,
  cx: number,
  cz: number,
  circleRadius: number,
): [number, number] {
  const dx = x - cx;
  const dz = z - cz;
  const minDist = radius + circleRadius;
  const distSq = dx * dx + dz * dz;
  if (distSq >= minDist * minDist) return [x, z];
  const dist = Math.sqrt(distSq);
  if (dist < 1e-5) return [cx + minDist, z];
  const push = (minDist - dist) / dist;
  return [x + dx * push, z + dz * push];
}

export function resolveWorldMovement(
  x: number,
  z: number,
  radius: number,
  currentY = 0,
): [number, number, boolean] {
  let nx = Math.max(-605, Math.min(605, x));
  let nz = Math.max(-605, Math.min(915, z));
  let collided = false;

  if (currentY >= 2.2 && Math.abs(nx) <= 410 && Math.abs(nz - HIGHWAY_Z) <= 11.5) {
    if (nz < HIGHWAY_Z - 7.3) {
      nz = HIGHWAY_Z - 7.3;
      collided = true;
    } else if (nz > HIGHWAY_Z + 7.3) {
      nz = HIGHWAY_Z + 7.3;
      collided = true;
    }
    return [nx, nz, collided];
  }

  const onCauseway = Math.abs(nx - -300) <= 10.5 && nz >= 425 && nz <= 760;
  const distIsland = Math.hypot(nx - BAYVIEW_ISLAND_CENTER[0], nz - BAYVIEW_ISLAND_CENTER[1]);
  const onIsland = distIsland <= BAYVIEW_ISLAND_RADIUS - 4;

  if (nz > WATER_START_Z - 3 && !onCauseway && !onIsland) {
    if (nz < 740 && Math.abs(nx - -300) < 16) {

      nx = Math.max(-309.5, Math.min(-290.5, nx));
      collided = true;
    } else if (nz > 730 && distIsland < BAYVIEW_ISLAND_RADIUS + 20) {
      const ang = Math.atan2(nz - BAYVIEW_ISLAND_CENTER[1], nx - BAYVIEW_ISLAND_CENTER[0]);
      nx = BAYVIEW_ISLAND_CENTER[0] + Math.cos(ang) * (BAYVIEW_ISLAND_RADIUS - 4);
      nz = BAYVIEW_ISLAND_CENTER[1] + Math.sin(ang) * (BAYVIEW_ISLAND_RADIUS - 4);
      collided = true;
    } else {
      nz = WATER_START_Z - 3;
      collided = true;
    }
  }

  if (nz > 432 && nz < 752 && Math.abs(nx - -300) <= 13) {
    if (nx < -309.5) {
      nx = -309.5;
      collided = true;
    }
    if (nx > -290.5) {
      nx = -290.5;
      collided = true;
    }
  }

  for (let pass = 0; pass < 2; pass++) {
    const nearby = queryNearbyColliders(nx, nz, radius + 45);
    let hitThisPass = false;
    for (const b of nearby) {
      const closestX = Math.max(b.minX, Math.min(nx, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(nz, b.maxZ));
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        hitThisPass = true;
        collided = true;
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          nx += (dx / dist) * push;
          nz += (dz / dist) * push;
        } else {

          const leftPen = Math.abs(nx - b.minX);
          const rightPen = Math.abs(b.maxX - nx);
          const topPen = Math.abs(nz - b.minZ);
          const botPen = Math.abs(b.maxZ - nz);
          const m = Math.min(leftPen, rightPen, topPen, botPen);
          if (m === leftPen) nx = b.minX - radius;
          else if (m === rightPen) nx = b.maxX + radius;
          else if (m === topPen) nz = b.minZ - radius;
          else nz = b.maxZ + radius;
        }
      }
    }
    if (!hitThisPass) break;
  }

  return [nx, nz, collided];
}

export function clampCameraSpringArm(
  originX: number,
  originY: number,
  originZ: number,
  camX: number,
  camY: number,
  camZ: number,
): [number, number, number] {
  const dx = camX - originX;
  const dy = camY - originY;
  const dz = camZ - originZ;
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.5) return [camX, camY, camZ];

  const nearby = queryNearbyColliders((originX + camX) * 0.5, (originZ + camZ) * 0.5, len + 20);
  let bestT = 1.0;

  for (const b of nearby) {
    if (b.blocksCamera === false) continue;

    let tmin = 0;
    let tmax = 1;

    if (Math.abs(dx) < 1e-6) {
      if (originX < b.minX || originX > b.maxX) continue;
    } else {
      const t1 = (b.minX - originX) / dx;
      const t2 = (b.maxX - originX) / dx;
      tmin = Math.max(tmin, Math.min(t1, t2));
      tmax = Math.min(tmax, Math.max(t1, t2));
    }

    if (Math.abs(dz) < 1e-6) {
      if (originZ < b.minZ || originZ > b.maxZ) continue;
    } else {
      const t1 = (b.minZ - originZ) / dz;
      const t2 = (b.maxZ - originZ) / dz;
      tmin = Math.max(tmin, Math.min(t1, t2));
      tmax = Math.min(tmax, Math.max(t1, t2));
    }

    if (Math.abs(dy) < 1e-6) {
      if (originY < 0 || originY > b.maxY) continue;
    } else {
      const t1 = (0 - originY) / dy;
      const t2 = (b.maxY - originY) / dy;
      tmin = Math.max(tmin, Math.min(t1, t2));
      tmax = Math.min(tmax, Math.max(t1, t2));
    }

    if (tmax >= tmin && tmin > 0.05 && tmin < bestT) {
      bestT = Math.max(0.22, tmin - 0.08);
    }
  }

  return [originX + dx * bestT, Math.max(0.5, originY + dy * bestT), originZ + dz * bestT];
}
