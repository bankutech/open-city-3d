import { useEffect, useState } from 'react';
import type { VehicleRuntimeState } from '../../store/useGameStore';
import type { TurnSignalState } from '../../vehicles/vehicleLighting';

export interface VehicleTelemetryProps {
    helicopterActive: boolean;
    helicopterAltitude: number;
    helicopterSpeedKmh: number;
    towerClimbMode: 'none' | 'climbing' | 'deck';
    towerAltitude: number;
    activeVehicle: VehicleRuntimeState | null;
    vehicleSpeedKmh: number;
    vehicleGear: string;
    headlightsOn: boolean;
    turnSignal?: TurnSignalState;
}

export function VehicleTelemetry({
    helicopterActive,
    helicopterAltitude,
    helicopterSpeedKmh,
    towerClimbMode,
    towerAltitude,
    activeVehicle,
    vehicleSpeedKmh,
    vehicleGear,
    headlightsOn,
    turnSignal = 'off',
}: VehicleTelemetryProps) {
    const [blinkOn, setBlinkOn] = useState(false);
    useEffect(() => {
        if (!activeVehicle || turnSignal === 'off') {
            setBlinkOn(false);
            return;
        }
        setBlinkOn(true);
        const timer = window.setInterval(() => setBlinkOn((v) => !v), 280);
        return () => window.clearInterval(timer);
    }, [activeVehicle, turnSignal]);
    if (helicopterActive) {
        return (
            <div className="hud-arch pointer-events-auto relative ml-auto mb-20 min-w-[230px] border-r-2 border-r-[#22d3ee] px-4 py-3 text-right md:mb-0">
                <div className="font-mono-hud flex items-center justify-end gap-2 text-xs font-semibold tracking-[0.12em] text-cyan-300 uppercase">
                    <span>ALT {helicopterAltitude}M</span>
                    <span>AIR-1 SKYCRAFT</span>
                </div>
                <div className="mt-1 flex items-baseline justify-end gap-2">
                    <span className="font-display tabular-nums text-4xl font-bold tracking-tight text-white">
                        {helicopterSpeedKmh}
                    </span>
                    <span className="font-mono-hud text-xs font-semibold text-slate-300">KM/H</span>
                    <span className="font-mono-hud ml-1 border border-[#22d3ee]/50 bg-[#22d3ee]/15 px-2 py-0.5 text-xs font-bold text-cyan-300">
                        AIR
                    </span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden bg-white/10">
                    <div
                        className="h-full bg-[#22d3ee] transition-[width] duration-75"
                        style={{ width: `${Math.min(100, Math.round((helicopterSpeedKmh / 190) * 100))}%` }}
                    />
                </div>
                <div className="mt-2 hidden text-xs text-slate-300 sm:block">
                    WASD Fly · Space Ascend · C Descend · Shift Boost · F Land
                </div>
            </div>
        );
    }

    if (towerClimbMode === 'climbing') {
        return (
            <div className="hud-arch pointer-events-auto relative ml-auto mb-20 min-w-[230px] border-r-2 border-r-[#22d3ee] px-4 py-3 text-right md:mb-0">
                <div className="font-mono-hud flex items-center justify-end gap-2 text-xs font-semibold tracking-[0.12em] text-cyan-300 uppercase">
                    <span>140M OBSERVATORY</span>
                    <span>SKYWATCH LADDER</span>
                </div>
                <div className="mt-1 flex items-baseline justify-end gap-2">
                    <span className="font-display tabular-nums text-4xl font-bold tracking-tight text-white">
                        {towerAltitude}
                    </span>
                    <span className="font-mono-hud text-xs font-semibold text-slate-300">M / 140M</span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden bg-white/10">
                    <div
                        className="h-full bg-[#22d3ee] transition-[width] duration-75"
                        style={{ width: `${Math.min(100, Math.round((towerAltitude / 140) * 100))}%` }}
                    />
                </div>
                <div className="mt-2 hidden text-xs text-slate-300 sm:block">
                    W/Space Climb Up · S/C Climb Down · Shift Fast · Drag Look
                </div>
            </div>
        );
    }

    if (activeVehicle) {
        const speedBarPct = Math.min(100, Math.round((vehicleSpeedKmh / 160) * 100));
        const leftActive = blinkOn && (turnSignal === 'left' || turnSignal === 'hazard');
        const rightActive = blinkOn && (turnSignal === 'right' || turnSignal === 'hazard');
        return (
            <div className="hud-arch pointer-events-auto relative ml-auto mb-20 min-w-[220px] border-r-2 border-r-[#ffc23a] px-4 py-3 text-right md:mb-0">
                <div className="font-mono-hud flex items-center justify-end gap-2 text-xs font-semibold tracking-[0.1em] text-[#ffc23a] uppercase">
                    <span className={leftActive ? 'text-amber-400' : 'text-slate-500'} aria-label="Left indicator">
                        ◄
                    </span>
                    <span className={rightActive ? 'text-amber-400' : 'text-slate-500'} aria-label="Right indicator">
                        ►
                    </span>
                    <span className={headlightsOn ? 'text-amber-200' : 'text-slate-400'}>
                        {headlightsOn ? 'Lights On' : 'Lights Off'}
                    </span>
                    <span>·</span>
                    <span>{activeVehicle.name}</span>
                </div>
                <div className="mt-1 flex items-baseline justify-end gap-2">
                    <span className="font-display tabular-nums text-4xl font-bold tracking-tight text-white">
                        {vehicleSpeedKmh}
                    </span>
                    <span className="font-mono-hud text-xs font-semibold text-slate-300">KM/H</span>
                    <span className="font-mono-hud ml-1 border border-[#ffc23a]/50 bg-[#ffc23a]/15 px-2 py-0.5 text-xs font-bold text-[#ffc23a]">
                        {vehicleGear}
                    </span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden bg-white/10">
                    <div
                        className="h-full bg-[#ffc23a] transition-[width] duration-75"
                        style={{ width: `${speedBarPct}%` }}
                    />
                </div>
                <div className="mt-2 hidden text-xs text-slate-300 sm:block">
                    WASD Drive · Space Brake · Z/X Signal · K Hazard · L Lights · F Exit
                </div>
            </div>
        );
    }

    return null;
}
