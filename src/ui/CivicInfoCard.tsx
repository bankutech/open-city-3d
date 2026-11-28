import { useEffect } from 'react';
import { getCivicKindInfo, getCivicLot } from '../config/civicLots';
import { useGroceryStore } from '../store/useGroceryStore';

/** Door info card for every civic building except the grocery (which has its own panel). Esc or Close dismisses it. */
export function CivicInfoCard() {
  const infoFor = useGroceryStore((s) => s.infoFor);
  const setInfoFor = useGroceryStore((s) => s.setInfoFor);

  useEffect(() => {
    if (!infoFor) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') setInfoFor(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [infoFor, setInfoFor]);

  if (!infoFor) return null;
  const lot = getCivicLot(infoFor);
  if (!lot) return null;
  const info = getCivicKindInfo(lot.kind);

  return (
    <div
      role="dialog"
      aria-label={lot.name}
      className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded border border-white/15 bg-[#0b1018]/95 p-5 text-[#eef2f8] shadow-2xl backdrop-blur"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-amber-300/80">{info.label}</p>
          <h2 className="text-lg font-semibold">{lot.name}</h2>
        </div>
        <button type="button" onClick={() => setInfoFor(null)} className="rounded border border-white/15 px-2 py-1 text-sm hover:bg-white/10">
          Close
        </button>
      </div>
      <p className="mt-3 text-sm text-white/80">Open: {info.hours}</p>
      <h3 className="mt-3 text-xs uppercase tracking-widest text-amber-300/80">Services</h3>
      <ul className="mt-1 list-disc pl-5 text-sm text-white/80">
        {info.services.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-white/50">Esc to close</p>
    </div>
  );
}
