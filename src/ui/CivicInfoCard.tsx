import { useEffect } from 'react';
import { getCivicKindInfo, getCivicLot } from '../config/civicLots';
import { getCityPlaceById } from '../config/cityPlaces';
import { canEnterPlaceInterior, getPlaceActions, type PlaceActionId } from '../config/placeActions';
import { useGameStore } from '../store/useGameStore';
import { useGroceryStore } from '../store/useGroceryStore';

function primaryActionLabel(actions: PlaceActionId[]): string | null {
  if (actions.includes('bank-services')) return 'Use ATM & Bank Services';
  if (actions.includes('open-shop')) return 'Open Menu & Shop';
  if (actions.includes('services')) return 'Use Station / Venue Services';
  if (actions.includes('recreation')) return 'Start Park Activity';
  return null;
}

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
  const place = getCityPlaceById(lot.id);
  const actions = place ? getPlaceActions(place) : [];
  const actionBtnLabel = primaryActionLabel(actions);

  const openFullPlacePanel = () => {
    setInfoFor(null);
    useGameStore.getState().setSelectedPlaceId(lot.id);
  };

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
      <div className="mt-4 flex flex-col gap-2">
        {place && canEnterPlaceInterior(place) && (
          <button
            type="button"
            onClick={() => {
              setInfoFor(null);
              useGameStore.getState().enterBuilding(place.id);
            }}
            className="w-full rounded border border-cyan-400/50 bg-cyan-400/15 px-3 py-2 text-xs font-bold uppercase tracking-wider text-cyan-200 hover:bg-cyan-400/25"
          >
            Enter {lot.name}
          </button>
        )}
        {actionBtnLabel && (
          <button
            type="button"
            onClick={openFullPlacePanel}
            className="w-full rounded bg-amber-400 px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-amber-300"
          >
            {actionBtnLabel}
          </button>
        )}
        <button
          type="button"
          onClick={openFullPlacePanel}
          className="w-full rounded border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-200 hover:bg-white/10"
        >
          GPS Route &amp; Map Actions
        </button>
      </div>
      <p className="mt-3 text-xs text-white/50">Esc to close</p>
    </div>
  );
}
