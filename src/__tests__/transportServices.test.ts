import { describe, expect, it } from 'vitest';
import {
    BUS_CAPACITY,
    CHARGE_SESSION_SEC,
    createTransportWorld,
    demandFactor,
    occupiedBays,
    presentTaxis,
    stepTransportServices,
    TAXI_FARE,
    type TransportNode,
} from '../cityLife/transportServices';

const NODES: TransportNode[] = [
    { id: 'taxi-a', name: 'Westside Central Taxi Stand', kind: 'taxi', x: 0, z: 0 },
    { id: 'bus-a', name: 'Maple Street School Bus Stop', kind: 'bus', x: 100, z: 0 },
    { id: 'ev-a', name: 'Innovation Way EV Hub', kind: 'charger', x: 200, z: 0 },
];

function seeded(seed: number): () => number {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

describe('transport facility services', () => {
    it('creates the fleet the facilities need', () => {
        const world = createTransportWorld(NODES);
        expect(world.taxis.length).toBeGreaterThan(0);
        expect(world.buses).toHaveLength(1);
        expect(world.chargers).toHaveLength(4);
        expect([...world.waiting.keys()].sort()).toEqual(['bus-a', 'ev-a', 'taxi-a']);
    });

    it('runs taxi fares: a queued passenger leaves with a taxi and the fare is counted', () => {
        const world = createTransportWorld(NODES);
        const rng = seeded(5);
        let departures = 0;
        for (let t = 0; t < 3600 * 2 && departures === 0; t += 1) {
            for (const e of stepTransportServices(world, 1, 12, rng)) if (e.type === 'taxi-depart') departures++;
        }
        expect(departures).toBeGreaterThan(0);
        expect(world.rides).toBe(departures);
        expect(world.fares).toBe(departures * TAXI_FARE);
        expect(presentTaxis(world, 'taxi-a').length).toBeLessThan(world.taxis.length);
    });

    it('returns taxis to the rank so the queue can be served again', () => {
        const world = createTransportWorld(NODES);
        const rng = seeded(9);
        stepTransportServices(world, 1, 12, rng);
        const taxi = world.taxis.find((t) => t.present)!;
        world.waiting.set(taxi.nodeId, 1);
        stepTransportServices(world, 0.016, 12, rng);
        if (!taxi.present) {
            for (let t = 0; t < 120; t += 1) stepTransportServices(world, 1, 12, rng);
            expect(world.taxis.some((t) => t.present)).toBe(true);
        }
    });

    it('boards bus passengers without exceeding capacity', () => {
        const world = createTransportWorld(NODES);
        world.waiting.set('bus-a', 55);
        const rng = seeded(3);
        let boarded = 0;
        for (let t = 0; t < 600 && boarded === 0; t += 1) {
            for (const e of stepTransportServices(world, 1, 8, rng)) {
                if (e.type === 'bus-board') boarded += e.amount;
            }
        }
        expect(boarded).toBeGreaterThan(0);
        expect(boarded).toBeLessThanOrEqual(BUS_CAPACITY);
        expect(world.boardings).toBe(boarded);
        expect(world.waiting.get('bus-a')).toBe(55 - boarded);
    });

    it('completes EV charging sessions and frees the bay', () => {
        const world = createTransportWorld(NODES);
        const busy = occupiedBays(world, 'ev-a');
        expect(busy).toHaveLength(1);
        const rng = seeded(1);
        let done = 0;
        for (let t = 0; t < CHARGE_SESSION_SEC * 2; t += 1) {
            for (const e of stepTransportServices(world, 1, 14, rng)) if (e.type === 'charge-done') done++;
        }
        expect(done).toBeGreaterThanOrEqual(1);
        expect(world.chargeSessions).toBe(done);
    });

    it('keeps night demand below daytime demand', () => {
        expect(demandFactor(3)).toBeLessThan(demandFactor(12));
        expect(demandFactor(8)).toBeGreaterThan(demandFactor(12));
        expect(demandFactor(-1)).toBe(demandFactor(23));
    });

    it('does nothing for a zero step', () => {
        const world = createTransportWorld(NODES);
        const before = JSON.stringify([world.rides, world.boardings, world.chargeSessions]);
        expect(stepTransportServices(world, 0, 12, seeded(1))).toHaveLength(0);
        expect(JSON.stringify([world.rides, world.boardings, world.chargeSessions])).toBe(before);
    });

    it('is deterministic for the same seed', () => {
        const a = createTransportWorld(NODES);
        const b = createTransportWorld(NODES);
        const ra = seeded(77);
        const rb = seeded(77);
        for (let t = 0; t < 1800; t += 1) {
            stepTransportServices(a, 1, 12, ra);
            stepTransportServices(b, 1, 12, rb);
        }
        expect([a.rides, a.boardings, a.chargeSessions]).toEqual([b.rides, b.boardings, b.chargeSessions]);
    });
});
