import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ALL_PLACE_SUBTYPES, PLACE_CATEGORIES, worldToGeo, } from '../config/cityCatalog';
import { BAYVIEW_ISLAND_CENTER, BAYVIEW_ISLAND_RADIUS, ROAD_COORDS, ROAD_WIDTH, } from '../config/cityLayout';
import { CIVIC_LOTS } from '../config/civicLots';
import { ALL_CITY_PLACES, filterCityPlaces, getCityPlaceById, pickCityPlaceByRay, placeToRouteTarget, } from '../config/cityPlaces';
import { CITY_FACILITIES } from '../config/cityPlacesData';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { computeCityRoute } from '../navigation/pathfinder';
import { ensureCollisionGrid, queryNearbyColliders, resolveWorldMovement } from '../physics/cityCollision';
import { INITIAL_PARKED_VEHICLES } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
function boxesOverlap(ax: number, az: number, aw: number, ad: number, bx: number, bz: number, bw: number, bd: number, pad = 0): boolean {
    return (Math.abs(ax - bx) < (aw + bw) * 0.5 + pad &&
        Math.abs(az - bz) < (ad + bd) * 0.5 + pad);
}
describe('complete 16-category city places catalog', () => {
    it('covers all 16 master categories and every single requested sub-type', () => {
        expect(PLACE_CATEGORIES.length).toBe(16);
        const categories = new Set(ALL_CITY_PLACES.map((p) => p.category));
        for (const c of PLACE_CATEGORIES) {
            expect(categories.has(c.id), `Missing category: ${c.id}`).toBe(true);
        }
        const subTypes = new Set(ALL_CITY_PLACES.map((p) => p.subType));
        for (const st of ALL_PLACE_SUBTYPES) {
            expect(subTypes.has(st), `Missing subType: ${st}`).toBe(true);
        }
        const requiredNewSubTypes = [
            'blood-bank',
            'preschool',
            'disaster-management',
            'theatre',
            'amusement-park',
            'club',
            'event-venue',
            'lodge',
            'guest-house',
            'residential-street',
            'car-showroom',
            'bike-showroom',
            'garage',
            'car-wash',
            'tourist-attraction',
            'monument',
            'museum',
            'heritage-site',
            'viewpoint',
            'salon',
            'spa',
            'laundry',
            'pet-shop',
            'courier-office',
            'race-track',
        ] as const;
        for (const st of requiredNewSubTypes) {
            expect(subTypes.has(st), `Expected subType missing: ${st}`).toBe(true);
        }
    });
    it('assigns unique IDs, valid geographic coordinates, hours, and services to every place', () => {
        const ids = ALL_CITY_PLACES.map((p) => p.id);
        expect(new Set(ids).size).toBe(ids.length);
        const origin = worldToGeo(0, 0);
        expect(origin.lat).toBeCloseTo(25.7617, 4);
        expect(origin.lon).toBeCloseTo(-80.1918, 4);
        for (const p of ALL_CITY_PLACES) {
            expect(p.name.length).toBeGreaterThan(2);
            expect(p.street.length).toBeGreaterThan(2);
            expect(p.hours.length).toBeGreaterThan(2);
            expect(p.services.length).toBeGreaterThan(0);
            expect(Number.isFinite(p.geo.lat)).toBe(true);
            expect(Number.isFinite(p.geo.lon)).toBe(true);
            expect(p.geo.formatted).toContain('°');
        }
    });
    it('keeps every new facility clear of roads, landmarks, civic lots, and other facilities', () => {
        const halfRoad = ROAD_WIDTH * 0.5 + 1.0;
        for (let i = 0; i < CITY_FACILITIES.length; i++) {
            const a = CITY_FACILITIES[i];
            if (a.x >= 605) {
                expect(a.x - a.w * 0.5, `${a.id} stays east of city grid`).toBeGreaterThan(605);
            }
            else if (a.x <= -605) {
                expect(a.x + a.w * 0.5, `${a.id} stays west of city grid`).toBeLessThan(-605);
            }
            else if (a.z < 520) {
                for (const rx of ROAD_COORDS) {
                    expect(Math.abs(a.x - rx) < a.w * 0.5 + halfRoad, `${a.id} overlaps N-S road ${rx}`).toBe(false);
                }
                for (const rz of ROAD_COORDS) {
                    if (rz > 430)
                        continue;
                    expect(Math.abs(a.z - rz) < a.d * 0.5 + halfRoad, `${a.id} overlaps E-W road ${rz}`).toBe(false);
                }
            }
            else {
                const dist = Math.hypot(Math.abs(a.x - BAYVIEW_ISLAND_CENTER[0]) + a.w * 0.5, Math.abs(a.z - BAYVIEW_ISLAND_CENTER[1]) + a.d * 0.5);
                expect(dist, `${a.id} stays on Bayview Island`).toBeLessThan(BAYVIEW_ISLAND_RADIUS);
            }
            for (let j = i + 1; j < CITY_FACILITIES.length; j++) {
                const b = CITY_FACILITIES[j];
                expect(boxesOverlap(a.x, a.z, a.w, a.d, b.x, b.z, b.w, b.d), `${a.id} overlaps ${b.id}`).toBe(false);
            }
            for (const lm of BUILDING_DESTINATIONS) {
                expect(boxesOverlap(a.x, a.z, a.w, a.d, lm.position[0], lm.position[2], lm.size[0], lm.size[2]), `${a.id} overlaps landmark ${lm.id}`).toBe(false);
            }
            for (const lot of CIVIC_LOTS) {
                const lotCenterZ = lot.blockZ - 12;
                const lotDepthWithApron = lot.depth + 26;
                expect(boxesOverlap(a.x, a.z, a.w, a.d, lot.blockX, lotCenterZ, lot.width, lotDepthWithApron), `${a.id} overlaps civic lot ${lot.id}`).toBe(false);
            }
        }
    });
    it('registers solid facility colliders without duplicates and keeps entrances outside walls', () => {
        ensureCollisionGrid();
        const ids = queryNearbyColliders(0, 0, 900).map((c) => c.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const p of ALL_CITY_PLACES) {
            if (p.source !== 'facility' || !p.solidCollider)
                continue;
            const [ex, ez] = p.entrance;
            const inside = Math.abs(ex - p.position[0]) < p.size[0] * 0.5 + 0.3 &&
                Math.abs(ez - p.position[2]) < p.size[2] * 0.5 + 0.3;
            expect(inside, `${p.id} entrance inside own collider`).toBe(false);
        }
    });
    it('supports search by name and category, 3D ray picking, race track driving bounds, and vehicle fleet', () => {
        expect(filterCityPlaces('temple', 'all').length).toBe(0);
        expect(filterCityPlaces('church', 'all').length).toBe(0);
        expect(filterCityPlaces('mosque', 'all').length).toBe(0);
        expect(filterCityPlaces('gurudwara', 'all').length).toBe(0);
        expect(filterCityPlaces('monastery', 'all').length).toBe(0);
        expect(filterCityPlaces('Drift Raceway', 'recreation').some((p) => p.subType === 'race-track')).toBe(true);
        expect(filterCityPlaces('', 'healthcare').length).toBeGreaterThanOrEqual(8);
        expect(filterCityPlaces('', 'emergency').some((p) => p.subType === 'disaster-management')).toBe(true);
        expect(filterCityPlaces('', 'tourism').some((p) => p.subType === 'museum')).toBe(true);
        expect(filterCityPlaces('Amusement', 'entertainment').some((p) => p.subType === 'amusement-park')).toBe(true);
        expect(filterCityPlaces('Car Wash', 'automotive').some((p) => p.subType === 'car-wash')).toBe(true);
        const classes = new Set(INITIAL_PARKED_VEHICLES.map((v) => v.vehicleClass));
        expect(classes.has('drift')).toBe(true);
        expect(classes.has('motorcycle')).toBe(true);
        expect(classes.has('bicycle')).toBe(true);
        expect(classes.has('ambulance')).toBe(true);
        const [bridgeX, bridgeZ] = resolveWorldMovement(580, 0, 1.75, 0.04);
        expect(bridgeX).toBe(580);
        expect(bridgeZ).toBe(0);
        const [trackX, trackZ] = resolveWorldMovement(634, 22, 1.75, 0.06);
        expect(trackX).toBe(634);
        expect(trackZ).toBe(22);
        const [airportX, airportZ] = resolveWorldMovement(-1050, -60, 1.75, 0.04);
        expect(airportX).toBe(-1050);
        expect(airportZ).toBe(-60);
        const store = useGameStore.getState();
        const initialCash = store.playerCash;
        const initialBank = store.bankBalance;
        store.withdrawCash(500);
        expect(useGameStore.getState().playerCash).toBe(initialCash + 500);
        expect(useGameStore.getState().bankBalance).toBe(initialBank - 500);
        store.depositCash(500);
        expect(useGameStore.getState().playerCash).toBe(initialCash);
        expect(useGameStore.getState().bankBalance).toBe(initialBank);
        store.robBank('Downtown Reserve Bank');
        expect(useGameStore.getState().policePursuitActive).toBe(true);
        expect(useGameStore.getState().wantedLevel).toBeGreaterThanOrEqual(2);
        expect(useGameStore.getState().stolenLoot).toBe(2500);
        store.arrestPlayer();
        expect(useGameStore.getState().policePursuitActive).toBe(false);
        expect(useGameStore.getState().wantedLevel).toBe(0);
        expect(useGameStore.getState().stolenLoot).toBe(0);
        const culturalHall = getCityPlaceById('fac-midtown-cultural-hall')!;
        expect(culturalHall).toBeDefined();
        const ox = culturalHall.position[0];
        const oy = 6;
        const oz = culturalHall.position[2] + 45;
        const hit = pickCityPlaceByRay(ox, oy, oz, 0, 0, -1);
        expect(hit?.id).toBe(culturalHall.id);
        const islandResort = getCityPlaceById('fac-bayview-island-resort')!;
        const route = computeCityRoute(0, 60, placeToRouteTarget(islandResort), true);
        expect(route.points.length).toBeGreaterThanOrEqual(3);
        expect(route.distanceMeters).toBeGreaterThan(700);
        useGameStore.getState().setSelectedPlaceId(culturalHall.id);
        expect(useGameStore.getState().selectedPlaceId).toBe(culturalHall.id);
        useGameStore.getState().setSelectedPlaceId(null);
    });
    it('picks clicked 3D buildings accurately from PerspectiveCamera raycaster', () => {
        const cam = new THREE.PerspectiveCamera(60, 1280 / 800, 0.25, 2800);
        cam.position.set(-381, 2.46, -166.2);
        cam.lookAt(-381, 2.53, -159);
        cam.updateMatrixWorld();
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(0, 0), cam);
        const hitHall = pickCityPlaceByRay(raycaster.ray.origin.x, raycaster.ray.origin.y, raycaster.ray.origin.z, raycaster.ray.direction.x, raycaster.ray.direction.y, raycaster.ray.direction.z);
        expect(hitHall?.id).toBe('fac-midtown-cultural-hall');
        cam.position.set(0, 2.5, 63.2);
        cam.lookAt(0, 4, 0);
        cam.updateMatrixWorld();
        raycaster.setFromCamera(new THREE.Vector2(0, 0), cam);
        const hitHq = pickCityPlaceByRay(raycaster.ray.origin.x, raycaster.ray.origin.y, raycaster.ray.origin.z, raycaster.ray.direction.x, raycaster.ray.direction.y, raycaster.ray.direction.z);
        expect(hitHq?.id).toBe('personal-hq');
    });
});
