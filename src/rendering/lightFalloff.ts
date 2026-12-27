export type LightKind =
    | 'streetlight'
    | 'headlight'
    | 'shopfront'
    | 'interior'
    | 'industrial'
    | 'beacon'
    | 'decorative';

export interface LightFalloffConfig {
    kind: LightKind;
    color: string;
    intensity: number;
    distance: number;
    /** Three.js physically based inverse-square attenuation exponent (2 = physical). */
    decay: number;
    /** Soft cone edge for spotlights (0..1). */
    penumbra?: number;
    /** Half-angle in radians for spotlights. */
    angle?: number;
}

export const LIGHT_FALLOFF_CONFIGS: Record<LightKind, LightFalloffConfig> = {
    streetlight: { kind: 'streetlight', color: '#ffd28a', intensity: 14, distance: 26, decay: 2, penumbra: 0.65, angle: 0.9 },
    headlight: { kind: 'headlight', color: '#fff3d6', intensity: 28, distance: 46, decay: 2, penumbra: 0.5, angle: 0.46 },
    shopfront: { kind: 'shopfront', color: '#ffe4b5', intensity: 8.5, distance: 14, decay: 2 },
    interior: { kind: 'interior', color: '#f8ead2', intensity: 12, distance: 18, decay: 2 },
    industrial: { kind: 'industrial', color: '#c8ddff', intensity: 18, distance: 30, decay: 2, penumbra: 0.45, angle: 0.72 },
    beacon: { kind: 'beacon', color: '#ff3b30', intensity: 6, distance: 16, decay: 2 },
    decorative: { kind: 'decorative', color: '#ffcb74', intensity: 4.5, distance: 10, decay: 2 },
};

export function getLightFalloffConfig(kind: LightKind): LightFalloffConfig {
    return LIGHT_FALLOFF_CONFIGS[kind];
}

/** Smooth physical attenuation factor (0..1) matching Three.js windowed inverse-square falloff. */
export function computeLightAttenuation(dist: number, range: number, decay = 2): number {
    if (range <= 0 || dist >= range) return 0;
    const d = Math.max(0.25, dist);
    const window = Math.pow(Math.max(0, 1 - Math.pow(d / range, 4)), 2);
    return Math.min(1, window / Math.pow(d, decay * 0.5));
}
