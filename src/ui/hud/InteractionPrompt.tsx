import { audioEngine } from '../../audio/AudioEngine';
import type { ActivePrompt } from '../../store/useGameStore';

export interface InteractionPromptProps {
    prompt: ActivePrompt;
    activeInteriorId: string | null;
    onTriggerAction: () => void;
    onTriggerVehicle: () => void;
}

function accentForAction(actionType: ActivePrompt['actionType']) {
    if (actionType === 'talk-npc') return '#34d399';
    if (actionType === 'enter-building' || actionType === 'climb-tower' || actionType === 'ride-attraction') {
        return '#22d3ee';
    }
    return '#ffc23a';
}

export function InteractionPrompt({
    prompt,
    activeInteriorId,
    onTriggerAction,
    onTriggerVehicle,
}: InteractionPromptProps) {
    const borderHex = accentForAction(prompt.actionType);
    const hasInteriorStrip =
        activeInteriorId === 'open-university' ||
        activeInteriorId === 'grand-cinema' ||
        activeInteriorId === 'personal-hq';

    return (
        <div
            className={`pointer-events-none fixed left-1/2 z-20 -translate-x-1/2 ${
                hasInteriorStrip ? 'bottom-32 md:bottom-24' : 'bottom-32 md:bottom-16'
            }`}
        >
            <button
                type="button"
                onClick={() => {
                    audioEngine.playUiConfirm();
                    if (prompt.actionType === 'enter-vehicle') {
                        onTriggerVehicle();
                    } else {
                        onTriggerAction();
                    }
                }}
                style={{ borderLeftColor: borderHex }}
                className="hud-arch pointer-events-auto relative flex min-h-[44px] items-center gap-2.5 border-l-2 bg-[#070b14]/92 px-3 py-1.5 text-left transition hover:border-white/40"
            >
                <span
                    style={{ backgroundColor: borderHex }}
                    className="font-mono-hud flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] text-xs font-bold text-[#070a10]"
                >
                    {prompt.key}
                </span>
                <div className="leading-tight">
                    <div className="font-display whitespace-nowrap text-xs font-bold tracking-[0.06em] text-white uppercase sm:text-sm">
                        {prompt.label}
                    </div>
                    {prompt.sublabel &&
                        prompt.actionType !== 'stand-up' &&
                        prompt.actionType !== 'sit-seat' && (
                            <div className="hidden whitespace-nowrap text-xs text-slate-300 sm:block">
                                {prompt.sublabel}
                            </div>
                        )}
                </div>
            </button>
        </div>
    );
}
