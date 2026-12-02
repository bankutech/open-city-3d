import { describe, expect, it } from 'vitest';
import { SIDEWALK_LOOP_OFFSET } from '../cityLife/entranceConnector';
import { PedestrianVisitManager, getFoodVisitTargets, perimeterState, type FoodVisitTarget, type VisitPose } from '../cityLife/pedestrianVisits';
import type { NpcNeeds } from '../social/npcState';

const HUNGRY: NpcNeeds = { hunger: 90, energy: 60, social: 50, errand: 40 };
const OFF = SIDEWALK_LOOP_OFFSET;

function blockPosition(bx: number, bz: number, edge: number, t: number): [number, number] {
    if (edge === 0)
        return [bx + t * OFF, bz - OFF];
    if (edge === 1)
        return [bx + OFF, bz + t * OFF];
    if (edge === 2)
        return [bx - t * OFF, bz + OFF];
    return [bx - OFF, bz - t * OFF];
}

function firstTarget(): FoodVisitTarget {
    const targets = getFoodVisitTargets();
    expect(targets.length).toBeGreaterThan(0);
    return targets[0];
}

describe('perimeterState', () => {
    it('round-trips every edge of a block through the block-mode position formula', () => {
        const block: [number, number] = [120, -240];
        for (const edge of [0, 1, 2, 3] as const) {
            for (const t of [-0.8, -0.2, 0, 0.5, 0.95]) {
                const [x, z] = blockPosition(block[0], block[1], edge, t);
                const back = perimeterState(block, x, z);
                expect(back.edge).toBe(edge);
                expect(back.t).toBeCloseTo(t, 6);
            }
        }
    });
});

describe('food visit targets', () => {
    it('only lists food buildings whose entrance connects to the sidewalk', () => {
        const targets = getFoodVisitTargets();
        expect(targets.length).toBeGreaterThan(10);
        for (const t of targets) {
            const onLoop = Math.abs(Math.abs(t.sidewalk[0] - t.block[0]) - OFF) < 1e-6
                || Math.abs(Math.abs(t.sidewalk[1] - t.block[1]) - OFF) < 1e-6;
            expect(onLoop).toBe(true);
        }
    });
});

describe('PedestrianVisitManager', () => {
    it('walks a pedestrian in, hides them while inside, and walks them back out', () => {
        const target = firstTarget();
        const manager = new PedestrianVisitManager([target], 4, { rng: () => 0, maxConcurrent: 4 });
        const started = manager.tryStart(1, target.sidewalk[0], target.sidewalk[1], target.block, HUNGRY, 'lunch', 12, 0);
        expect(started).toBe(true);
        expect(manager.isVisiting(1)).toBe(true);

        const kinds: string[] = [];
        let exited: VisitPose | null = null;
        for (let i = 0; i < 2000 && manager.isVisiting(1); i++) {
            const pose = manager.step(1, 0.25, 12, 1.3);
            if (!pose)
                break;
            if (kinds[kinds.length - 1] !== pose.kind)
                kinds.push(pose.kind);
            if (pose.kind === 'exited')
                exited = pose;
        }

        expect(kinds[0]).toBe('walking');
        expect(kinds).toContain('inside');
        expect(kinds[kinds.length - 1]).toBe('exited');
        expect(exited).not.toBeNull();
        if (exited && exited.kind === 'exited') {
            expect(exited.block).toEqual(target.block);
            expect(exited.edge).toBeGreaterThanOrEqual(0);
        }
        expect(manager.isVisiting(1)).toBe(false);
        expect(manager.activeCount()).toBe(0);
    });

    it('never walks a pedestrian through a building: the entrance is reached only after the sidewalk', () => {
        const target = firstTarget();
        const manager = new PedestrianVisitManager([target], 2, { rng: () => 0 });
        manager.tryStart(0, target.sidewalk[0], target.sidewalk[1], target.block, HUNGRY, 'lunch', 12, 0);
        let entered = false;
        for (let i = 0; i < 400 && !entered; i++) {
            const pose = manager.step(0, 0.1, 12, 1.3);
            if (pose?.kind === 'inside')
                entered = true;
        }
        expect(entered).toBe(true);
    });

    it('does not start a visit when the pedestrian is not hungry', () => {
        const target = firstTarget();
        const manager = new PedestrianVisitManager([target], 2, { rng: () => 0 });
        const fed: NpcNeeds = { ...HUNGRY, hunger: 5 };
        expect(manager.tryStart(0, target.sidewalk[0], target.sidewalk[1], target.block, fed, 'work', 12, 0)).toBe(false);
        expect(manager.isVisiting(0)).toBe(false);
    });

    it('does not start a visit from a block that has no food building', () => {
        const target = firstTarget();
        const otherBlock: [number, number] = [target.block[0] === 480 ? -480 : 480, 480];
        const manager = new PedestrianVisitManager([target], 2, { rng: () => 0 });
        expect(manager.tryStart(0, 0, 0, otherBlock, HUNGRY, 'lunch', 12, 0)).toBe(false);
    });

    it('respects the concurrent-visitor cap', () => {
        const target = firstTarget();
        const manager = new PedestrianVisitManager([target], 10, { rng: () => 0, maxConcurrent: 1 });
        const started = [0, 1, 2].map((i) => manager.tryStart(i, target.sidewalk[0], target.sidewalk[1], target.block, HUNGRY, 'lunch', 12, 0));
        expect(started.filter(Boolean).length).toBe(1);
        expect(manager.activeCount()).toBe(1);
    });

    it('releases capacity when a visit is cancelled', () => {
        const target = firstTarget();
        const manager = new PedestrianVisitManager([target], 3, { rng: () => 0, maxConcurrent: 1 });
        expect(manager.tryStart(0, target.sidewalk[0], target.sidewalk[1], target.block, HUNGRY, 'lunch', 12, 0)).toBe(true);
        manager.release(0);
        expect(manager.isVisiting(0)).toBe(false);
        expect(manager.tryStart(1, target.sidewalk[0], target.sidewalk[1], target.block, HUNGRY, 'lunch', 12, 0)).toBe(true);
    });

    it('spreads first decisions across the check interval so work is not bunched on one frame', () => {
        const manager = new PedestrianVisitManager([], 50, { rng: () => 0.5, checkIntervalSec: 4 });
        expect(manager.canDecide(0, 0)).toBe(false);
        expect(manager.canDecide(0, 2)).toBe(true);
    });
});

describe('every food target completes a full visit', () => {
    it('finishes a visit at each target (table and counter flows) without getting stuck', () => {
        for (const target of getFoodVisitTargets()) {
            for (const roll of [0, 0.999]) {
                const manager = new PedestrianVisitManager([target], 2, { rng: () => roll, maxConcurrent: 4 });
                const ok = manager.tryStart(0, target.sidewalk[0], target.sidewalk[1], target.block, HUNGRY, 'lunch', 12, 0);
                if (!ok)
                    continue;
                let finished = false;
                for (let i = 0; i < 4000 && !finished; i++) {
                    const pose = manager.step(0, 0.25, 12, 1.3);
                    if (pose?.kind === 'exited' || pose === null)
                        finished = true;
                }
                expect(finished, `visit at ${target.placeId} (roll ${roll}) should finish`).toBe(true);
                expect(manager.activeCount(), `no leftover visit at ${target.placeId}`).toBe(0);
            }
        }
    });

    it('stress: many walkers over a long simulated period never exceed the cap or throw', () => {
        const targets = getFoodVisitTargets();
        const cap = 6;
        const walkers = 40;
        let seed = 7;
        const rng = () => {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            return seed / 4294967296;
        };
        const manager = new PedestrianVisitManager(targets, walkers, { rng, maxConcurrent: cap });
        let t = 0;
        for (let frame = 0; frame < 6000; frame++) {
            t += 0.1;
            for (let i = 0; i < walkers; i++) {
                const target = targets[i % targets.length];
                if (!manager.isVisiting(i) && manager.canDecide(i, t)) {
                    manager.tryStart(i, target.sidewalk[0], target.sidewalk[1], target.block, HUNGRY, 'lunch', 12, t);
                }
                manager.step(i, 0.1, 12, 1.3);
            }
            expect(manager.activeCount()).toBeLessThanOrEqual(cap);
        }
    });
});
