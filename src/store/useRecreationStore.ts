import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  EMPTY_PROGRESS,
  applyActivity,
  findActivity,
  type ActiveSession,
  type RecreationProgress,
  type RecreationStat,
} from '../economy/recreation';
import { useGameStore } from './useGameStore';

export interface RecreationState extends RecreationProgress {
  active: ActiveSession | null;
  lastError: string | null;
  lastResult: string | null;
  /** Start a timed activity at a place. Charges pocket cash up front. */
  startActivity: (placeId: string, activityId: string, now?: number) => boolean;
  /** Complete the active session if its time has run out. Call on a timer. */
  tick: (now?: number) => void;
  clearMessages: () => void;
  /** Add progress from a non-timed source, such as a ticketed admission. */
  addProgress: (stat: RecreationStat, gain: number) => void;
}

/** localStorage when available, otherwise an in-memory store (private browsing, tests). */
function resolveRecreationStorage(): Storage {
  try {
    const probe = '__open-city-recreation-probe';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    const mem = new Map<string, string>();
    return {
      get length() { return mem.size; },
      clear: () => mem.clear(),
      getItem: (k: string) => mem.get(k) ?? null,
      key: (i: number) => Array.from(mem.keys())[i] ?? null,
      removeItem: (k: string) => { mem.delete(k); },
      setItem: (k: string, v: string) => { mem.set(k, v); },
    };
  }
}

export const useRecreationStore = create<RecreationState>()(
  persist(
    (set, get) => ({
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
          useGameStore.setState({ playerCash: game.playerCash - activity.costDollars });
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
        if (!active || now < active.endsAt) return;
        const activity = findActivity(active.activityId);
        if (!activity) {
          set({ active: null });
          return;
        }
        const next = applyActivity(
          { fitness: get().fitness, wellbeing: get().wellbeing, skill: get().skill, sessions: get().sessions },
          activity,
        );
        set({ ...next, active: null, lastResult: `${activity.label} done · +${activity.gain} ${activity.stat}` });
      },
      clearMessages: () => set({ lastError: null, lastResult: null }),
      addProgress: (stat, gain) => set((s) => ({ [stat]: s[stat] + gain, lastResult: `+${gain} ${stat}` })),
    }),
    {
      name: 'open-city-recreation',
      version: 1,
      storage: createJSONStorage(() => resolveRecreationStorage()),
      partialize: (s) => ({ fitness: s.fitness, wellbeing: s.wellbeing, skill: s.skill, sessions: s.sessions, active: s.active }),
    },
  ),
);
