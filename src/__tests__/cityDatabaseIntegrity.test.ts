import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { CITY_FACILITIES } from '../config/cityPlacesData';
describe('city database integrity (300 named places)', () => {
    it('contains the expected 300 named places: 11 landmarks, 19 civic lots, 270 facilities', () => {
        const count = (src: string) => ALL_CITY_PLACES.filter((p) => p.source === src).length;
        expect(ALL_CITY_PLACES).toHaveLength(300);
        expect(count('landmark')).toBe(11);
        expect(count('civic')).toBe(19);
        expect(count('facility')).toBe(270);
    });
    it('every place ID is unique', () => {
        const ids = ALL_CITY_PLACES.map((p) => p.id);
        expect(new Set(ids).size).toBe(ids.length);
    });
    it('every place has a name, category and entrance point', () => {
        for (const p of ALL_CITY_PLACES) {
            expect(p.name.trim().length).toBeGreaterThan(0);
            expect(p.category).toBeTruthy();
            expect(Number.isFinite(p.entrance[0])).toBe(true);
            expect(Number.isFinite(p.entrance[1])).toBe(true);
        }
    });
    it('no two facility footprints overlap', () => {
        const f = CITY_FACILITIES;
        const overlaps: string[] = [];
        for (let i = 0; i < f.length; i++) {
            for (let j = i + 1; j < f.length; j++) {
                const a = f[i];
                const b = f[j];
                const ox = Math.abs(a.x - b.x) < (a.w + b.w) / 2;
                const oz = Math.abs(a.z - b.z) < (a.d + b.d) / 2;
                if (ox && oz)
                    overlaps.push(`${a.name} / ${b.name}`);
            }
        }
        expect(overlaps).toEqual([]);
    });
    it('every landmark has a valid interior ID and a website URL', () => {
        for (const p of ALL_CITY_PLACES.filter((x) => x.source === 'landmark')) {
            expect(p.landmarkDest?.interiorId).toBeTruthy();
            expect(p.landmarkDest?.websiteUrl).toMatch(/^https?:\/\//);
        }
    });
});
