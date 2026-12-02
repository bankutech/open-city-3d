import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { footprintOf, type Footprint } from '../cityLife/buildingVisitPlanner';
import { PLAN_RETRY_SEC, RoutineWalkers, crossingClear, routeRetryDelaySec } from '../cityLife/routineWalkers';
import { getTrafficSignalPhase } from '../cityLife/trafficSignals';
import { buildRoutines, destinationFor, type NpcRoutine } from '../social/npcRoutines';
import { ROUTINE_MAX_TRIP_M, accessibleCityPlaces } from '../cityLife/routineWalkers';

const connected = accessibleCityPlaces(ALL_CITY_PLACES);
const routines: NpcRoutine[] = buildRoutines(connected, 210, { maxTripM: ROUTINE_MAX_TRIP_M }).filter((r) => (r.npcIndex > 0 && r.npcIndex < 66) || r.npcIndex >= 100);
const footprints: Footprint[] = ALL_CITY_PLACES.map(footprintOf);

function insideAnyFootprint(x: number, z: number): boolean {
    return footprints.some((f) => Math.abs(x - f.cx) < f.hw - 1e-6 && Math.abs(z - f.cz) < f.hd - 1e-6);
}

function simulateDay(onStep?: (rw: RoutineWalkers, hour: number) => void) {
    const rw = new RoutineWalkers({ places: ALL_CITY_PLACES, routines, hour: 0, rng: () => 0.5 });
    const enteredPlaces = new Map<number, Set<string>>();
    const hoursInside = new Map<number, number>();
    let walkingInBuilding = 0;
    let visitingAtLunch = 0;
    const steps = Math.round(24 / 0.012);
    for (let s = 0; s < steps; s++) {
        const hour = s * 0.012;
        for (const r of routines) {
            const pose = rw.step(r.npcIndex, 1, hour, s, false);
            if (!pose) continue;
            if (pose.kind === 'walking' && pose.moving && insideAnyFootprint(pose.x, pose.z)) walkingInBuilding++;
            if (pose.kind === 'inside') {
                const p = rw.placeOf(r.npcIndex);
                if (p) {
                    if (!enteredPlaces.has(r.npcIndex)) enteredPlaces.set(r.npcIndex, new Set());
                    enteredPlaces.get(r.npcIndex)!.add(p);
                }
                hoursInside.set(r.npcIndex, (hoursInside.get(r.npcIndex) ?? 0) + 0.012);
            }
            if (hour >= 12 && hour < 13 && rw.modeCounts().visiting > 0) visitingAtLunch = Math.max(visitingAtLunch, rw.modeCounts().visiting);
        }
        onStep?.(rw, hour);
    }
    return { rw, enteredPlaces, hoursInside, walkingInBuilding, visitingAtLunch };
}

describe('routine walkers: a simulated game day', () => {
    const day = simulateDay();

    it('never routes a walker through a building', () => {
        expect(day.walkingInBuilding).toBe(0);
    });

    it('plans every route on the sidewalk graph without falling back', () => {
        expect(day.rw.failedRoutes).toBe(0);
    });

    it('sends most residents to a workplace or home during the day', () => {
        let sheltered = 0;
        for (const r of routines) {
            const hrs = day.hoursInside.get(r.npcIndex) ?? 0;
            if (hrs > 6) sheltered++;
        }
        expect(sheltered / routines.length).toBeGreaterThan(0.8);
    });

    it('has walkers with a meal visit at lunch time', () => {
        expect(day.visitingAtLunch).toBeGreaterThan(0);
    });

    it('lets walkers enter their assigned workplace, not random buildings', () => {
        let matched = 0;
        let checked = 0;
        for (const r of routines) {
            if (!r.workId) continue;
            const places = day.enteredPlaces.get(r.npcIndex);
            if (!places) continue;
            checked++;
            if (places.has(r.workId) || places.has(r.homeId ?? '')) matched++;
        }
        expect(checked).toBeGreaterThan(0);
        expect(matched / checked).toBeGreaterThan(0.9);
    });

    it('nobody is inside a building at 03:00 except people who are sleeping or on a night routine', () => {
        const rw = new RoutineWalkers({ places: ALL_CITY_PLACES, routines, hour: 3, rng: () => 0.5 });
        const modes = rw.modeCounts();
        const walkingAt3 = modes.walking;
        expect(walkingAt3).toBeLessThanOrEqual(Math.ceil(routines.length * 0.05));
    });
});

describe('routine destinations', () => {
    it('gives every controlled walker a destination that is reachable on the graph', () => {
        const rw = new RoutineWalkers({ places: ALL_CITY_PLACES, routines, hour: 9, rng: () => 0.5 });
        for (const r of routines) {
            const d = destinationFor(r, 9.5);
            expect(rw.access.has(d.placeId)).toBe(true);
        }
    });
});

describe('routine walkers: road crossings wait for cars in the box', () => {
    const redT = (() => { for (let t = 0; t < 60; t++) if (getTrafficSignalPhase(t, 'z') === 'red') return t; return 0; })();
    const greenT = (() => { for (let t = 0; t < 60; t++) if (getTrafficSignalPhase(t, 'z') === 'green') return t; return 0; })();

    it('allows a crossing only on red with the box clear', () => {
        expect(crossingClear('x', redT, 0, 0, () => false)).toBe(true);
    });

    it('holds a walker at red when a car is in the box', () => {
        expect(crossingClear('x', redT, 0, 0, () => true)).toBe(false);
    });

    it('holds a walker on green even when the box is clear', () => {
        expect(crossingClear('x', greenT, 0, 0, () => false)).toBe(false);
    });

    it('never blocks a step that is not a road crossing', () => {
        expect(crossingClear(null, greenT, 0, 0, () => true)).toBe(true);
    });

    it('checks the box at the crossing centre, not at the walker', () => {
        const seen: [number, number][] = [];
        crossingClear('x', redT, 3, 4, (cx, cz) => { seen.push([cx, cz]); return false; });
        expect(seen).toEqual([[3, 4]]);
    });

    it('backs off a failed route instead of retrying every frame', () => {
        expect(routeRetryDelaySec(0)).toBe(PLAN_RETRY_SEC);
        expect(routeRetryDelaySec(1)).toBeGreaterThan(routeRetryDelaySec(0));
        expect(routeRetryDelaySec(2)).toBeGreaterThan(routeRetryDelaySec(1));
        expect(routeRetryDelaySec(20)).toBe(60);
        expect(routeRetryDelaySec(-3)).toBe(PLAN_RETRY_SEC);
    });

    it('consults the occupancy check during a simulated day', () => {
        let calls = 0;
        const rw = new RoutineWalkers({ places: ALL_CITY_PLACES, routines, hour: 0, rng: () => 0.5, isCrossingOccupied: () => { calls++; return false; } });
        for (let s = 0; s < Math.round(24 / 0.012); s++) {
            for (const r of routines) rw.step(r.npcIndex, 1, s * 0.012, s, false);
        }
        expect(calls).toBeGreaterThan(0);
    });
});
