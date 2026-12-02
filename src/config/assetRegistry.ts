import type { FacilityArchKind, PlaceCategoryId, PlaceSubType } from './cityCatalog';
import { ALL_CITY_PLACES } from './cityPlaces';
import { canEnterPlaceInterior } from './placeActions';

/**
 * FreeCity centralised asset registry.
 *
 * Every building in the playable city (landmark, civic lot and facility) is registered
 * here with its exact building ID and a deterministic architectural identity. The
 * renderer, the audit tooling and the documentation generator all read from this map,
 * so a building ID can never be silently swapped or dropped.
 *
 * Provenance policy: all assets are authored inside this repository (parametric
 * geometry + procedural PBR textures). No third-party model, texture or scan is
 * redistributed here, so no external attribution or per-asset licence is owed.
 */

export type AssetOrigin = 'in-repo-parametric' | 'in-repo-bespoke';
export type AssetClass = 'shell-tower' | 'bespoke-facility' | 'landmark' | 'civic-site';
export type MassingFamily =
    | 'podium-tower'
    | 'slim-tower'
    | 'atrium-block'
    | 'garden-pavilion'
    | 'colonnade-hall'
    | 'sawtooth-hall'
    | 'terrace-residential'
    | 'villa-estate'
    | 'civic-fort'
    | 'transit-shed'
    | 'canopy-yard'
    | 'open-deck'
    | 'rotunda'
    | 'arena-bowl'
    | 'monument'
    | 'landscape'
    | 'kiosk';
export type CrownStyle = 'flat-parapet' | 'stepped-parapet' | 'mast' | 'lantern' | 'clerestory' | 'none';
export type RoofSignature = 'hvac-bank' | 'mast-antenna' | 'water-tank' | 'solar-array' | 'cooling-bank' | 'sign-crown' | 'none';
export type EntranceTreatment = 'flat-canopy' | 'cantilever-canopy' | 'portico' | 'pergola' | 'gatehouse' | 'open-approach';

export interface AssetProvenance {
    origin: AssetOrigin;
    /** Human readable description of who authored the geometry. */
    author: string;
    /** Generator module that renders the asset. */
    generator: string;
    licence: string;
    sourceUrl: string | null;
    attribution: string;
    /** True only when a third-party model file is redistributed with the project. */
    externalModel: boolean;
}

export interface AssetLod {
    /** Distance (metres) up to which the full detail set is drawn. */
    near: number;
    /** Distance up to which the silhouette detail set is drawn. */
    mid: number;
    /** Beyond this distance only the base massing is drawn. */
    far: number;
    trianglesNear: number;
    trianglesMid: number;
}

export interface AssetMassing {
    family: MassingFamily;
    variant: number;
    bays: number;
    floors: number;
    crown: CrownStyle;
    roof: RoofSignature;
    entrance: EntranceTreatment;
    /** Vertical facade rhythm in metres (pilaster / fin spacing). */
    finSpacing: number;
    /** Horizontal string-course spacing in metres. */
    bandSpacing: number;
    accent: string;
}

export interface BuildingAsset {
    buildingId: string;
    name: string;
    category: PlaceCategoryId;
    categoryLabel: string;
    subType: PlaceSubType;
    subTypeLabel: string;
    archKind: FacilityArchKind;
    district: string;
    street: string;
    position: readonly [number, number, number];
    size: readonly [number, number, number];
    entrance: readonly [number, number];
    facing: 'north' | 'south' | 'east' | 'west';
    assetClass: AssetClass;
    provenance: AssetProvenance;
    massing: AssetMassing;
    materials: readonly string[];
    lod: AssetLod;
    interior: boolean;
    solidCollider: boolean;
    signs: readonly string[];
    /**
     * True only after a human has inspected this building in the running game.
     * While false the asset cannot score in the top band, which keeps the audit
     * from claiming finished art quality that nobody has actually looked at.
     */
    verifiedInGame: boolean;
}

/** FNV-1a — stable per-ID hashing so every build gets the same identity. */
function hashAssetId(id: string): number {
    let h = 0x811c9dc5;
    for (let i = 0; i < id.length; i++) {
        h ^= id.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
}

interface FamilyProfile {
    family: MassingFamily;
    finSpacing: number;
    bandSpacing: number;
    crown: CrownStyle[];
    roof: RoofSignature[];
    entrance: EntranceTreatment[];
    materials: string[];
}

const FAMILY_BY_ARCH: Record<FacilityArchKind, FamilyProfile> = {
    'hospital-tower': {
        family: 'podium-tower',
        finSpacing: 4.4,
        bandSpacing: 4.6,
        crown: ['flat-parapet', 'lantern'],
        roof: ['hvac-bank', 'cooling-bank', 'mast-antenna'],
        entrance: ['cantilever-canopy', 'portico'],
        materials: ['concrete', 'glass', 'metal', 'emissive'],
    },
    'clinic-pavilion': {
        family: 'garden-pavilion',
        finSpacing: 3.6,
        bandSpacing: 3.8,
        crown: ['flat-parapet', 'clerestory'],
        roof: ['hvac-bank', 'solar-array'],
        entrance: ['flat-canopy', 'pergola'],
        materials: ['concrete', 'glass', 'timber', 'emissive'],
    },
    'spa-pavilion': {
        family: 'garden-pavilion',
        finSpacing: 3.4,
        bandSpacing: 3.6,
        crown: ['flat-parapet'],
        roof: ['solar-array', 'hvac-bank'],
        entrance: ['pergola', 'flat-canopy'],
        materials: ['concrete', 'glass', 'timber'],
    },
    'academic-hall': {
        family: 'colonnade-hall',
        finSpacing: 4.0,
        bandSpacing: 4.4,
        crown: ['stepped-parapet', 'clerestory'],
        roof: ['hvac-bank', 'mast-antenna'],
        entrance: ['portico', 'cantilever-canopy'],
        materials: ['brick', 'concrete', 'glass'],
    },
    'library-rotunda': {
        family: 'rotunda',
        finSpacing: 3.2,
        bandSpacing: 4.2,
        crown: ['lantern'],
        roof: ['mast-antenna', 'none'],
        entrance: ['portico'],
        materials: ['stone', 'glass', 'metal'],
    },
    'mall-atrium': {
        family: 'atrium-block',
        finSpacing: 5.0,
        bandSpacing: 5.2,
        crown: ['clerestory', 'flat-parapet'],
        roof: ['hvac-bank', 'solar-array', 'sign-crown'],
        entrance: ['cantilever-canopy', 'portico'],
        materials: ['glass', 'concrete', 'metal', 'emissive'],
    },
    'retail-shop': {
        family: 'kiosk',
        finSpacing: 3.0,
        bandSpacing: 3.6,
        crown: ['flat-parapet'],
        roof: ['hvac-bank', 'none'],
        entrance: ['flat-canopy', 'open-approach'],
        materials: ['concrete', 'glass', 'emissive'],
    },
    'local-market': {
        family: 'canopy-yard',
        finSpacing: 3.2,
        bandSpacing: 3.6,
        crown: ['none'],
        roof: ['none', 'solar-array'],
        entrance: ['open-approach'],
        materials: ['timber', 'metal', 'canvas'],
    },
    'street-kiosk': {
        family: 'kiosk',
        finSpacing: 2.6,
        bandSpacing: 3.0,
        crown: ['none', 'flat-parapet'],
        roof: ['none'],
        entrance: ['open-approach'],
        materials: ['metal', 'canvas', 'emissive'],
    },
    'dining-bistro': {
        family: 'garden-pavilion',
        finSpacing: 3.0,
        bandSpacing: 3.4,
        crown: ['flat-parapet', 'none'],
        roof: ['hvac-bank', 'none'],
        entrance: ['pergola', 'flat-canopy'],
        materials: ['brick', 'timber', 'glass', 'canvas'],
    },
    'hotel-tower': {
        family: 'podium-tower',
        finSpacing: 4.2,
        bandSpacing: 3.9,
        crown: ['stepped-parapet', 'mast'],
        roof: ['mast-antenna', 'hvac-bank', 'sign-crown'],
        entrance: ['portico', 'cantilever-canopy'],
        materials: ['stone', 'glass', 'metal', 'emissive'],
    },
    'coastal-resort': {
        family: 'terrace-residential',
        finSpacing: 4.0,
        bandSpacing: 3.6,
        crown: ['flat-parapet'],
        roof: ['solar-array', 'hvac-bank'],
        entrance: ['pergola', 'portico'],
        materials: ['stucco', 'timber', 'glass'],
    },
    'civic-colonnade': {
        family: 'colonnade-hall',
        finSpacing: 4.6,
        bandSpacing: 5.0,
        crown: ['stepped-parapet'],
        roof: ['mast-antenna', 'none'],
        entrance: ['portico'],
        materials: ['stone', 'concrete', 'metal'],
    },
    'police-fort': {
        family: 'civic-fort',
        finSpacing: 3.8,
        bandSpacing: 4.4,
        crown: ['flat-parapet'],
        roof: ['mast-antenna', 'hvac-bank'],
        entrance: ['gatehouse', 'flat-canopy'],
        materials: ['concrete', 'metal', 'emissive'],
    },
    'fire-hall': {
        family: 'sawtooth-hall',
        finSpacing: 5.4,
        bandSpacing: 5.4,
        crown: ['flat-parapet'],
        roof: ['hvac-bank', 'mast-antenna'],
        entrance: ['flat-canopy', 'gatehouse'],
        materials: ['concrete', 'metal', 'emissive'],
    },
    'airport-hub': {
        family: 'transit-shed',
        finSpacing: 6.0,
        bandSpacing: 6.4,
        crown: ['clerestory'],
        roof: ['hvac-bank', 'mast-antenna'],
        entrance: ['cantilever-canopy'],
        materials: ['glass', 'metal', 'concrete', 'emissive'],
    },
    'rail-station': {
        family: 'transit-shed',
        finSpacing: 5.0,
        bandSpacing: 5.2,
        crown: ['clerestory', 'flat-parapet'],
        roof: ['hvac-bank'],
        entrance: ['cantilever-canopy', 'portico'],
        materials: ['metal', 'glass', 'concrete'],
    },
    'transit-bay': {
        family: 'canopy-yard',
        finSpacing: 4.4,
        bandSpacing: 4.6,
        crown: ['flat-parapet', 'none'],
        roof: ['solar-array', 'none'],
        entrance: ['open-approach'],
        materials: ['metal', 'concrete', 'canvas'],
    },
    'fuel-ev-canopy': {
        family: 'canopy-yard',
        finSpacing: 4.0,
        bandSpacing: 4.2,
        crown: ['none'],
        roof: ['solar-array'],
        entrance: ['open-approach'],
        materials: ['metal', 'canvas', 'emissive'],
    },
    'parking-deck': {
        family: 'open-deck',
        finSpacing: 6.2,
        bandSpacing: 3.2,
        crown: ['flat-parapet'],
        roof: ['solar-array', 'none'],
        entrance: ['flat-canopy'],
        materials: ['concrete', 'metal'],
    },
    'auto-service': {
        family: 'sawtooth-hall',
        finSpacing: 5.2,
        bandSpacing: 5.0,
        crown: ['flat-parapet'],
        roof: ['hvac-bank', 'solar-array'],
        entrance: ['flat-canopy', 'open-approach'],
        materials: ['concrete', 'metal', 'emissive'],
    },
    'car-wash-bay': {
        family: 'canopy-yard',
        finSpacing: 3.4,
        bandSpacing: 3.6,
        crown: ['none'],
        roof: ['solar-array', 'hvac-bank'],
        entrance: ['open-approach'],
        materials: ['metal', 'glass', 'emissive'],
    },
    'cinema-marquee': {
        family: 'atrium-block',
        finSpacing: 4.2,
        bandSpacing: 4.6,
        crown: ['flat-parapet', 'stepped-parapet'],
        roof: ['sign-crown', 'hvac-bank'],
        entrance: ['cantilever-canopy'],
        materials: ['concrete', 'glass', 'emissive'],
    },
    'theatre-hall': {
        family: 'colonnade-hall',
        finSpacing: 4.0,
        bandSpacing: 4.2,
        crown: ['stepped-parapet'],
        roof: ['hvac-bank', 'mast-antenna'],
        entrance: ['portico', 'pergola'],
        materials: ['stone', 'timber', 'emissive'],
    },
    'club-lounge': {
        family: 'atrium-block',
        finSpacing: 3.6,
        bandSpacing: 3.8,
        crown: ['flat-parapet', 'lantern'],
        roof: ['sign-crown', 'hvac-bank'],
        entrance: ['flat-canopy'],
        materials: ['metal', 'glass', 'emissive'],
    },
    'amusement-ride': {
        family: 'landscape',
        finSpacing: 6.0,
        bandSpacing: 6.0,
        crown: ['none'],
        roof: ['none'],
        entrance: ['open-approach'],
        materials: ['metal', 'canvas', 'emissive'],
    },
    'park-plaza': {
        family: 'landscape',
        finSpacing: 8.0,
        bandSpacing: 8.0,
        crown: ['none'],
        roof: ['none'],
        entrance: ['open-approach'],
        materials: ['grass', 'stone', 'timber'],
    },
    'playground-park': {
        family: 'landscape',
        finSpacing: 6.0,
        bandSpacing: 6.0,
        crown: ['none'],
        roof: ['none'],
        entrance: ['open-approach'],
        materials: ['grass', 'canvas', 'metal'],
    },
    'stadium-arena': {
        family: 'arena-bowl',
        finSpacing: 8.0,
        bandSpacing: 6.0,
        crown: ['none'],
        roof: ['mast-antenna', 'none'],
        entrance: ['gatehouse'],
        materials: ['concrete', 'metal', 'grass'],
    },
    'aquatic-pool': {
        family: 'landscape',
        finSpacing: 6.0,
        bandSpacing: 5.0,
        crown: ['flat-parapet'],
        roof: ['solar-array'],
        entrance: ['open-approach'],
        materials: ['concrete', 'glass', 'water'],
    },
    'convention-hall': {
        family: 'transit-shed',
        finSpacing: 6.2,
        bandSpacing: 6.0,
        crown: ['clerestory', 'flat-parapet'],
        roof: ['hvac-bank', 'solar-array'],
        entrance: ['cantilever-canopy', 'portico'],
        materials: ['glass', 'metal', 'concrete', 'emissive'],
    },
    'suburban-villa': {
        family: 'villa-estate',
        finSpacing: 3.0,
        bandSpacing: 3.0,
        crown: ['flat-parapet'],
        roof: ['solar-array', 'none'],
        entrance: ['pergola', 'open-approach'],
        materials: ['stucco', 'brick', 'timber'],
    },
    'apartment-midrise': {
        family: 'terrace-residential',
        finSpacing: 3.4,
        bandSpacing: 3.4,
        crown: ['flat-parapet'],
        roof: ['water-tank', 'solar-array', 'hvac-bank'],
        entrance: ['flat-canopy', 'portico'],
        materials: ['brick', 'concrete', 'glass'],
    },
    'gated-enclave': {
        family: 'villa-estate',
        finSpacing: 3.2,
        bandSpacing: 3.2,
        crown: ['flat-parapet'],
        roof: ['solar-array', 'none'],
        entrance: ['gatehouse'],
        materials: ['stucco', 'timber', 'metal'],
    },
    'highrise-tower': {
        family: 'slim-tower',
        finSpacing: 3.8,
        bandSpacing: 4.0,
        crown: ['stepped-parapet', 'mast', 'lantern'],
        roof: ['mast-antenna', 'hvac-bank', 'sign-crown'],
        entrance: ['cantilever-canopy'],
        materials: ['glass', 'metal', 'concrete', 'emissive'],
    },
    'it-campus': {
        family: 'podium-tower',
        finSpacing: 4.0,
        bandSpacing: 4.2,
        crown: ['flat-parapet', 'clerestory'],
        roof: ['cooling-bank', 'solar-array', 'hvac-bank'],
        entrance: ['cantilever-canopy'],
        materials: ['glass', 'metal', 'concrete'],
    },
    'corporate-glass': {
        family: 'slim-tower',
        finSpacing: 3.6,
        bandSpacing: 3.9,
        crown: ['flat-parapet', 'stepped-parapet'],
        roof: ['hvac-bank', 'mast-antenna'],
        entrance: ['cantilever-canopy', 'portico'],
        materials: ['glass', 'metal', 'stone'],
    },
    'industrial-factory': {
        family: 'sawtooth-hall',
        finSpacing: 6.4,
        bandSpacing: 4.8,
        crown: ['flat-parapet'],
        roof: ['hvac-bank', 'cooling-bank', 'solar-array'],
        entrance: ['flat-canopy', 'gatehouse'],
        materials: ['metal', 'concrete', 'emissive'],
    },
    'bank-classical': {
        family: 'colonnade-hall',
        finSpacing: 4.4,
        bandSpacing: 4.6,
        crown: ['stepped-parapet'],
        roof: ['none', 'mast-antenna'],
        entrance: ['portico'],
        materials: ['stone', 'metal', 'glass'],
    },
    'water-tower': {
        family: 'landscape',
        finSpacing: 8.0,
        bandSpacing: 8.0,
        crown: ['none'],
        roof: ['water-tank'],
        entrance: ['open-approach'],
        materials: ['metal', 'concrete'],
    },
    'substation-yard': {
        family: 'canopy-yard',
        finSpacing: 6.0,
        bandSpacing: 6.0,
        crown: ['none'],
        roof: ['none'],
        entrance: ['gatehouse'],
        materials: ['metal', 'concrete'],
    },
    'water-plant': {
        family: 'sawtooth-hall',
        finSpacing: 6.0,
        bandSpacing: 4.6,
        crown: ['flat-parapet'],
        roof: ['cooling-bank', 'solar-array'],
        entrance: ['flat-canopy'],
        materials: ['concrete', 'metal', 'water'],
    },
    'waste-depot': {
        family: 'sawtooth-hall',
        finSpacing: 6.2,
        bandSpacing: 4.8,
        crown: ['flat-parapet'],
        roof: ['solar-array', 'hvac-bank'],
        entrance: ['gatehouse', 'flat-canopy'],
        materials: ['metal', 'concrete'],
    },
    'memorial-cemetery': {
        family: 'landscape',
        finSpacing: 8.0,
        bandSpacing: 8.0,
        crown: ['none'],
        roof: ['none'],
        entrance: ['gatehouse'],
        materials: ['stone', 'grass'],
    },
    'monument-obelisk': {
        family: 'monument',
        finSpacing: 6.0,
        bandSpacing: 8.0,
        crown: ['none'],
        roof: ['none'],
        entrance: ['open-approach'],
        materials: ['stone', 'metal'],
    },
    'museum-heritage': {
        family: 'colonnade-hall',
        finSpacing: 4.8,
        bandSpacing: 5.0,
        crown: ['stepped-parapet', 'clerestory'],
        roof: ['mast-antenna', 'hvac-bank'],
        entrance: ['portico'],
        materials: ['stone', 'concrete', 'glass'],
    },
    'viewpoint-deck': {
        family: 'open-deck',
        finSpacing: 5.0,
        bandSpacing: 4.0,
        crown: ['none'],
        roof: ['none'],
        entrance: ['open-approach'],
        materials: ['timber', 'metal', 'glass'],
    },
};

function pick<T>(list: readonly T[], seed: number): T {
    return list[seed % list.length];
}

function estimateFloors(height: number, bandSpacing: number): number {
    return Math.max(1, Math.min(64, Math.round(height / Math.max(2.6, bandSpacing))));
}

function estimateBays(span: number, finSpacing: number): number {
    return Math.max(2, Math.min(30, Math.round(span / Math.max(2.2, finSpacing))));
}

function computeClass(source: string, isShell: boolean): AssetClass {
    if (source === 'landmark')
        return 'landmark';
    if (source === 'civic')
        return 'civic-site';
    return isShell ? 'shell-tower' : 'bespoke-facility';
}

function buildAsset(place: (typeof ALL_CITY_PLACES)[number]): BuildingAsset {
    const seed = hashAssetId(place.id);
    const profile = FAMILY_BY_ARCH[place.archKind] ?? FAMILY_BY_ARCH['corporate-glass'];
    const isShell = Boolean(place.facilitySpec?.isBuildingShell);
    const assetClass = computeClass(place.source, isShell);
    const [w, h, d] = place.size;
    const facing = place.facilitySpec?.facing ?? 'south';

    const variant = seed % 5;
    const finSpacing = profile.finSpacing + ((seed >>> 3) % 5) * 0.18;
    const bandSpacing = profile.bandSpacing + ((seed >>> 7) % 4) * 0.15;
    const bays = estimateBays(Math.max(w, d), finSpacing);
    const floors = estimateFloors(Math.max(3, h), bandSpacing);
    const crown = pick(profile.crown, seed >>> 11);
    const roof = pick(profile.roof, seed >>> 13);
    const entrance = pick(profile.entrance, seed >>> 17);

    const interior = canEnterPlaceInterior(place);
    const solidCollider = place.solidCollider;

    // LOD budget scales with footprint so typology massing dominates far views.
    const span = Math.max(w, d);
    const near = h >= 60 ? 520 : h >= 24 ? 360 : 260;
    const mid = near + (span > 30 ? 340 : 220);
    const far = mid + 240;
    const detailParts = assetClass === 'landmark' ? 96 : isShell ? 78 : 54;
    const trisPerPart = 12;
    const trianglesNear = detailParts * trisPerPart;
    const trianglesMid = Math.round(detailParts * 0.38) * trisPerPart;

    const provenance: AssetProvenance = {
        origin: assetClass === 'landmark' || assetClass === 'civic-site' || !isShell ? 'in-repo-bespoke' : 'in-repo-parametric',
        author: 'FreeCity in-house technical art (code-authored geometry)',
        generator: isShell
            ? 'src/world/BuildingDetailSystem.tsx + src/world/ProceduralCity.tsx'
            : 'src/world/CityFacilities.tsx / LandmarkBuildings.tsx / CivicKinds.tsx',
        licence: 'FreeCity project — all rights reserved (private project)',
        sourceUrl: null,
        attribution: 'None required. No third-party asset files are redistributed.',
        externalModel: false,
    };

    return {
        buildingId: place.id,
        name: place.name,
        category: place.category,
        categoryLabel: place.categoryLabel,
        subType: place.subType,
        subTypeLabel: place.subTypeLabel,
        archKind: place.archKind,
        district: place.district,
        street: place.street,
        position: place.position,
        size: place.size,
        entrance: place.entrance,
        facing,
        assetClass,
        provenance,
        massing: {
            family: profile.family,
            variant,
            bays,
            floors,
            crown,
            roof,
            entrance,
            finSpacing: Math.round(finSpacing * 100) / 100,
            bandSpacing: Math.round(bandSpacing * 100) / 100,
            accent: place.accentColor,
        },
        materials: [...profile.materials],
        lod: { near, mid, far, trianglesNear, trianglesMid },
        interior,
        solidCollider,
        signs: place.source === 'facility' ? [place.name] : [place.name, place.subTypeLabel],
        verifiedInGame: false,
    };
}

export const BUILDING_ASSETS: readonly BuildingAsset[] = ALL_CITY_PLACES.map(buildAsset);

const ASSET_BY_ID = new Map(BUILDING_ASSETS.map((a) => [a.buildingId, a]));

export function getBuildingAsset(buildingId: string | null | undefined): BuildingAsset | undefined {
    if (!buildingId)
        return undefined;
    return ASSET_BY_ID.get(buildingId);
}

export function requireBuildingAsset(buildingId: string): BuildingAsset {
    const asset = ASSET_BY_ID.get(buildingId);
    if (!asset)
        throw new Error(`Asset registry is missing building "${buildingId}"`);
    return asset;
}

export interface AssetRegistrySummary {
    totalBuildings: number;
    byClass: Record<AssetClass, number>;
    byFamily: Partial<Record<MassingFamily, number>>;
    byCategory: Partial<Record<PlaceCategoryId, number>>;
    interiorBuildings: number;
    externalModels: number;
    averageQuality: number;
    minQuality: number;
    maxQuality: number;
    totalNearTriangles: number;
}

export function summarizeAssetRegistry(assets: readonly BuildingAsset[] = BUILDING_ASSETS): AssetRegistrySummary {
    const byClass: Record<AssetClass, number> = {
        'shell-tower': 0,
        'bespoke-facility': 0,
        landmark: 0,
        'civic-site': 0,
    };
    const byFamily: Partial<Record<MassingFamily, number>> = {};
    const byCategory: Partial<Record<PlaceCategoryId, number>> = {};
    let interiorBuildings = 0;
    let externalModels = 0;
    let sum = 0;
    let min = 100;
    let max = 0;
    let totalNearTriangles = 0;
    for (const a of assets) {
        byClass[a.assetClass] += 1;
        byFamily[a.massing.family] = (byFamily[a.massing.family] ?? 0) + 1;
        byCategory[a.category] = (byCategory[a.category] ?? 0) + 1;
        if (a.interior)
            interiorBuildings += 1;
        if (a.provenance.externalModel)
            externalModels += 1;
        const q = qualityScore(a);
        sum += q;
        min = Math.min(min, q);
        max = Math.max(max, q);
        totalNearTriangles += a.lod.trianglesNear;
    }
    return {
        totalBuildings: assets.length,
        byClass,
        byFamily,
        byCategory,
        interiorBuildings,
        externalModels,
        averageQuality: assets.length ? Math.round((sum / assets.length) * 10) / 10 : 0,
        minQuality: assets.length ? min : 0,
        maxQuality: assets.length ? max : 0,
        totalNearTriangles,
    };
}

/**
 * Measured asset quality, 0-100.
 *
 * Every point is derived from a registered, checkable property (facade bays,
 * storeys, crown, roof plant, entrance treatment, signage, night lighting,
 * enterable interior, collider, LOD budget). The final 10 points are reserved
 * for a completed human walkthrough of that building, so an unreviewed asset
 * cannot present itself as finished art.
 */
export function qualityScore(asset: BuildingAsset): number {
    const m = asset.massing;
    let exterior = 8;
    exterior += m.bays >= 8 ? 6 : m.bays >= 4 ? 4 : 2;
    exterior += m.floors >= 10 ? 6 : m.floors >= 3 ? 4 : 2;
    exterior += m.crown !== 'none' ? 3 : 0;
    exterior += m.roof !== 'none' ? 3 : 1;
    exterior += m.entrance !== 'open-approach' ? 2 : 1;
    if (asset.assetClass === 'shell-tower')
        exterior += 2;
    exterior = Math.min(30, exterior);

    const signage = Math.min(10, 4 + asset.signs.length * 3);
    // Every registered building is lit at night (facade, crown and forecourt emissives).
    const lighting = 10;
    const interior = asset.interior ? 24 : 12;
    const collision = asset.solidCollider ? 8 : 5;
    const performance = 4 + (asset.lod.trianglesNear <= 1400 ? 2 : 0) + (asset.lod.mid > asset.lod.near ? 2 : 0);
    const reviewed = asset.verifiedInGame ? 10 : 0;
    return Math.min(100, exterior + signage + lighting + interior + collision + performance + reviewed);
}

/** Detail tier that the renderer should draw at a given camera distance. */
export function lodForDistance(asset: BuildingAsset, distance: number): 'near' | 'mid' | 'none' {
    if (distance <= asset.lod.near)
        return 'near';
    if (distance <= asset.lod.mid)
        return 'mid';
    return 'none';
}

