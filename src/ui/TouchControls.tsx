import { useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';

export function TouchControls() {
  const introPlaying = useGameStore((s) => s.introPlaying);
  const isPaused = useGameStore((s) => s.isPaused);
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const websiteOverlay = useGameStore((s) => s.websiteOverlay);
  const activeExhibit = useGameStore((s) => s.activeExhibit);
  const activeVehicleId = useGameStore((s) => s.activeVehicleId);
  const helicopterActive = useGameStore((s) => s.helicopterActive);
  const towerClimbMode = useGameStore((s) => s.towerClimbMode);
  const activePrompt = useGameStore((s) => s.activePrompt);

  const setTouchMove = useGameStore((s) => s.setTouchMove);
  const setTouchSprint = useGameStore((s) => s.setTouchSprint);
  const setTouchBrake = useGameStore((s) => s.setTouchBrake);
  const setTouchClimb = useGameStore((s) => s.setTouchClimb);
  const isCrouching = useGameStore((s) => s.isCrouching);
  const toggleCrouch = useGameStore((s) => s.toggleCrouch);
  const triggerAction = useGameStore((s) => s.triggerAction);
  const triggerVehicleToggle = useGameStore((s) => s.triggerVehicleToggle);

  const [knob, setKnob] = useState<[number, number]>([0, 0]);
  const padRef = useRef<HTMLDivElement>(null);

  if (introPlaying || isPaused || isMapOpen || websiteOverlay || activeExhibit) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    setKnob([dx, dy]);
    setTouchMove(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    setKnob([0, 0]);
    setTouchMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex items-end justify-between px-4 md:hidden">

      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0) updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="hud-pill pointer-events-auto relative flex h-24 w-24 touch-none items-center justify-center rounded-full"
        aria-label="Touch movement joystick"
      >
        <div
          className="h-9 w-9 rounded-full bg-[#ffc23a]/85 shadow-lg"
          style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }}
        />
      </div>

      <div className="pointer-events-auto flex items-center gap-2">
        {activePrompt && (
          <button
            type="button"
            onClick={() =>
              activePrompt.actionType === 'enter-vehicle' ? triggerVehicleToggle() : triggerAction()
            }
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ffc23a] text-sm font-black text-[#0b1018] shadow-lg"
          >
            {activePrompt.key}
          </button>
        )}
        {activeVehicleId ? (
          <>
            <button
              type="button"
              onPointerDown={() => setTouchBrake(true)}
              onPointerUp={() => setTouchBrake(false)}
              onPointerCancel={() => setTouchBrake(false)}
              className="hud-arch font-mono-hud flex h-11 w-14 items-center justify-center rounded-[2px] text-[10px] font-bold tracking-wider text-white uppercase"
            >
              BRAKE
            </button>
            <button
              type="button"
              onClick={triggerVehicleToggle}
              className="hud-arch font-mono-hud flex h-11 w-12 items-center justify-center rounded-[2px] border-[#ffc23a]/50 text-[10px] font-bold tracking-wider text-[#ffc23a] uppercase"
            >
              EXIT
            </button>
          </>
        ) : helicopterActive || towerClimbMode === 'climbing' ? (
          <>
            <button
              type="button"
              onPointerDown={() => setTouchClimb(-1)}
              onPointerUp={() => setTouchClimb(0)}
              onPointerCancel={() => setTouchClimb(0)}
              className="hud-arch font-mono-hud flex h-11 w-12 items-center justify-center rounded-[2px] text-[10px] font-bold tracking-wider text-white uppercase"
            >
              DOWN
            </button>
            <button
              type="button"
              onPointerDown={() => setTouchClimb(1)}
              onPointerUp={() => setTouchClimb(0)}
              onPointerCancel={() => setTouchClimb(0)}
              className="hud-arch font-mono-hud flex h-11 w-12 items-center justify-center rounded-[2px] border-[#22d3ee]/60 text-[10px] font-bold tracking-wider text-cyan-300 uppercase"
            >
              UP
            </button>
            {helicopterActive ? (
              <button
                type="button"
                onClick={triggerVehicleToggle}
                className="hud-arch font-mono-hud flex h-11 w-12 items-center justify-center rounded-[2px] border-[#ffc23a]/50 text-[10px] font-bold tracking-wider text-[#ffc23a] uppercase"
              >
                LAND
              </button>
            ) : (
              <button
                type="button"
                onPointerDown={() => setTouchSprint(true)}
                onPointerUp={() => setTouchSprint(false)}
                onPointerCancel={() => setTouchSprint(false)}
                className="hud-arch font-mono-hud flex h-11 w-12 items-center justify-center rounded-[2px] border-[#ffc23a]/50 text-[10px] font-bold tracking-wider text-[#ffc23a] uppercase"
              >
                FAST
              </button>
            )}
          </>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleCrouch}
              aria-pressed={isCrouching}
              className={`hud-arch font-mono-hud flex h-11 min-w-14 items-center justify-center rounded-[2px] px-2 text-[10px] font-bold tracking-wider uppercase ${
                isCrouching ? 'border-[#ffc23a] text-[#ffc23a]' : 'text-white'
              }`}
            >
              {isCrouching ? 'STAND' : 'CROUCH'}
            </button>
            <button
              type="button"
              onPointerDown={() => setTouchSprint(true)}
              onPointerUp={() => setTouchSprint(false)}
              onPointerCancel={() => setTouchSprint(false)}
              className="hud-arch font-mono-hud flex h-11 w-14 items-center justify-center rounded-[2px] text-[10px] font-bold tracking-wider text-white uppercase"
            >
              RUN
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
