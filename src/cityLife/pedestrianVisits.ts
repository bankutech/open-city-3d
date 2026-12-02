import { ALL_CITY_PLACES, type CityPlace } from '../config/cityPlaces';
import { isFoodBuilding, isFoodBuildingOpen } from '../interiors/buildingInteractionEngine';
import type { NpcNeeds, SchedulePhase } from '../social/npcState';
import { BuildingVisitRegistry, type VisitorEvent, type VisitorState } from './buildingVisitors';
import { DEFAULT_VISIT_CONFIG, VisitPlanner, footprintOf, segmentCrossesRect, type Footprint, type VisitCandidate, type VisitConfig } from './buildingVisitPlanner';
import { SIDEWALK_LOOP_OFFSET, resolveEntranceConnection, routeFromSidewalk } from './entranceConnector';
import { buildSidewalkNetwork, hasSidewalkAccess } from './sidewalkNetwork';

export type Point = [number, number];
export type Edge = 0 | 1 | 2 | 3;

export interface FoodVisitTarget {
    placeId: string;
    place: CityPlace;
    entrance: Point;
    block: Point;
    sidewalk: Point;
    connection: Point[];
}

export interface PerimeterState {
    edge: Edge;
    t: number;
}

export type VisitPose =
    | { kind: 'walking'; x: number; z: number; yaw: number }
    | { kind: 'inside' }
    | ({ kind: 'exited'; block: Point } & PerimeterState);

export function perimeterState(block: Point, x: number, z: number, off = SIDEWALK_LOOP_OFFSET): PerimeterState {
    const [bx, bz] = block;
    const d0 = Math.abs(z - (bz - off));
    const d1 = Math.abs(x - (bx + off));
    const d2 = Math.abs(z - (bz + off));
    const d3 = Math.abs(x - (bx - off));
    const m = Math.min(d0, d1, d2, d3);
    let edge: Edge;
    let t: number;
    if (m === d0) {
        edge = 0;
        t = (x - bx) / off;
    }
    else if (m === d1) {
        edge = 1;
        t = (z - bz) / off;
    }
    else if (m === d2) {
        edge = 2;
        t = (bx - x) / off;
    }
    else {
        edge = 3;
        t = (bz - z) / off;
    }
    return { edge, t: Math.max(-1, Math.min(1, t)) };
}

export function segmentBlockedByFootprints(a: Point, b: Point, footprints: readonly Footprint[]): boolean {
    for (const f of footprints) {
        if (segmentCrossesRect(a[0], a[1], b[0], b[1], f.cx - f.hw, f.cx + f.hw, f.cz - f.hd, f.cz + f.hd))
            return true;
    }
    return false;
}

let cachedTargets: FoodVisitTarget[] | null = null;

export function getFoodVisitTargets(): FoodVisitTarget[] {
    if (cachedTargets)
        return cachedTargets;
    const out: FoodVisitTarget[] = [];
    const network = buildSidewalkNetwork(undefined, ALL_CITY_PLACES.map(footprintOf));
    for (const place of ALL_CITY_PLACES) {
        if (!isFoodBuilding(place))
            continue;
        const conn = resolveEntranceConnection(place, ALL_CITY_PLACES, (pt) => hasSidewalkAccess(network, pt));
        if (!conn.ok || !conn.onBlockLoop)
            continue;
        out.push({
            placeId: place.id,
            place,
            entrance: [place.entrance[0], place.entrance[1]],
            block: conn.block,
            sidewalk: conn.sidewalk,
            connection: routeFromSidewalk(conn),
        });
    }
    cachedTargets = out;
    return out;
}

const TIMING = {
    ordering: 1.2,
    paying: 1.0,
    awaitingFood: 2.5,
    collecting: 2.0,
    eatingMin: 22,
    eatingMax: 40,
    queueRetry: 0.6,
    tableRetry: 1.0,
    openCheck: 2.0,
    patience: 90,
} as const;

interface ActiveVisit {
    target: FoodVisitTarget;
    x: number;
    z: number;
    yaw: number;
    route: Point[];
    routeIdx: number;
    routeFor: VisitorState;
    timer: number;
    waited: number;
    openCheckIn: number;
    eatDuration: number;
}

export interface VisitManagerOptions {
    maxConcurrent?: number;
    maxDistanceM?: number;
    checkIntervalSec?: number;
    visit?: Partial<VisitConfig>;
    rng?: () => number;
}

export class PedestrianVisitManager {
    private readonly registry: BuildingVisitRegistry;
    private readonly planner: VisitPlanner;
    private readonly active = new Map<number, ActiveVisit>();
    private readonly nextDecision: Float32Array;
    private readonly targetsByBlock = new Map<string, FoodVisitTarget[]>();
    private readonly targets: Map<string, FoodVisitTarget>;
    private readonly allFootprints: Footprint[];
    private readonly checkInterval: number;
    private readonly maxDistance: number;
    private readonly maxActive: number;
    private readonly rng: () => number;

    constructor(
        targets: readonly FoodVisitTarget[],
        pedestrianCount: number,
        options: VisitManagerOptions = {},
        places: readonly CityPlace[] = ALL_CITY_PLACES,
    ) {
        this.maxActive = options.maxConcurrent ?? 12;
        this.registry = new BuildingVisitRegistry(this.maxActive);
        const visitConfig: VisitConfig = {
            ...DEFAULT_VISIT_CONFIG,
            maxDistanceM: options.maxDistanceM ?? 90,
            visitProbability: 0.12,
            cooldownSec: 75,
            ...options.visit,
        };
        this.planner = new VisitPlanner(visitConfig);
        this.maxDistance = visitConfig.maxDistanceM;
        this.checkInterval = options.checkIntervalSec ?? 4;
        this.rng = options.rng ?? Math.random;
        this.nextDecision = new Float32Array(Math.max(0, pedestrianCount));
        for (let i = 0; i < this.nextDecision.length; i++)
            this.nextDecision[i] = this.rng() * this.checkInterval;
        this.allFootprints = places.map(footprintOf);
        this.targets = new Map(targets.map((t) => [t.placeId, t]));
        for (const t of targets) {
            const key = blockKey(t.block);
            const list = this.targetsByBlock.get(key);
            if (list)
                list.push(t);
            else
                this.targetsByBlock.set(key, [t]);
        }
    }

    isVisiting(npcIndex: number): boolean {
        return this.active.has(npcIndex);
    }

    activeCount(): number {
        return this.active.size;
    }

    canDecide(npcIndex: number, nowSec: number): boolean {
        return npcIndex < this.nextDecision.length && this.nextDecision[npcIndex] <= nowSec;
    }

    tryStart(
        npcIndex: number,
        x: number,
        z: number,
        pedBlock: Point,
        needs: NpcNeeds,
        phase: SchedulePhase,
        timeOfDay: number,
        nowSec: number,
    ): boolean {
        if (npcIndex < this.nextDecision.length)
            this.nextDecision[npcIndex] = nowSec + this.checkInterval;
        if (this.active.has(npcIndex) || this.active.size >= this.maxActive)
            return false;
        const local = this.targetsByBlock.get(blockKey(pedBlock));
        if (!local)
            return false;

        const candidates: VisitCandidate[] = [];
        const byId = new Map<string, FoodVisitTarget>();
        for (const t of local) {
            const dist = Math.hypot(t.entrance[0] - x, t.entrance[1] - z);
            if (dist > this.maxDistance)
                continue;
            if (!this.registry.canStartVisit(t.place, timeOfDay))
                continue;
            if (segmentBlockedByFootprints([x, z], t.sidewalk, this.allFootprints))
                continue;
            byId.set(t.placeId, t);
            candidates.push({
                place: t.place,
                distanceM: dist,
                open: true,
                occupancy: this.registry.occupancy(t.placeId),
                capacity: Number.POSITIVE_INFINITY,
            });
        }
        if (candidates.length === 0)
            return false;

        const chosen = this.planner.chooseDestination(npcIndex, candidates, needs, phase, nowSec, this.rng());
        const target = chosen ? byId.get(chosen.id) : undefined;
        if (!target)
            return false;
        if (!this.registry.startVisit(npcIndex, target.place, timeOfDay))
            return false;

        this.active.set(npcIndex, {
            target,
            x,
            z,
            yaw: 0,
            route: [[x, z], ...target.connection],
            routeIdx: 1,
            routeFor: 'walking-to-entrance',
            timer: 0,
            waited: 0,
            openCheckIn: TIMING.openCheck,
            eatDuration: TIMING.eatingMin + this.rng() * (TIMING.eatingMax - TIMING.eatingMin),
        });
        return true;
    }

    step(npcIndex: number, dt: number, timeOfDay: number, walkSpeed: number): VisitPose | null {
        const v = this.active.get(npcIndex);
        if (!v)
            return null;
        const visitor = this.registry.get(npcIndex);
        if (!visitor) {
            this.active.delete(npcIndex);
            return null;
        }

        if (visitor.state === 'exiting' && v.routeFor !== 'exiting') {
            v.routeFor = 'exiting';
            v.route = [[v.x, v.z], v.target.sidewalk];
            v.routeIdx = 1;
        }

        if (visitor.state === 'walking-to-entrance' || visitor.state === 'exiting') {
            if (!this.walk(v, dt, walkSpeed))
                return { kind: 'walking', x: v.x, z: v.z, yaw: v.yaw };

            if (visitor.state === 'walking-to-entrance') {
                const r = this.registry.apply(npcIndex, { type: 'reach-entrance' });
                if (!r.ok) {
                    this.release(npcIndex);
                    return null;
                }
                this.apply(npcIndex, v, { type: visitor.flow === 'table' ? 'seat-assigned' : 'queue-joined' });
                return { kind: 'inside' };
            }

            this.registry.apply(npcIndex, { type: 'exited' });
            this.active.delete(npcIndex);
            return { kind: 'exited', block: v.target.block, ...perimeterState(v.target.block, v.x, v.z) };
        }

        this.tickInside(npcIndex, v, dt, timeOfDay);
        return { kind: 'inside' };
    }

    startFromSidewalk(npcIndex: number, target: FoodVisitTarget, timeOfDay: number): boolean {
        if (this.active.has(npcIndex) || this.active.size >= this.maxActive)
            return false;
        if (!this.registry.startVisit(npcIndex, target.place, timeOfDay))
            return false;
        this.active.set(npcIndex, {
            target,
            x: target.sidewalk[0],
            z: target.sidewalk[1],
            yaw: 0,
            route: [...target.connection],
            routeIdx: 1,
            routeFor: 'walking-to-entrance',
            timer: 0,
            waited: 0,
            openCheckIn: TIMING.openCheck,
            eatDuration: TIMING.eatingMin + this.rng() * (TIMING.eatingMax - TIMING.eatingMin),
        });
        return true;
    }

    targetFor(placeId: string): FoodVisitTarget | undefined {
        return this.targets.get(placeId);
    }

    release(npcIndex: number): void {
        const visit = this.active.get(npcIndex);
        if (visit) {
            this.registry.apply(npcIndex, { type: 'close-time' });
            this.registry.apply(npcIndex, { type: 'exited' });
        }
        this.active.delete(npcIndex);
    }

    private walk(v: ActiveVisit, dt: number, speed: number): boolean {
        let budget = Math.max(0, speed) * dt;
        while (budget > 0 && v.routeIdx < v.route.length) {
            const [tx, tz] = v.route[v.routeIdx];
            const dx = tx - v.x;
            const dz = tz - v.z;
            const d = Math.hypot(dx, dz);
            if (d < 1e-6) {
                v.routeIdx++;
                continue;
            }
            if (d <= budget) {
                v.x = tx;
                v.z = tz;
                budget -= d;
                v.routeIdx++;
            }
            else {
                v.x += (dx / d) * budget;
                v.z += (dz / d) * budget;
                budget = 0;
            }
            v.yaw = Math.atan2(dx, dz);
        }
        return v.routeIdx >= v.route.length;
    }

    private tickInside(npcIndex: number, v: ActiveVisit, dt: number, timeOfDay: number): void {
        const visitor = this.registry.get(npcIndex);
        if (!visitor)
            return;

        v.openCheckIn -= dt;
        if (v.openCheckIn <= 0) {
            v.openCheckIn = TIMING.openCheck;
            if (!isFoodBuildingOpen(v.target.place, timeOfDay)) {
                this.registry.apply(npcIndex, { type: 'close-time' });
                return;
            }
        }

        if (visitor.state === 'awaiting-table' || visitor.state === 'queued') {
            v.waited += dt;
            if (v.waited > TIMING.patience) {
                this.registry.apply(npcIndex, visitor.state === 'queued' ? { type: 'patience-expired' } : { type: 'close-time' });
                return;
            }
        }

        v.timer -= dt;
        if (v.timer > 0)
            return;

        switch (visitor.state) {
            case 'awaiting-table':
                this.apply(npcIndex, v, { type: 'seat-assigned' });
                break;
            case 'queued':
                this.apply(npcIndex, v, { type: 'at-counter' });
                break;
            case 'ordering':
                this.apply(npcIndex, v, { type: 'order-placed', orderId: `order-${npcIndex}-${v.target.placeId}` });
                break;
            case 'paying':
                this.apply(npcIndex, v, { type: 'paid' });
                break;
            case 'awaiting-food':
                this.apply(npcIndex, v, { type: 'food-received' });
                break;
            case 'eating':
                this.apply(npcIndex, v, { type: 'eat-finished' });
                break;
            case 'collecting':
                this.apply(npcIndex, v, { type: 'collected' });
                break;
            default:
                break;
        }
    }

    private apply(npcIndex: number, v: ActiveVisit, event: VisitorEvent): void {
        const r = this.registry.apply(npcIndex, event);
        if (!r.ok) {
            v.timer = this.retryDelay(event);
            return;
        }
        v.waited = 0;
        v.timer = this.timerFor(r.visitor.state, v);
    }

    private retryDelay(event: VisitorEvent): number {
        return event.type === 'seat-assigned' ? TIMING.tableRetry : TIMING.queueRetry;
    }

    private timerFor(state: VisitorState, v: ActiveVisit): number {
        switch (state) {
            case 'ordering': return TIMING.ordering;
            case 'paying': return TIMING.paying;
            case 'awaiting-food': return TIMING.awaitingFood;
            case 'eating': return v.eatDuration;
            case 'collecting': return TIMING.collecting;
            case 'awaiting-table': return TIMING.tableRetry;
            case 'queued': return TIMING.queueRetry;
            default: return 0;
        }
    }
}

function blockKey(block: Point): string {
    return `${block[0]},${block[1]}`;
}
