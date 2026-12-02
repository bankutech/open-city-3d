import { describe, expect, it } from 'vitest';
import { SKYWATCH_CLIMB_Z, SKYWATCH_CORE_COLLISION_RADIUS, SKYWATCH_DECK_Y, SKYWATCH_GATE_Z, SKYWATCH_LADDER_Z, SKYWATCH_TOWER_POS, } from '../vehicles/liveMotion';
import { TOWER_BASE_Y, TOWER_CLIMB_UP, TOWER_CLIMB_UP_SPRINT, TOWER_RUNG_FIRST_Y, TOWER_RUNG_STEP, TOWER_TOP_Y, createLadderLimbPose, ladderPhase, nearestRungIndex, rungY, stepTowerClimb, writeLadderLimbPose, } from '../vehicles/towerClimb';
const DT = 1 / 60;
function expectInRange(v: number, lo: number, hi: number) {
    expect(v).toBeGreaterThanOrEqual(lo);
    expect(v).toBeLessThanOrEqual(hi);
}
function runUntil(y0: number, input: number, sprint: boolean, done: (y: number) => boolean, maxSeconds = 600) {
    let y = y0;
    let t = 0;
    while (t < maxSeconds) {
        const step = stepTowerClimb(y, input, sprint, DT);
        y = step.y;
        t += DT;
        if (done(y) || step.reachedTop || step.reachedBase)
            return { y, t, last: step };
    }
    throw new Error('climb did not terminate');
}
describe('Skywatch Tower ladder geometry', () => {
    it('keeps the climb plane within arm reach of the rung plane', () => {
        const offset = Math.abs(SKYWATCH_CLIMB_Z - SKYWATCH_LADDER_Z);
        expect(offset).toBeGreaterThan(0);
        expect(offset).toBeLessThanOrEqual(0.6);
    });
    it('puts the climb plane on the open side of the ladder, away from the spire', () => {
        expect(SKYWATCH_CLIMB_Z).toBeLessThan(SKYWATCH_LADDER_Z);
        expect(Math.abs(SKYWATCH_CLIMB_Z - SKYWATCH_TOWER_POS[2])).toBeGreaterThan(SKYWATCH_CORE_COLLISION_RADIUS);
    });
    it('keeps the deck gate between the climb plane and the deck centre', () => {
        expect(SKYWATCH_GATE_Z).toBeGreaterThan(SKYWATCH_CLIMB_Z);
        expect(SKYWATCH_GATE_Z).toBeLessThan(SKYWATCH_TOWER_POS[2]);
        expect(SKYWATCH_DECK_Y).toBe(140);
    });
});
describe('stepTowerClimb', () => {
    it('uses the same top and base limits as the rest of the tower code', () => {
        expect(TOWER_TOP_Y).toBe(SKYWATCH_DECK_Y);
        expect(TOWER_BASE_Y).toBeCloseTo(SKYWATCH_TOWER_POS[1] + 0.08);
    });
    it('climbs at the walking rate and sprints faster', () => {
        const walk = stepTowerClimb(50, 1, false, DT);
        const sprint = stepTowerClimb(50, 1, true, DT);
        expect(walk.velocity).toBeCloseTo(TOWER_CLIMB_UP);
        expect(sprint.velocity).toBeCloseTo(TOWER_CLIMB_UP_SPRINT);
        expect(sprint.y).toBeGreaterThan(walk.y);
    });
    it('never climbs above the deck and reports reachedTop', () => {
        const { y, last } = runUntil(TOWER_TOP_Y - 1, 1, true, () => false);
        expect(y).toBe(TOWER_TOP_Y);
        expect(last.reachedTop).toBe(true);
    });
    it('never descends below the base and reports reachedBase', () => {
        const { y, last } = runUntil(5, -1, false, () => false);
        expect(y).toBe(TOWER_BASE_Y);
        expect(last.reachedBase).toBe(true);
    });
    it('takes roughly a minute to walk the full ladder', () => {
        const { t, last } = runUntil(TOWER_BASE_Y + 0.01, 1, false, () => false);
        expect(last.reachedTop).toBe(true);
        expect(t).toBeGreaterThan(50);
        expect(t).toBeLessThan(70);
    });
    it('settles onto the nearest rung when released, without overshooting it', () => {
        let y = rungY(20) + 0.12;
        for (let i = 0; i < 600; i++)
            y = stepTowerClimb(y, 0, false, DT).y;
        expect(y).toBeCloseTo(rungY(20), 3);
    });
    it('is stable at a rung with no input and does not drift', () => {
        const start = rungY(40);
        const step = stepTowerClimb(start, 0, false, DT);
        expect(step.moving).toBe(false);
        expect(step.velocity).toBe(0);
        expect(step.y).toBeCloseTo(start, 6);
    });
});
describe('rung and phase helpers', () => {
    it('maps altitude to the nearest rung index and back', () => {
        expect(nearestRungIndex(TOWER_RUNG_FIRST_Y)).toBe(0);
        expect(nearestRungIndex(TOWER_RUNG_FIRST_Y + 3 * TOWER_RUNG_STEP + 0.1)).toBe(3);
        expect(rungY(3)).toBeCloseTo(TOWER_RUNG_FIRST_Y + 3 * TOWER_RUNG_STEP);
    });
    it('completes one limb cycle per rung', () => {
        const a = ladderPhase(TOWER_RUNG_FIRST_Y + 2 * TOWER_RUNG_STEP);
        const b = ladderPhase(TOWER_RUNG_FIRST_Y + 3 * TOWER_RUNG_STEP);
        expect(b - a).toBeCloseTo(2 * Math.PI, 6);
    });
});
describe('writeLadderLimbPose', () => {
    it('alternates hands and feet so they are never in lockstep', () => {
        const pose = createLadderLimbPose();
        writeLadderLimbPose(pose, Math.PI / 2, true);
        const left = pose.leftArm;
        const right = pose.rightArm;
        writeLadderLimbPose(pose, (3 * Math.PI) / 2, true);
        expect(pose.leftArm).toBeCloseTo(right, 6);
        expect(pose.rightArm).toBeCloseTo(left, 6);
        expect(pose.leftThigh).not.toBeCloseTo(pose.rightThigh, 3);
    });
    it('keeps joint angles within believable ladder ranges', () => {
        const pose = createLadderLimbPose();
        for (let p = 0; p < Math.PI * 4; p += 0.1) {
            writeLadderLimbPose(pose, p, true);
            for (const v of [pose.leftArm, pose.rightArm])
                expectInRange(v, -2.4, -1.2);
            for (const v of [pose.leftForearm, pose.rightForearm])
                expectInRange(v, -1.0, -0.2);
            for (const v of [pose.leftShin, pose.rightShin])
                expectInRange(v, 0.3, 1.0);
        }
    });
    it('hangs with a small motion when the climber is still', () => {
        const moving = createLadderLimbPose();
        const still = createLadderLimbPose();
        writeLadderLimbPose(moving, Math.PI / 2, true);
        writeLadderLimbPose(still, Math.PI / 2, false);
        expect(Math.abs(still.leftThigh - -0.5)).toBeLessThan(Math.abs(moving.leftThigh - -0.5));
    });
});
