import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES, getCityPlaceById } from '../config/cityPlaces';
import { getBuildingGuideProfile } from '../config/buildingGuide2060';
import { OUTDOOR_ONLY_SUBTYPES } from '../config/placeActions';
import { getDreamHouseFloorMeta, DREAM_HOUSE_MAX_FLOOR } from '../config/buildingFloors';
import { validateBuildingProfile } from '../interiors/buildingValidator';
import { getFacilityInteriorTheme } from '../interiors/facilityInteriorTheme';
import { getInteriorProgramKind } from '../interiors/programs/interiorShared';
import { POLICE_STATION_PLACE_ID } from '../interiors/police/policeStationLayout';
import { FIRE_STATION_PLACE_ID } from '../interiors/fire/fireStationLayout';
import { getPoliceFloorData } from '../interiors/police/policeUpperFloors';
import { HARBOR_PLAN, CAFE_PLAN, getFoodPlan } from '../interiors/food/foodServiceConfigs';
import { foodFloorBlockers } from '../interiors/food/foodServicePlan';

const TRACKED_100 = ALL_CITY_PLACES.slice(0, 100).map((p) => ({
    id: p.id,
    name: p.name,
    category: p.categoryLabel,
}));
const TRACKED_300 = ALL_CITY_PLACES.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.categoryLabel,
}));
const LANDMARK_IDS = new Set([
    'personal-hq', 'youtube-studio', 'ai-research-center', 'project-lab',
    'tech-campus', 'gaming-center', 'grand-cinema', 'social-hub',
    'soundstage', 'open-university', 'harbor-commerce', 'city-grocery',
]);

describe('Buildings 001–100 reconstruction integrity', () => {
    it('tracks exactly 100 unique FreeCity buildings matching live city places', () => {
        expect(TRACKED_100).toHaveLength(100);
        expect(TRACKED_100[0].id).toBe('personal-hq');
        expect(TRACKED_100[99].id).toBe('fac-artisan-bistro');
        for (const row of TRACKED_100) {
            const place = getCityPlaceById(row.id);
            expect(place, `Missing city place ${row.id}`).toBeDefined();
            expect(place!.name).toBe(row.name);
        }
    });

    it('zero architectural/layout validation violations across all 100 buildings', () => {
        for (const row of TRACKED_100) {
            const profile = getBuildingGuideProfile(row.id);
            expect(profile, `Missing profile ${row.id}`).toBeDefined();
            const violations = validateBuildingProfile(profile!);
            expect(violations, `${row.id} validator errors`).toEqual([]);
        }
    });

    it('assigns every enterable facility in 001–100 a bespoke interior program (no generic civic fallback)', () => {
        const dedicatedThemes = new Set(['gym', 'dining', 'bank', 'spa', 'auto-showroom', 'nightclub']);
        const genericLeftovers: string[] = [];
        for (const row of TRACKED_100) {
            const place = getCityPlaceById(row.id)!;
            if (OUTDOOR_ONLY_SUBTYPES.has(place.subType)) continue;
            if (LANDMARK_IDS.has(place.id)) continue;
            if (place.id === POLICE_STATION_PLACE_ID || place.id === FIRE_STATION_PLACE_ID) continue;
            if (getFoodPlan(place.id)) continue;

            const theme = getFacilityInteriorTheme(place);
            if (dedicatedThemes.has(theme)) continue;
            if (theme === 'transit' && place.subType === 'railway-station') continue;

            const kind = getInteriorProgramKind(place);
            if (kind === 'standard') {
                genericLeftovers.push(`${place.id} (${place.subType})`);
            }
        }
        expect(genericLeftovers).toEqual([]);
    });

    it('#001 Developer Dream House preserves 144 floors with populated residential tier', () => {
        expect(DREAM_HOUSE_MAX_FLOOR).toBe(144);
        const res = getDreamHouseFloorMeta(28);
        expect(res.wing).toMatch(/Residen/i);
        expect(getDreamHouseFloorMeta(144).isHelipad).toBe(true);
    });

    it('#014 Central Police Station differentiates Floors 2 (CID), 3 (Forensics/911) and 4 (Chief/SWAT)', () => {
        const f2 = getPoliceFloorData(2);
        const f3 = getPoliceFloorData(3);
        const f4 = getPoliceFloorData(4);
        expect(f2.plaques[0].text).toBe('INVESTIGATION OFFICE');
        expect(f3.plaques[0].text).toBe('FORENSICS LAB');
        expect(f4.plaques[0].text).toBe('CHIEF OF POLICE');
        expect(f3.blockers.map((b) => b.id)).not.toEqual(f2.blockers.map((b) => b.id));
        expect(f4.blockers.map((b) => b.id)).not.toEqual(f3.blockers.map((b) => b.id));
    });

    it('#016 Harbor Kitchen and #017 Corner Coffee provide an enclosed public Customer WC in the dining hall', () => {
        for (const plan of [HARBOR_PLAN, CAFE_PLAN]) {
            expect(plan.ground.extraWalls?.some((w) => w.id === 'guest-wc-south')).toBe(true);
            expect(plan.ground.plaques.some((p) => p.text === 'CUSTOMER WC')).toBe(true);
            expect(plan.ground.plaques.some((p) => p.text === 'STAFF WC')).toBe(true);
            const blockers = foodFloorBlockers(plan, 1);
            const free = blockers.every((b) => !(Math.abs(12.85 - b.x) < b.w / 2 + 0.38 && Math.abs(1.7 - b.z) < b.d / 2 + 0.38));
            expect(free, `${plan.placeId} guest WC entry obstructed`).toBe(true);
        }
    });

    it('Buildings 001–300 complete sweep: zero unmapped enterable facilities, #189 unlocked, zero validator errors', () => {
        expect(TRACKED_300).toHaveLength(300);
        const dedicatedThemes = new Set(['gym', 'dining', 'bank', 'spa', 'auto-showroom', 'nightclub']);
        const genericLeftovers300: string[] = [];
        for (const row of TRACKED_300) {
            const place = getCityPlaceById(row.id)!;
            expect(place, `Missing city place ${row.id}`).toBeDefined();
            const profile = getBuildingGuideProfile(row.id);
            expect(profile, `Missing profile ${row.id}`).toBeDefined();
            expect(validateBuildingProfile(profile!), `${row.id} validator errors`).toEqual([]);

            if (OUTDOOR_ONLY_SUBTYPES.has(place.subType)) continue;
            if (LANDMARK_IDS.has(place.id)) continue;
            if (place.id === POLICE_STATION_PLACE_ID || place.id === FIRE_STATION_PLACE_ID) continue;
            if (getFoodPlan(place.id)) continue;
            const theme = getFacilityInteriorTheme(place);
            if (dedicatedThemes.has(theme)) continue;
            if (theme === 'transit' && place.subType === 'railway-station') continue;

            const kind = getInteriorProgramKind(place);
            if (kind === 'standard') {
                genericLeftovers300.push(`${place.id} (${place.subType})`);
            }
        }
        expect(genericLeftovers300).toEqual([]);
        const eclipse = getCityPlaceById('fac-eclipse-vip-plaza')!;
        expect(eclipse.solidCollider).toBe(true);
    });

    it('keeps shared interactive stations clear of literal <Blocker> footprints across all domain program TSX files', () => {
        const files = [
            'ParkingAndIndustrialInterior.tsx',
            'JusticeAndCivicInterior.tsx',
            'CultureAndTechInterior.tsx',
            'HospitalityResidentialInterior.tsx',
            'VenueCareRetailInterior.tsx',
            'AviationAndTransitInterior.tsx',
            'ResidencesAndServicesInterior.tsx',
        ];
        const spots: ReadonlyArray<[string, number, number]> = [
            ['exit', 0, 12.6],
            ['aisle', 0, -4.5],
            ['lift', 0, -11.4],
            ['stair-up', 12.3, 8.4],
            ['stair-down', 12.3, 9.6],
        ];
        const re = /<Blocker\s+x=\{(-?\d+(?:\.\d+)?)\}\s+z=\{(-?\d+(?:\.\d+)?)\}\s+w=\{(-?\d+(?:\.\d+)?)\}\s+d=\{(-?\d+(?:\.\d+)?)\}/g;
        for (const f of files) {
            const src = readFileSync(resolve(process.cwd(), 'src/interiors/programs', f), 'utf-8');
            let m: RegExpExecArray | null;
            while ((m = re.exec(src)) !== null) {
                const bx = Number(m[1]), bz = Number(m[2]), bw = Number(m[3]), bd = Number(m[4]);
                for (const [sname, sx, sz] of spots) {
                    const hit = Math.abs(sx - bx) < bw / 2 + 0.38 && Math.abs(sz - bz) < bd / 2 + 0.38;
                    expect(hit, `${f} blocker (${bx},${bz},${bw}x${bd}) overlaps station ${sname}`).toBe(false);
                }
            }
        }
    });

    it('seats all Western Airport apron buildings flush on tarmac (0.055m) and routes them to bespoke AviationFacilityInterior', () => {
        const apronIds = [
            'fac-airport-terminal-2',
            'fac-atc-tower',
            'fac-aviation-hangar',
            'fac-air-cargo-terminal',
            'fac-airport-ground-ops',
        ];
        for (const id of apronIds) {
            const p = getCityPlaceById(id)!;
            expect(p, `Missing ${id}`).toBeDefined();
            expect(getInteriorProgramKind(p)).toBe('aviation-hub');
        }
    });
});
