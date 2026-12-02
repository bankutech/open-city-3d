import { RotateCcw } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import {
    derivePlayerMode,
    MODE_BADGE_LABELS,
    MODE_CONTROL_HINTS,
} from '../../store/playerModeMachine';
import { useGameStore } from '../../store/useGameStore';

export function ControlHintsBar() {
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const helicopterActive = useGameStore((s) => s.helicopterActive);
    const activeVehicleId = useGameStore((s) => s.activeVehicleId);
    const ridingFerris = useGameStore((s) => s.ridingFerris);
    const boatingActive = useGameStore((s) => s.boatingActive);
    const swimmingActive = useGameStore((s) => s.swimmingActive);
    const surfingActive = useGameStore((s) => s.surfingActive);
    const slidingWaterSlide = useGameStore((s) => s.slidingWaterSlide);
    const towerClimbMode = useGameStore((s) => s.towerClimbMode);
    const activeWorkout = useGameStore((s) => s.activeWorkout);
    const seatedLabel = useGameStore((s) => s.seatedLabel);
    const resetCamera = useGameStore((s) => s.resetCamera);
    const returnToCentralPlaza = useGameStore((s) => s.returnToCentralPlaza);

    const mode = derivePlayerMode({
        activeInteriorId,
        helicopterActive,
        activeVehicleId,
        ridingFerris,
        boatingActive,
        swimmingActive,
        surfingActive,
        slidingWaterSlide,
        towerClimbMode,
        activeWorkout,
        seatedLabel,
    });

    const hints = MODE_CONTROL_HINTS[mode];

    return (
        <div className="hud-arch-strip pointer-events-auto ml-auto hidden max-w-full items-center gap-2.5 px-3 py-1.5 text-xs text-slate-200 md:flex">
            <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-200">
                {MODE_BADGE_LABELS[mode]}
            </span>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                {hints.map((h) => (
                    <span key={`${h.keys}-${h.label}`} className="inline-flex items-center gap-1 whitespace-nowrap">
                        <kbd className="font-mono-hud rounded border border-white/15 bg-white/10 px-1.5 py-0.5 text-[11px] font-bold text-white">
                            {h.keys}
                        </kbd>
                        <span className="text-slate-300">{h.label}</span>
                    </span>
                ))}
            </div>
            <div className="ml-1 flex items-center gap-1 border-l border-white/15 pl-2">
                <button
                    type="button"
                    onClick={() => {
                        audioEngine.playUiConfirm();
                        resetCamera();
                    }}
                    title="Reset camera angle behind player"
                    className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-slate-200 hover:border-cyan-400 hover:text-white"
                >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Reset View
                </button>
                {!activeInteriorId && (
                    <button
                        type="button"
                        onClick={() => {
                            audioEngine.playUiConfirm();
                            returnToCentralPlaza();
                        }}
                        title="Lost? Return to Meridian Central Plaza"
                        className="rounded border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 text-[11px] font-medium text-amber-200 hover:bg-amber-400/20"
                    >
                        Central Plaza
                    </button>
                )}
            </div>
        </div>
    );
}
