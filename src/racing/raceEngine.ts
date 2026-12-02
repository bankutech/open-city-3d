export type RacePhase = 'grid' | 'countdown' | 'running' | 'finished';

export interface RaceCar {
    id: string;
    name: string;
    isPlayer: boolean;
    distance: number;
    lap: number;
    lastCheckpoint: number;
    lapStart: number;
    lapTimes: number[];
    finishTime: number | null;
}

export interface RaceResult {
    position: number;
    id: string;
    name: string;
    totalTime: number | null;
    bestLap: number | null;
    laps: number;
}

export interface RaceState {
    phase: RacePhase;
    time: number;
    lapLength: number;
    totalLaps: number;
    checkpointCount: number;
    cars: RaceCar[];
    lightsLit: number;
    finishOrder: string[];
}

export const LIGHT_COUNT = 5;
export const LIGHT_STEP_S = 0.8;

export function createRace(
    entrants: { id: string; name: string; isPlayer: boolean }[],
    lapLength: number,
    totalLaps: number,
    checkpointCount = 8,
): RaceState {
    return {
        phase: 'grid',
        time: 0,
        lapLength,
        totalLaps,
        checkpointCount,
        cars: entrants.map((e, i) => ({
            id: e.id,
            name: e.name,
            isPlayer: e.isPlayer,
            distance: -i * 8,
            lap: 0,
            lastCheckpoint: 0,
            lapStart: 0,
            lapTimes: [],
            finishTime: null,
        })),
        lightsLit: 0,
        finishOrder: [],
    };
}

export function startCountdown(state: RaceState): RaceState {
    if (state.phase !== 'grid') return state;
    return { ...state, phase: 'countdown', time: 0, lightsLit: 0 };
}

export function lightsGoAt(holdAfterAllLitS: number): number {
    return LIGHT_COUNT * LIGHT_STEP_S + holdAfterAllLitS;
}

export function tickCountdown(state: RaceState, dt: number, holdAfterAllLitS: number): RaceState {
    if (state.phase !== 'countdown') return state;
    const t = state.time + dt;
    const lit = Math.min(LIGHT_COUNT, Math.floor(t / LIGHT_STEP_S));
    if (t >= lightsGoAt(holdAfterAllLitS)) {
        return { ...state, phase: 'running', time: 0, lightsLit: 0 };
    }
    return { ...state, time: t, lightsLit: lit };
}

export function checkpointOf(distanceInLap: number, lapLength: number, checkpointCount: number): number {
    const frac = ((distanceInLap % lapLength) + lapLength) % lapLength / lapLength;
    return Math.floor(frac * checkpointCount);
}

export function advanceCar(state: RaceState, carId: string, newDistance: number): RaceState {
    if (state.phase !== 'running') return state;
    return {
        ...state,
        cars: state.cars.map((c) => {
            if (c.id !== carId || c.finishTime !== null) return c;
            const prevDist = c.distance;
            const movedFwd = newDistance >= prevDist;
            let next = { ...c, distance: newDistance };
            if (!movedFwd) return next;
            const startLine = state.lapLength;
            const crossed = Math.floor(newDistance / startLine) > Math.floor(prevDist / startLine);
            if (crossed) {
                const lapNumber = Math.floor(newDistance / startLine);
                if (lapNumber > 0) {
                    const lapTime = state.time - c.lapStart;
                    next = { ...next, lap: lapNumber, lapStart: state.time, lapTimes: [...c.lapTimes, lapTime] };
                    if (lapNumber >= state.totalLaps) {
                        next = { ...next, finishTime: state.time };
                    }
                }
            }
            return next;
        }),
    };
}

export function tickRace(state: RaceState, dt: number): RaceState {
    if (state.phase !== 'running') return state;
    const time = state.time + dt;
    const cars = state.cars.map((c) => c);
    const finishOrder = [...state.finishOrder];
    for (const c of cars) {
        if (c.finishTime !== null && !finishOrder.includes(c.id)) finishOrder.push(c.id);
    }
    const allDone = cars.every((c) => c.finishTime !== null);
    return { ...state, time, cars, finishOrder, phase: allDone ? 'finished' : 'running' };
}

export function currentPositions(state: RaceState): RaceCar[] {
    return [...state.cars].sort((a, b) => {
        if (a.finishTime !== null && b.finishTime !== null) return a.finishTime - b.finishTime;
        if (a.finishTime !== null) return -1;
        if (b.finishTime !== null) return 1;
        return b.distance - a.distance;
    });
}

export function results(state: RaceState): RaceResult[] {
    return currentPositions(state).map((c, i) => ({
        position: i + 1,
        id: c.id,
        name: c.name,
        totalTime: c.finishTime,
        bestLap: c.lapTimes.length ? Math.min(...c.lapTimes) : null,
        laps: c.lap,
    }));
}
