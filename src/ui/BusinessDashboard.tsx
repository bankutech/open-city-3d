import { formatCents } from '../economy/groceryCatalog';
import { daySummary, dayKeyOf, recentSalesFor } from '../economy/businessLedger';
import { useBusinessStore } from '../store/useBusinessStore';
import { useCommerceStore } from '../store/useCommerceStore';
import { businessById, openingLabel } from '../economy/businesses';
import { ModalDialog } from './shared/ModalDialog';

function Operations({ businessId }: { businessId: string }) {
  const def = businessById(businessId);
  const balance = useCommerceStore((s) => s.balances[businessId] ?? def?.startingCents ?? 0);
  const openOrders = useCommerceStore((s) => s.orders.filter((o) => o.status === 'placed' && o.businessId === businessId).length);
  if (!def) {
    return <p className="mt-1 text-xs text-slate-400">No manager is assigned to this business. Figures below come from recorded sales only.</p>;
  }
  return (
    <div className="mt-1 space-y-0.5 text-xs text-slate-400">
      <div>{def.managerRole}: <span className="text-slate-200">{def.managerName}</span> · Hours {openingLabel(businessId)}</div>
      <div>Till balance <span className="text-slate-200">{formatCents(balance)}</span> · Stock orders in transit <span className="text-slate-200">{openOrders}</span></div>
    </div>
  );
}

export function BusinessDashboard() {
  const target = useBusinessStore((s) => s.dashboardFor);
  const totals = useBusinessStore((s) => s.totals);
  const recent = useBusinessStore((s) => s.recent);
  const closeDashboard = useBusinessStore((s) => s.closeDashboard);
  const setHistoryOpen = useBusinessStore((s) => s.setHistoryOpen);

  if (!target) return null;

  const ledger = { totals, recent };
  const today = daySummary(ledger, target.businessId, dayKeyOf(Date.now()));
  const life = totals[target.businessId];
  const history = recentSalesFor(ledger, target.businessId);

  return (
    <ModalDialog open={Boolean(target)} onClose={closeDashboard} label={`${target.businessName} books`} containerClass="w-[min(560px,100%)]">
      <section className="hud-arch pointer-events-auto flex max-h-[88dvh] w-full flex-col border-l-2 border-l-emerald-400 bg-[#070b14]/95 shadow-2xl max-sm:h-full max-sm:max-h-full">
        <header className="border-b border-white/10 px-4 py-3">
          <div className="font-mono-hud text-[10px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">Business books</div>
          <h2 className="font-display text-xl font-bold text-white">{target.businessName}</h2>
          <Operations businessId={target.businessId}/>
        </header>

        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
          <Stat label="Today revenue" value={formatCents(today.revenueCents)}/>
          <Stat label="Today sales" value={String(today.sales)}/>
          <Stat label="Avg ticket" value={formatCents(today.averageTicketCents)}/>
          <Stat label="Items sold today" value={String(today.items)}/>
          <Stat label="Lifetime revenue" value={formatCents(life?.revenueCents ?? 0)}/>
          <Stat label="Lifetime sales" value={String(life?.sales ?? 0)}/>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto border-t border-white/10 px-4 py-3">
          <div className="font-mono-hud mb-2 text-[10px] font-semibold tracking-[0.12em] text-slate-400 uppercase">Recent sales</div>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500">No sales recorded yet.</p>
          ) : (
            <ul className="space-y-1">
              {history.map((e) => (
                <li key={e.id} className="flex items-center justify-between border-b border-white/5 py-1 text-xs">
                  <span className="text-slate-300">
                    {new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {e.payerId === 'player' ? 'You' : 'Customer'} · {e.itemCount} item{e.itemCount === 1 ? '' : 's'}
                  </span>
                  <span className="font-mono-hud tabular-nums font-bold text-emerald-300">{formatCents(e.amountCents)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className="flex justify-end border-t border-white/10 px-4 py-2">
          <button type="button" onClick={() => setHistoryOpen(true)} className="font-mono-hud mr-auto min-h-[44px] px-3 py-1.5 text-xs font-bold text-emerald-300 uppercase underline">
            All transactions
          </button>
          <button type="button" onClick={closeDashboard} className="font-mono-hud min-h-[44px] px-3 py-1.5 text-xs font-bold text-slate-300 uppercase hover:text-white">
            Close books
          </button>
        </footer>
      </section>
    </ModalDialog>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-white/10 p-2">
      <div className="font-mono-hud text-[10px] text-slate-400 uppercase">{label}</div>
      <div className="font-display tabular-nums text-lg font-bold text-white">{value}</div>
    </div>
  );
}
