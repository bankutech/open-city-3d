import type { GraphicsQuality } from '../store/slices/types';

export interface RenderingProfile {
    quality: GraphicsQuality;
    textureAnisotropy: number;
    shadowMapSize: number;
    shadowFrustum: number;
    shadowEnabled: boolean;
    reflectionRes: number;
    planarReflections: boolean;
    metallicFlake: boolean;
    leafTranslucency: boolean;
    vegetationSway: boolean;
    pomLayers: number;
    waterRipples: boolean;
    volumetricSmoke: boolean;
    godRays: boolean;
    heatHaze: boolean;
    postProcessing: boolean;
    perObjectMotionBlur: boolean;
}

/**
 * Single source of truth mapping quality presets and GPU capability to each
 * rendering subsystem's cost/quality budget.
 */
export function getRenderingProfile(quality: GraphicsQuality, isSoftGl = false): RenderingProfile {
    if (isSoftGl || quality === 'LOW') {
        return {
            quality: isSoftGl ? 'LOW' : quality,
            textureAnisotropy: 1,
            shadowMapSize: 512,
            shadowFrustum: 120,
            shadowEnabled: false,
            reflectionRes: 64,
            planarReflections: false,
            metallicFlake: false,
            leafTranslucency: false,
            vegetationSway: false,
            pomLayers: 0,
            waterRipples: false,
            volumetricSmoke: false,
            godRays: false,
            heatHaze: false,
            postProcessing: false,
            perObjectMotionBlur: false,
        };
    }

    switch (quality) {
        case 'MEDIUM':
            return {
                quality,
                textureAnisotropy: 2,
                shadowMapSize: 1024,
                shadowFrustum: 140,
                shadowEnabled: true,
                reflectionRes: 128,
                planarReflections: false,
                metallicFlake: true,
                leafTranslucency: true,
                vegetationSway: true,
                pomLayers: 0,
                waterRipples: true,
                volumetricSmoke: true,
                godRays: true,
                heatHaze: false,
                postProcessing: false,
                perObjectMotionBlur: false,
            };
        case 'ULTRA':
            return {
                quality,
                textureAnisotropy: 8,
                shadowMapSize: 2048,
                shadowFrustum: 240,
                shadowEnabled: true,
                reflectionRes: 512,
                planarReflections: true,
                metallicFlake: true,
                leafTranslucency: true,
                vegetationSway: true,
                pomLayers: 10,
                waterRipples: true,
                volumetricSmoke: true,
                godRays: true,
                heatHaze: true,
                postProcessing: true,
                // Per-object velocity buffer pass is not supported by the current
                // single-pass R3F EffectComposer without a custom MRT g-buffer.
                perObjectMotionBlur: false,
            };
        case 'HIGH':
        default:
            return {
                quality: 'HIGH',
                textureAnisotropy: 4,
                shadowMapSize: 2048,
                shadowFrustum: 192,
                shadowEnabled: true,
                reflectionRes: 256,
                planarReflections: true,
                metallicFlake: true,
                leafTranslucency: true,
                vegetationSway: true,
                pomLayers: 6,
                waterRipples: true,
                volumetricSmoke: true,
                godRays: true,
                heatHaze: true,
                postProcessing: true,
                perObjectMotionBlur: false,
            };
    }
}
