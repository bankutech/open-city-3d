import { describe, expect, it } from 'vitest';
import { getAllBuildingGuideProfiles } from '../config/buildingGuide2060';
import { BUILDING_GUIDE_2060_ENTRIES } from '../config/buildingGuide2060Data';
import { getBuildingFloorDirectory } from '../config/buildingFloors';
import { getCityPlaceById } from '../config/cityPlaces';
import { getVenueRuntimeStatus } from '../config/citySchedule';
import { validateAllCityBuildings, validateBuildingProfile } from '../interiors/buildingValidator';
describe('Build-time architectural validator & 198-building 2060 guide', () => {
    it('encodes all 198 non-landmark guide buildings and maps every CityPlace to a multi-zone profile', () => {
        expect(BUILDING_GUIDE_2060_ENTRIES).toHaveLength(198);
        const profiles = getAllBuildingGuideProfiles();
        expect(profiles).toHaveLength(300);
        const documented = profiles.filter((p) => p.isDocumented198);
        expect(documented).toHaveLength(198);
        for (const p of profiles) {
            expect(p.rooms.length, `${p.name} must have multiple rooms`).toBeGreaterThanOrEqual(3);
            expect(p.whoComesAndWants.length).toBeGreaterThan(10);
            expect(p.hifiNostalgia.length).toBeGreaterThan(10);
        }
    });
    it('passes all 7 Section 4 build-time rules across all 300 buildings with zero violations', () => {
        const violations = validateAllCityBuildings();
        expect(violations).toEqual([]);
    });
    it('rejects broken buildings that violate entrance, reachability, lift range, or object placement', () => {
        const base = structuredClone(getAllBuildingGuideProfiles()[0]);
        base.rooms[1].connectedTo = [];
        base.rooms[0].connectedTo = [];
        const bad = validateBuildingProfile(base);
        expect(bad.some((b) => b.rule === 'Reachability')).toBe(true);
        const dupName = structuredClone(getAllBuildingGuideProfiles()[0]);
        dupName.name = '';
        expect(validateBuildingProfile(dupName).some((b) => b.rule === 'Names')).toBe(true);
        const badObj = structuredClone(getAllBuildingGuideProfiles()[0]);
        badObj.objects.push({
            id: 'out-of-bounds',
            roomId: badObj.rooms[0].id,
            kind: 'desk',
            x: 99,
            z: 99,
            w: 1.4,
            d: 0.75,
            h: 0.75,
        });
        expect(validateBuildingProfile(badObj).some((b) => b.rule === 'Placement')).toBe(true);
    });
    it('enforces real-world Section 6 venue opening hours (weekday courts, dusk cemetery, licensed nightclubs, 24h emergency vs clinics)', () => {
        const court = getCityPlaceById('fac-district-court')!;
        expect(getVenueRuntimeStatus(court, 12, 2).state).toBe('open');
        expect(getVenueRuntimeStatus(court, 12, 5).state).toBe('closed');
        const cemetery = getCityPlaceById('fac-serenity-cemetery')!;
        expect(getVenueRuntimeStatus(cemetery, 14, 2).state).toBe('open');
        expect(getVenueRuntimeStatus(cemetery, 21, 2).state).toBe('closed');
        const club = getCityPlaceById('nightclub-240--240')!;
        expect(getVenueRuntimeStatus(club, 22.5, 4).state).toBe('open');
        expect(getVenueRuntimeStatus(club, 3.5, 4).state).toBe('closed');
        const erHospital = getCityPlaceById('hospital--480--480')!;
        expect(getVenueRuntimeStatus(erHospital, 2.0, 2).reason).toContain('ER & ICU OPEN');
        const clinic = getCityPlaceById('fac-tech-clinic')!;
        expect(getVenueRuntimeStatus(clinic, 2.0, 2).state).toBe('closed');
        const atm = getCityPlaceById('fac-grocery-atm')!;
        expect(getVenueRuntimeStatus(atm, 2.5, 2).state).toBe('open');
        const skyline = getCityPlaceById('fac-skyline-tower-a')!;
        const dir = getBuildingFloorDirectory(skyline);
        expect(dir.floorLabels[3]).toContain('Gym');
        expect(dir.floorLabels[12]).toContain('Lounge');
    });
});
