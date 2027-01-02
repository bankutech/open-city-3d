import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { regionHeight, validateRegion, type RegionPlan } from '../region/compactRegion';
import { getDoorOpenAmount, getStationRamp, sampleStationRamp } from '../region/regionRuntime';
import {
  MAX_ACTIVE_INTERIOR_LIGHTS,
  MAX_LOADED_APPEARANCE_BYTES,
  MAX_LOADED_APPEARANCE_GLBS,
  PRIORITY_LANDMARK_IDS,
  compileSiteMetadata,
  distanceToSiteLot,
  evictAppearanceCacheIds,
  pickNearestInteriorLights,
  querySiteCollision,
  toLocalXZ,
  toWorldXYZ,
  type AppearanceRegistry,
  type SiteMetadata,
} from '../region/siteMetadata';

const plan = JSON.parse(readFileSync('public/models/blender/compact-region/layout.json', 'utf8')) as RegionPlan;
const [t1, t2] = validateRegion(plan);
const registry = JSON.parse(
  readFileSync('public/models/blender/compact-region/appearance-site-registry.json', 'utf8'),
) as AppearanceRegistry;

describe('compact appearance integration', () => {
  it('verifies all 650 appearance assets and 11 priority landmarks in the registry', () => {
    expect(registry.count).toBe(650);
    expect(registry.sites).toHaveLength(650);
    expect(registry.assetBytes).toBe(registry.sites.reduce((sum,s)=>sum+s.bytes,0));
    expect(registry.assetBytes).toBeLessThan(950*1024*1024);
    for (const id of PRIORITY_LANDMARK_IDS) {
      expect(registry.sites.some((s) => s.id === id)).toBe(true);
    }
  });

  it('streams the airport at its original entrance and retains it across the full lot',()=>{
    const airport=registry.sites.find(s=>s.id==='fac-freecity-intl-airport')!;
    const [ex,ez]=airport.entryWorldXZ;
    expect(Math.hypot(ex-airport.position[0],ez-airport.position[1])).toBeGreaterThan(320);
    expect(distanceToSiteLot(airport,ex,ez)).toBeLessThan(.01);
    expect(distanceToSiteLot(airport,...airport.position)).toBe(0);
    expect(distanceToSiteLot(airport,airport.position[0]+2000,airport.position[1])).toBeGreaterThan(320);
    const raceway=registry.sites.find(s=>s.id==='fac-freecity-drift-circuit')!;
    expect(distanceToSiteLot(raceway,...raceway.entryWorldXZ)).toBeLessThan(.01);
  });
  it('round-trips world and GLB-local coordinates with exact registered yaw', () => {
    const entry = registry.sites.find((s) => s.id === 'personal-hq')!;
    const meta = JSON.parse(
      readFileSync(`public/models/blender/compact-region/appearance-metadata/${entry.id}.json`, 'utf8'),
    ) as SiteMetadata;
    const compiled = compileSiteMetadata(entry, regionHeight(entry.position[0], entry.position[1]), meta);

    const world = toWorldXYZ(compiled, [12.5, 1.2, -7.75]);
    const [lx, lz] = toLocalXZ(compiled, world[0], world[2]);
    expect(lx).toBeCloseTo(12.5, 4);
    expect(lz).toBeCloseTo(-7.75, 4);
  });

  it('blocks solid walls while keeping overhead doorway lintels clear and stair treads walkable', () => {
    const entry = registry.sites.find((s) => s.id === 'fac-meridian-rail-junction')!;
    const meta = JSON.parse(
      readFileSync(`public/models/blender/compact-region/appearance-metadata/${entry.id}.json`, 'utf8'),
    ) as SiteMetadata;
    const worldY = regionHeight(entry.position[0], entry.position[1]);
    const compiled = compileSiteMetadata(entry, worldY, meta);

    expect(compiled.solid.length).toBeGreaterThan(20);
    expect(compiled.walkable.length).toBeGreaterThan(10);
    expect(compiled.solid.some((b) => /lintel/i.test(b.role))).toBe(false);

    const wall = compiled.solid.find((b) => /pier|wall/i.test(b.role) && b.minY < 1.2 && b.maxY > 1.2)!;
    const wallWorld = toWorldXYZ(compiled, [
      (wall.minX + wall.maxX) / 2,
      (wall.minY + wall.maxY) / 2,
      (wall.minZ + wall.maxZ) / 2,
    ]);
    const hit = querySiteCollision(compiled, wallWorld[0], worldY, wallWorld[2], 0.45);
    expect(hit.blocked).toBe(true);

    const tread = compiled.walkable.find((w) => /stair tread/i.test(w.role) && w.maxY <= 0.44)!;
    const treadWorld = toWorldXYZ(compiled, [
      (tread.minX + tread.maxX) / 2,
      tread.maxY,
      (tread.minZ + tread.maxZ) / 2,
    ]);
    const step = querySiteCollision(compiled, treadWorld[0], worldY, treadWorld[2], 0.35);
    expect(step.insideLot).toBe(true);
    expect(step.floorY).not.toBeNull();
    expect(step.floorY!).toBeGreaterThan(worldY);
  });

  it('enforces bounded LRU eviction by both count and byte budget', () => {
    const items = Array.from({ length: 10 }, (_, i) => ({
      id: `site-${i}`,
      bytes: 7 * 1024 * 1024,
      dist: 100 + i * 25,
    }));
    const evicted = evictAppearanceCacheIds(items, MAX_LOADED_APPEARANCE_GLBS, MAX_LOADED_APPEARANCE_BYTES, 320);
    const survivors = items.filter((x) => !evicted.includes(x.id));
    const totalBytes = survivors.reduce((s, x) => s + x.bytes, 0);
    expect(survivors.length).toBeLessThanOrEqual(MAX_LOADED_APPEARANCE_GLBS);
    expect(totalBytes).toBeLessThanOrEqual(MAX_LOADED_APPEARANCE_BYTES);
  });

  it('caps active interior light anchors to Snapdragon X budget', () => {
    const entry = registry.sites.find((s) => s.id === 'personal-hq')!;
    const meta = JSON.parse(
      readFileSync(`public/models/blender/compact-region/appearance-metadata/${entry.id}.json`, 'utf8'),
    ) as SiteMetadata;
    const worldY = regionHeight(entry.position[0], entry.position[1]);
    const compiled = compileSiteMetadata(entry, worldY, meta);
    const first = toWorldXYZ(compiled, compiled.lightAnchorsLocal[0]);
    const picked = pickNearestInteriorLights([compiled], first[0], first[1], first[2], MAX_ACTIVE_INTERIOR_LIGHTS, 65);
    expect(picked.length).toBeGreaterThan(0);
    expect(picked.length).toBeLessThanOrEqual(MAX_ACTIVE_INTERIOR_LIGHTS);
  });

  it('connects surface plazas to T1 and T2 platforms via continuous walkable ramps', () => {
    for (const svc of [t1, t2]) {
      const ramp = getStationRamp(svc, 0);
      const start = sampleStationRamp(ramp, ramp.startX, ramp.startZ);
      const mid = sampleStationRamp(ramp, (ramp.startX + ramp.endX) / 2, (ramp.startZ + ramp.endZ) / 2);
      const end = sampleStationRamp(ramp, ramp.endX, ramp.endZ);
      expect(start.onRamp).toBe(true);
      expect(mid.onRamp).toBe(true);
      expect(end.onRamp).toBe(true);
      expect(start.y).toBeCloseTo(ramp.startY, 2);
      expect(end.y).toBeCloseTo(ramp.endY, 2);
    }
  });

  it('animates coach doors smoothly open at arrival and closed before departure', () => {
    const dwell = t2.phases.find((p) => p.dwell && p.from === 0)!;
    const move = t2.phases.find((p) => !p.dwell && p.from === 0)!;
    expect(getDoorOpenAmount(t2, dwell.start)).toBe(0);
    expect(getDoorOpenAmount(t2, dwell.start + 0.8)).toBeGreaterThan(0.2);
    expect(getDoorOpenAmount(t2, dwell.start + 0.8)).toBeLessThan(0.9);
    expect(getDoorOpenAmount(t2, dwell.start + 4)).toBe(1);
    expect(getDoorOpenAmount(t2, dwell.end - 0.5)).toBeLessThan(0.5);
    expect(getDoorOpenAmount(t2, move.start + 2)).toBe(0);
  });
});
