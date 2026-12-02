import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { shopperById } from '../economy/npcShoppers';
import { resolveSafeStorage } from './safeStorage';

export interface NpcEconomyState {
  balances: Record<string, number>;
  owned: Record<string, string[]>;
  nextShopAt: Record<string, number>;
  nextAllowanceAt: Record<string, number>;
  balanceCents: (id: string) => number;
  setBalanceCents: (id: string, cents: number) => void;
  ownsGarment: (id: string, garmentId: string) => boolean;
  grantGarment: (id: string, garmentId: string) => void;
  setNextShopAt: (id: string, at: number) => void;
  setNextAllowanceAt: (id: string, at: number) => void;
}

export const useNpcEconomyStore = create<NpcEconomyState>()(
  persist(
    (set, get) => ({
      balances: {},
      owned: {},
      nextShopAt: {},
      nextAllowanceAt: {},

      balanceCents: (id) => {
        const v = get().balances[id];
        if (typeof v === 'number') return v;
        return shopperById(id)?.startingCents ?? 0;
      },
      setBalanceCents: (id, cents) =>
        set((s) => ({ balances: { ...s.balances, [id]: Math.max(0, Math.round(cents)) } })),

      ownsGarment: (id, garmentId) => (get().owned[id] ?? []).includes(garmentId),
      grantGarment: (id, garmentId) =>
        set((s) => {
          const list = s.owned[id] ?? [];
          if (list.includes(garmentId)) return s;
          return { owned: { ...s.owned, [id]: [...list, garmentId] } };
        }),

      setNextShopAt: (id, at) => set((s) => ({ nextShopAt: { ...s.nextShopAt, [id]: at } })),
      setNextAllowanceAt: (id, at) => set((s) => ({ nextAllowanceAt: { ...s.nextAllowanceAt, [id]: at } })),
    }),
    {
      name: 'open-city-npc-economy',
      storage: createJSONStorage(() => resolveSafeStorage('__open-city-npc-economy-probe')),
      partialize: (s) => ({
        balances: s.balances,
        owned: s.owned,
        nextShopAt: s.nextShopAt,
        nextAllowanceAt: s.nextAllowanceAt,
      }),
    },
  ),
);
