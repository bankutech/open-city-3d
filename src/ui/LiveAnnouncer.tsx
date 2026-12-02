import { useEffect, useRef, useState } from 'react';
import { derivePlayerMode, MODE_BADGE_LABELS } from '../store/playerModeMachine';
import { useGameStore } from '../store/useGameStore';

export function LiveAnnouncer() {
    const rewardToast = useGameStore((s) => s.rewardToast);
    const transitionLabel = useGameStore((s) => s.transitionLabel);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const wantedLevel = useGameStore((s) => s.wantedLevel);
    const activePrompt = useGameStore((s) => s.activePrompt);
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

    const [announcement, setAnnouncement] = useState('');
    const prevModeRef = useRef(mode);
    const prevWantedRef = useRef(wantedLevel);
    const prevPromptRef = useRef<string | null>(null);

    useEffect(() => {
        if (rewardToast) {
            setAnnouncement(rewardToast);
        }
    }, [rewardToast]);

    useEffect(() => {
        if (transitionLabel) {
            setAnnouncement(transitionLabel);
        }
    }, [transitionLabel]);

    useEffect(() => {
        if (prevModeRef.current !== mode) {
            prevModeRef.current = mode;
            setAnnouncement(`Mode: ${MODE_BADGE_LABELS[mode]}`);
        }
    }, [mode]);

    useEffect(() => {
        if (wantedLevel > prevWantedRef.current) {
            setAnnouncement(`Police alert raised to level ${wantedLevel}.`);
        } else if (prevWantedRef.current > 0 && wantedLevel === 0) {
            setAnnouncement('Police pursuit cleared.');
        }
        prevWantedRef.current = wantedLevel;
    }, [wantedLevel]);

    useEffect(() => {
        const nextPrompt = activePrompt ? `${activePrompt.key}: ${activePrompt.label}` : null;
        if (nextPrompt && nextPrompt !== prevPromptRef.current) {
            const timer = setTimeout(() => setAnnouncement(nextPrompt), 180);
            prevPromptRef.current = nextPrompt;
            return () => clearTimeout(timer);
        }
        prevPromptRef.current = nextPrompt;
    }, [activePrompt]);

    return (
        <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="sr-only"
            data-testid="live-announcer"
        >
            {announcement}
        </div>
    );
}
