import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function TouchControls() {
    const introPlaying = useGameStore((s) => s.introPlaying);
    const isPaused = useGameStore((s) => s.isPaused);
    const isMapOpen = useGameStore((s) => s.isMapOpen);
    const webglContextLost = useGameStore((s) => s.webglContextLost);
    const websiteOverlay = useGameStore((s) => s.websiteOverlay);
    const activeExhibit = useGameStore((s) => s.activeExhibit);
    const activeVehicleId = useGameStore((s) => s.activeVehicleId);
    const helicopterActive = useGameStore((s) => s.helicopterActive);
    const towerClimbMode = useGameStore((s) => s.towerClimbMode);
    const activePrompt = useGameStore((s) => s.activePrompt);
    const cameraPerspective = useGameStore((s) => s.cameraPerspective);
    const setCameraPerspective = useGameStore((s) => s.setCameraPerspective);
    const toggleHeadlights = useGameStore((s) => s.toggleHeadlights);
    const turnSignal = useGameStore((s) => s.turnSignal);
    const toggleTurnSignal = useGameStore((s) => s.toggleTurnSignal);
    const setTouchMove = useGameStore((s) => s.setTouchMove);
    const setTouchSprint = useGameStore((s) => s.setTouchSprint);
    const setTouchBrake = useGameStore((s) => s.setTouchBrake);
    const setTouchJump = useGameStore((s) => s.setTouchJump);
    const setTouchClimb = useGameStore((s) => s.setTouchClimb);
    const isCrouching = useGameStore((s) => s.isCrouching);
    const toggleCrouch = useGameStore((s) => s.toggleCrouch);
    const triggerAction = useGameStore((s) => s.triggerAction);
    const triggerVehicleToggle = useGameStore((s) => s.triggerVehicleToggle);

    const [knob, setKnob] = useState<[number, number]>([0, 0]);
    const padRef = useRef<HTMLDivElement>(null);
    const activePointerRef = useRef<number | null>(null);

    useEffect(() => {
        const onBlur = () => {
            activePointerRef.current = null;
            setKnob([0, 0]);
            const gs = useGameStore.getState();
            gs.setTouchMove(0, 0);
            gs.setTouchSprint(false);
            gs.setTouchBrake(false);
            gs.setTouchJump(false);
            gs.setTouchClimb(0);
        };
        window.addEventListener('blur', onBlur);
        return () => window.removeEventListener('blur', onBlur);
    }, []);

    if (
        introPlaying ||
        isPaused ||
        isMapOpen ||
        webglContextLost ||
        websiteOverlay ||
        activeExhibit
    ) {
        return null;
    }

    const updateStick = (clientX: number, clientY: number) => {
        const el = padRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = Math.max(12, rect.width * 0.38);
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
        activePointerRef.current = null;
        setKnob([0, 0]);
        setTouchMove(0, 0);
    };

    const holdHandlers = (onStart: () => void, onEnd: () => void) => ({
        onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
            try {
                e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
                // Ignore if pointer capture is unsupported in test environment
            }
            onStart();
        },
        onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
            try {
                if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                }
            } catch {
                // Safe noop
            }
            onEnd();
        },
        onPointerCancel: () => onEnd(),
        onLostPointerCapture: () => onEnd(),
    });

    const cycleCamera = () => {
        const next = cameraPerspective === 'first-person' ? 'third-person' : 'first-person';
        setCameraPerspective(next);
    };

    return (
        <section
            aria-label="Touch gameplay controls"
            className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 flex items-end justify-between px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] md:hidden"
        >
            <div
                ref={padRef}
                role="group"
                aria-label="Movement joystick"
                onPointerDown={(e) => {
                    activePointerRef.current = e.pointerId;
                    try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                        // Safe fallback
                    }
                    updateStick(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                    if (activePointerRef.current === e.pointerId || e.buttons > 0) {
                        updateStick(e.clientX, e.clientY);
                    }
                }}
                onPointerUp={(e) => {
                    try {
                        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                            e.currentTarget.releasePointerCapture(e.pointerId);
                        }
                    } catch {
                        // Safe fallback
                    }
                    resetStick();
                }}
                onPointerCancel={resetStick}
                onLostPointerCapture={resetStick}
                className="hud-pill pointer-events-auto relative flex h-24 w-24 touch-none select-none items-center justify-center rounded-full"
            >
                <span className="sr-only">Drag to move character or steer vehicle</span>
                <div
                    className="h-9 w-9 rounded-full bg-[#ffc23a]/85 shadow-lg"
                    style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }}
                />
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
                {activePrompt && (
                    <button
                        type="button"
                        aria-label={`${activePrompt.label} (${activePrompt.key})`}
                        onClick={() =>
                            activePrompt.actionType === 'enter-vehicle' ? triggerVehicleToggle() : triggerAction()
                        }
                        className="flex min-h-[48px] min-w-[48px] items-center justify-center gap-1 rounded-full bg-[#ffc23a] px-3 text-xs font-black text-[#0b1018] shadow-lg"
                    >
                        <span>{activePrompt.key}</span>
                        <span className="text-[10px] uppercase">Use</span>
                    </button>
                )}

                <button
                    type="button"
                    aria-label="Switch camera perspective"
                    onClick={cycleCamera}
                    className="hud-arch font-mono-hud flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[2px] px-2.5 text-[11px] font-bold tracking-wider text-slate-200 uppercase"
                >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>View</span>
                </button>

                {activeVehicleId ? (
                    <>
                        <button
                            type="button"
                            aria-label="Toggle left indicator"
                            onClick={() => toggleTurnSignal('left')}
                            className={`hud-arch font-mono-hud flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] px-2.5 text-[11px] font-bold tracking-wider uppercase ${turnSignal === 'left' || turnSignal === 'hazard' ? 'text-amber-300 border-amber-400/70' : 'text-slate-200'}`}
                        >
                            ◄
                        </button>
                        <button
                            type="button"
                            aria-label="Toggle hazard lights"
                            onClick={() => toggleTurnSignal('hazard')}
                            className={`hud-arch font-mono-hud flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] px-2.5 text-[11px] font-bold tracking-wider uppercase ${turnSignal === 'hazard' ? 'text-amber-300 border-amber-400/70' : 'text-slate-200'}`}
                        >
                            Haz
                        </button>
                        <button
                            type="button"
                            aria-label="Toggle right indicator"
                            onClick={() => toggleTurnSignal('right')}
                            className={`hud-arch font-mono-hud flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] px-2.5 text-[11px] font-bold tracking-wider uppercase ${turnSignal === 'right' || turnSignal === 'hazard' ? 'text-amber-300 border-amber-400/70' : 'text-slate-200'}`}
                        >
                            ►
                        </button>
                        <button
                            type="button"
                            aria-label="Toggle headlights"
                            onClick={toggleHeadlights}
                            className="hud-arch font-mono-hud flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] px-2.5 text-[11px] font-bold tracking-wider text-cyan-200 uppercase"
                        >
                            Lights
                        </button>
                        <button
                            type="button"
                            aria-label="Brake or reverse"
                            {...holdHandlers(
                                () => setTouchBrake(true),
                                () => setTouchBrake(false),
                            )}
                            className="hud-arch font-mono-hud flex min-h-[44px] min-w-[56px] touch-none items-center justify-center rounded-[2px] px-2.5 text-[11px] font-bold tracking-wider text-white uppercase"
                        >
                            BRAKE
                        </button>
                        <button
                            type="button"
                            aria-label="Exit vehicle"
                            onClick={triggerVehicleToggle}
                            className="hud-arch font-mono-hud flex min-h-[44px] min-w-[48px] items-center justify-center rounded-[2px] border-[#ffc23a]/50 px-2.5 text-[11px] font-bold tracking-wider text-[#ffc23a] uppercase"
                        >
                            EXIT
                        </button>
                    </>
                ) : helicopterActive || towerClimbMode === 'climbing' ? (
                    <>
                        <button
                            type="button"
                            aria-label="Descend"
                            {...holdHandlers(
                                () => setTouchClimb(-1),
                                () => setTouchClimb(0),
                            )}
                            className="hud-arch font-mono-hud flex min-h-[44px] min-w-[52px] touch-none items-center justify-center rounded-[2px] px-2.5 text-[11px] font-bold tracking-wider text-white uppercase"
                        >
                            DOWN
                        </button>
                        <button
                            type="button"
                            aria-label="Ascend"
                            {...holdHandlers(
                                () => setTouchClimb(1),
                                () => setTouchClimb(0),
                            )}
                            className="hud-arch font-mono-hud flex min-h-[44px] min-w-[48px] touch-none items-center justify-center rounded-[2px] border-[#22d3ee]/60 px-2.5 text-[11px] font-bold tracking-wider text-cyan-300 uppercase"
                        >
                            UP
                        </button>
                        {helicopterActive ? (
                            <button
                                type="button"
                                aria-label="Land helicopter"
                                onClick={triggerVehicleToggle}
                                className="hud-arch font-mono-hud flex min-h-[44px] min-w-[52px] items-center justify-center rounded-[2px] border-[#ffc23a]/50 px-2.5 text-[11px] font-bold tracking-wider text-[#ffc23a] uppercase"
                            >
                                LAND
                            </button>
                        ) : (
                            <button
                                type="button"
                                aria-label="Climb faster"
                                {...holdHandlers(
                                    () => setTouchSprint(true),
                                    () => setTouchSprint(false),
                                )}
                                className="hud-arch font-mono-hud flex min-h-[44px] min-w-[52px] touch-none items-center justify-center rounded-[2px] border-[#ffc23a]/50 px-2.5 text-[11px] font-bold tracking-wider text-[#ffc23a] uppercase"
                            >
                                FAST
                            </button>
                        )}
                    </>
                ) : (
                    <>
                        <button
                            type="button"
                            aria-label="Jump"
                            {...holdHandlers(
                                () => setTouchJump(true),
                                () => setTouchJump(false),
                            )}
                            className="hud-arch font-mono-hud flex min-h-[44px] min-w-[56px] touch-none items-center justify-center rounded-[2px] border-emerald-400/50 px-2.5 text-[11px] font-bold tracking-wider text-emerald-200 uppercase"
                        >
                            JUMP
                        </button>
                        <button
                            type="button"
                            aria-label={isCrouching ? 'Stand up' : 'Crouch'}
                            onClick={toggleCrouch}
                            aria-pressed={isCrouching}
                            className={`hud-arch font-mono-hud flex min-h-[44px] min-w-[60px] items-center justify-center rounded-[2px] px-2.5 text-[11px] font-bold tracking-wider uppercase ${
                                isCrouching ? 'border-[#ffc23a] text-[#ffc23a]' : 'text-white'
                            }`}
                        >
                            {isCrouching ? 'STAND' : 'CROUCH'}
                        </button>
                        <button
                            type="button"
                            aria-label="Run fast"
                            {...holdHandlers(
                                () => setTouchSprint(true),
                                () => setTouchSprint(false),
                            )}
                            className="hud-arch font-mono-hud flex min-h-[44px] min-w-[56px] touch-none items-center justify-center rounded-[2px] px-2.5 text-[11px] font-bold tracking-wider text-white uppercase"
                        >
                            RUN
                        </button>
                    </>
                )}
            </div>
        </section>
    );
}
