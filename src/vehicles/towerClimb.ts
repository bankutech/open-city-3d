import { SKYWATCH_DECK_Y, SKYWATCH_TOWER_POS } from './liveMotion';
export const TOWER_RUNG_FIRST_Y = 0.35;
export const TOWER_RUNG_STEP = 0.45;
export const TOWER_BASE_Y = SKYWATCH_TOWER_POS[1] + 0.08;
export const TOWER_TOP_Y = SKYWATCH_DECK_Y;
export const TOWER_CLIMB_UP = 2.4;
export const TOWER_CLIMB_UP_SPRINT = 4.2;
export const TOWER_CLIMB_DOWN = 3.1;
export const TOWER_CLIMB_DOWN_SPRINT = 5.0;
const RUNG_SETTLE_RATE = 7;
const INPUT_DEADZONE = 0.05;
export interface TowerClimbStep {
    y: number;
    velocity: number;
    moving: boolean;
    reachedTop: boolean;
    reachedBase: boolean;
}
export function nearestRungIndex(y: number): number {
    return Math.max(0, Math.round((y - TOWER_RUNG_FIRST_Y) / TOWER_RUNG_STEP));
}
export function rungY(index: number): number {
    return TOWER_RUNG_FIRST_Y + index * TOWER_RUNG_STEP;
}
export function ladderPhase(y: number): number {
    return (2 * Math.PI * (y - TOWER_RUNG_FIRST_Y)) / TOWER_RUNG_STEP;
}
export function stepTowerClimb(y: number, input: number, sprint: boolean, dt: number): TowerClimbStep {
    const clamped = Math.max(-1, Math.min(1, input));
    let velocity = 0;
    let nextY = y;
    if (Math.abs(clamped) < INPUT_DEADZONE) {
        const target = Math.max(TOWER_RUNG_FIRST_Y, rungY(nearestRungIndex(y)));
        nextY = y + (target - y) * (1 - Math.exp(-RUNG_SETTLE_RATE * dt));
    }
    else {
        const rate = clamped > 0
            ? (sprint ? TOWER_CLIMB_UP_SPRINT : TOWER_CLIMB_UP)
            : (sprint ? TOWER_CLIMB_DOWN_SPRINT : TOWER_CLIMB_DOWN);
        velocity = clamped * rate;
        nextY = y + velocity * dt;
    }
    const reachedTop = nextY >= TOWER_TOP_Y;
    const reachedBase = nextY <= TOWER_BASE_Y;
    nextY = Math.max(TOWER_BASE_Y, Math.min(TOWER_TOP_Y, nextY));
    return {
        y: nextY,
        velocity,
        moving: Math.abs(velocity) > 0.05,
        reachedTop,
        reachedBase,
    };
}
export interface LadderLimbPose {
    torso: number;
    leftArm: number;
    rightArm: number;
    leftForearm: number;
    rightForearm: number;
    leftThigh: number;
    rightThigh: number;
    leftShin: number;
    rightShin: number;
}
export function createLadderLimbPose(): LadderLimbPose {
    return {
        torso: 0,
        leftArm: 0,
        rightArm: 0,
        leftForearm: 0,
        rightForearm: 0,
        leftThigh: 0,
        rightThigh: 0,
        leftShin: 0,
        rightShin: 0,
    };
}
export function writeLadderLimbPose(out: LadderLimbPose, phase: number, moving: boolean): void {
    const amp = moving ? 1 : 0.18;
    const s = Math.sin(phase) * amp;
    const liftL = Math.max(0, Math.sin(phase)) * amp;
    const liftR = Math.max(0, -Math.sin(phase)) * amp;
    out.torso = 0.06;
    out.leftArm = -1.85 + s * 0.3;
    out.rightArm = -1.85 - s * 0.3;
    out.leftForearm = -0.55 - liftL * 0.25;
    out.rightForearm = -0.55 - liftR * 0.25;
    out.leftThigh = -0.5 + s * 0.38;
    out.rightThigh = -0.5 - s * 0.38;
    out.leftShin = 0.3 + liftL * 0.55;
    out.rightShin = 0.3 + liftR * 0.55;
}
export const towerClimbPose = {
    phase: 0,
    moving: false,
    sprint: false,
    lastRung: -1,
};
