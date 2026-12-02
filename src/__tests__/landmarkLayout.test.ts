import { describe, expect, it } from 'vitest';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { LANDMARK_LAYOUT } from '../config/landmarkLayout';
describe('central landmark layout', () => {
    it('has exactly the 11 landmarks shown in the illustration legend', () => {
        expect(Object.keys(LANDMARK_LAYOUT)).toHaveLength(11);
        expect(BUILDING_DESTINATIONS).toHaveLength(11);
    });
    it('every destination position comes from the central dataset', () => {
        for (const d of BUILDING_DESTINATIONS) {
            const entry = LANDMARK_LAYOUT[d.id as keyof typeof LANDMARK_LAYOUT];
            expect(entry, `missing layout entry for ${d.id}`).toBeDefined();
            expect(d.position).toEqual([...entry.world]);
        }
    });
    it('atlas pin percentages are inside the image', () => {
        for (const [id, entry] of Object.entries(LANDMARK_LAYOUT)) {
            const [x, y] = entry.atlasPct;
            expect(x, id).toBeGreaterThan(0);
            expect(x, id).toBeLessThan(100);
            expect(y, id).toBeGreaterThan(0);
            expect(y, id).toBeLessThan(100);
        }
    });
});
