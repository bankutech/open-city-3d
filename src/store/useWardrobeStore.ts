import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  buyGarment,
  equipGarment,
  garmentColor,
  getGarment,
  starterOutfit,
  starterOwned,
  unequipSlot,
  type GarmentSlot,
} from '../economy/wardrobe';
import { useGameStore } from './useGameStore';
import { useBusinessStore } from './useBusinessStore';
import { creditAccount, debitWallet, describeRejection } from '../economy/wallet';
import { isBusinessOpen, openingLabel } from '../economy/businesses';
import { resolveSafeStorage } from './safeStorage';

export interface WardrobeState {
  owned: string[];
  equipped: Record<GarmentSlot, string>;
  panelOpen: boolean;
  storeName: string;
  message: string | null;
  openWardrobe: (storeName?: string) => void;
  closeWardrobe: () => void;
  buy: (id: string) => void;
  wear: (id: string) => void;
  takeOff: (slot: GarmentSlot) => void;
  clearMessage: () => void;
}

export const useWardrobeStore = create<WardrobeState>()(
  persist(
    (set, get) => ({
      owned: starterOwned(),
      equipped: starterOutfit(),
      panelOpen: false,
      storeName: 'Clothing Store',
      message: null,

      openWardrobe: (storeName) =>
        set({ panelOpen: true, storeName: storeName ?? 'Clothing Store', message: null }),
      closeWardrobe: () => set({ panelOpen: false }),

      buy: (id) => {
        const { owned } = get();
        if (!isBusinessOpen(`clothing:${get().storeName}`)) {
          set({ message: `This store is closed right now. Open ${openingLabel(`clothing:${get().storeName}`)}.` });
          return;
        }
        const cash = useGameStore.getState().playerCash;
        const pre = buyGarment(owned, cash, id);
        if (!pre.ok) {
          set({ message: pre.message });
          return;
        }
        const garment = getGarment(id)!;
        const txn = debitWallet({
          businessId: `clothing:${get().storeName}`,
          businessName: get().storeName,
          description: garment.name,
          amountCents: garment.price * 100,
          idempotencyKey: `wardrobe:${id}`,
        });
        if (txn.status !== 'ok') {
          set({ message: describeRejection(txn.reason) });
          return;
        }
        creditAccount({ kind: 'business', id: `clothing:${get().storeName}` }, {
          businessId: `clothing:${get().storeName}`,
          businessName: get().storeName,
          description: `Sale · ${garment.name}`,
          amountCents: garment.price * 100,
          idempotencyKey: `revenue:wardrobe:${id}:${get().owned.length}`,
        });
        useBusinessStore.getState().recordSale({
          businessId: `clothing:${get().storeName}`,
          businessName: get().storeName,
          amountCents: garment.price * 100,
          itemCount: 1,
        });
        set({ owned: pre.owned, message: pre.message });
      },

      wear: (id) => {
        const next = equipGarment(get().owned, get().equipped, id);
        if (!next) {
          set({ message: 'You need to buy this before you can wear it.' });
          return;
        }
        set({ equipped: next, message: null });
      },

      takeOff: (slot) => set({ equipped: unequipSlot(get().equipped, slot), message: null }),

      clearMessage: () => set({ message: null }),
    }),
    {
      name: 'open-city-wardrobe',
      storage: createJSONStorage(() => resolveSafeStorage('__open-city-wardrobe-probe')),
      partialize: (s) => ({ owned: s.owned, equipped: s.equipped }),
    },
  ),
);

export const useTopColor = () => useWardrobeStore((s) => garmentColor(s.equipped.top));
export const useBottomColor = () => useWardrobeStore((s) => garmentColor(s.equipped.bottom));
export const useShoeColor = () => useWardrobeStore((s) => garmentColor(s.equipped.shoes));

export function openWardrobeFor(shop: string, storeName: string): boolean {
  if (shop !== 'clothing') return false;
  useWardrobeStore.getState().openWardrobe(storeName);
  return true;
}
