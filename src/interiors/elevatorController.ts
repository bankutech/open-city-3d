export type ElevatorPhase = 'idle' | 'closing' | 'moving' | 'opening';

export interface ElevatorState {
    floorCount: number;
    floor: number;
    target: number;
    phase: ElevatorPhase;
    elapsed: number;
}

export const DOOR_TIME_S = 1.2;
export const SECONDS_PER_FLOOR = 0.7;
export const MIN_TRAVEL_S = 1.6;

export function createElevator(floorCount: number, startFloor = 1): ElevatorState {
    const count = Math.max(1, Math.floor(floorCount));
    return { floorCount: count, floor: clampFloor(startFloor, count), target: clampFloor(startFloor, count), phase: 'idle', elapsed: 0 };
}

export function clampFloor(floor: number, floorCount: number): number {
    return Math.max(1, Math.min(floorCount, Math.round(floor)));
}

export function isValidFloor(floor: number, floorCount: number): boolean {
    return Number.isInteger(floor) && floor >= 1 && floor <= floorCount;
}

export function travelSeconds(from: number, to: number): number {
    return Math.max(MIN_TRAVEL_S, Math.abs(to - from) * SECONDS_PER_FLOOR);
}

export function requestFloor(state: ElevatorState, floor: number): ElevatorState {
    if (state.phase !== 'idle') return state;
    if (!isValidFloor(floor, state.floorCount)) return state;
    if (floor === state.floor) return state;
    return { ...state, target: floor, phase: 'closing', elapsed: 0 };
}

export function tickElevator(state: ElevatorState, dt: number): ElevatorState {
    if (state.phase === 'idle') return state;
    let elapsed = state.elapsed + dt;
    let s = { ...state, elapsed };
    if (s.phase === 'closing' && elapsed >= DOOR_TIME_S) {
        s = { ...s, phase: 'moving', elapsed: elapsed - DOOR_TIME_S };
        elapsed = s.elapsed;
    }
    if (s.phase === 'moving' && elapsed >= travelSeconds(s.floor, s.target)) {
        s = { ...s, floor: s.target, phase: 'opening', elapsed: elapsed - travelSeconds(state.floor, state.target) };
        elapsed = s.elapsed;
    }
    if (s.phase === 'opening' && elapsed >= DOOR_TIME_S) {
        s = { ...s, phase: 'idle', elapsed: 0 };
    }
    return s;
}

export function doorsOpen(state: ElevatorState): boolean {
    return state.phase === 'idle' || state.phase === 'opening';
}

export function panelButtons(floorCount: number): { floor: number; label: string; isGround: boolean }[] {
    return Array.from({ length: floorCount }, (_, i) => ({
        floor: i + 1,
        label: i === 0 ? 'G' : String(i + 1),
        isGround: i === 0,
    }));
}
