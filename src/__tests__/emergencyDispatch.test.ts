import { describe, expect, it } from 'vitest';
import {
    createDispatchWorld,
    incidentRatePerHour,
    MAX_OPEN_INCIDENTS,
    stepDispatch,
    unitsOnDuty,
    type DispatchStation,
    type DispatchWorld,
} from '../cityLife/emergencyDispatch';

const STATIONS: DispatchStation[] = [
    { id: 'ems', name: 'Rapid Response Ambulance Station', kind: 'ambulance', x: 0, z: 0 },
    { id: 'fire', name: 'Fire Station 4', kind: 'fire', x: 200, z: 0 },
];

function seeded(seed: number): () => number {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

const point = (): readonly [number, number] => [60, 40];

function run(world: DispatchWorld, seconds: number, hour = 12, dt = 0.5): number {
    const rng = seeded(99);
    let events = 0;
    for (let t = 0; t < seconds; t += dt) events += stepDispatch(world, dt, hour, rng, point).length;
    return events;
}

describe('emergency dispatch', () => {
    it('parks two units per station, idle at home', () => {
        const world = createDispatchWorld(STATIONS);
        expect(world.units).toHaveLength(4);
        expect(world.units.every((u) => u.phase === 'idle')).toBe(true);
        expect(world.units.filter((u) => u.kind === 'ambulance')).toHaveLength(2);
        expect(world.units.filter((u) => u.kind === 'fire')).toHaveLength(2);
        expect(unitsOnDuty(world)).toBe(0);
    });

    it('generates incidents over a simulated hour', () => {
        const world = createDispatchWorld(STATIONS);
        const rng = seeded(7);
        let spawned = 0;
        for (let t = 0; t < 3600; t += 0.5) {
            for (const e of stepDispatch(world, 0.5, 12, rng, point)) if (e.type === 'spawn') spawned++;
        }
        expect(spawned).toBeGreaterThanOrEqual(1);
        expect(spawned).toBeLessThanOrEqual(Math.ceil(incidentRatePerHour(12)) + 1);
        expect(world.spawned).toBe(spawned);
    });

    it('never leaves more than the open-incident cap', () => {
        const world = createDispatchWorld(STATIONS, 0);
        const rng = seeded(11);
        let maxOpen = 0;
        for (let t = 0; t < 7200; t += 0.5) {
            stepDispatch(world, 0.5, 12, rng, point);
            maxOpen = Math.max(maxOpen, world.incidents.length);
        }
        expect(maxOpen).toBeGreaterThan(0);
        expect(maxOpen).toBeLessThanOrEqual(MAX_OPEN_INCIDENTS);
    });

    it('sends the nearest matching unit and resolves the incident on scene', () => {
        const world = createDispatchWorld(STATIONS);
        const rng = seeded(3);
        let dispatched: DispatchWorld['incidents'][number] | undefined;
        for (let t = 0; t < 60 && !dispatched; t += 0.5) {
            stepDispatch(world, 0.5, 12, rng, point);
            dispatched = world.incidents[0];
        }
        expect(dispatched).toBeDefined();
        const assignedId = world.incidents[0].assignedUnit;
        expect(assignedId).toBeGreaterThanOrEqual(0);
        const unit = world.units.find((u) => u.id === assignedId)!;
        expect(unit.kind).toBe(world.incidents[0].kind);
        expect(unit.phase).toBe('responding');

        const rng2 = seeded(5);
        let resolved = 0;
        for (let t = 0; t < 400; t += 0.5) {
            for (const e of stepDispatch(world, 0.5, 12, rng2, point)) if (e.type === 'resolve') resolved++;
        }
        expect(resolved).toBeGreaterThanOrEqual(1);
        expect(world.units.some((u) => u.phase === 'idle' || u.phase === 'returning')).toBe(true);
    });

    it('does not assign one unit to two incidents', () => {
        const world = createDispatchWorld(STATIONS);
        const rng = seeded(21);
        for (let t = 0; t < 1200; t += 0.5) {
            stepDispatch(world, 0.5, 12, rng, point);
            const inUse = new Set<number>();
            for (const incident of world.incidents) {
                if (incident.assignedUnit < 0) continue;
                expect(inUse.has(incident.assignedUnit)).toBe(false);
                inUse.add(incident.assignedUnit);
            }
        }
    });

    it('expires an unreachable incident and releases its unit', () => {
        const world = createDispatchWorld(STATIONS, 0);
        const rng = seeded(31);
        let expired = 0;
        for (let t = 0; t < 3600; t += 1) {
            for (const e of stepDispatch(world, 1, 12, rng, point)) if (e.type === 'expire') expired++;
        }
        expect(expired).toBeGreaterThanOrEqual(1);
        expect(world.expired).toBe(expired);
    });

    it('is deterministic for the same seed and step size', () => {
        const a = createDispatchWorld(STATIONS);
        const b = createDispatchWorld(STATIONS);
        run(a, 600);
        run(b, 600);
        expect(a.spawned).toBe(b.spawned);
        expect(a.units.map((u) => [u.phase, Math.round(u.x), Math.round(u.z)])).toEqual(
            b.units.map((u) => [u.phase, Math.round(u.x), Math.round(u.z)]),
        );
    });

    it('produces no events for a zero or negative step', () => {
        const world = createDispatchWorld(STATIONS);
        expect(stepDispatch(world, 0, 12, seeded(1), point)).toHaveLength(0);
        expect(stepDispatch(world, -1, 12, seeded(1), point)).toHaveLength(0);
        expect(world.spawned).toBe(0);
    });
});
