import { RotateCcw, Star } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { CATEGORY_MAP } from '../../config/cityCatalog';
import { DISTRICT_INFO } from '../../config/cityLayout';
import type { CityPlace } from '../../config/cityPlaces';
import type { VehicleClass } from '../../config/cityLayout';

export interface DirectorySidebarProps {
    selectedPlace: CityPlace;
    personalLandmarks: readonly CityPlace[];
    otherLandmarks: readonly CityPlace[];
    nonLandmarkPlaces: readonly CityPlace[];
    filteredCount: number;
    query: string;
    favorites: readonly string[];
    visitedLandmarks: readonly string[];
    collectedTokens: readonly string[];
    landmarkNumberMap: ReadonlyMap<string, number>;
    onSelectPlace: (id: string) => void;
    onFastTravelCoords: (pos: [number, number, number], yaw: number) => void;
    onSpawnVehicle: (vClass: VehicleClass) => void;
    onResetFilters: () => void;
}

export function DirectorySidebar({
    selectedPlace,
    personalLandmarks,
    otherLandmarks,
    nonLandmarkPlaces,
    filteredCount,
    query,
    favorites,
    visitedLandmarks,
    collectedTokens,
    landmarkNumberMap,
    onSelectPlace,
    onFastTravelCoords,
    onSpawnVehicle,
    onResetFilters,
}: DirectorySidebarProps) {
    return (
        <>
            <div className="border-b border-white/10 p-4 pt-3">
                <div className="font-mono-hud flex items-center justify-between rounded-[2px] border border-[#ffc23a]/30 bg-[#ffc23a]/10 px-3 py-2 text-xs font-bold uppercase">
                    <span className="text-[#ffc23a]">PASSPORT: {visitedLandmarks.length}/11 LANDMARKS</span>
                    <span className="text-cyan-300">{collectedTokens.length}/8 TOKENS</span>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {[
                        { label: 'Skywatch Tower', pos: [-120, 0.2, 463.8] as [number, number, number], yaw: 0 },
                        { label: 'Bayview Heliport', pos: [240, 0.25, 483.0] as [number, number, number], yaw: Math.PI },
                        { label: 'Suburbs', pos: [-420, 0.35, -240] as [number, number, number], yaw: Math.PI / 2 },
                        { label: 'Ferris Wheel', pos: [14, 0.45, 530] as [number, number, number], yaw: 0 },
                        { label: 'Harbor Boat', pos: [180, 0.72, 646] as [number, number, number], yaw: 0 },
                        { label: 'City Park', pos: [-120, 0.35, 148] as [number, number, number], yaw: Math.PI },
                        { label: 'Bayview Bridge', pos: [-300, 0.35, 745] as [number, number, number], yaw: 0 },
                        { label: 'Drift Raceway', pos: [626, 0.12, 22] as [number, number, number], yaw: Math.PI },
                        { label: 'Mega Airport', pos: [-650, 0.2, -60] as [number, number, number], yaw: Math.PI / 2 },
                        { label: 'Times Square', pos: [-16, 0.35, 184] as [number, number, number], yaw: Math.PI * 0.78 },
                    ].map((spot) => (
                        <button
                            key={spot.label}
                            type="button"
                            onClick={() => {
                                audioEngine.playUiConfirm();
                                onFastTravelCoords(spot.pos, spot.yaw);
                            }}
                            className="font-mono-hud min-h-[34px] rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 uppercase hover:border-cyan-400 hover:text-cyan-300"
                        >
                            {spot.label}
                        </button>
                    ))}
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-white/10 pt-2.5">
                    {(
                        [
                            ['Drift Car', 'drift'],
                            ['Superbike', 'motorcycle'],
                            ['Cycle', 'bicycle'],
                            ['Hospital Van', 'ambulance'],
                        ] as const
                    ).map(([label, vClass]) => (
                        <button
                            key={vClass}
                            type="button"
                            onClick={() => {
                                audioEngine.playUiConfirm();
                                onSpawnVehicle(vClass);
                            }}
                            className="font-mono-hud min-h-[34px] rounded-[2px] border border-[#ffc23a]/35 bg-[#ffc23a]/10 px-2.5 py-1 text-[11px] font-bold text-[#ffc23a] uppercase hover:bg-[#ffc23a]/20"
                        >
                            + {label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="min-h-[190px] flex-1 space-y-2 overflow-y-auto p-3">
                {(
                    [
                        ['Personal Landmarks', personalLandmarks],
                        ['City Landmarks', otherLandmarks],
                    ] as const
                ).map(([section, items]) => {
                    if (items.length === 0) return null;
                    return (
                        <div key={section} className="space-y-1.5">
                            <div className="font-mono-hud flex items-center justify-between px-1 pt-1 text-[11px] font-bold tracking-widest text-[#ffc23a] uppercase">
                                <span>{section}</span>
                                <span className="text-slate-400">{items.length}</span>
                            </div>
                            {items.map((p) => {
                                const d = p.landmarkDest!;
                                const num = landmarkNumberMap.get(d.id) ?? 0;
                                const isFav = favorites.includes(d.id);
                                return (
                                    <button
                                        key={d.id}
                                        type="button"
                                        onClick={() => onSelectPlace(d.id)}
                                        className={`flex min-h-[46px] w-full items-center justify-between gap-2 rounded-[2px] border px-3 py-2 text-left transition ${
                                            d.id === selectedPlace.id
                                                ? 'border-[#ffc23a] bg-[#ffc23a]/15 text-white'
                                                : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                                        }`}
                                    >
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <span
                                                className="font-mono-hud flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-[#070a10]"
                                                style={{ backgroundColor: d.accentColor }}
                                            >
                                                {num}
                                            </span>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5 truncate text-xs font-bold">
                                                    <span className="truncate">{d.name}</span>
                                                    {visitedLandmarks.includes(d.id) && (
                                                        <span className="font-mono-hud shrink-0 text-[10px] text-emerald-300">
                                                            ✓
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="truncate text-[11px] text-slate-400">{d.category}</div>
                                            </div>
                                        </div>
                                        {isFav && (
                                            <Star
                                                className="h-3.5 w-3.5 shrink-0 fill-amber-300 text-amber-300"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    );
                })}

                {nonLandmarkPlaces.length > 0 && (
                    <div className="space-y-1.5">
                        <div className="font-mono-hud flex items-center justify-between px-1 pt-2 text-[11px] font-bold tracking-widest text-cyan-300 uppercase">
                            <span>City Facilities &amp; Places</span>
                            <span className="text-slate-400">{nonLandmarkPlaces.length}</span>
                        </div>
                        {nonLandmarkPlaces.map((p) => {
                            const catMeta = CATEGORY_MAP[p.category];
                            const isFav = favorites.includes(p.id);
                            return (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => onSelectPlace(p.id)}
                                    className={`flex min-h-[46px] w-full items-center justify-between gap-2 rounded-[2px] border px-3 py-2 text-left transition ${
                                        p.id === selectedPlace.id
                                            ? 'border-[#ffc23a] bg-[#ffc23a]/15 text-white'
                                            : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                                    }`}
                                >
                                    <div className="flex min-w-0 items-center gap-2.5">
                                        <span
                                            className="font-mono-hud flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-[#070a10]"
                                            style={{ backgroundColor: catMeta.color }}
                                        >
                                            {catMeta.badgeCode}
                                        </span>
                                        <div className="min-w-0">
                                            <div className="truncate text-xs font-bold">{p.name}</div>
                                            <div className="truncate text-[11px] text-slate-400">
                                                {p.subTypeLabel} · {DISTRICT_INFO[p.district].name}
                                            </div>
                                        </div>
                                    </div>
                                    {isFav && (
                                        <Star
                                            className="h-3.5 w-3.5 shrink-0 fill-amber-300 text-amber-300"
                                            aria-hidden="true"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}

                {filteredCount === 0 && (
                    <div className="rounded-[2px] border border-white/10 bg-white/5 p-4 text-center text-xs text-slate-300">
                        <p>
                            No places match {query ? `“${query}”` : 'the active filter'}.
                        </p>
                        <button
                            type="button"
                            onClick={onResetFilters}
                            className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded border border-amber-400/50 bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-400/25"
                        >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            Reset Filters
                        </button>
                    </div>
                )}
            </div>
        </>
    );
}
