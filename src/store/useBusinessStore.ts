import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createLedger, recordSale, type LedgerState } from '../economy/businessLedger';
import type { WalletTxn } from '../economy/wallet';
import { resolveSafeStorage } from './safeStorage';

export const MAX_STORED_TRANSACTIONS = 300;
export const MAX_APPLIED_KEYS = 1000;

export interface BusinessState extends LedgerState {
  dashboardFor: { businessId: string; businessName: string } | null;
  transactions: WalletTxn[];
  appliedKeys: string[];
  logTransaction: (txn: WalletTxn) => void;
  historyOpen: boolean;
  setHistoryOpen: (open: boolean) => void;
  recordSale: (sale: { businessId: string; businessName: string; amountCents: number; itemCount: number; payerId?: string }) => void;
  openDashboard: (businessId: string, businessName: string) => void;
  closeDashboard: () => void;
}

let saleSeq = 0;

export const useBusinessStore = create<BusinessState>()(
  persist(
    (set, get) => ({
      ...createLedger(),
      dashboardFor: null,
      transactions: [],
      appliedKeys: [],
      historyOpen: false,
      setHistoryOpen: (open) => set({ historyOpen: open }),

      logTransaction: (txn) => {
        const keys = txn.status === 'ok'
          ? [...get().appliedKeys, txn.idempotencyKey].slice(-MAX_APPLIED_KEYS)
          : get().appliedKeys;
        set({
          transactions: [txn, ...get().transactions].slice(0, MAX_STORED_TRANSACTIONS),
          appliedKeys: keys,
        });
      },

      recordSale: (sale) => {
        saleSeq += 1;
        const next = recordSale(get(), {
          id: `S${Date.now().toString(36)}${saleSeq.toString(36)}`,
          businessId: sale.businessId,
          businessName: sale.businessName,
          payerId: sale.payerId,
          amountCents: sale.amountCents,
          itemCount: sale.itemCount,
          at: Date.now(),
        });
        set({ totals: next.totals, recent: next.recent });
      },

      openDashboard: (businessId, businessName) => set({ dashboardFor: { businessId, businessName } }),
      closeDashboard: () => set({ dashboardFor: null }),
    }),
    {
      name: 'open-city-business-ledger',
      storage: createJSONStorage(() => resolveSafeStorage('__open-city-business-probe')),
      partialize: (s) => ({
        totals: s.totals,
        recent: s.recent,
        transactions: s.transactions,
        appliedKeys: s.appliedKeys,
      }),
    },
  ),
);
