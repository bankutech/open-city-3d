import { beforeAll, describe, expect, it } from 'vitest';
import { BLOCK_COORDS, ROAD_COORDS, ROAD_WIDTH, hasLandmarkOnBlock } from '../config/cityLayout';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { CIVIC_LOTS, civicLotDoorPoint, getCivicLot } from '../config/civicLots';
import { ensureCollisionGrid, queryNearbyColliders } from '../physics/cityCollision';
import { useGroceryStore } from '../store/useGroceryStore';

const grocery = getCivicLot('city-grocery')!;

describe('civic lot placement', () => {
  it('sits on a real block coordinate and claims that block', () => {
    expect(BLOCK_COORDS).toContain(grocery.blockX);
    expect(BLOCK_COORDS).toContain(grocery.blockZ);
    expect(hasLandmarkOnBlock(grocery.blockX, grocery.blockZ)).toBe(true);
  });

  it('keeps clear of every existing landmark destination', () => {
    for (const d of BUILDING_DESTINATIONS) {
      const inside =
        Math.abs(d.position[0] - grocery.blockX) < grocery.width / 2 + 20 &&
        Math.abs(d.position[2] - grocery.blockZ) < grocery.depth / 2 + 45;
      expect(inside, d.id).toBe(false);
    }
  });

  it('keeps the lot and its parking clear of the road bands', () => {
    // Parking runs 27 m in front of the storefront, toward -Z.
    const minX = grocery.blockX - grocery.width / 2 - 7;
    const maxX = grocery.blockX + grocery.width / 2 + 7;
    const minZ = grocery.blockZ - grocery.depth / 2 - 27;
    const maxZ = grocery.blockZ + grocery.depth / 2;
    const margin = ROAD_WIDTH / 2 + 4;
    for (const rx of ROAD_COORDS) {
      const overlaps = rx > minX - margin && rx < maxX + margin;
      expect(overlaps, `road x=${rx}`).toBe(false);
    }
    for (const rz of ROAD_COORDS) {
      const overlaps = rz > minZ - margin && rz < maxZ + margin;
      expect(overlaps, `road z=${rz}`).toBe(false);
    }
  });

  it('gives the shopper a standing point just outside the glass, not inside the wall', () => {
    const [dx, dz] = civicLotDoorPoint(grocery);
    const frontWallZ = grocery.blockZ - grocery.depth / 2;
    expect(dz).toBeLessThan(frontWallZ);
    expect(frontWallZ - dz).toBeGreaterThanOrEqual(1);
    expect(Math.abs(dx - grocery.blockX)).toBeLessThan(1);
    expect(grocery.promptRadius).toBeGreaterThan(1.5);
  });

  it('exposes unique civic lot ids', () => {
    const ids = CIVIC_LOTS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('civic lot collision', () => {
  beforeAll(() => {
    ensureCollisionGrid();
  });

  it('blocks walking through the store shell', () => {
    const hits = queryNearbyColliders(grocery.blockX, grocery.blockZ, 2);
    expect(hits.some((b) => b.id === 'city-grocery')).toBe(true);
  });

  it('leaves the door standing point outside the store footprint plus player radius', () => {
    // queryNearbyColliders is a broad-phase grid lookup, so test the geometry directly.
    const PLAYER_RADIUS_M = 0.4;
    const [dx, dz] = civicLotDoorPoint(grocery);
    const minX = grocery.blockX - grocery.width / 2 - PLAYER_RADIUS_M;
    const maxX = grocery.blockX + grocery.width / 2 + PLAYER_RADIUS_M;
    const minZ = grocery.blockZ - grocery.depth / 2 - PLAYER_RADIUS_M;
    const maxZ = grocery.blockZ + grocery.depth / 2 + PLAYER_RADIUS_M;
    const inside = dx > minX && dx < maxX && dz > minZ && dz < maxZ;
    expect(inside).toBe(false);
  });
});

describe('shop proximity state', () => {
  it('records and clears the nearby shop id', () => {
    useGroceryStore.getState().setNearShop('city-grocery');
    expect(useGroceryStore.getState().nearShop).toBe('city-grocery');
    useGroceryStore.getState().setNearShop(null);
    expect(useGroceryStore.getState().nearShop).toBeNull();
  });
});
