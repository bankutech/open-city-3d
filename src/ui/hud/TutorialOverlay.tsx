import { ChevronLeft, ChevronRight, Compass, HelpCircle, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { useGameStore } from '../../store/useGameStore';

const STEPS = [
    {
        title: 'Move Around the City',
        desktop: 'Use W A S D or Arrow keys to walk. Drag the mouse to look around, hold Shift to run, and press Space to jump.',
        mobile: 'Use the left joystick thumbpad to steer, tap Jump or Run on the right, and drag the scene or tap View to adjust camera perspective.',
    },
    {
        title: 'Enter Buildings & Meet Residents',
        desktop: 'Approach glowing doorways, shops, or Maya on the plaza and press E when the action prompt appears. Every landmark features walkable 3D interiors.',
        mobile: 'Walk up to any building entrance or resident and tap the highlighted Action button when it appears.',
    },
    {
        title: 'Drive, Map & Fast Travel',
        desktop: 'Press F near any parked vehicle to drive, and M to open the Full City Map for 3D GPS routing & Fast Travel.',
        mobile: 'Tap Map in the top bar for GPS directions or instant travel across all districts.',
    },
] as const;

export interface TutorialOverlayProps {
    forceOpen: boolean;
    onCloseHelp: () => void;
}

export function TutorialOverlay({ forceOpen, onCloseHelp }: TutorialOverlayProps) {
    const introPlaying = useGameStore((s) => s.introPlaying);
    const tutorialDismissed = useGameStore((s) => s.tutorialDismissed);
    const onboardingStep = useGameStore((s) => s.onboardingStep);
    const isPaused = useGameStore((s) => s.isPaused);
    const isMapOpen = useGameStore((s) => s.isMapOpen);
    const activeVehicleId = useGameStore((s) => s.activeVehicleId);
    const websiteOverlay = useGameStore((s) => s.websiteOverlay);
    const setOnboardingStep = useGameStore((s) => s.setOnboardingStep);
    const setTutorialDismissed = useGameStore((s) => s.setTutorialDismissed);

    if (introPlaying || isPaused || isMapOpen || websiteOverlay) return null;
    if (!forceOpen && (tutorialDismissed || activeVehicleId !== null)) return null;

    const idx = Math.max(0, Math.min(STEPS.length - 1, onboardingStep));
    const current = STEPS[idx];

    const dismiss = () => {
        audioEngine.playUiConfirm();
        setTutorialDismissed(true);
        onCloseHelp();
    };

    return (
        <aside
            aria-label="FreeCity Quick Start Guide"
            className="hud-arch pointer-events-auto fixed bottom-24 left-1/2 z-30 w-[min(420px,calc(100vw-24px))] -translate-x-1/2 border-l-2 border-l-[#22d3ee] bg-[#070d18]/96 p-4 shadow-2xl"
        >
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                    <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                        Quick Guide · Step {idx + 1} of {STEPS.length}
                    </span>
                </div>
                <button
                    type="button"
                    onClick={dismiss}
                    aria-label="Dismiss guide"
                    className="inline-flex h-8 w-8 items-center justify-center rounded border border-white/15 bg-white/5 text-slate-300 hover:border-[#ffc23a] hover:text-white"
                >
                    <X className="h-4 w-4" aria-hidden="true" />
                </button>
            </div>

            <h3 className="font-display mt-1.5 text-lg font-bold tracking-wide text-white">
                {current.title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {current.desktop}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400 sm:hidden">
                {current.mobile}
            </p>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                            audioEngine.playUiConfirm();
                            setOnboardingStep(idx - 1);
                        }}
                        aria-label="Previous tip"
                        className="inline-flex min-h-[38px] items-center gap-1 rounded border border-white/15 bg-white/5 px-2.5 text-xs font-medium text-slate-200 disabled:opacity-40"
                    >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Back
                    </button>
                    {idx < STEPS.length - 1 ? (
                        <button
                            type="button"
                            onClick={() => {
                                audioEngine.playUiConfirm();
                                setOnboardingStep(idx + 1);
                            }}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded border border-cyan-400/50 bg-cyan-400/15 px-3 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/25"
                        >
                            Next
                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                    ) : null}
                </div>

                <button
                    type="button"
                    onClick={dismiss}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded bg-[#ffc23a] px-3.5 text-xs font-bold text-[#070a10] hover:brightness-110"
                >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Got it
                </button>
            </div>
        </aside>
    );
}
