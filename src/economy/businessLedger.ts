
export interface SaleEntry {
  id: string;
  businessId: string;
  payerId: string;
  businessName: string;
  amountCents: number;
  itemCount: number;
  at: number;
  dayKey: string;
}

export interface BusinessTotals {
  businessId: string;
  businessName: string;
  revenueCents: number;
  sales: number;
  items: number;
}

export interface LedgerState {
  totals: Record<string, BusinessTotals>;
  recent: SaleEntry[];
}

export const MAX_RECENT_SALES = 200;

export function createLedger(): LedgerState {
  return { totals: {}, recent: [] };
}

export function dayKeyOf(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export interface SaleInput {
  id: string;
  businessId: string;
  payerId?: string;
  businessName: string;
  amountCents: number;
  itemCount: number;
  at: number;
}

export function recordSale(ledger: LedgerState, input: SaleInput): LedgerState {
  if (!Number.isFinite(input.amountCents) || input.amountCents <= 0) return ledger;
  const items = Math.max(0, Math.floor(input.itemCount));
  const prev = ledger.totals[input.businessId];
  const totals: Record<string, BusinessTotals> = {
    ...ledger.totals,
    [input.businessId]: {
      businessId: input.businessId,
      businessName: input.businessName,
      revenueCents: (prev?.revenueCents ?? 0) + Math.round(input.amountCents),
      sales: (prev?.sales ?? 0) + 1,
      items: (prev?.items ?? 0) + items,
    },
  };
  const entry: SaleEntry = {
    id: input.id,
    businessId: input.businessId,
    payerId: input.payerId ?? 'player',
    businessName: input.businessName,
    amountCents: Math.round(input.amountCents),
    itemCount: items,
    at: input.at,
    dayKey: dayKeyOf(input.at),
  };
  return { totals, recent: [entry, ...ledger.recent].slice(0, MAX_RECENT_SALES) };
}

export interface DaySummary {
  revenueCents: number;
  sales: number;
  items: number;
  averageTicketCents: number;
}

export function daySummary(ledger: LedgerState, businessId: string, dayKey: string): DaySummary {
  let revenueCents = 0;
  let sales = 0;
  let items = 0;
  for (const e of ledger.recent) {
    if (e.businessId !== businessId || e.dayKey !== dayKey) continue;
    revenueCents += e.amountCents;
    sales += 1;
    items += e.itemCount;
  }
  return {
    revenueCents,
    sales,
    items,
    averageTicketCents: sales > 0 ? Math.round(revenueCents / sales) : 0,
  };
}

export function recentSalesFor(ledger: LedgerState, businessId: string, limit = 8): SaleEntry[] {
  return ledger.recent.filter((e) => e.businessId === businessId).slice(0, limit);
}
