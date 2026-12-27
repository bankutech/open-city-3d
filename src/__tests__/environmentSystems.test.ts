import { describe, expect, it } from 'vitest';
import { getMaterialPreset, PBR_MATERIAL_PRESETS } from '../rendering/materialPresets';
import { computeLightAttenuation, getLightFalloffConfig } from '../rendering/lightFalloff';
import { getCloudRaymarchSteps } from '../world/AtmosphereSystem';
import { getGpuParticleCount } from '../world/GpuParticleSystem';

describe('environment, cloud, particle, material, and light-falloff systems', () => {
    it('defines physically plausible PBR presets across all material categories', () => {
        const wet = getMaterialPreset('wet-asphalt');
        const dry = getMaterialPreset('asphalt');
        const metal = getMaterialPreset('brushed-metal');
        const soil = getMaterialPreset('soil');

        expect(Object.keys(PBR_MATERIAL_PRESETS).length).toBeGreaterThanOrEqual(15);
        expect(wet.roughness).toBeLessThan(dry.roughness);
        expect(metal.metalness).toBeGreaterThan(0.8);
        expect(soil.metalness).toBe(0);
    });

    it('uses physical decay=2 and smooth distance attenuation for lights', () => {
        const street = getLightFalloffConfig('streetlight');
        const head = getLightFalloffConfig('headlight');

        expect(street.decay).toBe(2);
        expect(head.decay).toBe(2);
        expect(computeLightAttenuation(2, street.distance)).toBeGreaterThan(computeLightAttenuation(12, street.distance));
        expect(computeLightAttenuation(street.distance, street.distance)).toBe(0);
        expect(computeLightAttenuation(street.distance + 10, street.distance)).toBe(0);
    });

    it('scales volumetric cloud raymarch steps and GPU particle counts by quality', () => {
        expect(getCloudRaymarchSteps('LOW')).toBe(1);
        expect(getCloudRaymarchSteps('MEDIUM')).toBe(5);
        expect(getCloudRaymarchSteps('HIGH')).toBe(8);
        expect(getCloudRaymarchSteps('ULTRA')).toBe(12);

        expect(getGpuParticleCount('LOW')).toBe(80);
        expect(getGpuParticleCount('ULTRA', true)).toBe(80);
        expect(getGpuParticleCount('ULTRA')).toBeGreaterThan(getGpuParticleCount('HIGH'));
        expect(getGpuParticleCount('HIGH')).toBeGreaterThan(getGpuParticleCount('MEDIUM'));
    });
});
