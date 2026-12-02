import { useEffect, useState } from 'react';
import { liveStunt, visibleCallout, type StuntCallout } from '../game/stuntLive';
import { COMBO_GRACE_SEC, CHAIN_MAX_MULT } from '../game/stuntScoring';

const POLL_MS = 100;

function calloutText(callout: StuntCallout): { headline: string; detail: string; tone: string } {
  const e = callout.event;
  if (e.kind === 'bank') {
    return { headline: `${e.title} x${e.multiplier}`, detail: `+${e.points.toLocaleString()} BANKED`, tone: 'text-[#34d399]' };
  }
  if (e.kind === 'wreck') {
    return { headline: 'WRECKED', detail: `-${e.lost.toLocaleString()} LOST`, tone: 'text-[#f87171]' };
  }
  return { headline: `${e.title} x${e.hits}`, detail: `+${e.points.toLocaleString()} BANKED`, tone: 'text-[#f59e0b]' };
}

export function StuntMeter() {
  const [snap, setSnap] = useState(() => ({ ...liveStunt.state }));
  const [callout, setCallout] = useState<StuntCallout | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSnap({ ...liveStunt.state });
      const now = performance.now();
      const next = visibleCallout(now);
      setCallout((prev) => (prev?.id === next?.id ? prev : next));
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, []);

  const live = snap.chainSec > 0;
  const graceFrac = live && snap.graceLeft > 0 ? Math.max(0, Math.min(1, snap.graceLeft / COMBO_GRACE_SEC)) : 0;
  const multPct = Math.round((snap.multiplier / CHAIN_MAX_MULT) * 100);

  return (
    <div className="pointer-events-none fixed top-20 left-1/2 z-20 flex w-[min(340px,calc(100vw-24px))] -translate-x-1/2 flex-col items-center gap-2">
      {callout && (
        <div key={callout.id} className="hud-arch animate-[stuntPop_0.35s_ease-out] border-b-2 bg-[#070b14]/90 px-4 py-2 text-center shadow-2xl">
          <div className={`font-display text-xl font-bold tracking-tight ${calloutText(callout).tone}`}>
            {calloutText(callout).headline}
          </div>
          <div className="font-mono-hud text-[11px] font-semibold tracking-[0.14em] text-slate-300">
            {calloutText(callout).detail}
          </div>
        </div>
      )}
      <div className="hud-arch w-full border-l-2 border-l-[#f472b6] bg-[#070b14]/80 px-3 py-2">
        <div className="font-mono-hud flex items-center justify-between text-[10px] font-semibold tracking-[0.14em] uppercase">
          <span className="text-[#f472b6]">Stunt chain</span>
          <span className="text-slate-400">banked {snap.banked.toLocaleString()}</span>
        </div>
        <div className="mt-1 flex items-baseline justify-between">
          <span className="font-display tabular-nums text-2xl font-bold text-white">x{snap.multiplier}</span>
          <span className="font-mono-hud text-[11px] font-semibold text-slate-400">
            {live ? `+${Math.round(snap.unbanked).toLocaleString()} at risk` : 'drift to score'}
          </span>
        </div>
        <div className="mt-1.5 h-1 w-full overflow-hidden bg-white/10">
          <div className="h-full bg-[#f472b6] transition-[width] duration-100" style={{ width: `${live ? multPct : 0}%` }}/>
        </div>
        {live && snap.graceLeft > 0 && (
          <div className="mt-1 h-0.5 w-full overflow-hidden bg-white/5">
            <div className="h-full bg-[#34d399]" style={{ width: `${graceFrac * 100}%` }}/>
          </div>
        )}
      </div>
    </div>
  );
}
