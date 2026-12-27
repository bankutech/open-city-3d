import { describe, expect, it } from 'vitest';
import {
    computeSunDirection,
    getAtmospherePalette,
    getShadowQualityConfig,
} from '../world/AtmosphereSystem';

describe('atmosphere lighting and shadow quality tiers', () => {
    it('maintains strong sun-to-fill contrast ratio at noon for crisp shadows', () => {
        const noon = getAtmospherePalette(12.5, 'clear');
        const ambientDay = 0.08 + (1 - noon.nightFactor) * 0.06;
        const fillTotal = noon.hemiIntensity + ambientDay;

        expect(noon.sunIntensity).toBeGreaterThan(3.0);
        expect(noon.sunIntensity).toBeGreaterThan(fillTotal * 2.8);
        expect(noon.nightFactor).toBe(0);
    });

    it('produces warm golden hour lighting and cool night lighting', () => {
        const dusk = getAtmospherePalette(18.05, 'clear');
        expect(dusk.warmthFactor).toBeGreaterThan(0.8);
        expect(dusk.sunIntensity).toBeGreaterThan(1.8);

        const midnight = getAtmospherePalette(0.0, 'clear');
        expect(midnight.nightFactor).toBe(1.0);
        expect(midnight.sunIntensity).toBeLessThan(0.8);
        expect(midnight.hemiIntensity).toBeLessThan(0.6);
        expect(midnight.sunColor.b).toBeGreaterThan(midnight.sunColor.r);
    });

    it('attenuates sunlight cleanly under cloudy, rain, fog, and storm weather', () => {
        const clear = getAtmospherePalette(12.5, 'clear');
        const cloudy = getAtmospherePalette(12.5, 'cloudy');
        const rain = getAtmospherePalette(12.5, 'rain');
        const storm = getAtmospherePalette(12.5, 'storm');
        const fog = getAtmospherePalette(12.5, 'fog');

        expect(cloudy.sunIntensity).toBeLessThan(clear.sunIntensity);
        expect(rain.sunIntensity).toBeLessThan(cloudy.sunIntensity);
        expect(storm.sunIntensity).toBeLessThan(rain.sunIntensity);
        expect(fog.sunIntensity).toBeLessThan(cloudy.sunIntensity);
        expect(Number.isFinite(storm.fog.r)).toBe(true);
        expect(Number.isFinite(storm.fog.g)).toBe(true);
        expect(Number.isFinite(storm.fog.b)).toBe(true);
    });

    it('always returns a unit-length sun direction across 24 hours', () => {
        for (let h = 0; h <= 24; h += 0.5) {
            const dir = computeSunDirection(h);
            expect(dir.length()).toBeCloseTo(1, 5);
            expect(Number.isFinite(dir.x)).toBe(true);
            expect(Number.isFinite(dir.y)).toBe(true);
            expect(Number.isFinite(dir.z)).toBe(true);
        }
    });

    it('scales shadow map size, frustum, radius, and IBL resolution by quality tier', () => {
        const low = getShadowQualityConfig('LOW');
        const med = getShadowQualityConfig('MEDIUM');
        const high = getShadowQualityConfig('HIGH');
        const ultra = getShadowQualityConfig('ULTRA');

        expect(low.enabled).toBe(false);
        expect(med.enabled).toBe(true);
        expect(med.mapSize).toBe(1024);
        expect(high.mapSize).toBe(2048);
        expect(ultra.mapSize).toBe(2048);
        expect(high.frustumSize).toBeGreaterThan(med.frustumSize);
        expect(ultra.frustumSize).toBeGreaterThan(high.frustumSize);
        expect(ultra.envResolution).toBeGreaterThan(high.envResolution);
        expect(high.envResolution).toBeGreaterThan(low.envResolution);
    });
});
