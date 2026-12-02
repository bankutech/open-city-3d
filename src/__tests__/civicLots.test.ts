import { beforeAll, describe, expect, it } from 'vitest';
import { BLOCK_COORDS, ROAD_COORDS, ROAD_WIDTH, hasLandmarkOnBlock } from '../config/cityLayout';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { CIVIC_LOTS, civicLotDoorPoint, getCivicLot, type CivicKind } from '../config/civicLots';
import { ensureCollisionGrid, queryNearbyColliders } from '../physics/cityCollision';
import { useGroceryStore } from '../store/useGroceryStore';
const REQUIRED_KINDS: CivicKind[] = [
    'supermarket', 'hospital', 'police-station', 'fire-station', 'restaurant', 'cafe',
    'shopping-mall', 'school', 'apartments', 'hotel', 'office', 'bank', 'petrol-station',
    'park', 'bus-stop', 'railway-station', 'nightclub', 'parking-garage', 'industrial',
];
describe('civic lot set', () => {
    it('covers every requested building category', () => {
        const kinds = new Set(CIVIC_LOTS.map((l) => l.kind));
        for (const k of REQUIRED_KINDS)
            expect(kinds.has(k), k).toBe(true);
    });
    it('gives every lot a unique id and a unique block', () => {
        const ids = CIVIC_LOTS.map((l) => l.id);
        const blocks = CIVIC_LOTS.map((l) => `${l.blockX},${l.blockZ}`);
        expect(new Set(ids).size).toBe(ids.length);
        expect(new Set(blocks).size).toBe(blocks.length);
    });
    it('places every lot on a real block coordinate that the procedural city leaves empty', () => {
        for (const lot of CIVIC_LOTS) {
            expect(BLOCK_COORDS).toContain(lot.blockX);
            expect(BLOCK_COORDS).toContain(lot.blockZ);
            expect(hasLandmarkOnBlock(lot.blockX, lot.blockZ), lot.id).toBe(true);
        }
    });
    it('keeps every lot clear of every existing landmark destination', () => {
        for (const lot of CIVIC_LOTS) {
            for (const d of BUILDING_DESTINATIONS) {
                const inside = Math.abs(d.position[0] - lot.blockX) < lot.width / 2 + 20 &&
                    Math.abs(d.position[2] - lot.blockZ) < lot.depth / 2 + 45;
                expect(inside, `${lot.id} vs ${d.id}`).toBe(false);
            }
        }
    });
    it('keeps every lot and its parking clear of the road bands', () => {
        const margin = ROAD_WIDTH / 2 + 4;
        for (const lot of CIVIC_LOTS) {
            const minX = lot.blockX - lot.width / 2 - 7;
            const maxX = lot.blockX + lot.width / 2 + 7;
            const minZ = lot.blockZ - lot.depth / 2 - 27;
            const maxZ = lot.blockZ + lot.depth / 2;
            for (const rx of ROAD_COORDS)
                expect(rx > minX - margin && rx < maxX + margin, `${lot.id} x=${rx}`).toBe(false);
            for (const rz of ROAD_COORDS)
                expect(rz > minZ - margin && rz < maxZ + margin, `${lot.id} z=${rz}`).toBe(false);
        }
    });
    it('gives every lot a shopper standing point just outside its front wall', () => {
        for (const lot of CIVIC_LOTS) {
            const [dx, dz] = civicLotDoorPoint(lot);
            const frontWallZ = lot.blockZ - lot.depth / 2;
            expect(dz, lot.id).toBeLessThan(frontWallZ);
            expect(frontWallZ - dz, lot.id).toBeGreaterThanOrEqual(1);
            expect(Math.abs(dx - lot.blockX), lot.id).toBeLessThan(1);
        }
    });
    it('marks only the supermarket as interactive until other interiors exist', () => {
        const interactive = CIVIC_LOTS.filter((l) => l.interactive).map((l) => l.id);
        expect(interactive).toEqual(['city-grocery']);
    });
});
describe('civic lot collision', () => {
    beforeAll(() => {
        ensureCollisionGrid();
    });
    it('gives every lot a solid collider over its footprint', () => {
        for (const lot of CIVIC_LOTS) {
            const hits = queryNearbyColliders(lot.blockX, lot.blockZ, 2);
            expect(hits.some((b) => b.id === lot.id || b.id.startsWith(`${lot.id}#`)), lot.id).toBe(true);
        }
    });
    it('keeps every door standing point outside its footprint plus player radius', () => {
        const PLAYER_RADIUS_M = 0.4;
        for (const lot of CIVIC_LOTS) {
            const [dx, dz] = civicLotDoorPoint(lot);
            const inside = dx > lot.blockX - lot.width / 2 - PLAYER_RADIUS_M &&
                dx < lot.blockX + lot.width / 2 + PLAYER_RADIUS_M &&
                dz > lot.blockZ - lot.depth / 2 - PLAYER_RADIUS_M &&
                dz < lot.blockZ + lot.depth / 2 + PLAYER_RADIUS_M;
            expect(inside, lot.id).toBe(false);
        }
    });
});
describe('shop proximity state', () => {
    it('records and clears the nearby shop id', () => {
        const grocery = getCivicLot('city-grocery');
        expect(grocery).toBeDefined();
        useGroceryStore.getState().setNearShop('city-grocery');
        expect(useGroceryStore.getState().nearShop).toBe('city-grocery');
        useGroceryStore.getState().setNearShop(null);
        expect(useGroceryStore.getState().nearShop).toBeNull();
    });
});
import { CIVIC_KIND_INFO, getCivicKindInfo } from '../config/civicLots';
describe('door information for every civic building', () => {
    it('has hours and at least one service for every kind', () => {
        for (const lot of CIVIC_LOTS) {
            const info = getCivicKindInfo(lot.kind);
            expect(info.label.length, lot.id).toBeGreaterThan(0);
            expect(info.hours.length, lot.id).toBeGreaterThan(0);
            expect(info.services.length, lot.id).toBeGreaterThan(0);
        }
    });
    it('covers every kind in the data table', () => {
        for (const lot of CIVIC_LOTS)
            expect(CIVIC_KIND_INFO[lot.kind], lot.kind).toBeDefined();
    });
    it('opens and closes the info card through the store', () => {
        useGroceryStore.getState().setInfoFor('hospital-480-480');
        expect(useGroceryStore.getState().infoFor).toBe('hospital-480-480');
        useGroceryStore.getState().setInfoFor(null);
        expect(useGroceryStore.getState().infoFor).toBeNull();
    });
});
