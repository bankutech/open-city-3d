import { X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { useGameStore } from '../../store/useGameStore';

export interface ClockDrawerProps {
    clockWithSec: string;
    timeLabel: string;
    onClose: () => void;
}

export function ClockDrawer({ clockWithSec, timeLabel, onClose }: ClockDrawerProps) {
    const timeOfDay = useGameStore((s) => s.timeOfDay);
    const autoTimeCycle = useGameStore((s) => s.autoTimeCycle);
    const syncRealTime = useGameStore((s) => s.syncRealTime);
    const setTimeOfDay = useGameStore((s) => s.setTimeOfDay);
    const setAutoTimeCycle = useGameStore((s) => s.setAutoTimeCycle);
    const setSyncRealTime = useGameStore((s) => s.setSyncRealTime);
    const updateSettings = useGameStore((s) => s.updateSettings);

    return (
        <aside
            aria-label="24-Hour Sky & Time Controls"
            className="hud-arch pointer-events-auto fixed top-[112px] right-3 left-3 z-30 border-r-2 border-r-[#ffc23a] p-3.5 sm:left-auto sm:top-[82px] sm:right-6 sm:w-80 md:top-24"
        >
            <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                <span className="font-mono-hud text-xs font-bold tracking-[0.1em] text-[#ffc23a] uppercase">
                    Time of Day
                </span>
                <div className="flex items-center gap-2">
                    <span className="font-mono-hud tabular-nums text-xs font-bold text-white">
                        {clockWithSec} ({timeLabel})
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close time controls"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-slate-300 hover:border-[#ffc23a] hover:text-white"
                    >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
                {[
                    { label: 'Sunrise', hour: 6.25 },
                    { label: 'Noon', hour: 12.5 },
                    { label: 'Sunset', hour: 18.05 },
                    { label: 'Night', hour: 23.25 },
                ].map((p) => (
                    <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                            audioEngine.playUiConfirm();
                            setTimeOfDay(p.hour);
                        }}
                        className="min-h-[38px] rounded-[2px] border border-white/15 bg-white/5 py-1.5 text-xs font-semibold text-white hover:border-[#ffc23a] hover:text-[#ffc23a]"
                    >
                        {p.label}
                    </button>
                ))}
            </div>

            <label className="mt-3 block">
                <span className="sr-only">24-hour time slider</span>
                <input
                    type="range"
                    aria-label="24-hour time slider"
                    min={0}
                    max={23.95}
                    step={0.05}
                    value={timeOfDay}
                    onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
                    className="w-full accent-[#ffc23a]"
                />
            </label>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                    type="button"
                    onClick={() => {
                        audioEngine.playUiConfirm();
                        if (syncRealTime) setSyncRealTime(false);
                        setAutoTimeCycle(!autoTimeCycle);
                    }}
                    className={`min-h-[38px] rounded-[2px] border py-1.5 text-xs font-bold uppercase ${
                        autoTimeCycle && !syncRealTime
                            ? 'border-[#ffc23a] bg-[#ffc23a] text-[#070a10]'
                            : 'border-white/15 bg-white/5 text-slate-300'
                    }`}
                >
                    Auto Cycle: {autoTimeCycle && !syncRealTime ? 'ON' : 'OFF'}
                </button>
                <button
                    type="button"
                    onClick={() => {
                        audioEngine.playUiConfirm();
                        const next = !syncRealTime;
                        setSyncRealTime(next);
                        if (next) {
                            const d = new Date();
                            updateSettings({
                                timeOfDay: d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600,
                            });
                        }
                    }}
                    className={`min-h-[38px] rounded-[2px] border py-1.5 text-xs font-bold uppercase ${
                        syncRealTime
                            ? 'border-cyan-400 bg-cyan-400 text-[#070a10]'
                            : 'border-white/15 bg-white/5 text-slate-300'
                    }`}
                >
                    Live Clock: {syncRealTime ? 'ON' : 'OFF'}
                </button>
            </div>
        </aside>
    );
}
