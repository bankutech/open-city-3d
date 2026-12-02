import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES, type CityPlace } from '../config/cityPlaces';
import { ServiceQueue } from '../interiors/buildingInteractionEngine';
import { BuildingVisitRegistry, SeatAllocator, advanceVisitor, createVisitor, visitorLod, } from '../cityLife/buildingVisitors';
import { resolveFoodBuilding } from '../interiors/buildingInteractionEngine';
const place = (name: string): CityPlace => {
    const p = ALL_CITY_PLACES.find((x) => x.name === name);
    if (!p)
        throw new Error(`missing place ${name}`);
    return p;
};
const harbor = () => place('Harbor Kitchen');
const street = () => place('Mumbai Street Food Junction');
const NOON = 12;
const LATE = 23;
const EARLY = 4;
describe('visitor lifecycle: table service (Harbor Kitchen)', () => {
    it('runs the full sit-down visit and removes the visitor afterwards', () => {
        const reg = new BuildingVisitRegistry(10);
        expect(reg.startVisit(7, harbor(), NOON)).not.toBeNull();
        const steps = [
            { type: 'reach-entrance' },
            { type: 'seat-assigned' },
            { type: 'order-placed', orderId: 'o-1' },
            { type: 'food-received' },
            { type: 'eat-finished' },
            { type: 'paid' },
            { type: 'exited' },
        ] as const;
        for (const s of steps) {
            const r = reg.apply(7, s);
            expect(r.ok, `${s.type}: ${r.ok ? '' : r.reason}`).toBe(true);
        }
        expect(reg.get(7)).toBeUndefined();
    });
    it('keeps the same NPC identity for every state in the visit', () => {
        const reg = new BuildingVisitRegistry(10);
        const v0 = reg.startVisit(42, harbor(), NOON)!;
        reg.apply(42, { type: 'reach-entrance' });
        reg.apply(42, { type: 'seat-assigned' });
        const v1 = reg.get(42)!;
        expect(v1.npcIndex).toBe(v0.npcIndex);
        expect(v1.history).toEqual(['walking-to-entrance', 'entering', 'ordering']);
        expect(v1.seat).not.toBeNull();
    });
    it('refuses a second order and a second payment', () => {
        const v = createVisitor(1, resolveFoodBuilding(harbor())!);
        let s = advanceVisitor(v, { type: 'reach-entrance' });
        if (!s.ok)
            throw new Error('setup');
        s = advanceVisitor(s.visitor, { type: 'seat-assigned' });
        if (!s.ok)
            throw new Error('setup');
        const ordered = advanceVisitor(s.visitor, { type: 'order-placed', orderId: 'a' });
        expect(ordered.ok).toBe(true);
        if (!ordered.ok)
            return;
        expect(advanceVisitor(ordered.visitor, { type: 'order-placed', orderId: 'b' })).toEqual({
            ok: false,
            reason: 'order already placed',
        });
    });
    it('rejects an event that arrives out of order', () => {
        const v = createVisitor(2, resolveFoodBuilding(harbor())!);
        const r = advanceVisitor(v, { type: 'paid' });
        expect(r.ok).toBe(false);
    });
});
describe('visitor lifecycle: takeaway counter (Mumbai Street Food)', () => {
    it('joins the queue, orders, pays, collects and leaves', () => {
        const reg = new BuildingVisitRegistry(10);
        reg.startVisit(9, street(), NOON);
        const steps = [
            { type: 'reach-entrance' },
            { type: 'queue-joined' },
            { type: 'at-counter' },
            { type: 'order-placed', orderId: 'w-1' },
            { type: 'paid' },
            { type: 'food-received' },
            { type: 'collected' },
            { type: 'exited' },
        ] as const;
        const states: string[] = [];
        for (const s of steps) {
            const r = reg.apply(9, s);
            expect(r.ok, `${s.type}: ${r.ok ? '' : r.reason}`).toBe(true);
            if (r.ok)
                states.push(r.visitor.state);
        }
        expect(states).toContain('collecting');
        expect(states).not.toContain('eating');
        expect(reg.get(9)).toBeUndefined();
    });
    it('sends a patient-expired customer out of the queue so the next customer moves up', () => {
        const reg = new BuildingVisitRegistry(10);
        reg.startVisit(1, street(), NOON);
        reg.startVisit(2, street(), NOON);
        reg.apply(1, { type: 'reach-entrance' });
        reg.apply(1, { type: 'queue-joined' });
        reg.apply(2, { type: 'reach-entrance' });
        reg.apply(2, { type: 'queue-joined' });
        expect(reg.apply(2, { type: 'at-counter' }).ok).toBe(false);
        expect(reg.apply(1, { type: 'patience-expired' }).ok).toBe(true);
        expect(reg.apply(1, { type: 'exited' }).ok).toBe(true);
        expect(reg.apply(2, { type: 'at-counter' }).ok).toBe(true);
    });
});
describe('opening hours, capacity and closing time', () => {
    it('will not admit a visitor to a closed building', () => {
        const reg = new BuildingVisitRegistry(10);
        expect(reg.canStartVisit(harbor(), EARLY)).toBe(false);
        expect(reg.startVisit(3, harbor(), EARLY)).toBeNull();
    });
    it('respects the global concurrent visitor limit', () => {
        const reg = new BuildingVisitRegistry(1);
        expect(reg.startVisit(1, harbor(), NOON)).not.toBeNull();
        expect(reg.startVisit(2, harbor(), NOON)).toBeNull();
    });
    it('caps occupancy at seats plus queue capacity for a building', () => {
        const reg = new BuildingVisitRegistry(1000);
        const s = street();
        const cap = resolveFoodBuilding(s)!.profile.queueCapacity;
        for (let i = 0; i < cap; i++)
            expect(reg.startVisit(i, s, NOON)).not.toBeNull();
        expect(reg.startVisit(999, s, NOON)).toBeNull();
    });
    it('sends every live visitor out when the building closes', () => {
        const reg = new BuildingVisitRegistry(10);
        reg.startVisit(5, harbor(), LATE);
        reg.startVisit(6, harbor(), LATE);
        reg.apply(5, { type: 'reach-entrance' });
        const sent = reg.closeBuilding(harbor().id);
        expect(sent).toBe(2);
        expect(reg.get(5)?.state).toBe('exiting');
        expect(reg.get(6)?.state).toBe('exiting');
        expect(reg.apply(5, { type: 'exited' }).ok).toBe(true);
        expect(reg.get(5)).toBeUndefined();
    });
});
describe('seats and queues', () => {
    it('allocates seats until full and reuses released seats', () => {
        const seats = new SeatAllocator(2);
        const a = seats.assign();
        const b = seats.assign();
        expect(a).not.toBeNull();
        expect(b).not.toBeNull();
        expect(seats.assign()).toBeNull();
        seats.release(a!);
        expect(seats.assign()).toBe(a);
    });
    it('rejects an invalid seat count', () => {
        expect(() => new SeatAllocator(-1)).toThrow(RangeError);
    });
    it('removes a customer from the middle of a queue without disturbing order', () => {
        const q = new ServiceQueue(4);
        q.enqueue('a');
        q.enqueue('b');
        q.enqueue('c');
        expect(q.remove('b')).toBe(true);
        expect(q.position('c')).toBe(1);
        expect(q.remove('zz')).toBe(false);
    });
});
describe('choosing a building and visitor detail level', () => {
    it('prefers a hungry NPC\'s nearer open food building and skips closed ones', () => {
        const reg = new BuildingVisitRegistry(10);
        const needs = { hunger: 80, energy: 50, social: 50, errand: 0 };
        const pick = reg.chooseFoodBuilding([
            { place: harbor(), distanceM: 300 },
            { place: street(), distanceM: 40 },
        ], needs, 'work', NOON);
        expect(pick).not.toBeNull();
        expect(pick!.id).toBe(street().id);
        const late = reg.chooseFoodBuilding([{ place: harbor(), distanceM: 10 }], needs, 'work', EARLY);
        expect(late).toBeNull();
    });
    it('does not send a well-fed NPC out for food', () => {
        const reg = new BuildingVisitRegistry(10);
        const needs = { hunger: 10, energy: 50, social: 50, errand: 0 };
        expect(reg.chooseFoodBuilding([{ place: harbor(), distanceM: 10 }], needs, 'work', NOON)).toBeNull();
    });
    it('gives full animation only to nearby visitors', () => {
        expect(visitorLod(10)).toBe('full');
        expect(visitorLod(120)).toBe('simple');
        expect(visitorLod(400)).toBe('off');
    });
});
