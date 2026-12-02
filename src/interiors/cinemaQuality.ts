import * as THREE from 'three';
import type { GraphicsQuality } from '../store/useGameStore';
export interface CinemaQualityConfig {
    shadowMapSize: 512 | 1024 | 2048;
    glowIntensity: number;
    enableAreaLight: boolean;
    areaLightPower: number;
    maxHouseLights: number;
    starCount: number;
    sampleIntervalFrames: number;
    castSeatShadows: boolean;
}
export function getCinemaQualityConfig(quality: GraphicsQuality): CinemaQualityConfig {
    switch (quality) {
        case 'LOW':
            return {
                shadowMapSize: 512,
                glowIntensity: 0.45,
                enableAreaLight: false,
                areaLightPower: 0,
                maxHouseLights: 1,
                starCount: 24,
                sampleIntervalFrames: 3,
                castSeatShadows: false,
            };
        case 'MEDIUM':
            return {
                shadowMapSize: 1024,
                glowIntensity: 0.85,
                enableAreaLight: true,
                areaLightPower: 4.5,
                maxHouseLights: 2,
                starCount: 48,
                sampleIntervalFrames: 2,
                castSeatShadows: true,
            };
        case 'ULTRA':
            return {
                shadowMapSize: 2048,
                glowIntensity: 1.3,
                enableAreaLight: true,
                areaLightPower: 7.5,
                maxHouseLights: 4,
                starCount: 84,
                sampleIntervalFrames: 1,
                castSeatShadows: true,
            };
        case 'HIGH':
        default:
            return {
                shadowMapSize: 2048,
                glowIntensity: 1.15,
                enableAreaLight: true,
                areaLightPower: 6.5,
                maxHouseLights: 3,
                starCount: 64,
                sampleIntervalFrames: 1,
                castSeatShadows: true,
            };
    }
}
export const cinemaScreenGlowState = {
    color: new THREE.Color('#fde68a'),
    luminance: 0.45,
    active: true,
};
