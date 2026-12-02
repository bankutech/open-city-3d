import { beforeEach, describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { getPlaceActions } from '../config/placeActions';
import { EMPTY_PROGRESS, RECREATION_SUBTYPES, activitiesForSubType, applyActivity, findActivity, sessionProgress, sessionRemainingSec, } from '../economy/recreation';
import { useGameStore } from '../store/useGameStore';
import { useRecreationStore } from '../store/useRecreationStore';
describe('recreation activities', () => {
    it('every recreation subtype has at least one activity and non-recreation subtypes have none', () => {
        for (const sub of RECREATION_SUBTYPES)
            expect(activitiesForSubType(sub).length).toBeGreaterThan(0);
        expect(activitiesForSubType('hospital')).toEqual([]);
    });
    it('activity ids are unique and values are sensible', () => {
        const all = [...RECREATION_SUBTYPES].flatMap((s) => activitiesForSubType(s));
        expect(new Set(all.map((a) => a.id)).size).toBe(all.length);
        for (const a of all) {
            expect(a.durationSec).toBeGreaterThan(0);
            expect(a.costDollars).toBeGreaterThanOrEqual(0);
            expect(a.gain).toBeGreaterThan(0);
        }
    });
    it('applyActivity raises only the matching stat and counts the session', () => {
        const weights = findActivity('weights')!;
        const next = applyActivity(EMPTY_PROGRESS, weights);
        expect(next.fitness).toBe(2);
        expect(next.wellbeing).toBe(0);
        expect(next.sessions).toBe(1);
    });
    it('session timing reports remaining seconds and progress', () => {
        const session = { placeId: 'p', activityId: 'weights', startedAt: 0, endsAt: 60000 };
        expect(sessionRemainingSec(session, 15000)).toBe(45);
        expect(sessionProgress(session, 30000)).toBeCloseTo(0.5);
        expect(sessionRemainingSec(session, 90000)).toBe(0);
    });
    it('the places that offer recreation are exactly the recreation subtypes', () => {
        for (const p of ALL_CITY_PLACES) {
            expect(getPlaceActions(p).includes('recreation')).toBe(RECREATION_SUBTYPES.has(p.subType));
        }
    });
});
describe('timed recreation store', () => {
    beforeEach(() => {
        useGameStore.setState({ playerCash: 100 });
        useRecreationStore.setState({ ...EMPTY_PROGRESS, active: null, lastError: null, lastResult: null });
    });
    it('charges pocket cash and starts a timed session', () => {
        const ok = useRecreationStore.getState().startActivity('gym-1', 'weights', 1000);
        expect(ok).toBe(true);
        expect(useGameStore.getState().playerCash).toBe(88);
        const active = useRecreationStore.getState().active!;
        expect(active.endsAt - active.startedAt).toBe(60000);
    });
    it('does not complete before the timer runs out', () => {
        useRecreationStore.getState().startActivity('gym-1', 'weights', 1000);
        useRecreationStore.getState().tick(30000);
        expect(useRecreationStore.getState().active).not.toBeNull();
        expect(useRecreationStore.getState().fitness).toBe(0);
    });
    it('completes on time and records the gain', () => {
        useRecreationStore.getState().startActivity('gym-1', 'weights', 1000);
        useRecreationStore.getState().tick(61000);
        const s = useRecreationStore.getState();
        expect(s.active).toBeNull();
        expect(s.fitness).toBe(2);
        expect(s.sessions).toBe(1);
        expect(s.lastResult).toMatch(/Weights session done/);
    });
    it('refuses a second activity while one is running', () => {
        useRecreationStore.getState().startActivity('gym-1', 'weights', 0);
        const ok = useRecreationStore.getState().startActivity('park-1', 'bench-rest', 0);
        expect(ok).toBe(false);
        expect(useRecreationStore.getState().lastError).toMatch(/Finish your current/);
    });
    it('refuses an activity the player cannot pay for, and takes nothing', () => {
        useGameStore.setState({ playerCash: 5 });
        const ok = useRecreationStore.getState().startActivity('gym-1', 'weights', 0);
        expect(ok).toBe(false);
        expect(useGameStore.getState().playerCash).toBe(5);
        expect(useRecreationStore.getState().active).toBeNull();
    });
    it('free activities cost nothing', () => {
        useRecreationStore.getState().startActivity('park-1', 'trail-walk', 0);
        expect(useGameStore.getState().playerCash).toBe(100);
    });
});
