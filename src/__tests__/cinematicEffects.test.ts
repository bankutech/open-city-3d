import { describe, expect, it } from 'vitest';
import { getColorGradingParams } from '../world/PostEffects';
import { getVolumetricIntensity } from '../world/VolumetricSunShafts';

describe('cinematic post-effects and volumetric light helpers', () => {
    it('computes distinct color grading for day, golden hour, night, and storm', () => {
        const day = getColorGradingParams(0, 0, 'clear');
        const golden = getColorGradingParams(0.15, 0.9, 'clear');
        const night = getColorGradingParams(1.0, 0, 'clear');
        const storm = getColorGradingParams(0.2, 0, 'storm');

        expect(golden.saturation).toBeGreaterThan(day.saturation);
        expect(golden.hue).toBeGreaterThan(0);
        expect(night.contrast).toBeGreaterThan(day.contrast);
        expect(night.brightness).toBeGreaterThan(0);
        expect(storm.saturation).toBeLessThan(day.saturation);
    });

    it('peaks volumetric shaft intensity at golden hour and foggy weather', () => {
        const noon = getVolumetricIntensity(0, 0, 'clear');
        const golden = getVolumetricIntensity(0.1, 1.0, 'clear');
        const foggyGolden = getVolumetricIntensity(0.1, 1.0, 'fog');
        const clearNight = getVolumetricIntensity(1.0, 0, 'clear');

        expect(golden).toBeGreaterThan(noon);
        expect(foggyGolden).toBeGreaterThan(golden);
        expect(clearNight).toBeLessThan(noon);
        expect(foggyGolden).toBeLessThanOrEqual(0.18);
    });
});
