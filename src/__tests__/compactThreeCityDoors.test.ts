import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { regionHeight } from '../region/compactRegion';
import {
  compileSiteMetadata,
  querySiteCollision,
  toWorldXYZ,
  type AppearanceRegistry,
  type SiteMetadata,
} from '../region/siteMetadata';

const registry = JSON.parse(
  readFileSync('public/models/blender/compact-region/appearance-site-registry.json', 'utf8'),
) as AppearanceRegistry;

const REPRESENTATIVE_THREE_CITY_SITES = [
  { city: 'freecity', id: 'personal-hq' },
  { city: 'harbor', id: 'harbor-civic-regional-railway-station' },
  { city: 'hillcrest', id: 'hillcrest-oldtown-regional-railway-station' },
] as const;

describe('representative 3-city site doorway vs solid wall checks', () => {
  for (const { city, id } of REPRESENTATIVE_THREE_CITY_SITES) {
    it(`verifies solid wall blocking, clear doorway lintel, and walkable stair tread for ${city} (${id})`, () => {
      const entry = registry.sites.find((s) => s.id === id);
      expect(entry).toBeDefined();
      expect(entry!.city).toBe(city);

      const meta = JSON.parse(
        readFileSync(`public/models/blender/compact-region/appearance-metadata/${id}.json`, 'utf8'),
      ) as SiteMetadata;
      const worldY = regionHeight(entry!.position[0], entry!.position[1]);
      const compiled = compileSiteMetadata(entry!, worldY, meta);

      const wall = compiled.solid.find((b) => /pier|wall/i.test(b.role) && b.minY < 1.2 && b.maxY > 1.2);
      expect(wall).toBeDefined();
      const wallWorld = toWorldXYZ(compiled, [
        (wall!.minX + wall!.maxX) / 2,
        (wall!.minY + wall!.maxY) / 2,
        (wall!.minZ + wall!.maxZ) / 2,
      ]);
      expect(querySiteCollision(compiled, wallWorld[0], worldY, wallWorld[2], 0.45).blocked).toBe(true);

      const lintel = meta.colliderBoxes.find((b) => /lintel/i.test(b.role));
      if (lintel) {
        const doorFloorWorld = toWorldXYZ(compiled, [lintel.center[0], 0.2, lintel.center[2]]);
        const doorCheck = querySiteCollision(compiled, doorFloorWorld[0], worldY, doorFloorWorld[2], 0.35);
        expect(doorCheck.hitRole ?? '').not.toMatch(/lintel/i);
      }

      const tread = compiled.walkable.find((w) => /stair tread/i.test(w.role) && w.maxY <= 0.44);
      expect(tread).toBeDefined();
      const treadWorld = toWorldXYZ(compiled, [
        (tread!.minX + tread!.maxX) / 2,
        tread!.maxY,
        (tread!.minZ + tread!.maxZ) / 2,
      ]);
      const step = querySiteCollision(compiled, treadWorld[0], worldY, treadWorld[2], 0.35);
      expect(step.insideLot).toBe(true);
      expect(step.floorY).not.toBeNull();
      expect(step.floorY!).toBeGreaterThan(worldY);
    });
  }
});
