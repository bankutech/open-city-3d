import { describe, expect, it } from 'vitest';
import { getRenderingProfile } from '../rendering/renderingConfig';

describe('rendering engine capability profiles', () => {
    it('disables expensive features on LOW and software GL', () => {
        const low = getRenderingProfile('LOW');
        const soft = getRenderingProfile('ULTRA', true);

        for (const p of [low, soft]) {
            expect(p.shadowEnabled).toBe(false);
            expect(p.planarReflections).toBe(false);
            expect(p.metallicFlake).toBe(false);
            expect(p.pomLayers).toBe(0);
            expect(p.volumetricSmoke).toBe(false);
            expect(p.heatHaze).toBe(false);
            expect(p.postProcessing).toBe(false);
        }
    });

    it('scales features progressively across MEDIUM, HIGH, and ULTRA', () => {
        const med = getRenderingProfile('MEDIUM');
        const high = getRenderingProfile('HIGH');
        const ultra = getRenderingProfile('ULTRA');

        expect(med.shadowMapSize).toBe(1024);
        expect(med.planarReflections).toBe(false);
        expect(med.metallicFlake).toBe(true);
        expect(med.leafTranslucency).toBe(true);

        expect(high.shadowMapSize).toBe(2048);
        expect(high.planarReflections).toBe(true);
        expect(high.pomLayers).toBe(6);
        expect(high.postProcessing).toBe(true);

        expect(ultra.reflectionRes).toBe(512);
        expect(ultra.pomLayers).toBe(10);
        expect(ultra.textureAnisotropy).toBe(8);
        // Honest capability flag: MRT velocity buffer not enabled on single-pass composer.
        expect(ultra.perObjectMotionBlur).toBe(false);
    });
});
