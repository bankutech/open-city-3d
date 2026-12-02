import { useState } from 'react';
import { SLOT_LABELS, WARDROBE_CATALOG, getGarment, type GarmentSlot } from '../economy/wardrobe';
import { useGameStore } from '../store/useGameStore';
import { useWardrobeStore } from '../store/useWardrobeStore';
import { useBusinessStore } from '../store/useBusinessStore';
import { ModalDialog } from './shared/ModalDialog';

const SLOTS: GarmentSlot[] = ['top', 'bottom', 'shoes'];

export function WardrobePanel() {
  const panelOpen = useWardrobeStore((s) => s.panelOpen);
  const storeName = useWardrobeStore((s) => s.storeName);
  const owned = useWardrobeStore((s) => s.owned);
  const equipped = useWardrobeStore((s) => s.equipped);
  const message = useWardrobeStore((s) => s.message);
  const closeWardrobe = useWardrobeStore((s) => s.closeWardrobe);
  const openDashboard = useBusinessStore((s) => s.openDashboard);
  const buy = useWardrobeStore((s) => s.buy);
  const wear = useWardrobeStore((s) => s.wear);
  const takeOff = useWardrobeStore((s) => s.takeOff);
  const cash = useGameStore((s) => s.playerCash);
  const [slot, setSlot] = useState<GarmentSlot>('top');

  if (!panelOpen) return null;

  const items = WARDROBE_CATALOG.filter((g) => g.slot === slot);

  return (
    <ModalDialog open={panelOpen} onClose={closeWardrobe} label={storeName} backdropClass="bg-black/60" containerClass="w-[min(620px,100%)]">
      <section className="hud-arch pointer-events-auto flex max-h-[88dvh] w-full flex-col border-l-2 border-l-[#f472b6] bg-[#070b14]/95 shadow-2xl max-sm:h-full max-sm:max-h-full">
        <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div>
            <div className="font-mono-hud text-[10px] font-semibold tracking-[0.14em] text-[#f472b6] uppercase">Clothing</div>
            <h2 className="font-display text-xl font-bold text-white">{storeName}</h2>
          </div>
          <div className="text-right">
            <div className="font-mono-hud text-[10px] text-slate-400 uppercase">Cash</div>
            <div className="font-display tabular-nums text-lg font-bold text-white">${Math.floor(cash).toLocaleString()}</div>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-[150px_1fr] gap-0 overflow-hidden">
          <aside className="flex flex-col gap-2 border-r border-white/10 p-3">
            <div className="font-mono-hud text-[10px] font-semibold tracking-[0.12em] text-slate-400 uppercase">Wearing</div>
            {SLOTS.map((s) => {
              const g = getGarment(equipped[s]);
              return (
                <div key={s} className="border border-white/10 p-2">
                  <div className="font-mono-hud text-[10px] text-slate-400 uppercase">{SLOT_LABELS[s]}</div>
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-3 w-3 border border-white/30" style={{ background: g?.color }}/>
                    <span className="truncate text-xs font-semibold text-white">{g?.name}</span>
                  </div>
                  {!g?.starter && (
                    <button type="button" onClick={() => takeOff(s)} className="font-mono-hud mt-1 text-[10px] text-[#f87171] underline">
                      Take off
                    </button>
                  )}
                </div>
              );
            })}
          </aside>

          <div className="flex min-h-0 flex-col">
            <nav className="flex gap-1 border-b border-white/10 p-2" aria-label="Clothing categories">
              {SLOTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSlot(s)}
                  aria-pressed={slot === s}
                  className={`font-mono-hud px-3 py-1.5 text-[11px] font-bold tracking-[0.08em] uppercase ${slot === s ? 'bg-[#f472b6]/20 text-[#f472b6]' : 'text-slate-400 hover:text-white'}`}
                >
                  {SLOT_LABELS[s]}
                </button>
              ))}
            </nav>

            {message && (
              <div role="status" className="border-b border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200">{message}</div>
            )}

            <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
              {items.map((g) => {
                const isOwned = owned.includes(g.id);
                const isWorn = equipped[g.slot] === g.id;
                return (
                  <li key={g.id} className="flex items-center gap-3 border border-white/10 p-2">
                    <span className="h-8 w-8 shrink-0 border border-white/30" style={{ background: g.color }} aria-hidden="true"/>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-white">{g.name}</div>
                      <div className="font-mono-hud text-[10px] text-slate-400">
                        {g.starter ? 'Starter' : isOwned ? 'Owned' : `$${g.price}`}
                        {isWorn ? ' · Wearing' : ''}
                      </div>
                    </div>
                    {isOwned ? (
                      <button
                        type="button"
                        disabled={isWorn}
                        onClick={() => wear(g.id)}
                        className="font-mono-hud border border-[#34d399]/60 px-3 py-1.5 text-[11px] font-bold text-[#34d399] disabled:opacity-40"
                      >
                        {isWorn ? 'Wearing' : 'Wear'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => buy(g.id)}
                        className="font-mono-hud border border-[#f472b6]/60 px-3 py-1.5 text-[11px] font-bold text-[#f472b6]"
                      >
                        Buy ${g.price}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <footer className="flex justify-end border-t border-white/10 px-4 py-2">
          <button type="button" onClick={() => openDashboard(`clothing:${storeName}`, storeName)} className="font-mono-hud mr-auto min-h-[44px] px-3 py-1.5 text-xs font-bold text-emerald-300 uppercase underline">
            Business books
          </button>
          <button type="button" onClick={closeWardrobe} className="font-mono-hud min-h-[44px] px-4 py-1.5 text-xs font-bold text-slate-300 uppercase hover:text-white">
            Leave store
          </button>
        </footer>
      </section>
    </ModalDialog>
  );
}
