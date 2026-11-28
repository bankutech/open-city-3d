import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { formatCents, GROCERY_START_CASH_CENTS } from '../economy/groceryCatalog';
import { SHOP_NAMES, SHOP_STOCK, type ShopTypeId } from '../economy/shopStock';
import {
  addToBasket,
  checkout,
  setBasketQuantity,
  type Basket,
  type Inventory,
  type Receipt,
} from '../economy/groceryCart';

export interface GroceryState {
  cashCents: number;
  activeShop: ShopTypeId;
  activeShopName: string;
  basket: Basket;
  inventory: Inventory;
  receipts: Receipt[];
  panelOpen: boolean;
  nearShop: string | null;
  infoFor: string | null;
  lastError: string | null;
  setPanelOpen: (open: boolean) => void;
  /** Open a shop by type and display name. Leaving a shop with items in the basket empties it. */
  openShop: (shop: ShopTypeId, name?: string) => void;
  setNearShop: (id: string | null) => void;
  setInfoFor: (id: string | null) => void;
  addItem: (productId: string) => void;
  setItemQuantity: (productId: string, quantity: number) => void;
  checkoutBasket: () => Receipt | null;
  clearError: () => void;
}

const MAX_STORED_RECEIPTS = 20;

function resolveGroceryStorage(): Storage {
  try {
    const probe = '__open-city-grocery-probe';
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

export const useGroceryStore = create<GroceryState>()(
  persist(
    (set, get) => ({
      cashCents: GROCERY_START_CASH_CENTS,
      activeShop: 'grocery',
      activeShopName: SHOP_NAMES.grocery,
      basket: {},
      inventory: {},
      receipts: [],
      panelOpen: false,
      nearShop: null,
      infoFor: null,
      lastError: null,
      setPanelOpen: (panelOpen) => set({ panelOpen }),
      openShop: (shop, name) =>
        set((s) => {
          const leftWithItems = s.activeShop !== shop && Object.keys(s.basket).length > 0;
          return {
            activeShop: shop,
            activeShopName: name ?? SHOP_NAMES[shop],
            panelOpen: true,
            infoFor: null,
            basket: leftWithItems ? {} : s.basket,
            lastError: leftWithItems
              ? `Your basket from ${SHOP_NAMES[s.activeShop]} was emptied when you left.`
              : null,
          };
        }),
      setNearShop: (nearShop) => set({ nearShop }),
      setInfoFor: (infoFor) => set({ infoFor }),
      addItem: (productId) =>
        set((s) => {
          if (!SHOP_STOCK[s.activeShop].includes(productId)) {
            return { lastError: 'This shop does not sell that item.' };
          }
          return { basket: addToBasket(s.basket, productId), lastError: null };
        }),
      setItemQuantity: (productId, quantity) =>
        set((s) => {
          if (!SHOP_STOCK[s.activeShop].includes(productId)) return { lastError: null };
          return { basket: setBasketQuantity(s.basket, productId, quantity), lastError: null };
        }),
      checkoutBasket: () => {
        const s = get();
        const id = `R${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        const result = checkout(s.basket, s.cashCents, s.inventory, Date.now(), id);
        if (!result.ok) {
          set({
            lastError:
              result.reason === 'empty-basket'
                ? 'Your basket is empty.'
                : `Not enough cash. You are short ${formatCents(result.shortfallCents ?? 0)}.`,
          });
          return null;
        }
        set({
          cashCents: result.cashCents,
          inventory: result.inventory,
          basket: {},
          receipts: [result.receipt, ...s.receipts].slice(0, MAX_STORED_RECEIPTS),
          lastError: null,
        });
        return result.receipt;
      },
      clearError: () => set({ lastError: null }),
    }),
    {
      name: 'open-city-grocery',
      version: 1,
      storage: createJSONStorage(() => resolveGroceryStorage()),
      partialize: (s) => ({
        cashCents: s.cashCents,
        inventory: s.inventory,
        receipts: s.receipts,
      }),
    },
  ),
);
