export interface AppearanceSiteEntry {
  id: string;
  city: string;
  name: string;
  position: [number, number];
  yaw: number;
  lot: [number, number, number];
  entryLocal: [number, number, number];
  entryWorldXZ: [number, number];
  asset: string;
  bytes: number;
  triangles: number;
  materialCount: number;
  editableBatch: string;
  editableCollection: string;
  geometryMetadata: string;
  visualReview: string;
  collisionStatus: string;
}

export interface AppearanceRegistry {
  mode: string;
  count: number;
  assetBytes: number;
  loading: string;
  sites: AppearanceSiteEntry[];
}

export interface ColliderBox {
  role: string;
  center: [number, number, number];
  size: [number, number, number];
}

export interface SiteMetadata {
  id: string;
  units: string;
  coordinates: string;
  collisionStatus: string;
  colliderBoxes: ColliderBox[];
  interiorLightingAnchors: [number, number, number][];
}

export interface LocalAabb {
  role: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface CompiledSiteCollision {
  id: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  yaw: number;
  cosNegYaw: number;
  sinNegYaw: number;
  radius: number;
  localBounds: Pick<LocalAabb, 'minX' | 'maxX' | 'minZ' | 'maxZ'>;
  solid: LocalAabb[];
  walkable: LocalAabb[];
  lightAnchorsLocal: [number, number, number][];
}

const NON_SOLID_OVERHEAD_RE =
  /lintel|head beam|ring beam|roof|coping|parapet supported|hvac|ceiling|canopy|sign|banner|skylight|gutter|flue|antenna|mast|awning/i;
const WALKABLE_RE = /stair tread|floor|landing|slab|ramp|platform|bridge deck|terrace/i;
const SOLID_RE =
  /partition|door jamb|pier|wall|upright|glazing|sill|counter|stage|screen|barrier|column|pillar|railing|balustrade|fence|cabinet|wardrobe|desk|bench|table|bed|shelf|seat/i;

export const MAX_ACTIVE_INTERIOR_LIGHTS = 4;
export const MAX_LOADED_APPEARANCE_GLBS = 6;
export const MAX_LOADED_APPEARANCE_BYTES = 32 * 1024 * 1024;
export const APPEARANCE_LOAD_RADIUS = 210;
export const APPEARANCE_EVICT_RADIUS = 320;
export const PLAYER_HEIGHT_M = 1.75;
export const STEP_UP_HEIGHT_M = 0.45;

export const PRIORITY_LANDMARK_IDS = [
  'fac-meridian-rail-junction',
  'hillcrest-oldtown-regional-railway-station',
  'harbor-civic-regional-railway-station',
  'personal-hq',
  'open-university',
  'tech-campus',
  'ai-research-center',
  'gaming-center',
  'harbor-commerce',
  'fac-freecity-intl-airport',
  'fac-freecity-drift-circuit',
] as const;

export function toLocalXZ(
  site: Pick<CompiledSiteCollision, 'worldX' | 'worldZ' | 'cosNegYaw' | 'sinNegYaw'>,
  worldX: number,
  worldZ: number,
): [number, number] {
  const dx = worldX - site.worldX;
  const dz = worldZ - site.worldZ;
  const lx = dx * site.cosNegYaw + dz * site.sinNegYaw;
  const lz = -dx * site.sinNegYaw + dz * site.cosNegYaw;
  return [lx, lz];
}

export function toWorldXYZ(
  site: Pick<CompiledSiteCollision, 'worldX' | 'worldY' | 'worldZ' | 'yaw'>,
  local: [number, number, number],
): [number, number, number] {
  const c = Math.cos(site.yaw);
  const s = Math.sin(site.yaw);
  return [
    site.worldX + local[0] * c + local[2] * s,
    site.worldY + local[1],
    site.worldZ - local[0] * s + local[2] * c,
  ];
}

// Use the oriented lot footprint: arrival at a large facility must load its model.
export function distanceToSiteLot(site:Pick<AppearanceSiteEntry,'position'|'yaw'|'lot'>,worldX:number,worldZ:number):number {
  const dx=worldX-site.position[0],dz=worldZ-site.position[1];
  const c=Math.cos(site.yaw),s=Math.sin(site.yaw);
  const x=dx*c-dz*s,z=dx*s+dz*c;
  return Math.hypot(Math.max(0,Math.abs(x)-site.lot[0]/2),Math.max(0,Math.abs(z)-site.lot[1]/2));
}

export function compileSiteMetadata(
  entry: AppearanceSiteEntry,
  worldY: number,
  meta: SiteMetadata,
): CompiledSiteCollision {
  const solid: LocalAabb[] = [];
  const walkable: LocalAabb[] = [];
  let maxDist = Math.hypot(entry.lot[0], entry.lot[1]) * 0.5;
  const localBounds = { minX: -entry.lot[0] / 2, maxX: entry.lot[0] / 2, minZ: -entry.lot[1] / 2, maxZ: entry.lot[1] / 2 };

  for (const box of meta.colliderBoxes) {
    const [cx, cy, cz] = box.center;
    const [sx, sy, sz] = box.size;
    if (sx <= 0 || sy <= 0 || sz <= 0) continue;
    const aabb: LocalAabb = {
      role: box.role,
      minX: cx - sx / 2,
      maxX: cx + sx / 2,
      minY: cy - sy / 2,
      maxY: cy + sy / 2,
      minZ: cz - sz / 2,
      maxZ: cz + sz / 2,
    };
    const cornerR = Math.hypot(Math.abs(cx) + sx / 2, Math.abs(cz) + sz / 2);
    if (cornerR > maxDist) maxDist = cornerR;

    const r = box.role;
    if (WALKABLE_RE.test(r)) {
      walkable.push(aabb);
    } else if (NON_SOLID_OVERHEAD_RE.test(r)) {
      continue;
    } else if (SOLID_RE.test(r)) {
      solid.push(aabb);
    }
  }

  // A bounding circle is only a broad-phase test. Do not replace base collision
  // in neighboring roads or lots; include physical geometry extending past the plot.
  for (const b of [...solid, ...walkable]) {
    localBounds.minX = Math.min(localBounds.minX, b.minX);
    localBounds.maxX = Math.max(localBounds.maxX, b.maxX);
    localBounds.minZ = Math.min(localBounds.minZ, b.minZ);
    localBounds.maxZ = Math.max(localBounds.maxZ, b.maxZ);
  }
  return {
    id: entry.id,
    worldX: entry.position[0],
    worldY,
    worldZ: entry.position[1],
    yaw: entry.yaw,
    cosNegYaw: Math.cos(-entry.yaw),
    sinNegYaw: Math.sin(-entry.yaw),
    radius: maxDist + 2,
    localBounds,
    solid,
    walkable,
    lightAnchorsLocal: meta.interiorLightingAnchors ?? [],
  };
}

export interface SiteCollisionResult {
  insideLot: boolean;
  blocked: boolean;
  floorY: number | null;
  hitRole: string | null;
}

export function querySiteCollision(
  site: CompiledSiteCollision,
  worldX: number,
  worldFeetY: number,
  worldZ: number,
  playerRadius = 0.45,
): SiteCollisionResult {
  const dist = Math.hypot(worldX - site.worldX, worldZ - site.worldZ);
  if (dist > site.radius + playerRadius) {
    return { insideLot: false, blocked: false, floorY: null, hitRole: null };
  }

  const [lx, lz] = toLocalXZ(site, worldX, worldZ);
  const bounds = site.localBounds;
  if (lx < bounds.minX - playerRadius || lx > bounds.maxX + playerRadius ||
      lz < bounds.minZ - playerRadius || lz > bounds.maxZ + playerRadius) {
    return { insideLot: false, blocked: false, floorY: null, hitRole: null };
  }
  const localFeetY = worldFeetY - site.worldY;
  const localHeadY = localFeetY + PLAYER_HEIGHT_M;

  let bestFloorLocalY: number | null = null;
  for (const w of site.walkable) {
    if (lx < w.minX - playerRadius * 0.25 || lx > w.maxX + playerRadius * 0.25) continue;
    if (lz < w.minZ - playerRadius * 0.25 || lz > w.maxZ + playerRadius * 0.25) continue;
    if (w.maxY <= localFeetY + STEP_UP_HEIGHT_M && w.maxY >= localFeetY - 2.2) {
      if (bestFloorLocalY === null || w.maxY > bestFloorLocalY) {
        bestFloorLocalY = w.maxY;
      }
    }
  }

  const effFeetY = bestFloorLocalY !== null ? bestFloorLocalY : localFeetY;

  for (const b of site.solid) {
    if (b.maxY <= effFeetY + 0.12) continue;
    if (b.minY >= localHeadY - 0.08) continue;
    if (
      lx >= b.minX - playerRadius &&
      lx <= b.maxX + playerRadius &&
      lz >= b.minZ - playerRadius &&
      lz <= b.maxZ + playerRadius
    ) {
      return {
        insideLot: true,
        blocked: true,
        floorY: bestFloorLocalY !== null ? site.worldY + bestFloorLocalY : null,
        hitRole: b.role,
      };
    }
  }

  return {
    insideLot: true,
    blocked: false,
    floorY: bestFloorLocalY !== null ? site.worldY + bestFloorLocalY : null,
    hitRole: null,
  };
}

export function pickNearestInteriorLights(
  sites: Iterable<CompiledSiteCollision>,
  refX: number,
  refY: number,
  refZ: number,
  maxLights = MAX_ACTIVE_INTERIOR_LIGHTS,
  maxDist = 65,
): [number, number, number][] {
  const candidates: { pos: [number, number, number]; d2: number }[] = [];
  const maxD2 = maxDist * maxDist;

  for (const site of sites) {
    if (site.lightAnchorsLocal.length === 0) continue;
    const siteDist = Math.hypot(site.worldX - refX, site.worldZ - refZ);
    if (siteDist > site.radius + maxDist) continue;

    for (const anchor of site.lightAnchorsLocal) {
      const world = toWorldXYZ(site, anchor);
      const dx = world[0] - refX;
      const dy = world[1] - refY;
      const dz = world[2] - refZ;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 <= maxD2) {
        candidates.push({ pos: world, d2 });
      }
    }
  }

  candidates.sort((a, b) => a.d2 - b.d2);
  return candidates.slice(0, maxLights).map((c) => c.pos);
}

export function evictAppearanceCacheIds<T extends { id: string; bytes: number; dist: number }>(
  items: T[],
  maxCount = MAX_LOADED_APPEARANCE_GLBS,
  maxBytes = MAX_LOADED_APPEARANCE_BYTES,
  evictRadius = APPEARANCE_EVICT_RADIUS,
): string[] {
  const toEvict: string[] = [];
  const remaining: T[] = [];

  for (const item of items) {
    if (item.dist > evictRadius) {
      toEvict.push(item.id);
    } else {
      remaining.push(item);
    }
  }

  remaining.sort((a, b) => b.dist - a.dist);
  let totalBytes = remaining.reduce((sum, x) => sum + x.bytes, 0);

  while (remaining.length > maxCount || totalBytes > maxBytes) {
    const victim = remaining.shift();
    if (!victim) break;
    toEvict.push(victim.id);
    totalBytes -= victim.bytes;
  }

  return toEvict;
}
