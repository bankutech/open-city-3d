import { BLOCK_COORDS } from '../config/cityLayout';
import { WALKWAYS, subdividePolyline, type Walkway } from '../config/walkways';
import { SIDEWALK_LOOP_OFFSET } from './entranceConnector';
import { segmentCrossesRect, type Footprint } from './buildingVisitPlanner';

export type Point = [number, number];
export type CrossAxis = 'x' | 'z' | null;
export type Edge = 0 | 1 | 2 | 3;

export interface RouteStep {
    x: number;
    z: number;
    cross: CrossAxis;
    indoor?: boolean;
}

interface GraphEdge {
    to: number;
    len: number;
    cross: CrossAxis;
}

export interface SidewalkNetwork {
    readonly blockers: readonly Footprint[];
    readonly nodes: readonly Point[];
    readonly adj: readonly (readonly GraphEdge[])[];
    readonly segments: readonly [number, number][];
    readonly blockIndex: ReadonlyMap<string, number>;
    readonly blockCount: number;
}

const OFF = SIDEWALK_LOOP_OFFSET;
const STEP = BLOCK_COORDS[1] - BLOCK_COORDS[0];
const NODES_PER_BLOCK = 8;

const NODE_OFFSETS: readonly Point[] = [
    [-OFF, -OFF], [0, -OFF], [OFF, -OFF], [OFF, 0],
    [OFF, OFF], [0, OFF], [-OFF, OFF], [-OFF, 0],
];

const N_NORTH = 1;
const N_EAST = 3;
const N_SOUTH = 5;
const N_WEST = 7;

function dist(a: Point, b: Point): number {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

export function segmentBlocked(a: Point, b: Point, blockers: readonly Footprint[]): boolean {
    for (const f of blockers) {
        if (segmentCrossesRect(a[0], a[1], b[0], b[1], f.cx - f.hw, f.cx + f.hw, f.cz - f.hd, f.cz + f.hd))
            return true;
    }
    return false;
}

export function blockKey(bx: number, bz: number): string {
    return `${bx},${bz}`;
}

export function loopPoint(block: Point, edge: Edge, t: number): Point {
    const [bx, bz] = block;
    if (edge === 0)
        return [bx + t * OFF, bz - OFF];
    if (edge === 1)
        return [bx + OFF, bz + t * OFF];
    if (edge === 2)
        return [bx - t * OFF, bz + OFF];
    return [bx - OFF, bz - t * OFF];
}

export function buildSidewalkNetwork(blocks: readonly number[] = BLOCK_COORDS, blockers: readonly Footprint[] = [], walkways: readonly Walkway[] = WALKWAYS): SidewalkNetwork {
    const centres: Point[] = [];
    const blockIndex = new Map<string, number>();
    for (const bx of blocks) {
        for (const bz of blocks) {
            blockIndex.set(blockKey(bx, bz), centres.length);
            centres.push([bx, bz]);
        }
    }
    const nodes: Point[] = [];
    for (const [bx, bz] of centres) {
        for (const [ox, oz] of NODE_OFFSETS)
            nodes.push([bx + ox, bz + oz]);
    }
    const adj: GraphEdge[][] = nodes.map(() => []);
    const segments: [number, number][] = [];
    const nodeAt = new Map<string, number>();
    const keyOf = (p: Point) => `${Math.round(p[0] * 100)},${Math.round(p[1] * 100)}`;
    nodes.forEach((p, i) => {
        if (!nodeAt.has(keyOf(p)))
            nodeAt.set(keyOf(p), i);
    });
    const link = (a: number, b: number, cross: CrossAxis) => {
        const len = dist(nodes[a], nodes[b]);
        adj[a].push({ to: b, len, cross });
        adj[b].push({ to: a, len, cross });
    };

    for (let bi = 0; bi < centres.length; bi++) {
        const base = bi * NODES_PER_BLOCK;
        for (let k = 0; k < NODES_PER_BLOCK; k++) {
            const a = base + k;
            const b = base + ((k + 1) % NODES_PER_BLOCK);
            segments.push([a, b]);
            if (!segmentBlocked(nodes[a], nodes[b], blockers))
                link(a, b, null);
        }

        const [bx, bz] = centres[bi];
        const east = blockIndex.get(blockKey(bx + STEP, bz));
        if (east !== undefined)
            link(base + N_EAST, east * NODES_PER_BLOCK + N_WEST, 'x');
        const south = blockIndex.get(blockKey(bx, bz + STEP));
        if (south !== undefined)
            link(base + N_SOUTH, south * NODES_PER_BLOCK + N_NORTH, 'z');
    }

    const nodeFor = (p: Point): number => {
        const k = keyOf(p);
        const found = nodeAt.get(k);
        if (found !== undefined)
            return found;
        nodes.push(p);
        adj.push([]);
        nodeAt.set(k, nodes.length - 1);
        return nodes.length - 1;
    };
    for (const w of walkways) {
        const pts = subdividePolyline(w.closed ? [...w.points, w.points[0]] : w.points, 20);
        const idx = pts.map(nodeFor);
        for (let i = 0; i < idx.length - 1; i++) {
            const a = idx[i];
            const b = idx[i + 1];
            if (a === b)
                continue;
            segments.push([a, b]);
            if (!segmentBlocked(nodes[a], nodes[b], blockers))
                link(a, b, null);
        }
        for (const j of w.joins ?? []) {
            const jb = nodeAt.get(keyOf(j));
            if (jb === undefined)
                throw new Error(`walkway ${w.id}: join point ${j} is not a sidewalk node`);
            const ja = idx[0];
            segments.push([ja, jb]);
            if (!segmentBlocked(nodes[ja], nodes[jb], blockers))
                link(ja, jb, null);
        }
    }
    return { blockers, nodes, adj, blockIndex, blockCount: centres.length, segments };
}

export function hasSidewalkAccess(net: SidewalkNetwork, p: Point): boolean {
    const main = mainComponent(net);
    return attach(net, p).legs.some((leg) => main.has(leg.to));
}

const componentCache = new WeakMap<SidewalkNetwork, Set<number>>();

export function mainComponent(net: SidewalkNetwork): Set<number> {
    const cached = componentCache.get(net);
    if (cached)
        return cached;
    const seen = new Uint8Array(net.nodes.length);
    let best: number[] = [];
    for (let start = 0; start < net.nodes.length; start++) {
        if (seen[start])
            continue;
        const comp: number[] = [start];
        seen[start] = 1;
        for (let i = 0; i < comp.length; i++) {
            for (const e of net.adj[comp[i]]) {
                if (!seen[e.to]) {
                    seen[e.to] = 1;
                    comp.push(e.to);
                }
            }
        }
        if (comp.length > best.length)
            best = comp;
    }
    const set = new Set(best);
    componentCache.set(net, set);
    return set;
}

export function nearestBlock(net: SidewalkNetwork, x: number, z: number): { index: number; block: Point } {
    let best = -1;
    let bestD = Infinity;
    for (const key of net.blockIndex.keys()) {
        const [bx, bz] = key.split(',').map(Number);
        const d = Math.abs(x - bx) + Math.abs(z - bz);
        if (d < bestD) {
            bestD = d;
            best = net.blockIndex.get(key)!;
        }
    }
    const node = net.nodes[best * NODES_PER_BLOCK];
    const block: Point = [node[0] - NODE_OFFSETS[0][0], node[1] - NODE_OFFSETS[0][1]];
    return { index: best, block };
}

interface Attachment {
    seg: number;
    legs: { to: number; len: number }[];
}

function attach(net: SidewalkNetwork, p: Point): Attachment {
    let bestSeg = 0;
    let bestD = Infinity;
    for (let s = 0; s < net.segments.length; s++) {
        const [a, b] = net.segments[s];
        const d = distancePointToSegment(p, net.nodes[a], net.nodes[b]);
        if (d < bestD) {
            bestD = d;
            bestSeg = s;
        }
    }
    const [a, b] = net.segments[bestSeg];
    const legs = [
        { to: a, len: dist(p, net.nodes[a]) },
        { to: b, len: dist(p, net.nodes[b]) },
    ].filter((leg) => !segmentBlocked(p, net.nodes[leg.to], net.blockers));
    return { seg: bestSeg, legs };
}

function distancePointToSegment(p: Point, a: Point, b: Point): number {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len2 = dx * dx + dz * dz;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / len2));
    return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dz - p[1]);
}

class MinHeap {
    private keys: number[] = [];
    private vals: number[] = [];
    get size(): number {
        return this.keys.length;
    }
    push(key: number, val: number): void {
        this.keys.push(key);
        this.vals.push(val);
        let i = this.keys.length - 1;
        while (i > 0) {
            const parent = (i - 1) >> 1;
            if (this.keys[parent] <= this.keys[i])
                break;
            this.swap(i, parent);
            i = parent;
        }
    }
    pop(): { key: number; val: number } | null {
        if (this.keys.length === 0)
            return null;
        const top = { key: this.keys[0], val: this.vals[0] };
        const lastKey = this.keys.pop()!;
        const lastVal = this.vals.pop()!;
        if (this.keys.length > 0) {
            this.keys[0] = lastKey;
            this.vals[0] = lastVal;
            let i = 0;
            for (;;) {
                const l = 2 * i + 1;
                const r = l + 1;
                let m = i;
                if (l < this.keys.length && this.keys[l] < this.keys[m])
                    m = l;
                if (r < this.keys.length && this.keys[r] < this.keys[m])
                    m = r;
                if (m === i)
                    break;
                this.swap(i, m);
                i = m;
            }
        }
        return top;
    }
    private swap(i: number, j: number): void {
        [this.keys[i], this.keys[j]] = [this.keys[j], this.keys[i]];
        [this.vals[i], this.vals[j]] = [this.vals[j], this.vals[i]];
    }
}

export function routeBetween(net: SidewalkNetwork, from: Point, to: Point): RouteStep[] | null {
    const sa = attach(net, from);
    const ga = attach(net, to);
    const N = net.nodes.length;
    const S = N;
    const G = N + 1;
    const dist_ = new Float64Array(N + 2).fill(Infinity);
    const prev = new Int32Array(N + 2).fill(-1);
    const prevCross: CrossAxis[] = new Array<CrossAxis>(N + 2).fill(null);
    const goalLen = new Map<number, number>();
    for (const leg of ga.legs)
        goalLen.set(leg.to, leg.len);

    const heap = new MinHeap();
    dist_[S] = 0;
    heap.push(0, S);
    const sameSegment = sa.seg === ga.seg;
    if (sameSegment) {
        const d = dist(from, to);
        dist_[G] = d;
        prev[G] = S;
        heap.push(d, G);
    }

    while (heap.size > 0) {
        const top = heap.pop()!;
        const u = top.val;
        if (top.key > dist_[u])
            continue;
        if (u === G)
            break;
        const relax = (v: number, nd: number, cross: CrossAxis) => {
            if (nd < dist_[v]) {
                dist_[v] = nd;
                prev[v] = u;
                prevCross[v] = cross;
                heap.push(nd, v);
            }
        };
        if (u === S) {
            for (const leg of sa.legs)
                relax(leg.to, leg.len, null);
            continue;
        }
        for (const e of net.adj[u])
            relax(e.to, dist_[u] + e.len, e.cross);
        const toGoal = goalLen.get(u);
        if (toGoal !== undefined)
            relax(G, dist_[u] + toGoal, null);
    }

    if (!Number.isFinite(dist_[G]))
        return null;
    const path: number[] = [];
    for (let v = G; v !== S && v !== -1; v = prev[v])
        path.push(v);
    path.reverse();
    const steps: RouteStep[] = [];
    for (const v of path) {
        if (v === G) {
            steps.push({ x: to[0], z: to[1], cross: prevCross[G] });
        }
        else {
            const p = net.nodes[v];
            steps.push({ x: p[0], z: p[1], cross: prevCross[v] });
        }
    }
    return steps;
}
