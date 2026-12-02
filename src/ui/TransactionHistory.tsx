import { useState } from 'react';
import { formatCents } from '../economy/groceryCatalog';
import { useBusinessStore } from '../store/useBusinessStore';
import type { WalletTxn } from '../economy/wallet';
import { ModalDialog } from './shared/ModalDialog';

type Direction = 'all' | 'income' | 'expense';
type Account = 'you' | 'everyone';

export const CATEGORIES = {
  shop: 'Groceries',
  clothing: 'Clothing',
  bank: 'Bank & ATM',
  crime: 'Crime',
  police: 'Police',
  'freecity-pd': 'Police',
  'city-services': 'Services',
  recreation: 'Recreation',
  income: 'Income',
  migration: 'Migration',
} as const;

export function categoryOf(businessId: string): string {
  const head = businessId.split(':')[0];
  return (CATEGORIES as Record<string, string>)[head] ?? 'Other';
}

export function isIncome(t: WalletTxn): boolean {
  return t.kind === 'credit';
}

export function filterTransactions(
  txns: readonly WalletTxn[],
  opts: { direction: Direction; account: Account; category: string | 'all' },
): WalletTxn[] {
  return txns.filter((t) => {
    if (opts.account === 'you' && t.payerId !== 'player' && t.payerId !== 'player-bank') return false;
    if (opts.direction === 'income' && !isIncome(t)) return false;
    if (opts.direction === 'expense' && isIncome(t)) return false;
    if (opts.category !== 'all' && categoryOf(t.businessId) !== opts.category) return false;
    return true;
  });
}

export function playerTotals(txns: readonly WalletTxn[]): { income: number; expense: number } {
  let income = 0;
  let expense = 0;
  for (const t of txns) {
    if (t.status !== 'ok' || (t.payerId !== 'player' && t.payerId !== 'player-bank')) continue;
    if (isIncome(t)) income += t.amountCents;
    else expense += t.amountCents;
  }
  return { income, expense };
}

const CATEGORY_OPTIONS = ['all', ...Array.from(new Set(Object.values(CATEGORIES)))];

export function TransactionHistory() {
  const open = useBusinessStore((s) => s.historyOpen);
  const txns = useBusinessStore((s) => s.transactions);
  const setOpen = useBusinessStore((s) => s.setHistoryOpen);
  const [direction, setDirection] = useState<Direction>('all');
  const [account, setAccount] = useState<Account>('you');
  const [category, setCategory] = useState<string>('all');

  if (!open) return null;

  const rows = filterTransactions(txns, { direction, account, category });
  const totals = playerTotals(txns);

  return (
    <ModalDialog open={open} onClose={() => setOpen(false)} label="Transaction history" backdropClass="bg-black/60" containerClass="w-[min(640px,100%)]">
      <section className="hud-arch pointer-events-auto flex max-h-[88dvh] w-full flex-col border-l-2 border-l-emerald-400 bg-[#070b14]/95 shadow-2xl max-sm:h-full max-sm:max-h-full">
        <header className="border-b border-white/10 px-4 py-3">
          <div className="font-mono-hud text-[10px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">Financial record</div>
          <h2 className="font-display text-xl font-bold text-white">Transaction history</h2>
          <div className="mt-2 flex gap-4 text-xs">
            <span className="text-slate-400">Income <b className="text-emerald-300">{formatCents(totals.income)}</b></span>
            <span className="text-slate-400">Spending <b className="text-[#f87171]">{formatCents(totals.expense)}</b></span>
          </div>
        </header>

        <div className="flex flex-wrap gap-2 border-b border-white/10 px-4 py-2 text-[11px]">
          {(['all', 'income', 'expense'] as Direction[]).map((d) => (
            <button key={d} type="button" aria-pressed={direction === d} onClick={() => setDirection(d)}
              className={`font-mono-hud px-2 py-1 uppercase ${direction === d ? 'bg-emerald-400/20 text-emerald-300' : 'text-slate-400'}`}>{d}</button>
          ))}
          <span className="mx-1 text-white/20">|</span>
          {(['you', 'everyone'] as Account[]).map((a) => (
            <button key={a} type="button" aria-pressed={account === a} onClick={() => setAccount(a)}
              className={`font-mono-hud px-2 py-1 uppercase ${account === a ? 'bg-emerald-400/20 text-emerald-300' : 'text-slate-400'}`}>{a === 'you' ? 'Your wallet' : 'All accounts'}</button>
          ))}
          <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}
            className="font-mono-hud ml-auto bg-[#070b14] px-2 py-1 text-[11px] text-slate-200">
            {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c === 'all' ? 'All categories' : c}</option>)}
          </select>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {txns.length === 0 ? 'No transactions yet. Purchases, ATM use and payments appear here.' : 'No transactions match these filters.'}
            </p>
          ) : (
            <ul className="divide-y divide-white/5">
              {rows.map((t) => (
                <li key={t.id} className="flex items-start justify-between gap-3 py-2 text-xs">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-200">{t.description}</div>
                    <div className="font-mono-hud text-[10px] text-slate-500">
                      {new Date(t.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · {t.businessName} · {categoryOf(t.businessId)}
                      {t.payerId !== 'player' && t.payerId !== 'player-bank' ? ` · ${t.payerId}` : ''}
                    </div>
                    {t.status === 'rejected' && (
                      <div className="font-mono-hud text-[10px] text-[#f87171]">Rejected: {t.reason}</div>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <div className={`font-mono-hud font-bold tabular-nums ${t.status === 'rejected' ? 'text-slate-500 line-through' : isIncome(t) ? 'text-emerald-300' : 'text-[#f87171]'}`}>
                      {isIncome(t) ? '+' : '−'}{formatCents(t.amountCents)}
                    </div>
                    <div className="font-mono-hud text-[10px] text-slate-500 tabular-nums">
                      {formatCents(t.balanceBeforeCents)} → {formatCents(t.balanceAfterCents)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className="flex justify-end border-t border-white/10 px-4 py-2">
          <button type="button" onClick={() => setOpen(false)} className="font-mono-hud min-h-[44px] px-4 py-1.5 text-xs font-bold text-slate-300 uppercase hover:text-white">
            Close
          </button>
        </footer>
      </section>
    </ModalDialog>
  );
}
