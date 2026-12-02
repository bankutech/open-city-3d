import type { CityPlace } from '../config/cityPlaces';
import { ServiceQueue, isFoodBuildingOpen, resolveFoodBuilding, type ResolvedFoodBuilding, } from '../interiors/buildingInteractionEngine';
import type { NpcNeeds, SchedulePhase } from '../social/npcState';
export type VisitorState = 'walking-to-entrance' | 'entering' | 'queued' | 'awaiting-table' | 'ordering' | 'paying' | 'awaiting-food' | 'collecting' | 'eating' | 'exiting' | 'done';
export type VisitorEvent = {
    type: 'reach-entrance';
} | {
    type: 'seat-assigned';
} | {
    type: 'queue-joined';
} | {
    type: 'at-counter';
} | {
    type: 'order-placed';
    orderId: string;
} | {
    type: 'paid';
} | {
    type: 'food-received';
} | {
    type: 'eat-finished';
} | {
    type: 'collected';
} | {
    type: 'close-time';
} | {
    type: 'patience-expired';
} | {
    type: 'exited';
};
export interface Visitor {
    npcIndex: number;
    buildingId: string;
    flow: 'table' | 'counter';
    eatIn: boolean;
    state: VisitorState;
    seat: number | null;
    orderId: string | null;
    paid: boolean;
    history: VisitorState[];
}
export type TransitionResult = {
    ok: true;
    visitor: Visitor;
} | {
    ok: false;
    reason: string;
};
const TABLE_TRANSITIONS: Record<string, VisitorState> = {
    'walking-to-entrance:reach-entrance': 'entering',
    'entering:seat-assigned': 'ordering',
    'entering:queue-joined': 'awaiting-table',
    'awaiting-table:seat-assigned': 'ordering',
    'ordering:order-placed': 'awaiting-food',
    'awaiting-food:food-received': 'eating',
    'eating:eat-finished': 'paying',
    'paying:paid': 'exiting',
};
const COUNTER_TRANSITIONS: Record<string, VisitorState> = {
    'walking-to-entrance:reach-entrance': 'entering',
    'entering:queue-joined': 'queued',
    'queued:at-counter': 'ordering',
    'ordering:order-placed': 'paying',
    'paying:paid': 'awaiting-food',
    'eating:eat-finished': 'exiting',
    'collecting:collected': 'exiting',
    'queued:patience-expired': 'exiting',
};
const LIVE_STATES: ReadonlySet<VisitorState> = new Set<VisitorState>([
    'walking-to-entrance',
    'entering',
    'queued',
    'awaiting-table',
    'ordering',
    'paying',
    'awaiting-food',
    'collecting',
    'eating',
]);
export function createVisitor(npcIndex: number, resolved: ResolvedFoodBuilding): Visitor {
    const flow: Visitor['flow'] = resolved.profile.customerFlow === 'table-service' ? 'table' : 'counter';
    return {
        npcIndex,
        buildingId: resolved.placeId,
        flow,
        eatIn: resolved.profile.eatIn,
        state: 'walking-to-entrance',
        seat: null,
        orderId: null,
        paid: false,
        history: ['walking-to-entrance'],
    };
}
export function advanceVisitor(v: Visitor, event: VisitorEvent): TransitionResult {
    if (v.state === 'done')
        return { ok: false, reason: 'visit already finished' };
    if (event.type === 'close-time') {
        if (v.state === 'exiting')
            return { ok: false, reason: 'already leaving' };
        return { ok: true, visitor: step(v, 'exiting') };
    }
    if (event.type === 'exited') {
        if (v.state !== 'exiting')
            return { ok: false, reason: 'not leaving yet' };
        return { ok: true, visitor: step(v, 'done') };
    }
    if (event.type === 'order-placed' && v.orderId !== null) {
        return { ok: false, reason: 'order already placed' };
    }
    if (event.type === 'paid' && v.paid) {
        return { ok: false, reason: 'already paid' };
    }
    const map = v.flow === 'table' ? TABLE_TRANSITIONS : COUNTER_TRANSITIONS;
    const key = `${v.state}:${event.type}`;
    let next: VisitorState | undefined = map[key];
    if (v.state === 'awaiting-food' && event.type === 'food-received') {
        next = v.eatIn ? 'eating' : 'collecting';
    }
    if (!next)
        return { ok: false, reason: `no transition from ${v.state} on ${event.type}` };
    return finish(v, event, next);
}
function finish(v: Visitor, event: VisitorEvent, next: VisitorState): TransitionResult {
    const patched: Visitor = { ...v };
    if (event.type === 'order-placed')
        patched.orderId = event.orderId;
    if (event.type === 'paid')
        patched.paid = true;
    return { ok: true, visitor: step(patched, next) };
}
function step(v: Visitor, next: VisitorState): Visitor {
    return { ...v, state: next, history: [...v.history, next] };
}
export function isVisitorLive(v: Visitor): boolean {
    return LIVE_STATES.has(v.state);
}
export class SeatAllocator {
    private taken: boolean[];
    constructor(readonly capacity: number) {
        if (!Number.isInteger(capacity) || capacity < 0) {
            throw new RangeError(`SeatAllocator capacity must be a non-negative integer, got ${capacity}`);
        }
        this.taken = new Array<boolean>(capacity).fill(false);
    }
    assign(): number | null {
        const i = this.taken.indexOf(false);
        if (i < 0)
            return null;
        this.taken[i] = true;
        return i;
    }
    release(seat: number): void {
        if (seat >= 0 && seat < this.taken.length)
            this.taken[seat] = false;
    }
    get free(): number {
        return this.taken.filter((t) => !t).length;
    }
}
export function visitorLod(distanceToPlayerM: number): 'full' | 'simple' | 'off' {
    if (distanceToPlayerM < 60)
        return 'full';
    if (distanceToPlayerM < 200)
        return 'simple';
    return 'off';
}
export class BuildingVisitRegistry {
    private visitors = new Map<number, Visitor>();
    private queues = new Map<string, ServiceQueue>();
    private seatMaps = new Map<string, SeatAllocator>();
    private resolved = new Map<string, ResolvedFoodBuilding>();
    private places = new Map<string, CityPlace>();
    constructor(readonly maxConcurrentVisitors: number) {
        if (!Number.isInteger(maxConcurrentVisitors) || maxConcurrentVisitors < 1) {
            throw new RangeError('maxConcurrentVisitors must be a positive integer');
        }
    }
    liveVisitorCount(): number {
        let n = 0;
        for (const v of this.visitors.values())
            if (isVisitorLive(v))
                n++;
        return n;
    }
    private ensure(place: CityPlace): ResolvedFoodBuilding | null {
        const cached = this.resolved.get(place.id);
        if (cached)
            return cached;
        const r = resolveFoodBuilding(place);
        if (!r)
            return null;
        this.resolved.set(place.id, r);
        this.places.set(place.id, place);
        this.queues.set(place.id, new ServiceQueue(r.profile.queueCapacity));
        this.seatMaps.set(place.id, new SeatAllocator(r.profile.seats));
        return r;
    }
    occupancy(buildingId: string): number {
        let n = 0;
        for (const v of this.visitors.values())
            if (v.buildingId === buildingId && isVisitorLive(v))
                n++;
        return n;
    }
    canStartVisit(place: CityPlace, timeOfDay: number, dayIndex = 2): boolean {
        const r = this.ensure(place);
        if (!r)
            return false;
        if (!isFoodBuildingOpen(place, timeOfDay, dayIndex))
            return false;
        if (this.liveVisitorCount() >= this.maxConcurrentVisitors)
            return false;
        const capacity = r.profile.seats + r.profile.queueCapacity;
        return this.occupancy(place.id) < capacity;
    }
    startVisit(npcIndex: number, place: CityPlace, timeOfDay: number, dayIndex = 2): Visitor | null {
        const existing = this.visitors.get(npcIndex);
        if (existing && isVisitorLive(existing))
            return null;
        if (!this.canStartVisit(place, timeOfDay, dayIndex))
            return null;
        const r = this.ensure(place)!;
        const v = createVisitor(npcIndex, r);
        this.visitors.set(npcIndex, v);
        return v;
    }
    get(npcIndex: number): Visitor | undefined {
        return this.visitors.get(npcIndex);
    }
    apply(npcIndex: number, event: VisitorEvent): TransitionResult {
        const v = this.visitors.get(npcIndex);
        if (!v)
            return { ok: false, reason: 'no visit in progress' };
        const queue = this.queues.get(v.buildingId)!;
        const seats = this.seatMaps.get(v.buildingId)!;
        let resolvedEvent: VisitorEvent = event;
        if (event.type === 'seat-assigned') {
            const seat = seats.assign();
            if (seat === null) {
                if (v.flow === 'table') {
                    const pos = queue.enqueue(String(npcIndex));
                    if (pos === null)
                        return { ok: false, reason: 'no seat and queue full' };
                    resolvedEvent = { type: 'queue-joined' };
                    return this.commit(npcIndex, v, resolvedEvent, null);
                }
                return { ok: false, reason: 'no seat available' };
            }
            if (v.state === 'awaiting-table')
                queue.remove(String(npcIndex));
            return this.commit(npcIndex, v, resolvedEvent, seat);
        }
        if (event.type === 'queue-joined') {
            const pos = queue.enqueue(String(npcIndex));
            if (pos === null)
                return { ok: false, reason: 'queue full' };
        }
        if (event.type === 'at-counter') {
            if (queue.position(String(npcIndex)) !== 0)
                return { ok: false, reason: 'not at the front of the queue' };
            queue.dequeue();
        }
        return this.commit(npcIndex, v, resolvedEvent, v.seat);
    }
    private commit(npcIndex: number, v: Visitor, event: VisitorEvent, seat: number | null): TransitionResult {
        const r = advanceVisitor(seat !== null && v.seat === null ? { ...v, seat } : v, event);
        if (!r.ok)
            return r;
        if (r.visitor.state === 'exiting' || r.visitor.state === 'done') {
            this.releaseResources(npcIndex, v.buildingId, r.visitor.seat);
        }
        if (r.visitor.state === 'done')
            this.visitors.delete(npcIndex);
        else
            this.visitors.set(npcIndex, r.visitor);
        return r;
    }
    private releaseResources(npcIndex: number, buildingId: string, seat: number | null) {
        this.queues.get(buildingId)?.remove(String(npcIndex));
        if (seat !== null)
            this.seatMaps.get(buildingId)?.release(seat);
    }
    closeBuilding(buildingId: string): number {
        let count = 0;
        for (const [idx, v] of this.visitors) {
            if (v.buildingId === buildingId && isVisitorLive(v)) {
                const r = this.apply(idx, { type: 'close-time' });
                if (r.ok)
                    count++;
            }
        }
        return count;
    }
    chooseFoodBuilding(candidates: {
        place: CityPlace;
        distanceM: number;
    }[], needs: NpcNeeds, phase: SchedulePhase, timeOfDay: number, dayIndex = 2): CityPlace | null {
        const hungry = needs.hunger >= 45 || (phase === 'lunch' && needs.hunger >= 25);
        if (!hungry)
            return null;
        let best: {
            place: CityPlace;
            score: number;
        } | null = null;
        for (const c of candidates) {
            if (!this.canStartVisit(c.place, timeOfDay, dayIndex))
                continue;
            const score = needs.hunger - c.distanceM / 25 + (phase === 'lunch' ? 10 : 0);
            if (!best || score > best.score || (score === best.score && c.place.id < best.place.id)) {
                best = { place: c.place, score };
            }
        }
        return best ? best.place : null;
    }
}
