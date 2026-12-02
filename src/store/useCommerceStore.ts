import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { BUSINESSES } from '../economy/businesses';
import { resolveSafeStorage } from './safeStorage';

export interface PurchaseOrder {
  id: string;
  businessId: string;
  supplier: string;
  productId: string;
  quantity: number;
  costCents: number;
  status: 'placed' | 'delivered';
  placedAt: number;
  deliverAt: number;
}

export interface CommerceState {
  balances: Record<string, number>;
  orders: PurchaseOrder[];
  balanceCents: (businessId: string) => number;
  setBalanceCents: (businessId: string, cents: number) => void;
  addOrder: (order: PurchaseOrder) => void;
  markDelivered: (orderId: string) => boolean;
}

export const MAX_STORED_ORDERS = 200;

export const useCommerceStore = create<CommerceState>()(
  persist(
    (set, get) => ({
      balances: {},
      orders: [],

      balanceCents: (businessId) => {
        const v = get().balances[businessId];
        if (typeof v === 'number') return v;
        return BUSINESSES.find((b) => b.id === businessId)?.startingCents ?? 0;
      },
      setBalanceCents: (businessId, cents) =>
        set((s) => ({ balances: { ...s.balances, [businessId]: Math.max(0, Math.round(cents)) } })),

      addOrder: (order) =>
        set((s) => ({ orders: [order, ...s.orders].slice(0, MAX_STORED_ORDERS) })),

      markDelivered: (orderId) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order || order.status !== 'placed') return false;
        set((s) => ({
          orders: s.orders.map((o) => (o.id === orderId ? { ...o, status: 'delivered' } : o)),
        }));
        return true;
      },
    }),
    {
      name: 'open-city-commerce',
      storage: createJSONStorage(() => resolveSafeStorage('__open-city-commerce-probe')),
      partialize: (s) => ({ balances: s.balances, orders: s.orders }),
    },
  ),
);
