import { describe, expect, it } from 'vitest';
import { classifySurface, getSurfaceDetail } from '../world/pbrDetail';

describe('pbr surface detail helpers', () => {
    it('classifies metal, glass, stone, and concrete surfaces accurately', () => {
        expect(classifySurface('#334155', 0.4, 0.8)).toBe('metal');
        expect(classifySurface('#0e1724', 0.12, 0.1)).toBe('glass');
        expect(classifySurface('#e5e4e0', 0.82, 0.05)).toBe('stone');
        expect(classifySurface('#7b828c', 0.85, 0.05)).toBe('concrete');
    });

    it('returns null safely when document is unavailable in node tests', () => {
        expect(getSurfaceDetail('concrete')).toBeNull();
        expect(getSurfaceDetail('metal')).toBeNull();
        expect(getSurfaceDetail('stone')).toBeNull();
        expect(getSurfaceDetail('glass')).toBeNull();
    });
});
