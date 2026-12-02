import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { EMPTY_PROGRESS, applyActivity, findActivity, type ActiveSession, type RecreationProgress, type RecreationStat, } from '../economy/recreation';
import { useGameStore } from './useGameStore';
import { charge, toCents } from '../economy/wallet';
import { resolveSafeStorage } from './safeStorage';
export interface RecreationState extends RecreationProgress {
    active: ActiveSession | null;
    lastError: string | null;
    lastResult: string | null;
    startActivity: (placeId: string, activityId: string, now?: number) => boolean;
    tick: (now?: number) => void;
    clearMessages: () => void;
    addProgress: (stat: RecreationStat, gain: number) => void;
}
export const useRecreationStore = create<RecreationState>()(persist((set, get) => ({
    ...EMPTY_PROGRESS,
    active: null,
    lastError: null,
    lastResult: null,
    startActivity: (placeId, activityId, now = Date.now()) => {
        const activity = findActivity(activityId);
        if (!activity) {
            set({ lastError: 'That activity is not available.' });
            return false;
        }
        if (get().active) {
            set({ lastError: 'Finish your current activity first.' });
            return false;
        }
        const game = useGameStore.getState();
        if (game.playerCash < activity.costDollars) {
            set({ lastError: `Not enough cash. ${activity.label} costs $${activity.costDollars}.` });
            return false;
        }
        if (activity.costDollars > 0) {
            const paid = charge({
                businessId: `recreation:${placeId}`,
                businessName: activity.label,
                description: activity.label,
                amountCents: toCents(activity.costDollars),
                idempotencyKey: `rec:${placeId}:${activityId}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`,
            });
            if (!paid) {
                set({ lastError: 'Payment was declined.' });
                return false;
            }
        }
        set({
            active: {
                placeId,
                activityId,
                startedAt: now,
                endsAt: now + activity.durationSec * 1000,
            },
            lastError: null,
            lastResult: null,
        });
        return true;
    },
    tick: (now = Date.now()) => {
        const { active } = get();
        if (!active || now < active.endsAt)
            return;
        const activity = findActivity(active.activityId);
        if (!activity) {
            set({ active: null });
            return;
        }
        const next = applyActivity({ fitness: get().fitness, wellbeing: get().wellbeing, skill: get().skill, sessions: get().sessions }, activity);
        set({ ...next, active: null, lastResult: `${activity.label} done · +${activity.gain} ${activity.stat}` });
    },
    clearMessages: () => set({ lastError: null, lastResult: null }),
    addProgress: (stat, gain) => set((s) => ({ [stat]: s[stat] + gain, lastResult: `+${gain} ${stat}` })),
}), {
    name: 'open-city-recreation',
    version: 1,
    storage: createJSONStorage(() => resolveSafeStorage('__open-city-recreation-probe')),
    partialize: (s) => ({ fitness: s.fitness, wellbeing: s.wellbeing, skill: s.skill, sessions: s.sessions, active: s.active }),
}));
