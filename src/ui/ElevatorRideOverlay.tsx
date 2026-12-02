import { useEffect, useRef, useState } from 'react';
import { rideFrameAt, type RideFrame, type RidePhase } from '../interiors/elevatorRide';
import { useGameStore } from '../store/useGameStore';
import { audioEngine } from '../audio/AudioEngine';

const PHASE_TEXT: Record<RidePhase, string> = {
  closing: 'DOORS CLOSING',
  moving: 'IN TRANSIT',
  opening: 'ARRIVED · DOORS OPENING',
  done: 'ARRIVED',
};

export function ElevatorRideOverlay() {
  const ride = useGameStore((s) => s.elevatorRide);
  const [frame, setFrame] = useState<RideFrame | null>(null);
  const lastPhase = useRef<RidePhase | null>(null);

  useEffect(() => {
    if (!ride) {
      setFrame(null);
      lastPhase.current = null;
      return;
    }
    let raf = 0;
    const tick = () => {
      const f = rideFrameAt(performance.now() - ride.startedAt, ride.timeline);
      setFrame(f);
      if (f.phase !== lastPhase.current) {
        if (f.phase === 'closing') audioEngine.playDoorTransition();
        if (f.phase === 'opening') audioEngine.playElevatorChime();
        lastPhase.current = f.phase;
      }
      if (f.phase !== 'done') raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ride]);

  if (!ride || !frame) return null;

  const from = ride.timeline.from;
  const to = ride.timeline.to;
  const arrow = frame.direction === 'up' ? '↑' : frame.direction === 'down' ? '↓' : '•';
  const leftOffset = -(1 - frame.doorsClosed) * 100;
  const rightOffset = (1 - frame.doorsClosed) * 100;
  const overall = Math.min(1, (performance.now() - ride.startedAt) / ride.timeline.openEnd);

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden bg-[#05080e]" role="status" aria-live="polite" aria-label={ride.label}>
      <div className="absolute inset-0 flex">
        <div
          className="h-full w-1/2 will-change-transform"
          style={{
            transform: `translateX(${leftOffset}%)`,
            background: 'linear-gradient(90deg, #3b4656 0%, #8a96a8 45%, #5b6678 100%)',
            boxShadow: 'inset -10px 0 18px rgba(0,0,0,0.45)',
          }}
        />
        <div
          className="h-full w-1/2 will-change-transform"
          style={{
            transform: `translateX(${rightOffset}%)`,
            background: 'linear-gradient(270deg, #3b4656 0%, #8a96a8 45%, #5b6678 100%)',
            boxShadow: 'inset 10px 0 18px rgba(0,0,0,0.45)',
          }}
        />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-3 border border-white/15 bg-black/80 px-8 py-5 shadow-2xl">
        <div className="font-mono-hud text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">{PHASE_TEXT[frame.phase]}</div>
        <div className="flex items-baseline gap-3">
          <span className="font-display tabular-nums text-6xl font-bold text-[#7dd3fc]">{frame.displayFloor}F</span>
          <span className="font-display text-3xl text-[#7dd3fc]">{arrow}</span>
        </div>
        <div className="font-mono-hud text-[11px] tracking-[0.12em] text-slate-300 uppercase">
          {from}F → {to}F
        </div>
        <div className="font-mono-hud max-w-[260px] text-center text-[10px] text-slate-500 uppercase">{ride.label}</div>
        <div className="mt-1 h-0.5 w-64 overflow-hidden bg-white/10" aria-hidden="true">
          <div className="h-full bg-[#7dd3fc]" style={{ width: `${Math.round(overall * 100)}%` }}/>
        </div>
      </div>
    </div>
  );
}
