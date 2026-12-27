import { Flag, Play, Trophy, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { useGameStore } from '../../store/useGameStore';
import {
    distanceToCheckpoint,
    getPlayerRankTitle,
    useMissionStore,
} from '../../store/useMissionStore';

function formatTimer(sec: number): string {
    const s = Math.max(0, Math.ceil(sec));
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

/**
 * Compact, zero-clutter contract tracker perched cleanly in the upper-right
 * edge of the screen. Gives players an immediate goal loop, XP rank, live
 * distance to checkpoint, countdown timer, and cash payout.
 */
export function MissionTracker() {
    const introPlaying = useGameStore((s) => s.introPlaying);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const photoMode = useGameStore((s) => s.photoMode);
    const isPaused = useGameStore((s) => s.isPaused);
    const isMapOpen = useGameStore((s) => s.isMapOpen);
    const playerPos = useGameStore((s) => s.playerPos);
    const setRewardToast = useGameStore((s) => s.setRewardToast);

    const activeContractId = useMissionStore((s) => s.activeContractId);
    const checkpointIndex = useMissionStore((s) => s.checkpointIndex);
    const remainingSec = useMissionStore((s) => s.remainingSec);
    const xp = useMissionStore((s) => s.xp);
    const completedCount = useMissionStore((s) => s.completedCount);
    const startContract = useMissionStore((s) => s.startContract);
    const abortContract = useMissionStore((s) => s.abortContract);
    const activeContract = useMissionStore((s) => s.getActiveContract());
    const activeCheckpoint = useMissionStore((s) => s.getActiveCheckpoint());

    if (introPlaying || activeInteriorId || photoMode || isPaused || isMapOpen) {
        return null;
    }

    const rank = getPlayerRankTitle(xp);

    if (!activeContractId || !activeContract || !activeCheckpoint) {
        return (
            <div className="pointer-events-auto fixed top-20 right-3 z-20 flex flex-col items-end gap-1.5 sm:right-4">
                <button
                    type="button"
                    onClick={() => {
                        audioEngine.resume();
                        audioEngine.playUiConfirm();
                        const started = startContract();
                        setRewardToast(`CONTRACT STARTED · ${started.title.toUpperCase()}`);
                    }}
                    className="hud-arch flex items-center gap-2 border border-[#ffc23a]/55 bg-[#0b1018]/90 px-3 py-2 text-left text-xs font-bold tracking-wider text-white uppercase hover:border-[#ffc23a] hover:bg-[#ffc23a]/15"
                >
                    <Play className="h-3.5 w-3.5 text-[#ffc23a]" aria-hidden="true" />
                    <span>Start Contract</span>
                </button>
                <div className="font-mono-hud flex items-center gap-1.5 rounded-[2px] border border-white/10 bg-[#0b1018]/80 px-2 py-0.5 text-[10px] text-slate-300 tabular-nums">
                    <Trophy className="h-3 w-3 text-[#ffc23a]" aria-hidden="true" />
                    <span>LVL {rank.level} {rank.title}</span>
                    {completedCount > 0 && <span className="text-emerald-300">· {completedCount} DONE</span>}
                </div>
            </div>
        );
    }

    const distMeters = Math.round(distanceToCheckpoint(playerPos[0], playerPos[2], activeCheckpoint));
    const urgent = remainingSec <= 15;

    return (
        <div
            role="status"
            aria-label="Active contract objective"
            className="pointer-events-auto hud-arch fixed top-16 right-3 z-20 w-60 border border-[#ffc23a]/60 bg-[#0b1018]/92 px-3 py-2.5 text-white sm:right-4"
        >
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <div className="font-mono-hud flex items-center gap-1 text-[10px] font-bold tracking-[0.14em] text-[#ffc23a] uppercase">
                        <Flag className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{activeContract.title}</span>
                    </div>
                    <div className="mt-0.5 truncate text-xs font-semibold text-slate-100">
                        {activeCheckpoint.label}
                    </div>
                </div>
                <button
                    type="button"
                    aria-label="Abort active contract"
                    onClick={() => {
                        abortContract();
                        setRewardToast('CONTRACT ABORTED');
                    }}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-slate-300 hover:border-rose-400 hover:text-rose-300"
                >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
            </div>

            <div className="font-mono-hud mt-2 flex items-center justify-between border-t border-white/10 pt-1.5 text-[11px] tabular-nums">
                <span className="text-cyan-300">
                    CP {checkpointIndex + 1}/{activeContract.checkpoints.length} · {distMeters}m
                </span>
                <span className={urgent ? 'font-bold text-rose-400' : 'font-bold text-[#ffc23a]'}>
                    {formatTimer(remainingSec)}
                </span>
            </div>
        </div>
    );
}
