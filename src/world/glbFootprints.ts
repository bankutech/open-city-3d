export interface HeroGlbFootprint {
    id: string;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    maxY: number;
}

export function getHeroGlbFacilityFootprint(fac: {
    id: string;
    x: number;
    z: number;
}): HeroGlbFootprint | null {
    if (fac.id === 'fac-midtown-creator-cowork') {
        return {
            id: fac.id,
            minX: fac.x - 11.4,
            maxX: fac.x + 11.4,
            minZ: fac.z - 9.6,
            maxZ: fac.z + 9.6,
            maxY: 24.2,
        };
    }
    if (fac.id === 'fac-marine-observatory') {
        return {
            id: fac.id,
            minX: fac.x - 9.4,
            maxX: fac.x + 9.0,
            minZ: fac.z - 12.6,
            maxZ: fac.z + 12.6,
            maxY: 17.4,
        };
    }
    return null;
}
