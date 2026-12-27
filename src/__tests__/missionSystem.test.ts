import { afterEach, describe, expect, it } from 'vitest';
import {
    CITY_CONTRACTS,
    distanceToCheckpoint,
    getPlayerRankTitle,
    useMissionStore,
} from '../store/useMissionStore';

describe('FreeCity AAA contract and progression system', () => {
    afterEach(() => {
        useMissionStore.getState().resetMissions();
    });

    it('starts a contract, advances through checkpoints, and awards cash/XP on completion', () => {
        const started = useMissionStore.getState().startContract('downtown-express');
        expect(started.id).toBe('downtown-express');
        expect(useMissionStore.getState().checkpointIndex).toBe(0);

        for (let i = 0; i < started.checkpoints.length - 1; i++) {
            const res = useMissionStore.getState().advanceCheckpoint();
            expect(res?.completed).toBe(false);
            expect(useMissionStore.getState().checkpointIndex).toBe(i + 1);
        }

        const finalRes = useMissionStore.getState().advanceCheckpoint();
        expect(finalRes?.completed).toBe(true);
        expect(finalRes?.rewardCash).toBe(started.rewardCash);
        expect(finalRes?.rewardXp).toBe(started.rewardXp);
        expect(useMissionStore.getState().activeContractId).toBeNull();
        expect(useMissionStore.getState().completedCount).toBe(1);
        expect(useMissionStore.getState().xp).toBe(started.rewardXp);
    });

    it('expires contract cleanly when timer reaches zero and computes accurate distances', () => {
        const c = useMissionStore.getState().startContract('harbor-supply');
        expect(useMissionStore.getState().tickTimer(10)).toBe('active');
        expect(useMissionStore.getState().tickTimer(c.timeLimitSec)).toBe('expired');
        expect(useMissionStore.getState().activeContractId).toBeNull();

        expect(distanceToCheckpoint(0, 0, { label: 'test', x: 3, z: 4, radius: 5 })).toBeCloseTo(5, 5);
        expect(getPlayerRankTitle(0).level).toBe(1);
        expect(getPlayerRankTitle(450).level).toBe(2);
        expect(CITY_CONTRACTS.length).toBeGreaterThanOrEqual(5);
    });
});
