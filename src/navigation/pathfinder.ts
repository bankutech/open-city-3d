import { ROAD_COORDS } from '../config/cityLayout';
export interface RouteTarget {
    position: readonly [
        number,
        number,
        number
    ];
    entranceOffset: readonly [
        number,
        number
    ];
}
interface GraphNode {
    id: string;
    x: number;
    z: number;
}
const NODES: GraphNode[] = [];
const ADJ = new Map<string, {
    to: string;
    dist: number;
}[]>();
function nodeId(ix: number, iz: number) {
    return `${ix},${iz}`;
}
function buildRoadGraph() {
    if (NODES.length > 0)
        return;
    for (let ix = 0; ix < ROAD_COORDS.length; ix++) {
        for (let iz = 0; iz < ROAD_COORDS.length; iz++) {
            const id = nodeId(ix, iz);
            NODES.push({ id, x: ROAD_COORDS[ix], z: ROAD_COORDS[iz] });
            ADJ.set(id, []);
        }
    }
    for (let ix = 0; ix < ROAD_COORDS.length; ix++) {
        for (let iz = 0; iz < ROAD_COORDS.length; iz++) {
            const id = nodeId(ix, iz);
            const list = ADJ.get(id)!;
            if (ix + 1 < ROAD_COORDS.length) {
                const nid = nodeId(ix + 1, iz);
                const dist = Math.abs(ROAD_COORDS[ix + 1] - ROAD_COORDS[ix]);
                list.push({ to: nid, dist });
                ADJ.get(nid)!.push({ to: id, dist });
            }
            if (iz + 1 < ROAD_COORDS.length) {
                const nid = nodeId(ix, iz + 1);
                const dist = Math.abs(ROAD_COORDS[iz + 1] - ROAD_COORDS[iz]);
                list.push({ to: nid, dist });
                ADJ.get(nid)!.push({ to: id, dist });
            }
        }
    }
}
function findNearestNode(x: number, z: number): GraphNode {
    buildRoadGraph();
    let best = NODES[0];
    let bestD = Infinity;
    for (const n of NODES) {
        const d = Math.hypot(x - n.x, z - n.z);
        if (d < bestD) {
            bestD = d;
            best = n;
        }
    }
    return best;
}
export interface CityRoute {
    points: [
        number,
        number
    ][];
    distanceMeters: number;
    etaSeconds: number;
}
type Point = [number, number];
const CROSS_STREETS = ROAD_COORDS.filter(z => z <= 420);

function closest(value: number, streets: readonly number[]) {
    return streets.reduce((a, b) => Math.abs(a - value) <= Math.abs(b - value) ? a : b);
}

function access(x: number, z: number, offset?: readonly [number, number]) {
    const rx = closest(x, ROAD_COORDS);
    const rz = closest(z, CROSS_STREETS);
    let vertical = Math.abs(x - rx) < Math.abs(z - rz);
    // A doorway facing a side street should be approached from that side.
    if (offset && Math.abs(offset[0]) !== Math.abs(offset[1])) {
        const side = Math.abs(offset[0]) > Math.abs(offset[1]);
        const gap = side ? rx - x : rz - z;
        if (gap * offset[side ? 0 : 1] >= 0 && Math.abs(gap) <= 60) vertical = side;
    }
    return { vertical, x: vertical ? rx : x, z: vertical ? z : rz };
}

function lengthOf(points: Point[]) {
    let metres = 0;
    for (let i = 1; i < points.length; i++) {
        metres += Math.hypot(points[i][0] - points[i-1][0], points[i][1] - points[i-1][1]);
    }
    return metres;
}

// The central grid is connected at every crossing. Enumerate cross streets
// between parallel roads so a trip starts mid-block without backtracking.
function gridRoute(from: Point, to: Point, offset: readonly [number, number]): Point[] {
    const a = access(...from);
    const b = access(...to, offset);
    let turns: Point[] = [];
    if (a.vertical !== b.vertical) {
        turns = [a.vertical ? [a.x, b.z] : [b.x, a.z]];
    } else if (a.vertical ? a.x !== b.x : a.z !== b.z) {
        let best = Infinity;
        for (const road of a.vertical ? CROSS_STREETS : ROAD_COORDS) {
            const candidate: Point[] = a.vertical
                ? [[a.x, road], [b.x, road]]
                : [[road, a.z], [road, b.z]];
            const distance = lengthOf([[a.x, a.z], ...candidate, [b.x, b.z]]);
            if (distance < best) {
                best = distance;
                turns = candidate;
            }
        }
    }
    const points: Point[] = [from, [a.x, a.z], ...turns, [b.x, b.z], to];
    return points.filter(([x,z], i) => !i || x !== points[i-1][0] || z !== points[i-1][1]);
}

export function computeCityRoute(fromX: number, fromZ: number, dest: RouteTarget, isDriving: boolean): CityRoute {
    buildRoadGraph();
    const entranceX = dest.position[0] + dest.entranceOffset[0];
    const entranceZ = dest.position[2] + dest.entranceOffset[1];
    const directDist = Math.hypot(entranceX - fromX, entranceZ - fromZ);
    const avgSpeedMps = isDriving ? 16 : 4.5;
    const downtown = Math.max(Math.abs(fromX), Math.abs(entranceX)) <= 540 &&
        Math.min(fromZ, entranceZ) >= -540 && Math.max(fromZ, entranceZ) <= 420;
    if (downtown && directDist >= 18) {
        const points = gridRoute([fromX, fromZ], [entranceX, entranceZ], dest.entranceOffset);
        const total = lengthOf(points);
        return { points, distanceMeters: Math.round(total), etaSeconds: Math.max(1, Math.round(total / avgSpeedMps)) };
    }
    if (directDist < 105) {
        return {
            points: [
                [fromX, fromZ],
                [entranceX, entranceZ],
            ],
            distanceMeters: Math.round(directDist),
            etaSeconds: directDist < 4 ? 0 : Math.max(1, Math.round(directDist / avgSpeedMps)),
        };
    }
    const startNode = findNearestNode(fromX, fromZ);
    const endNode = findNearestNode(entranceX, entranceZ);
    const distMap = new Map<string, number>();
    const prevMap = new Map<string, string | null>();
    const unvisited = new Set<string>();
    for (const n of NODES) {
        distMap.set(n.id, Infinity);
        prevMap.set(n.id, null);
        unvisited.add(n.id);
    }
    distMap.set(startNode.id, 0);
    while (unvisited.size > 0) {
        let currId: string | null = null;
        let currBest = Infinity;
        for (const id of unvisited) {
            const d = distMap.get(id)!;
            if (d < currBest) {
                currBest = d;
                currId = id;
            }
        }
        if (!currId || currId === endNode.id)
            break;
        unvisited.delete(currId);
        for (const edge of ADJ.get(currId) ?? []) {
            if (!unvisited.has(edge.to))
                continue;
            const alt = currBest + edge.dist;
            if (alt < distMap.get(edge.to)!) {
                distMap.set(edge.to, alt);
                prevMap.set(edge.to, currId);
            }
        }
    }
    const roadChain: [
        number,
        number
    ][] = [];
    let trace: string | null = endNode.id;
    while (trace) {
        const node = NODES.find((n) => n.id === trace)!;
        roadChain.unshift([node.x, node.z]);
        trace = prevMap.get(trace) ?? null;
    }
    if (roadChain.length >= 2) {
        const [sx, sz] = roadChain[0];
        const [nx, nz] = roadChain[1];
        if (Math.hypot(nx - fromX, nz - fromZ) < Math.hypot(nx - sx, nz - sz)) {
            roadChain.shift();
        }
    }
    if (roadChain.length >= 2) {
        const [ex, ez] = roadChain[roadChain.length - 1];
        const [px, pz] = roadChain[roadChain.length - 2];
        if (Math.hypot(entranceX - px, entranceZ - pz) < Math.hypot(ex - px, ez - pz)) {
            roadChain.pop();
        }
    }
    const points: [
        number,
        number
    ][] = [[fromX, fromZ], ...roadChain, [entranceX, entranceZ]];
    let total = 0;
    for (let i = 1; i < points.length; i++) {
        total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    }
    return {
        points,
        distanceMeters: Math.round(total),
        etaSeconds: Math.max(1, Math.round(total / avgSpeedMps)),
    };
}
