export type MaterialPresetId =
    | 'asphalt'
    | 'wet-asphalt'
    | 'weathered-concrete'
    | 'natural-stone'
    | 'brick'
    | 'polished-glass'
    | 'brushed-metal'
    | 'painted-metal'
    | 'rusted-metal'
    | 'road-paint'
    | 'roofing'
    | 'ceramic'
    | 'wood'
    | 'soil'
    | 'grass'
    | 'water';

export interface PbrMaterialPreset {
    id: MaterialPresetId;
    roughness: number;
    metalness: number;
    envMapIntensity: number;
    aoMapIntensity: number;
    clearcoat?: number;
    clearcoatRoughness?: number;
    transparent?: boolean;
    opacity?: number;
}

/**
 * Calibrated, physically plausible PBR reference values so buildings, roads,
 * vehicles, and streetscape props share consistent lighting response.
 */
export const PBR_MATERIAL_PRESETS: Record<MaterialPresetId, PbrMaterialPreset> = {
    asphalt: { id: 'asphalt', roughness: 0.88, metalness: 0.08, envMapIntensity: 0.85, aoMapIntensity: 0.45 },
    'wet-asphalt': { id: 'wet-asphalt', roughness: 0.24, metalness: 0.42, envMapIntensity: 2.2, aoMapIntensity: 0.5 },
    'weathered-concrete': { id: 'weathered-concrete', roughness: 0.84, metalness: 0.04, envMapIntensity: 0.72, aoMapIntensity: 0.55 },
    'natural-stone': { id: 'natural-stone', roughness: 0.82, metalness: 0.03, envMapIntensity: 0.76, aoMapIntensity: 0.6 },
    brick: { id: 'brick', roughness: 0.88, metalness: 0.02, envMapIntensity: 0.65, aoMapIntensity: 0.62 },
    'polished-glass': {
        id: 'polished-glass',
        roughness: 0.08,
        metalness: 0.15,
        envMapIntensity: 1.45,
        aoMapIntensity: 0.12,
        transparent: true,
        opacity: 0.42,
    },
    'brushed-metal': { id: 'brushed-metal', roughness: 0.34, metalness: 0.86, envMapIntensity: 1.25, aoMapIntensity: 0.35 },
    'painted-metal': {
        id: 'painted-metal',
        roughness: 0.28,
        metalness: 0.48,
        envMapIntensity: 1.15,
        aoMapIntensity: 0.3,
        clearcoat: 0.75,
        clearcoatRoughness: 0.08,
    },
    'rusted-metal': { id: 'rusted-metal', roughness: 0.82, metalness: 0.24, envMapIntensity: 0.65, aoMapIntensity: 0.65 },
    'road-paint': { id: 'road-paint', roughness: 0.6, metalness: 0.02, envMapIntensity: 0.6, aoMapIntensity: 0.2 },
    roofing: { id: 'roofing', roughness: 0.78, metalness: 0.12, envMapIntensity: 0.7, aoMapIntensity: 0.55 },
    ceramic: {
        id: 'ceramic',
        roughness: 0.18,
        metalness: 0.05,
        envMapIntensity: 1.05,
        aoMapIntensity: 0.25,
        clearcoat: 0.65,
        clearcoatRoughness: 0.12,
    },
    wood: { id: 'wood', roughness: 0.76, metalness: 0.03, envMapIntensity: 0.68, aoMapIntensity: 0.5 },
    soil: { id: 'soil', roughness: 0.94, metalness: 0.0, envMapIntensity: 0.45, aoMapIntensity: 0.65 },
    grass: { id: 'grass', roughness: 0.9, metalness: 0.0, envMapIntensity: 0.5, aoMapIntensity: 0.55 },
    water: { id: 'water', roughness: 0.06, metalness: 0.1, envMapIntensity: 1.85, aoMapIntensity: 0.0, transparent: true, opacity: 0.92 },
};

export function getMaterialPreset(id: MaterialPresetId): PbrMaterialPreset {
    return PBR_MATERIAL_PRESETS[id];
}
