import { ALL_CITY_PLACES, type CityPlace } from '../config/cityPlaces';
import { isFoodBuilding } from '../interiors/buildingInteractionEngine';
import { destinationFor, type Destination, type NpcRoutine } from '../social/npcRoutines';
import { resolveEntranceConnection, routeFromSidewalk } from './entranceConnector';
import { PedestrianVisitManager, getFoodVisitTargets, perimeterState, type VisitPose } from './pedestrianVisits';
import { getTrafficSignalPhase } from './trafficSignals';
import { buildSidewalkNetwork, hasSidewalkAccess, loopPoint, routeBetween, type CrossAxis, type Edge, type Point, type RouteStep, type SidewalkNetwork } from './sidewalkNetwork';
import { footprintOf } from './buildingVisitPlanner';
import { buildRoster, type StaffPost } from './workRoster';

export interface PlaceAccess {
    placeId: string;
    entrance: Point;
    sidewalk: Point;
    block: Point;
    connection: Point[];
    isFood: boolean;
}

export function buildPlaceAccess(places: readonly CityPlace[], network?: SidewalkNetwork): Map<string, PlaceAccess> {
    const out = new Map<string, PlaceAccess>();
    for (const place of places) {
        const conn = resolveEntranceConnection(place, ALL_CITY_PLACES, network ? (pt) => hasSidewalkAccess(network, pt) : undefined);
        if (!conn.ok || !conn.onBlockLoop)
            continue;
        out.set(place.id, {
            placeId: place.id,
            entrance: [place.entrance[0], place.entrance[1]],
            sidewalk: conn.sidewalk,
            block: conn.block,
            connection: routeFromSidewalk(conn),
            isFood: isFoodBuilding(place),
        });
    }
    return out;
}

export type RoutinePose =
    | { kind: 'sync'; x: number; z: number; yaw: number; block: Point; edge: Edge; t: number }
    /** Draw the walker at x, z. `moving` drives the walk animation. */
    | { kind: 'walking'; x: number; z: number; yaw: number; moving: boolean }
    /** The walker is inside a building and must not be drawn or collided with. */
    | { kind: 'inside' };

export type CrossingOccupancy = (cx: number, cz: number) => boolean;

export interface RoutineWalkersOptions {
    places: readonly CityPlace[];
    routines: readonly NpcRoutine[];
    hour: number;
    walkSpeed?: number;
    rng?: () => number;
    onMealDone?: (npcIndex: number) => void;
    isCrossingOccupied?: CrossingOccupancy;
}

type Mode = 'walking' | 'inside' | 'visiting' | 'idle';

interface Walker {
    routine: NpcRoutine;
    mode: Mode;
    placeId: string;
    x: number;
    z: number;
    yaw: number;
    locBlock: Point;
    locEdge: Edge;
    locT: number;
    doorSidewalk: Point;
    route: RouteStep[];
    ri: number;
    stepStarted: boolean;
    endIndoor: boolean;
    needSync: boolean;
    ateFor: string | null;
    nextVisitTry: number;
    nextPlanTry: number;
    stuckTimer: number;
}

export const ROUTINE_WALK_SPEED = 2.2;
export const DEPARTURE_LEAD_HOURS = 0.9;
const VISIT_RETRY_SEC = 5;
export const PLAN_RETRY_SEC = 8;
const PLAN_RETRY_MAX_SEC = 60;
export const STUCK_RECOVER_SEC = 20;

export function routeRetryDelaySec(consecutiveFailures: number): number {
    const n = Math.max(0, Math.min(6, Math.floor(consecutiveFailures)));
    return Math.min(PLAN_RETRY_MAX_SEC, PLAN_RETRY_SEC * 2 ** n);
}

export class RoutineWalkers {
    readonly network: SidewalkNetwork;
    readonly access: Map<string, PlaceAccess>;
    private readonly walkers: (Walker | undefined)[] = [];
    private readonly poses: (RoutinePose | undefined)[] = [];
    readonly posts: Map<number, StaffPost>;
    private readonly visits: PedestrianVisitManager;
    private readonly onMealDone: (npcIndex: number) => void;
    private readonly crossingOccupied: CrossingOccupancy;
    failedRoutes = 0;
    retryWaits = 0;
    stuckRecoveries = 0;
    private consecutiveFailures = new Map<number, number>();

    constructor(opts: RoutineWalkersOptions) {
        this.network = buildSidewalkNetwork(undefined, opts.places.map(footprintOf));
        this.access = buildPlaceAccess(opts.places, this.network);
        this.onMealDone = opts.onMealDone ?? (() => undefined);
        this.crossingOccupied = opts.isCrossingOccupied ?? (() => false);
        const maxIndex = opts.routines.reduce((m, r) => Math.max(m, r.npcIndex), 0);
        this.visits = new PedestrianVisitManager(getFoodVisitTargets(), maxIndex + 1, { maxConcurrent: 10, rng: opts.rng });
        for (const routine of opts.routines)
            this.walkers[routine.npcIndex] = this.createWalker(routine, opts.hour);
        this.posts = buildRoster(opts.routines, opts.places);
    }

    controls(npcIndex: number): boolean {
        return this.walkers[npcIndex] !== undefined;
    }

    advanceAll(dt: number, hour: number, tSec: number, isFrozen: (npcIndex: number) => boolean): void {
        for (let i = 0; i < this.walkers.length; i++) {
            if (!this.walkers[i])
                continue;
            this.poses[i] = this.step(i, dt, hour, tSec, isFrozen(i)) ?? undefined;
        }
    }

    poseOf(npcIndex: number): RoutinePose | undefined {
        return this.poses[npcIndex];
    }

    modeCounts(): Record<Mode, number> {
        const c: Record<Mode, number> = { walking: 0, inside: 0, visiting: 0, idle: 0 };
        for (const w of this.walkers)
            if (w)
                c[w.mode]++;
        return c;
    }

    staffInside(placeId: string): StaffPost[] {
        const out: StaffPost[] = [];
        for (const [npcIndex, post] of this.posts) {
            if (post.placeId !== placeId) continue;
            const w = this.walkers[npcIndex];
            if (w && w.mode === 'inside' && w.placeId === placeId) out.push(post);
        }
        return out.sort((a, b) => a.station - b.station);
    }

    placeOf(npcIndex: number): string | null {
        return this.walkers[npcIndex]?.placeId ?? null;
    }

    private createWalker(routine: NpcRoutine, hour: number): Walker {
        const desired = destinationFor(routine, hour + DEPARTURE_LEAD_HOURS);
        const place = this.access.get(desired.placeId);
        const base: Walker = {
            routine,
            mode: 'idle',
            placeId: desired.placeId,
            x: 0,
            z: 0,
            yaw: 0,
            locBlock: [0, 0],
            locEdge: 0,
            locT: 0,
            doorSidewalk: [0, 0],
            route: [],
            ri: 0,
            stepStarted: false,
            endIndoor: false,
            needSync: true,
            ateFor: null,
            nextVisitTry: 0,
            nextPlanTry: 0,
            stuckTimer: 0,
        };
        if (!place) {
            const any = this.access.values().next().value as PlaceAccess;
            this.placeAtSidewalk(base, any);
            return base;
        }
        if (desired.kind === 'home' || desired.kind === 'work') {
            base.mode = 'inside';
            base.doorSidewalk = place.sidewalk;
            base.placeId = place.placeId;
            base.x = place.entrance[0];
            base.z = place.entrance[1];
            base.needSync = false;
            return base;
        }
        const start = desired.kind === 'eat' && routine.workId ? this.access.get(routine.workId) ?? place : place;
        if (desired.kind === 'eat' && routine.workId)
            base.placeId = routine.workId;
        this.placeAtSidewalk(base, start);
        return base;
    }

    private placeAtSidewalk(w: Walker, a: PlaceAccess): void {
        const ps = perimeterState(a.block, a.sidewalk[0], a.sidewalk[1]);
        w.mode = 'idle';
        w.locBlock = a.block;
        w.locEdge = ps.edge;
        w.locT = ps.t;
        w.x = a.sidewalk[0];
        w.z = a.sidewalk[1];
        w.needSync = true;
    }

    step(npcIndex: number, dt: number, hour: number, tSec: number, frozen: boolean, walkSpeed = ROUTINE_WALK_SPEED): RoutinePose | null {
        const w = this.walkers[npcIndex];
        if (!w)
            return null;
        if (w.needSync) {
            w.needSync = false;
            return this.syncPose(w);
        }
        if (w.mode === 'visiting')
            return this.visitingPose(npcIndex, w, frozen ? 0 : dt, hour, walkSpeed);
        if (frozen)
            return w.mode === 'inside' ? { kind: 'inside' } : this.staticPose(w);

        if (w.mode === 'inside' || w.mode === 'idle') {
            const want = this.desiredFor(w, hour);
            if (want.placeId !== w.placeId && tSec >= w.nextPlanTry)
                this.plan(npcIndex, w, want, tSec);
            if (w.mode === 'inside')
                return { kind: 'inside' };
            if (w.mode === 'idle') {
                if (want.kind === 'eat' && want.placeId === w.placeId && tSec >= w.nextVisitTry) {
                    const target = this.visits.targetFor(want.placeId);
                    if (target && this.visits.startFromSidewalk(npcIndex, target, hour)) {
                        w.mode = 'visiting';
                        return this.visitingPose(npcIndex, w, 0, hour, walkSpeed);
                    }
                    w.nextVisitTry = tSec + VISIT_RETRY_SEC;
                }
                return this.staticPose(w);
            }
        }

        const adv = this.advance(w, dt, walkSpeed, tSec);
        if (!adv.arrived) {
            if (adv.moving || adv.waiting) {
                w.stuckTimer = 0;
            }
            else {
                w.stuckTimer += dt;
                if (w.stuckTimer >= STUCK_RECOVER_SEC) {
                    w.stuckTimer = 0;
                    w.mode = 'idle';
                    w.route = [];
                    w.ri = 0;
                    w.nextPlanTry = tSec + PLAN_RETRY_SEC;
                    this.stuckRecoveries++;
                }
            }
            return { kind: 'walking', x: w.x, z: w.z, yaw: w.yaw, moving: adv.moving };
        }
        w.stuckTimer = 0;
        if (w.endIndoor) {
            const place = this.access.get(w.placeId);
            w.mode = 'inside';
            w.doorSidewalk = place!.sidewalk;
            w.x = place!.entrance[0];
            w.z = place!.entrance[1];
            return { kind: 'inside' };
        }
        const place = this.access.get(w.placeId)!;
        this.setLocationAt(w, place);
        w.mode = 'idle';
        w.needSync = true;
        return this.syncPose(w);
    }

    private visitingPose(npcIndex: number, w: Walker, dt: number, hour: number, walkSpeed: number): RoutinePose {
        const vp: VisitPose | null = this.visits.step(npcIndex, dt, hour, walkSpeed);
        if (!vp) {
            w.mode = 'idle';
            const place = this.access.get(w.placeId)!;
            this.setLocationAt(w, place);
            return this.syncPose(w);
        }
        if (vp.kind === 'walking') {
            w.x = vp.x;
            w.z = vp.z;
            w.yaw = vp.yaw;
            return { kind: 'walking', x: vp.x, z: vp.z, yaw: vp.yaw, moving: dt > 0 };
        }
        if (vp.kind === 'inside')
            return { kind: 'inside' };
        this.onMealDone(npcIndex);
        w.ateFor = w.placeId;
        w.mode = 'idle';
        w.locBlock = vp.block;
        w.locEdge = vp.edge;
        w.locT = vp.t;
        const p = loopPoint(vp.block, vp.edge, vp.t);
        w.x = p[0];
        w.z = p[1];
        return this.syncPose(w);
    }

    private setLocationAt(w: Walker, place: PlaceAccess): void {
        const ps = perimeterState(place.block, place.sidewalk[0], place.sidewalk[1]);
        w.locBlock = place.block;
        w.locEdge = ps.edge;
        w.locT = ps.t;
        w.x = place.sidewalk[0];
        w.z = place.sidewalk[1];
    }

    private syncPose(w: Walker): RoutinePose {
        return { kind: 'sync', x: w.x, z: w.z, yaw: w.yaw, block: w.locBlock, edge: w.locEdge, t: w.locT };
    }

    private staticPose(w: Walker): RoutinePose {
        return { kind: 'walking', x: w.x, z: w.z, yaw: w.yaw, moving: false };
    }

    private desiredFor(w: Walker, hour: number): Destination {
        const d = destinationFor(w.routine, hour + DEPARTURE_LEAD_HOURS);
        if (d.kind !== 'eat')
            w.ateFor = null;
        if (d.kind === 'eat' && w.ateFor === d.placeId && w.routine.workId)
            return { kind: 'work', placeId: w.routine.workId };
        return d;
    }

    private plan(npcIndex: number, w: Walker, want: Destination, tSec: number): void {
        const target = this.access.get(want.placeId);
        if (!target) {
            this.failPlan(npcIndex, w, tSec);
            return;
        }
        let from: Point;
        const steps: RouteStep[] = [];
        if (w.mode === 'inside') {
            from = w.doorSidewalk;
            const left = this.access.get(w.placeId);
            const exit = left ? [...left.connection].reverse() : [from];
            for (const p of exit.slice(1))
                steps.push({ x: p[0], z: p[1], cross: null });
        }
        else {
            from = [w.x, w.z];
        }
        const graph = routeBetween(this.network, from, target.sidewalk);
        if (!graph) {
            this.failPlan(npcIndex, w, tSec);
            return;
        }
        this.consecutiveFailures.delete(npcIndex);
        steps.push(...graph);
        const indoor = want.kind !== 'eat' && want.kind !== 'rest';
        if (indoor) {
            for (const p of target.connection.slice(1, -1))
                steps.push({ x: p[0], z: p[1], cross: null });
            steps.push({ x: target.entrance[0], z: target.entrance[1], cross: null, indoor: true });
        }
        w.route = steps;
        w.ri = 0;
        w.stepStarted = false;
        w.endIndoor = indoor;
        w.placeId = want.placeId;
        w.mode = 'walking';
        w.stuckTimer = 0;
    }

    private failPlan(npcIndex: number, w: Walker, tSec: number): void {
        this.failedRoutes++;
        const failures = (this.consecutiveFailures.get(npcIndex) ?? 0) + 1;
        this.consecutiveFailures.set(npcIndex, failures);
        w.nextPlanTry = tSec + routeRetryDelaySec(failures - 1);
        this.retryWaits++;
    }

    private advance(w: Walker, dt: number, speed: number, tSec: number): { arrived: boolean; moving: boolean; waiting: boolean } {
        let budget = Math.max(0, speed) * dt;
        let moved = false;
        while (w.ri < w.route.length) {
            const s = w.route[w.ri];
            if (s.cross && !w.stepStarted && !crossingClear(s.cross, tSec, (w.x + s.x) / 2, (w.z + s.z) / 2, this.crossingOccupied))
                return { arrived: false, moving: moved, waiting: true };
            const dx = s.x - w.x;
            const dz = s.z - w.z;
            const d = Math.hypot(dx, dz);
            w.stepStarted = true;
            if (d < 1e-9) {
                w.ri++;
                w.stepStarted = false;
                continue;
            }
            if (budget <= 0)
                break;
            if (d <= budget) {
                w.x = s.x;
                w.z = s.z;
                budget -= d;
                w.ri++;
                w.stepStarted = false;
                w.yaw = Math.atan2(dx, dz);
                moved = true;
            }
            else {
                w.x += (dx / d) * budget;
                w.z += (dz / d) * budget;
                w.yaw = Math.atan2(dx, dz);
                moved = true;
                budget = 0;
                break;
            }
        }
        return { arrived: w.ri >= w.route.length, moving: moved, waiting: false };
    }
}

export function crossingAllowed(cross: CrossAxis, tSec: number): boolean {
    if (cross === null)
        return true;
    const trafficAxis = cross === 'x' ? 'z' : 'x';
    return getTrafficSignalPhase(tSec, trafficAxis) === 'red';
}

export function crossingClear(cross: CrossAxis, tSec: number, cx: number, cz: number, occupied: CrossingOccupancy): boolean {
    if (cross === null)
        return true;
    return crossingAllowed(cross, tSec) && !occupied(cx, cz);
}

export const ROUTINE_MAX_TRIP_M = 150;

export function accessibleCityPlaces(places: readonly CityPlace[]): CityPlace[] {
    const network = buildSidewalkNetwork(undefined, places.map(footprintOf));
    const access = buildPlaceAccess(places, network);
    return places.filter((p) => access.has(p.id));
}
