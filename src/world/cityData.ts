import {pointToParkPath} from './parkPlan';
import { BUILDING_DESTINATIONS, type DistrictId } from '../config/destinations';
import { CIVIC_LOTS } from '../config/civicLots';
import { CITY_FACILITIES, type CityFacilitySpec } from '../config/cityPlacesData';
import { ALL_CITY_PLACES, distanceToFacilityEntrance } from '../config/cityPlaces';
import { BLOCK_COORDS, OFFSHORE_ISLETS, ROAD_COORDS, getDistrictAt, hasLandmarkOnBlock, } from '../config/cityLayout';
export type BuildingFacadeStyle = 'glass-tower' | 'travertine-office' | 'tech-modern' | 'brick-residential' | 'art-deco-pastel' | 'suburban-home' | 'industrial-warehouse' | 'waterfront-hotel' | 'university-hall';
export interface ProceduralBuildingSpec {
    id: string;
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    district: DistrictId;
    style: BuildingFacadeStyle;
    baseColor: string;
    trimColor: string;
    hasSetback: boolean;
    hasRooftopUnit: boolean;
    hasHelipad: boolean;
    hasStorefront: boolean;
    balconySides: boolean;
    pitchedRoof: boolean;
}
export interface CityPropSpec {
    id: string;
    kind: 'palm' | 'oak' | 'container' | 'crane' | 'gas-station' | 'construction' | 'park-fountain' | 'park-pond' | 'stadium-field' | 'cargo-ship' | 'billboard' | 'bus-shelter' | 'boat' | 'park-bench' | 'cafe-patio';
    x: number;
    z: number;
    rotY: number;
    scale: number;
    color?: string;
}
export interface SuburbanPlotSpec {
    id: string;
    x: number;
    z: number;
    size: number;
    houseX: number;
    houseZ: number;
    houseW: number;
    houseD: number;
    gateSide: 'north' | 'south';
    lawnColor: string;
}
export interface ResidentialYardSpec {
    id: string;
    x: number;
    z: number;
    size: number;
}
export interface FenceSegmentSpec {
    x: number;
    z: number;
    lenX: number;
    lenZ: number;
}
export function getSuburbanFenceSegments(plot: SuburbanPlotSpec): FenceSegmentSpec[] {
    const half = plot.size * 0.5;
    const minX = plot.x - half;
    const maxX = plot.x + half;
    const minZ = plot.z - half;
    const maxZ = plot.z + half;
    const thickness = 0.24;
    const gateHalf = 3.5;
    const gateMinX = Math.max(minX + 1.5, plot.houseX - gateHalf);
    const gateMaxX = Math.min(maxX - 1.5, plot.houseX + gateHalf);
    const gateZ = plot.gateSide === 'north' ? minZ : maxZ;
    const backZ = plot.gateSide === 'north' ? maxZ : minZ;
    const segs: FenceSegmentSpec[] = [
        { x: plot.x, z: backZ, lenX: plot.size, lenZ: thickness },
        { x: minX, z: plot.z, lenX: thickness, lenZ: plot.size },
        { x: maxX, z: plot.z, lenX: thickness, lenZ: plot.size },
    ];
    const leftW = gateMinX - minX;
    if (leftW > 0.6) {
        segs.push({ x: minX + leftW * 0.5, z: gateZ, lenX: leftW, lenZ: thickness });
    }
    const rightW = maxX - gateMaxX;
    if (rightW > 0.6) {
        segs.push({ x: gateMaxX + rightW * 0.5, z: gateZ, lenX: rightW, lenZ: thickness });
    }
    return segs;
}
export interface CityWorldBlueprint {
    buildings: ProceduralBuildingSpec[];
    props: CityPropSpec[];
    parkBlocks: {
        x: number;
        z: number;
    }[];
    suburbanPlots: SuburbanPlotSpec[];
    residentialYards: ResidentialYardSpec[];
    campusQuads: {
        x: number;
        z: number;
    }[];
}
function createRng(initialSeed: number) {
    let s = initialSeed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}
let cachedBlueprint: CityWorldBlueprint | null = null;
export function getCityBlueprint(): CityWorldBlueprint {
    if (cachedBlueprint)
        return cachedBlueprint;
    const rnd = createRng(202606);
    const buildings: ProceduralBuildingSpec[] = [];
    const props: CityPropSpec[] = [];
    const parkBlocks: {
        x: number;
        z: number;
    }[] = [];
    const suburbanPlots: SuburbanPlotSpec[] = [];
    const residentialYards: ResidentialYardSpec[] = [];
    const campusQuads: {
        x: number;
        z: number;
    }[] = [];
    const lawnColors = ['#3d6b3c', '#447441', '#386539', '#497a46'];
    const residentialPalettes = ['#d8c4a6', '#c29979', '#8f9aa6', '#cbbba2', '#a86b54'];
    const artDecoPalettes = ['#f0d6c2', '#b9e2df', '#f2c6c2', '#e9dec0', '#c7d3eb'];
    const suburbanPalettes = ['#e8dfd1', '#c7d1c5', '#d9c3ae', '#cfd8e3', '#e2d0ba'];
    const towerGlassPalettes = ['#52718f', '#3d5873', '#66829c', '#456173', '#758c9e'];
    const containerColors = ['#c2410c', '#1d4ed8', '#15803d', '#b91c1c', '#0f766e', '#a16207'];
    const styleForFacility = (fac: CityFacilitySpec, district: DistrictId): BuildingFacadeStyle => {
        if (fac.subType === 'hotel' && district === 'waterfront')
            return 'waterfront-hotel';
        if (fac.subType === 'hotel')
            return 'travertine-office';
        if (fac.subType === 'apartment' || fac.subType === 'residential-tower')
            return 'brick-residential';
        if (district === 'technology')
            return 'tech-modern';
        return 'glass-tower';
    };
    for (const fac of CITY_FACILITIES) {
        if (!fac.isBuildingShell)
            continue;
        const district = getDistrictAt(fac.x, fac.z);
        const style = styleForFacility(fac, district);
        buildings.push({
            id: fac.id,
            x: fac.x,
            z: fac.z,
            w: fac.w,
            d: fac.d,
            h: fac.h,
            district,
            style,
            baseColor: fac.color ??
                (style === 'brick-residential'
                    ? residentialPalettes[0]
                    : style === 'waterfront-hotel'
                        ? artDecoPalettes[0]
                        : towerGlassPalettes[0]),
            trimColor: fac.trimColor ?? '#1e293b',
            hasSetback: fac.h > 75,
            hasRooftopUnit: true,
            hasHelipad: fac.h >= 100,
            hasStorefront: true,
            balconySides: style === 'brick-residential' || style === 'waterfront-hotel',
            pitchedRoof: false,
        });
    }
    const insideStructure = (x: number, z: number, pad = 1.6): boolean => {
        for (const b of buildings) {
            if (Math.abs(x - b.x) < b.w * 0.5 + pad && Math.abs(z - b.z) < b.d * 0.5 + pad)
                return true;
        }
        for (const fac of CITY_FACILITIES) {
            if (Math.abs(x - fac.x) < fac.w * 0.5 + pad && Math.abs(z - fac.z) < fac.d * 0.5 + pad)
                return true;
        }
        for (const d of BUILDING_DESTINATIONS) {
            if (Math.abs(x - d.position[0]) < d.size[0] * 0.5 + pad && Math.abs(z - d.position[2]) < d.size[2] * 0.5 + pad)
                return true;
        }
        return false;
    };
    for (const bx of BLOCK_COORDS) {
        for (const bz of BLOCK_COORDS) {
            if (hasLandmarkOnBlock(bx, bz)) {
                for (const [ox, oz] of [
                    [-43, -43],
                    [43, -43],
                    [-43, 43],
                    [43, 43],
                ]) {
                    if (insideStructure(bx + ox, bz + oz, 2.4))
                        continue;
                    props.push({
                        id: `lm-tree-${bx}-${bz}-${ox}-${oz}`,
                        kind: bz >= 180 ? 'palm' : 'oak',
                        x: bx + ox,
                        z: bz + oz,
                        rotY: rnd() * Math.PI * 2,
                        scale: 0.95 + rnd() * 0.35,
                    });
                }
                continue;
            }
            const district = getDistrictAt(bx, bz);
            void rnd();
            if (bx === -120 && bz === -240) {
                props.push({
                    id: 'city-gas-station',
                    kind: 'gas-station',
                    x: bx,
                    z: bz,
                    rotY: 0,
                    scale: 1,
                });
                continue;
            }
            if (bx === -120 && bz === -120) {
                buildings.push({
                    id: 'downtown-commerce-exchange',
                    x: bx,
                    z: bz,
                    w: 44,
                    d: 44,
                    h: 66,
                    district: 'downtown',
                    style: 'travertine-office',
                    baseColor: artDecoPalettes[1],
                    trimColor: '#1e293b',
                    hasSetback: true,
                    hasRooftopUnit: true,
                    hasHelipad: false,
                    hasStorefront: true,
                    balconySides: false,
                    pitchedRoof: false,
                });
                continue;
            }
            if ((bx === 0 && bz === -360) || (bx === 240 && bz === -360)) {
                for (let cx = -28; cx <= 28; cx += 18) {
                    for (let cz = -26; cz <= 26; cz += 14) {
                        const stacks = 1 + Math.floor(rnd() * 3);
                        for (let level = 0; level < stacks; level++) {
                            props.push({
                                id: `cont-${bx}-${bz}-${cx}-${cz}-${level}`,
                                kind: 'container',
                                x: bx + cx,
                                z: bz + cz + level * 0.001,
                                rotY: level,
                                scale: 1,
                                color: containerColors[Math.floor(rnd() * containerColors.length)],
                            });
                        }
                    }
                }
                props.push({
                    id: `crane-${bx}-${bz}`,
                    kind: 'crane',
                    x: bx + 26,
                    z: bz - 24,
                    rotY: rnd() * Math.PI,
                    scale: 1,
                });
                continue;
            }
            if (bx === 360 && bz === 240) {
                parkBlocks.push({ x: bx, z: bz });
                props.push({
                    id: 'open-university-stadium',
                    kind: 'stadium-field',
                    x: bx,
                    z: bz,
                    rotY: 0,
                    scale: 1,
                });
                for (const [ox, oz] of [
                    [-42, -40],
                    [42, -40],
                    [-42, 40],
                    [42, 40],
                ]) {
                    props.push({
                        id: `stadium-tree-${ox}-${oz}`,
                        kind: 'oak',
                        x: bx + ox,
                        z: bz + oz,
                        rotY: rnd() * Math.PI * 2,
                        scale: 1.05,
                    });
                }
                continue;
            }
            if ((bx === -120 && bz === 120) ||
                (bx === -360 && bz === 120) ||
                (bx === 240 && bz === 360) ||
                (bx === -360 && bz === -360)) {
                const isPondPark = (bx === -360 && bz === 120) || (bx === -360 && bz === -360);
                parkBlocks.push({ x: bx, z: bz });
                props.push({
                    id: `${isPondPark ? 'pond' : 'fountain'}-${bx}-${bz}`,
                    kind: isPondPark ? 'park-pond' : 'park-fountain',
                    x: bx,
                    z: bz,
                    rotY: 0,
                    scale: 1,
                });
                for (let t = 0; t < 20; t++) {
                    const ang = (t / 20) * Math.PI * 2 + rnd() * 0.22;
                    const rad = isPondPark
                        ? 27 + rnd() * 14
                        : t % 2 === 0
                            ? 17 + rnd() * 9
                            : 32 + rnd() * 9;
                    // Small deterministic adjustment keeps tree trunks out of the new pedestrian path.
                    let treeAngle=ang,treeRadius=rad;
                    for(const offset of [0,.12,-.12,.24,-.24,.36,-.36,.48,-.48]){
                        const a=ang+offset;
                        if(pointToParkPath(bx,bz,bx+Math.cos(a)*rad,bz+Math.sin(a)*rad)>2.3){treeAngle=a;break;}
                    }
                    if(pointToParkPath(bx,bz,bx+Math.cos(treeAngle)*treeRadius,bz+Math.sin(treeAngle)*treeRadius)<2.3){
                        treeRadius=isPondPark?Math.min(treeRadius,27):Math.min(treeRadius,25);
                    }
                    props.push({
                        id: `park-tree-${bx}-${bz}-${t}`,
                        kind: bz > 100 ? 'palm' : 'oak',
                        x: bx + Math.cos(treeAngle) * treeRadius,
                        z: bz + Math.sin(treeAngle) * treeRadius,
                        rotY: rnd() * Math.PI * 2,
                        scale: 0.9 + rnd() * 0.5,
                    });
                }
                continue;
            }
            if (district === 'entertainment') {
                props.push({
                    id: `billboard-${bx}-${bz}`,
                    kind: 'billboard',
                    x: bx + 40,
                    z: bz - 40,
                    rotY: Math.PI / 4,
                    scale: 1,
                });
            }
            else if (district === 'waterfront') {
                for (const p of [-34, 0, 34]) {
                    if (Math.abs(bx) >= 480 && p * Math.sign(bx) > 0)
                        continue;
                    if (insideStructure(bx + p, bz + 34, 1.8))
                        continue;
                    props.push({
                        id: `wf-palm-${bx}-${bz}-${p}`,
                        kind: 'palm',
                        x: bx + p,
                        z: bz + 34,
                        rotY: rnd() * Math.PI * 2,
                        scale: 1.0 + rnd() * 0.4,
                    });
                }
            }
            else if (district === 'university') {
                campusQuads.push({ x: bx, z: bz });
            }
            else if (bx === -480 && bz === -360) {
                const subOffsets = [
                    [-21, -21, 22, 20],
                    [21, -21, 22, 20],
                    [-21, 21, 22, 20],
                    [21, 21, 22, 20],
                ];
                subOffsets.forEach(([ox, oz, w, d], idx) => {
                    const hx = bx + ox;
                    const hz = bz + oz;
                    const plotX = bx + (ox > 0 ? 24 : -24);
                    const plotZ = bz + (oz > 0 ? 24 : -24);
                    suburbanPlots.push({
                        id: `plot-sub-${bx}-${bz}-${idx}`,
                        x: plotX,
                        z: plotZ,
                        size: 39,
                        houseX: hx,
                        houseZ: hz,
                        houseW: w,
                        houseD: d,
                        gateSide: oz < 0 ? 'north' : 'south',
                        lawnColor: lawnColors[(idx + Math.abs(bx + bz) / 120) % lawnColors.length],
                    });
                    buildings.push({
                        id: `suburban-house-${bx}-${bz}-${idx}`,
                        x: hx,
                        z: hz,
                        w,
                        d,
                        h: 9.2,
                        district: 'suburbs',
                        style: 'suburban-home',
                        baseColor: suburbanPalettes[idx % suburbanPalettes.length],
                        trimColor: '#334155',
                        hasSetback: false,
                        hasRooftopUnit: false,
                        hasHelipad: false,
                        hasStorefront: false,
                        balconySides: false,
                        pitchedRoof: true,
                    });
                });
            }
            else if (bx === -480 && bz === 0) {
                residentialYards.push({
                    id: `yard-res-${bx}-${bz}-2`,
                    x: bx - 24,
                    z: bz + 24,
                    size: 40,
                });
            }
            else if ((bx === -240 || bx === 240) && bz === 480) {
                buildings.push({
                    id: `coastal-pavilion-${bx}-${bz}`,
                    x: bx,
                    z: 472,
                    w: 44,
                    d: 34,
                    h: 24,
                    district: 'waterfront',
                    style: 'waterfront-hotel',
                    baseColor: bx < 0 ? artDecoPalettes[0] : artDecoPalettes[3],
                    trimColor: '#1e3a5f',
                    hasSetback: false,
                    hasRooftopUnit: true,
                    hasHelipad: false,
                    hasStorefront: true,
                    balconySides: true,
                    pitchedRoof: false,
                });
            }
        }
    }
    for (let x = -440; x <= 440; x += 40) {
        if (Math.abs(x - -300) < 28)
            continue;
        if (insideStructure(x, 519, 1.8))
            continue;
        props.push({
            id: `ocean-palm-${x}`,
            kind: 'palm',
            x,
            z: 519,
            rotY: rnd() * Math.PI * 2,
            scale: 1.15 + rnd() * 0.25,
        });
    }
    const marinaSlips: [
        number,
        number
    ][] = [
        [84, 602],
        [84, 636],
        [116, 602],
        [116, 636],
        [164, 602],
        [164, 636],
        [196, 602],
        [196, 636],
        [244, 602],
        [244, 636],
        [276, 602],
        [276, 636],
    ];
    marinaSlips.forEach(([bx, bz], b) => {
        props.push({
            id: `marina-boat-${b}`,
            kind: 'boat',
            x: bx,
            z: bz,
            rotY: (b % 2 === 0 ? 0.04 : -0.04) + Math.PI,
            scale: 0.95 + (b % 3) * 0.14,
            color: b % 2 === 0 ? '#f8fafc' : '#cbd5e1',
        });
    });
    for (const ship of [
        { id: 'harbor-cargo-1', x: 710, z: -510, rotY: Math.PI * 0.5, scale: 1.0, color: '#991b1b' },
        { id: 'harbor-cargo-2', x: 716, z: -420, rotY: Math.PI * 0.5, scale: 1.1, color: '#1e3a8a' },
        { id: 'pacific-liner', x: -535, z: 990, rotY: -0.75, scale: 0.85, color: '#f8fafc' },
        { id: 'east-bay-cargo', x: 640, z: 965, rotY: 0.55, scale: 0.9, color: '#0f766e' },
    ]) {
        props.push({
            id: ship.id,
            kind: 'cargo-ship',
            x: ship.x,
            z: ship.z,
            rotY: ship.rotY,
            scale: ship.scale,
            color: ship.color,
        });
    }
    const cafeSpots: {
        x: number;
        z: number;
        rotY: number;
        color: string;
    }[] = [
        { x: -16, z: 45, rotY: 0, color: '#dc2626' },
        { x: 16, z: 45, rotY: 0, color: '#2563eb' },
        { x: -240 + 44, z: 24, rotY: Math.PI / 2, color: '#d97706' },
        { x: -240 - 44, z: -24, rotY: -Math.PI / 2, color: '#059669' },
        { x: -120 + 26, z: 240 - 44, rotY: Math.PI, color: '#e11d48' },
        { x: 120 - 26, z: 240 - 44, rotY: Math.PI, color: '#7c3aed' },
        { x: 0 + 26, z: 240 - 44, rotY: Math.PI, color: '#ea580c' },
        { x: -90, z: 519, rotY: 0, color: '#0284c7' },
        { x: 45, z: 519, rotY: 0, color: '#f59e0b' },
        { x: 215, z: 519, rotY: 0, color: '#10b981' },
    ];
    cafeSpots.forEach((c, idx) => {
        props.push({
            id: `cafe-patio-${idx}`,
            kind: 'cafe-patio',
            x: c.x,
            z: c.z,
            rotY: c.rotY,
            scale: 1,
            color: c.color,
        });
    });
    for (const rx of [-180, 60, 300]) {
        for (const rz of [-180, 60, 300]) {
            props.push({
                id: `shelter-${rx}-${rz}`,
                kind: 'bus-shelter',
                x: rx + 11.4,
                z: rz + 28,
                rotY: Math.PI / 2,
                scale: 1,
            });
        }
    }
    buildings.push({
        id: 'bayview-lighthouse-villa',
        x: -300,
        z: 840,
        w: 22,
        d: 22,
        h: 32,
        district: 'waterfront',
        style: 'art-deco-pastel',
        baseColor: '#f5efe6',
        trimColor: '#1e3a5f',
        hasSetback: true,
        hasRooftopUnit: false,
        hasHelipad: false,
        hasStorefront: true,
        balconySides: true,
        pitchedRoof: false,
    });
    for (const islet of OFFSHORE_ISLETS) {
        for (let k = 0; k < 5; k++) {
            const ang = (k / 5) * Math.PI * 2 + islet.x * 0.01;
            const dist = islet.r * 0.36;
            props.push({
                id: `islet-palm-${islet.x}-${k}`,
                kind: 'palm',
                x: islet.x + Math.cos(ang) * dist,
                z: islet.z + Math.sin(ang) * dist,
                rotY: ang,
                scale: 0.95 + (k % 2) * 0.25,
            });
        }
    }
    for (const rz of ROAD_COORDS) {
        if (rz > 420)
            continue;
        for (const bx of [-240, 0, 240]) {
            props.push({
                id: `bench-${bx}-${rz}`,
                kind: 'park-bench',
                x: bx + 18,
                z: rz - 10.6,
                rotY: 0,
                scale: 1,
            });
        }
    }
    const tokenSpots: [
        number,
        number
    ][] = [
        [0, 49],
        [-120, 144],
        [318, 0],
        [0, 200],
        [360, 318],
        [180, 648],
        [120, -318],
        [-420, -240],
    ];
    const treeCoords: {
        x: number;
        z: number;
    }[] = props
        .filter((p) => p.kind === 'oak' || p.kind === 'palm')
        .map((p) => ({ x: p.x, z: p.z }));
    const canPlaceTree = (tx: number, tz: number): boolean => {
        if (insideStructure(tx, tz, 3.0))
            return false;
        for (const lot of CIVIC_LOTS) {
            if (Math.abs(tx - lot.blockX) < lot.width * 0.5 + 3.0 &&
                tz > lot.blockZ - lot.depth * 0.5 - 27 &&
                tz < lot.blockZ + lot.depth * 0.5 + 3.0) {
                return false;
            }
        }
        for (const d of BUILDING_DESTINATIONS) {
            if (Math.abs(tx - d.position[0]) < d.size[0] * 0.5 + 3.2 && Math.abs(tz - d.position[2]) < d.size[2] * 0.5 + 3.2) {
                return false;
            }
            const ex = d.position[0] + d.entranceOffset[0];
            const ez = d.position[2] + d.entranceOffset[1];
            if (Math.hypot(tx - ex, tz - ez) < 10.5)
                return false;
        }
        // Keep street trees off every facility approach. Without this a tree lands on
        // the entrance axis of the catalogue buildings, its planter covering the doors
        // and its canopy hiding the signage.
        for (const place of ALL_CITY_PLACES) {
            if (distanceToFacilityEntrance(tx, tz, place) < 7.5)
                return false;
        }
        for (const [tokX, tokZ] of tokenSpots) {
            if (Math.hypot(tx - tokX, tz - tokZ) < 4.5)
                return false;
        }
        for (const p of props) {
            if (p.kind === 'cafe-patio' && Math.hypot(tx - p.x, tz - p.z) < 7.2)
                return false;
            if (p.kind === 'bus-shelter' && Math.hypot(tx - p.x, tz - p.z) < 5.5)
                return false;
            if (p.kind === 'park-bench' && Math.hypot(tx - p.x, tz - p.z) < 4.5)
                return false;
            if (p.kind === 'billboard' && Math.hypot(tx - p.x, tz - p.z) < 5.5)
                return false;
            if (p.kind === 'park-fountain' && Math.hypot(tx - p.x, tz - p.z) < 12.0)
                return false;
            if (p.kind === 'park-pond' && Math.hypot(tx - p.x, tz - p.z) < 25.0)
                return false;
            if (p.kind === 'stadium-field' && Math.hypot(tx - p.x, tz - p.z) < 36.0)
                return false;
            if (p.kind === 'gas-station' && Math.hypot(tx - p.x, tz - p.z) < 20.0)
                return false;
            if (p.kind === 'construction' && Math.hypot(tx - p.x, tz - p.z) < 28.0)
                return false;
        }
        for (const t of treeCoords) {
            if (Math.hypot(tx - t.x, tz - t.z) < 7.5)
                return false;
        }
        return true;
    };
    const tryAddTree = (id: string, kind: 'oak' | 'palm', x: number, z: number, scale: number) => {
        if (!canPlaceTree(x, z))
            return;
        props.push({ id, kind, x, z, rotY: rnd() * Math.PI * 2, scale });
        treeCoords.push({ x, z });
    };
    for (const bx of BLOCK_COORDS) {
        for (const bz of BLOCK_COORDS) {
            if (bz > 420)
                continue;
            const dist = getDistrictAt(bx, bz);
            if (dist === 'industrial' || (bx === -120 && bz === -120) || (bx === -120 && bz === -240))
                continue;
            if ((bx === -120 && bz === 120) || (bx === -360 && bz === 120) || (bx === 240 && bz === 360) || (bx === -360 && bz === -360)) {
                continue;
            }
            const isLandmark = hasLandmarkOnBlock(bx, bz);
            const isPalmZone = dist === 'waterfront' || (bz >= 180 && dist !== 'university');
            const kind: 'oak' | 'palm' = isPalmZone ? 'palm' : 'oak';
            if (dist === 'residential' && !isLandmark) {
                tryAddTree(`res-courtyard-${bx}-${bz}`, 'oak', bx, bz, 0.95 + rnd() * 0.22);
            }
            const edgeOffset = isLandmark ? 44.8 : 45.0;
            const spans = isLandmark ? [-28, -16, 16, 28] : [-25, 0, 25];
            if (dist !== 'suburbs') {
                for (const off of spans) {
                    tryAddTree(`blvd-n-${bx}-${bz}-${off}`, kind, bx + off, bz - edgeOffset, 0.88 + rnd() * 0.24);
                    tryAddTree(`blvd-s-${bx}-${bz}-${off}`, kind, bx + off, bz + edgeOffset, 0.88 + rnd() * 0.24);
                    tryAddTree(`blvd-w-${bx}-${bz}-${off}`, kind, bx - edgeOffset, bz + off, 0.88 + rnd() * 0.24);
                    tryAddTree(`blvd-e-${bx}-${bz}-${off}`, kind, bx + edgeOffset, bz + off, 0.88 + rnd() * 0.24);
                }
            }
            else {
                for (const [cx, cz] of [
                    [-45.2, -45.2],
                    [45.2, -45.2],
                    [-45.2, 45.2],
                    [45.2, 45.2],
                ]) {
                    tryAddTree(`sub-corner-${bx}-${bz}-${cx}-${cz}`, 'oak', bx + cx, bz + cz, 0.9 + rnd() * 0.2);
                }
            }
        }
    }
    for (const rx of [-420, -180, -60, 60, 180, 300, 420]) {
        for (const z of [456, 488]) {
            for (const side of [-1, 1]) {
                tryAddTree(`prom-palm-${rx}-${z}-${side}`, 'palm', rx + side * 8.2, z, 1.05 + rnd() * 0.25);
            }
        }
    }
    for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2 + 0.35;
        const rad = 52 + (k % 2) * 14;
        const px = -300 + Math.cos(ang) * rad;
        const pz = 820 + Math.sin(ang) * rad;
        if (pz < 775 && Math.abs(px + 300) < 16)
            continue;
        tryAddTree(`bayview-palm-${k}`, 'palm', px, pz, 1.0 + rnd() * 0.25);
    }
    cachedBlueprint = { buildings, props, parkBlocks, suburbanPlots, residentialYards, campusQuads };
    return cachedBlueprint;
}
export function getAllLandmarkColliders() {
    return BUILDING_DESTINATIONS.map((d) => ({
        id: d.id,
        minX: d.position[0] - d.size[0] / 2,
        maxX: d.position[0] + d.size[0] / 2,
        minZ: d.position[2] - d.size[2] / 2,
        maxZ: d.position[2] + d.size[2] / 2,
        maxY: d.size[1],
    }));
}

