import { useServicesStore } from '../../store/useServicesStore';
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
    const condition = useServicesStore(s => activeVehicle ? s.condition[activeVehicle.id] ?? 100 : 100);
    const fuel = useServicesStore(s => activeVehicle ? s.fuel[activeVehicle.id] ?? 100 : 100);
    const [blinkOn, setBlinkOn] = useState(false);
    useEffect(() => {
        if (!activeVehicle || turnSignal === 'off') {
            setBlinkOn(false);
            return;
        }
        setBlinkOn(true);
        const timer = window.setInterval(() => setBlinkOn((v) => !v), 280);
        return () => window.clearInterval(timer);
    }, [activeVehicle?.id, turnSignal]);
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
        const speedBarPct = Math.min(100, Math.abs(vehicleSpeedKmh) / 1.6);
        const leftActive = blinkOn && (turnSignal === 'left' || turnSignal === 'hazard');
        const rightActive = blinkOn && (turnSignal === 'right' || turnSignal === 'hazard');
        return (
            <div aria-label="Driving instruments" className="hud-arch relative mb-24 ml-auto w-[min(68vw,16rem)] px-4 py-3 text-white md:mb-0">
                <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-slate-200">{activeVehicle.name}</span>
                    <span className="flex shrink-0 items-center gap-2">
                        <span className={leftActive ? 'text-amber-300' : 'text-white/25'} aria-label="Left indicator">◀</span>
                        <span className={headlightsOn ? 'text-sky-200' : 'text-slate-400'}>{headlightsOn ? 'Lights on' : 'Lights off'}</span>
                        <span className={rightActive ? 'text-amber-300' : 'text-white/25'} aria-label="Right indicator">▶</span>
                    </span>
                </div>
                <div className="my-2 flex items-baseline gap-2">
                    <strong className="text-5xl font-light tracking-tight tabular-nums">{Math.round(Math.abs(vehicleSpeedKmh))}</strong>
                    <span className="text-[10px] tracking-widest text-slate-300">KM/H</span>
                    <span className="ml-auto rounded-md bg-[#e1c391]/15 px-3 py-1 font-semibold text-[#e1c391]">{vehicleGear}</span>
                </div>
                <div className="h-1 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full bg-[#e1c391] motion-safe:transition-[width] duration-100" style={{ width: speedBarPct + '%' }} />
                </div>
                <div className="mt-2 flex justify-between text-xs tabular-nums">
                    <span className={fuel < 15 ? 'text-amber-300' : 'text-slate-300'}>Fuel {Math.round(fuel)}%</span>
                    <span className={condition < 60 ? 'text-amber-300' : 'text-slate-300'}>Condition {Math.round(condition)}%</span>
                </div>
            </div>
        );
    }

    return null;
}
