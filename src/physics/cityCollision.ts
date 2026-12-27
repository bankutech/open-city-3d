import { airportAnnexFootprint } from '../world/airportAnnexLayout';
import { RECLAIM_LAND } from '../freecity/worldSpec';
import { pointInPoly } from '../freecity/geom';
import { CIVIC_LOTS } from '../config/civicLots';
import { civicLotColliderBoxes } from '../world/civicCollisionBoxes';
import { carWashBoxes, fuelForecourtBoxes, isCarWashBay, isFuelForecourt } from '../world/fuelForecourt';
import { getHeroGlbFacilityFootprint } from '../world/glbFootprints';
import { CITY_FACILITIES } from '../config/cityPlacesData';
import { ARCH_CAUSEWAY_START_Z, ARCH_CAUSEWAY_X, ARCH_DECK_LAND_Z, ARCH_RAIL_CLEAR_HALF, BAYVIEW_ISLAND_CENTER, BAYVIEW_ISLAND_RADIUS, HIGHWAY_Z, WATER_START_Z, } from '../config/cityLayout';
import { getAllLandmarkColliders, getCityBlueprint, getSuburbanFenceSegments, type CityPropSpec, } from '../world/cityData';
export interface BoxCollider {
    id: string;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    maxY: number;
    blocksCamera?: boolean;
    stamp?: number;
}
const CELL_SIZE = 60;
const spatialGrid = new Map<string, BoxCollider[]>();
let initialized = false;
let queryStamp = 0;
const queryScratch: BoxCollider[] = [];
const PROP_COLLIDERS: Partial<Record<CityPropSpec['kind'], {
    r: number;
    maxY: number;
    blocksCamera: boolean;
}>> = {
    palm: { r: 0.55, maxY: 9, blocksCamera: false },
    oak: { r: 0.9, maxY: 6, blocksCamera: false },
    'park-fountain': { r: 2.6, maxY: 1.6, blocksCamera: true },
    billboard: { r: 0.9, maxY: 7, blocksCamera: true },
    'bus-shelter': { r: 1.6, maxY: 3.2, blocksCamera: true },
};
function cellKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
}
function insertCollider(box: BoxCollider) {
    const minCx = Math.floor(box.minX / CELL_SIZE);
    const maxCx = Math.floor(box.maxX / CELL_SIZE);
    const minCz = Math.floor(box.minZ / CELL_SIZE);
    const maxCz = Math.floor(box.maxZ / CELL_SIZE);
    for (let cx = minCx; cx <= maxCx; cx++) {
        for (let cz = minCz; cz <= maxCz; cz++) {
            const k = cellKey(cx, cz);
            const list = spatialGrid.get(k);
            if (list)
                list.push(box);
            else
                spatialGrid.set(k, [box]);
        }
    }
}
const externalColliderIds = new Set<string>();

/**
 * Registers external/streamed static box colliders (e.g. from exported Blender
 * showcase collision_proxies.json) into the authoritative spatial grid once.
 */
export function registerExternalColliders(boxes: readonly BoxCollider[]): number {
    ensureCollisionGrid();
    let added = 0;
    for (const box of boxes) {
        if (externalColliderIds.has(box.id)) continue;
        externalColliderIds.add(box.id);
        insertCollider({ ...box, stamp: 0 });
        added++;
    }
    return added;
}

export function ensureCollisionGrid() {
    if (initialized)
        return;
    initialized = true;
    for (const lot of CIVIC_LOTS) {
        civicLotColliderBoxes(lot).forEach((b, i) => {
            insertCollider({
                id: `${lot.id}#${i}`,
                minX: b.minX,
                maxX: b.maxX,
                minZ: b.minZ,
                maxZ: b.maxZ,
                maxY: b.maxY,
                blocksCamera: false,
                stamp: 0,
            });
        });
    }
    const { buildings, props, suburbanPlots } = getCityBlueprint();
    const buildingIds = new Set(buildings.map((b) => b.id));
    for (const b of buildings) {
        insertCollider({
            id: b.id,
            minX: b.x - b.w / 2,
            maxX: b.x + b.w / 2,
            minZ: b.z - b.d / 2,
            maxZ: b.z + b.d / 2,
            maxY: b.h,
            stamp: 0,
        });
    }
    for (const fac of CITY_FACILITIES) {
        if (fac.solidCollider === false || buildingIds.has(fac.id))
            continue;
        if (isCarWashBay(fac)) {
            carWashBoxes(fac).forEach((b, i) => insertCollider({
                id: `${fac.id}#${i}`,
                minX: b.minX,
                maxX: b.maxX,
                minZ: b.minZ,
                maxZ: b.maxZ,
                maxY: b.maxY,
                blocksCamera: false,
                stamp: 0,
            }));
            continue;
        }
        if (isFuelForecourt(fac)) {
            fuelForecourtBoxes(fac).forEach((b, i) => insertCollider({
                id: `${fac.id}#${i}`,
                minX: b.minX,
                maxX: b.maxX,
                minZ: b.minZ,
                maxZ: b.maxZ,
                maxY: b.maxY,
                blocksCamera: false,
                stamp: 0,
            }));
            continue;
        }
        const glbFootprint = getHeroGlbFacilityFootprint(fac);
        if (glbFootprint) {
            insertCollider({
                ...glbFootprint,
                blocksCamera: true,
                stamp: 0,
            });
            continue;
        }
        insertCollider({
            id: fac.id,
            minX: fac.x - fac.w * 0.5,
            maxX: fac.x + fac.w * 0.5,
            minZ: fac.z - fac.d * 0.5,
            maxZ: fac.z + fac.d * 0.5,
            maxY: fac.h,
            blocksCamera: fac.h >= 14,
            stamp: 0,
        });
    }
    for (const plot of suburbanPlots) {
        getSuburbanFenceSegments(plot).forEach((seg, sIdx) => {
            insertCollider({
                id: `${plot.id}-fence-${sIdx}`,
                minX: seg.x - seg.lenX * 0.5,
                maxX: seg.x + seg.lenX * 0.5,
                minZ: seg.z - seg.lenZ * 0.5,
                maxZ: seg.z + seg.lenZ * 0.5,
                maxY: 1.15,
                blocksCamera: false,
                stamp: 0,
            });
        });
    }
    for (const lm of getAllLandmarkColliders()) {
        insertCollider({ ...lm, stamp: 0 });
    }
    for (const p of props) {
        if (p.kind === 'container') {
            insertCollider({ id: p.id, minX: p.x - 6, maxX: p.x + 6, minZ: p.z - 2.2, maxZ: p.z + 2.2, maxY: 12, stamp: 0 });
        }
        else if (p.kind === 'gas-station') {
            insertCollider({ id: p.id, minX: p.x - 14, maxX: p.x + 14, minZ: p.z - 12, maxZ: p.z + 12, maxY: 8, stamp: 0 });
        }
        else {
            const spec = PROP_COLLIDERS[p.kind];
            if (!spec)
                continue;
            const r = spec.r * Math.max(0.6, p.scale || 1);
            insertCollider({
                id: p.id,
                minX: p.x - r,
                maxX: p.x + r,
                minZ: p.z - r,
                maxZ: p.z + r,
                maxY: spec.maxY,
                blocksCamera: spec.blocksCamera,
                stamp: 0,
            });
        }
    }
    insertCollider({
        id: 'skywatch-tower-base',
        minX: -120 - 5.3,
        maxX: -120 + 5.3,
        minZ: 474 - 5.3,
        maxZ: 474 + 5.3,
        maxY: 138,
        blocksCamera: false,
        stamp: 0,
    });
    insertCollider({
        id: 'raceway-grandstand-block',
        minX: 662,
        maxX: 680,
        minZ: -26,
        maxZ: 60,
        maxY: 12,
        blocksCamera: true,
        stamp: 0,
    });
    insertCollider({
        id: 'west-airport-terminal-north-wing',
        minX: -746,
        maxX: -676,
        minZ: -195,
        maxZ: -145,
        maxY: 22,
        blocksCamera: true,
        stamp: 0,
    });
    insertCollider({
        id: 'west-airport-annex-terminal',
        ...airportAnnexFootprint(),
        blocksCamera: true,
        stamp: 0,
    });
    insertCollider({
        id: 'west-airport-terminal-south-wing',
        minX: -746,
        maxX: -676,
        minZ: 38,
        maxZ: 75,
        maxY: 22,
        blocksCamera: true,
        stamp: 0,
    });
    for (const [pi, [z0, z1]] of [
        [-145, -108],
        [-92, -70],
        [-50, -24],
        [-8, 38],
    ].entries()) {
        insertCollider({
            id: `west-airport-east-pier-${pi}`,
            minX: -677.2,
            maxX: -675.2,
            minZ: z0,
            maxZ: z1,
            maxY: 16,
            blocksCamera: false,
            stamp: 0,
        });
    }
    for (const [wi, [z0, z1]] of [
        [-145, -123],
        [-117, -78],
        [-72, -33],
        [-27, 12],
        [18, 38],
    ].entries()) {
        insertCollider({
            id: `west-airport-west-pier-${wi}`,
            minX: -746.8,
            maxX: -744.8,
            minZ: z0,
            maxZ: z1,
            maxY: 16,
            blocksCamera: false,
            stamp: 0,
        });
    }
    for (const [ci, cz] of [-95, -60, -25].entries()) {
        insertCollider({
            id: `west-airport-ticket-counter-${ci}`,
            minX: -697.2,
            maxX: -693.6,
            minZ: cz - 5.0,
            maxZ: cz + 5.0,
            maxY: 1.5,
            blocksCamera: false,
            stamp: 0,
        });
    }
    for (const [bi, [bx, bz]] of [
        [-708, 25],
        [-730, 25],
    ].entries()) {
        insertCollider({
            id: `west-airport-baggage-carousel-${bi}`,
            minX: bx - 5.2,
            maxX: bx + 5.2,
            minZ: bz - 2.3,
            maxZ: bz + 2.3,
            maxY: 1.2,
            blocksCamera: false,
            stamp: 0,
        });
    }
    for (const [hi, hz] of [-420, -345, -270].entries()) {
        insertCollider({
            id: `west-airport-hangar-${hi}`,
            minX: -761.5,
            maxX: -688.5,
            minZ: hz - 27.5,
            maxZ: hz + 27.5,
            maxY: 24,
            blocksCamera: true,
            stamp: 0,
        });
    }
    for (const [gi, gz] of [-165, 15, 60].entries()) {
        insertCollider({
            id: `west-airport-jetbridge-${gi}`,
            minX: -772.0,
            maxX: -770.0,
            minZ: gz - 6.6,
            maxZ: gz - 4.6,
            maxY: 4.5,
            blocksCamera: false,
            stamp: 0,
        });
    }
    for (const [li, gz] of [-120, -75, -30].entries()) {
        for (const [bi, bz] of [-7.2, 0, 7.2].entries()) {
            insertCollider({
                id: `west-airport-lounge-bench-${li}-${bi}`,
                minX: -725.9,
                maxX: -724.1,
                minZ: gz + bz - 2.5,
                maxZ: gz + bz + 2.5,
                maxY: 1.4,
                blocksCamera: false,
                stamp: 0,
            });
        }
        insertCollider({
            id: `west-airport-rotunda-pylon-${li}`,
            minX: -771.7,
            maxX: -770.3,
            minZ: gz - 6.3,
            maxZ: gz - 4.9,
            maxY: 3.0,
            blocksCamera: false,
            stamp: 0,
        });
    }
    for (const [ji, gz] of [-165, -120, -75, -30, 15, 60].entries()) {
        insertCollider({
            id: `west-airport-jet-fuselage-${ji}`,
            minX: -836,
            maxX: -778,
            minZ: gz - 4.2,
            maxZ: gz + 4.2,
            maxY: 9.5,
            blocksCamera: true,
            stamp: 0,
        });
        insertCollider({
            id: `west-airport-jet-wings-${ji}`,
            minX: -822,
            maxX: -804,
            minZ: gz - 18.5,
            maxZ: gz + 18.5,
            maxY: 6.2,
            blocksCamera: false,
            stamp: 0,
        });
    }
    for (const [ki, [kx, kz]] of [
        [-38, 165.5],
        [38, 165.5],
        [80, 194.5],
        [-38, 194.5],
    ].entries()) {
        insertCollider({
            id: `times-square-kiosk-${ki}`,
            minX: kx - 2.3,
            maxX: kx + 2.3,
            minZ: kz - 1.5,
            maxZ: kz + 1.5,
            maxY: 3.2,
            blocksCamera: false,
            stamp: 0,
        });
    }
    insertCollider({
        id: 'times-square-broadway-steps',
        minX: -6.2,
        maxX: 6.2,
        minZ: 161.1,
        maxZ: 165.2,
        maxY: 2.8,
        blocksCamera: false,
        stamp: 0,
    });
    const addLocalBox = (id: string, cx: number, cz: number, facing: 'north' | 'south' | 'east' | 'west', lx: number, lz: number, bw: number, bd: number, maxY: number) => {
        const wx = facing === 'south'
            ? cx + lx
            : facing === 'north'
                ? cx - lx
                : facing === 'east'
                    ? cx + lz
                    : cx - lz;
        const wz = facing === 'south'
            ? cz + lz
            : facing === 'north'
                ? cz - lz
                : facing === 'east'
                    ? cz - lx
                    : cz + lx;
        const ww = facing === 'east' || facing === 'west' ? bd : bw;
        const wd = facing === 'east' || facing === 'west' ? bw : bd;
        insertCollider({
            id,
            minX: wx - ww * 0.5,
            maxX: wx + ww * 0.5,
            minZ: wz - wd * 0.5,
            maxZ: wz + wd * 0.5,
            maxY,
            blocksCamera: maxY >= 10,
            stamp: 0,
        });
    };
    for (const enclave of [
        { id: 'palmcrest', x: -480, z: 120, frontZ: 39, facing: 'east' as const },
        { id: 'palmwood', x: -240, z: -360, frontZ: 34, facing: 'south' as const },
    ]) {
        addLocalBox(`${enclave.id}-gatehouse`, enclave.x, enclave.z, enclave.facing, -5, enclave.frontZ - 3, 6, 5, 5);
        [
            [-18, -16],
            [18, -16],
            [-18, 12],
            [18, 12],
        ].forEach(([vx, vz], vi) => {
            addLocalBox(`${enclave.id}-villa-${vi}`, enclave.x, enclave.z, enclave.facing, vx, vz, 20, 18, 10.5);
        });
    }
    addLocalBox('cemetery-chapel', -480, 381, 'south', -24, 0, 10, 9, 6.6);
    addLocalBox('west-pool-house', -501, 219, 'north', 0, -11.52, 28, 6, 6.6);
    insertCollider({
        id: 'school-bus-stop-booth',
        minX: 240 - 6.6,
        maxX: 240 + 6.6,
        minZ: -449 - 2.6,
        maxZ: -449 + 2.6,
        maxY: 4.5,
        blocksCamera: false,
        stamp: 0,
    });
    for (const [si, sx] of [360 - 36.5, 360 + 36.5].entries()) {
        insertCollider({
            id: `stadium-bleacher-${si}`,
            minX: sx - 2.8,
            maxX: sx + 2.8,
            minZ: 240 - 26,
            maxZ: 240 + 26,
            maxY: 4.6,
            blocksCamera: false,
            stamp: 0,
        });
    }
    for (const p of props) {
        if (p.kind !== 'crane')
            continue;
        for (const end of [-12, 12]) {
            const lx = p.x + Math.sin(p.rotY) * end;
            const lz = p.z + Math.cos(p.rotY) * end;
            insertCollider({
                id: `${p.id}-leg-${end}`,
                minX: lx - 1.1,
                maxX: lx + 1.1,
                minZ: lz - 1.1,
                maxZ: lz + 1.1,
                maxY: 28,
                blocksCamera: false,
                stamp: 0,
            });
        }
    }
}
export function queryNearbyColliders(x: number, z: number, radius: number): BoxCollider[] {
    ensureCollisionGrid();
    const minCx = Math.floor((x - radius) / CELL_SIZE);
    const maxCx = Math.floor((x + radius) / CELL_SIZE);
    const minCz = Math.floor((z - radius) / CELL_SIZE);
    const maxCz = Math.floor((z + radius) / CELL_SIZE);
    const stamp = ++queryStamp;
    queryScratch.length = 0;
    for (let cx = minCx; cx <= maxCx; cx++) {
        for (let cz = minCz; cz <= maxCz; cz++) {
            const list = spatialGrid.get(cellKey(cx, cz));
            if (!list)
                continue;
            for (const item of list) {
                if (item.stamp !== stamp) {
                    item.stamp = stamp;
                    queryScratch.push(item);
                }
            }
        }
    }
    return queryScratch;
}
export function pushOutOfCircle(x: number, z: number, radius: number, cx: number, cz: number, circleRadius: number): [
    number,
    number
] {
    const dx = x - cx;
    const dz = z - cz;
    const minDist = radius + circleRadius;
    const distSq = dx * dx + dz * dz;
    if (distSq >= minDist * minDist)
        return [x, z];
    const dist = Math.sqrt(distSq);
    if (dist < 1e-5)
        return [cx + minDist, z];
    const push = (minDist - dist) / dist;
    return [x + dx * push, z + dz * push];
}
export function resolveWorldMovement(x: number, z: number, radius: number, currentY = 0, allowWater = false): [
    number,
    number,
    boolean
] {
    const onRacewayBridge = x >= 540 && x <= 616 && Math.abs(z) <= 13;
    const onRacewayPeninsula = x >= 605 && z >= -154 && z <= 214;
    const onEastHwyBridge = Math.abs(z - HIGHWAY_Z) <= 10.5 && x >= 540 && x <= 905 && (currentY >= 0.45 || x <= 575);
    const onWestAirportBridge = x >= -586 && x <= -538 && [-300, -180, 0, 180].some((bz) => Math.abs(z - bz) <= 13);
    const onWestAirportIsland = x <= -574 && x >= -1182 && z >= -522 && z <= 402;
    const minBoundX = onWestAirportBridge || onWestAirportIsland ? -1172 : -605;
    const onReclaimedPlatform = pointInPoly(x, z, RECLAIM_LAND);
    const maxBoundX = onEastHwyBridge ? 900 : onReclaimedPlatform ? 1292 : onRacewayBridge || onRacewayPeninsula ? 778 : 605;
    let nx = Math.max(minBoundX, Math.min(maxBoundX, x));
    let nz = Math.max(-605, Math.min(915, z));
    let collided = false;
    if (onEastHwyBridge) {
        if (nz < HIGHWAY_Z - 7.3) {
            nz = HIGHWAY_Z - 7.3;
            collided = true;
        }
        else if (nz > HIGHWAY_Z + 7.3) {
            nz = HIGHWAY_Z + 7.3;
            collided = true;
        }
        return [nx, nz, collided];
    }
    if (onWestAirportBridge && nx < -545 && nx > -576) {
        let nearestBz = -180;
        let bestD = Infinity;
        for (const bz of [-300, -180, 0, 180]) {
            const d = Math.abs(nz - bz);
            if (d < bestD) {
                bestD = d;
                nearestBz = bz;
            }
        }
        if (nz < nearestBz - 7.4) {
            nz = nearestBz - 7.4;
            collided = true;
        }
        else if (nz > nearestBz + 7.4) {
            nz = nearestBz + 7.4;
            collided = true;
        }
    }
    else if (onWestAirportIsland) {
        if (nx > -580 && ![-300, -180, 0, 180].some((bz) => Math.abs(nz - bz) <= 7.8)) {
            nx = -580;
            collided = true;
        }
        if (nz < -514) {
            nz = -514;
            collided = true;
        }
        if (nz > 394) {
            nz = 394;
            collided = true;
        }
    }
    if (onRacewayBridge && nx > 548 && nx < 608) {
        if (nz < -7.4) {
            nz = -7.4;
            collided = true;
        }
        else if (nz > 7.4) {
            nz = 7.4;
            collided = true;
        }
    }
    else if (onRacewayPeninsula && !onReclaimedPlatform) {
        if (nx < 611 && Math.abs(nz) > 7.4) {
            nx = 611;
            collided = true;
        }
        if (nx > 778) {
            nx = 778;
            collided = true;
        }
        if (nz < -148) {
            nz = -148;
            collided = true;
        }
        if (nz > 208) {
            nz = 208;
            collided = true;
        }
    }
    if (currentY >= 2.2 && Math.abs(nx) <= 410 && Math.abs(nz - HIGHWAY_Z) <= 11.5) {
        if (nz < HIGHWAY_Z - 7.3) {
            nz = HIGHWAY_Z - 7.3;
            collided = true;
        }
        else if (nz > HIGHWAY_Z + 7.3) {
            nz = HIGHWAY_Z + 7.3;
            collided = true;
        }
        return [nx, nz, collided];
    }
    const onCauseway = Math.abs(nx - -300) <= 10.5 && nz >= 425 && nz <= 760;
    const distIsland = Math.hypot(nx - BAYVIEW_ISLAND_CENTER[0], nz - BAYVIEW_ISLAND_CENTER[1]);
    const onIsland = distIsland <= BAYVIEW_ISLAND_RADIUS - 4;
    const inSwimCove = allowWater && nx >= -245 && nx <= 335 && nz <= 705;
    if (nz > WATER_START_Z - 3 && !onCauseway && !onIsland && !inSwimCove) {
        if (nz < 740 && Math.abs(nx - -300) < 16) {
            nx = Math.max(-309.5, Math.min(-290.5, nx));
            collided = true;
        }
        else if (nz > 730 && distIsland < BAYVIEW_ISLAND_RADIUS + 20) {
            const ang = Math.atan2(nz - BAYVIEW_ISLAND_CENTER[1], nx - BAYVIEW_ISLAND_CENTER[0]);
            nx = BAYVIEW_ISLAND_CENTER[0] + Math.cos(ang) * (BAYVIEW_ISLAND_RADIUS - 4);
            nz = BAYVIEW_ISLAND_CENTER[1] + Math.sin(ang) * (BAYVIEW_ISLAND_RADIUS - 4);
            collided = true;
        }
        else {
            nz = allowWater ? Math.min(705, nz) : WATER_START_Z - 3;
            collided = !allowWater || nz >= 705;
        }
    }
    if (nz > ARCH_CAUSEWAY_START_Z && nz < ARCH_DECK_LAND_Z && Math.abs(nx - ARCH_CAUSEWAY_X) <= 13) {
        const lo = ARCH_CAUSEWAY_X - ARCH_RAIL_CLEAR_HALF;
        const hi = ARCH_CAUSEWAY_X + ARCH_RAIL_CLEAR_HALF;
        if (nx < lo) {
            nx = lo;
            collided = true;
        }
        if (nx > hi) {
            nx = hi;
            collided = true;
        }
    }
    for (let pass = 0; pass < 2; pass++) {
        const nearby = queryNearbyColliders(nx, nz, radius + 45);
        let hitThisPass = false;
        for (const b of nearby) {
            const closestX = Math.max(b.minX, Math.min(nx, b.maxX));
            const closestZ = Math.max(b.minZ, Math.min(nz, b.maxZ));
            const dx = nx - closestX;
            const dz = nz - closestZ;
            const distSq = dx * dx + dz * dz;
            if (distSq < radius * radius) {
                hitThisPass = true;
                collided = true;
                if (distSq > 1e-6) {
                    const dist = Math.sqrt(distSq);
                    const push = radius - dist;
                    nx += (dx / dist) * push;
                    nz += (dz / dist) * push;
                }
                else {
                    const leftPen = Math.abs(nx - b.minX);
                    const rightPen = Math.abs(b.maxX - nx);
                    const topPen = Math.abs(nz - b.minZ);
                    const botPen = Math.abs(b.maxZ - nz);
                    const m = Math.min(leftPen, rightPen, topPen, botPen);
                    if (m === leftPen)
                        nx = b.minX - radius;
                    else if (m === rightPen)
                        nx = b.maxX + radius;
                    else if (m === topPen)
                        nz = b.minZ - radius;
                    else
                        nz = b.maxZ + radius;
                }
            }
        }
        if (!hitThisPass)
            break;
    }
    return [nx, nz, collided];
}
export function clampCameraSpringArm(originX: number, originY: number, originZ: number, camX: number, camY: number, camZ: number): [
    number,
    number,
    number
] {
    const dx = camX - originX;
    const dy = camY - originY;
    const dz = camZ - originZ;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.5)
        return [camX, camY, camZ];
    const nearby = queryNearbyColliders((originX + camX) * 0.5, (originZ + camZ) * 0.5, len + 20);
    let bestT = 1.0;
    for (const b of nearby) {
        if (b.blocksCamera === false)
            continue;
        let tmin = 0;
        let tmax = 1;
        if (Math.abs(dx) < 1e-6) {
            if (originX < b.minX || originX > b.maxX)
                continue;
        }
        else {
            const t1 = (b.minX - originX) / dx;
            const t2 = (b.maxX - originX) / dx;
            tmin = Math.max(tmin, Math.min(t1, t2));
            tmax = Math.min(tmax, Math.max(t1, t2));
        }
        if (Math.abs(dz) < 1e-6) {
            if (originZ < b.minZ || originZ > b.maxZ)
                continue;
        }
        else {
            const t1 = (b.minZ - originZ) / dz;
            const t2 = (b.maxZ - originZ) / dz;
            tmin = Math.max(tmin, Math.min(t1, t2));
            tmax = Math.min(tmax, Math.max(t1, t2));
        }
        if (Math.abs(dy) < 1e-6) {
            if (originY < 0 || originY > b.maxY)
                continue;
        }
        else {
            const t1 = (0 - originY) / dy;
            const t2 = (b.maxY - originY) / dy;
            tmin = Math.max(tmin, Math.min(t1, t2));
            tmax = Math.min(tmax, Math.max(t1, t2));
        }
        if (tmax >= tmin && tmin > 0.05 && tmin < bestT) {
            bestT = Math.max(0.22, tmin - 0.08);
        }
    }
    return [originX + dx * bestT, Math.max(0.5, originY + dy * bestT), originZ + dz * bestT];
}
