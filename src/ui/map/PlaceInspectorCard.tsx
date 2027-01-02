import { tripSummary } from '../../navigation/tripDisplay';
import { Compass, DoorOpen, ExternalLink, MapPin, Navigation, ShoppingBag, Star } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { CATEGORY_MAP } from '../../config/cityCatalog';
import { DISTRICT_INFO } from '../../config/cityLayout';
import type { CityPlace } from '../../config/cityPlaces';
import { canEnterPlaceInterior } from '../../config/placeActions';
import { shopForSubType } from '../../economy/shopStock';
import type { CityRoute } from '../../navigation/pathfinder';
import { useGameStore } from '../../store/useGameStore';
import { useGroceryStore } from '../../store/useGroceryStore';
import { openWardrobeFor } from '../../store/useWardrobeStore';
import { safeExternalHref } from '../../utils/safeUrl';

export interface PlaceInspectorCardProps {
    place: CityPlace;
    landmarkNumber?: number;
    routePreview: CityRoute;
    visitCount?: number;
    onSetRoute: (place: CityPlace) => void;
    onFastTravel: (place: CityPlace) => void;
}

export function PlaceInspectorCard({
    place,
    landmarkNumber,
    routePreview,
    visitCount,
    onSetRoute,
    onFastTravel,
}: PlaceInspectorCardProps) {
    const favorites = useGameStore((s) => s.favorites);
    const toggleFavoritePlace = useGameStore((s) => s.toggleFavoritePlace);
    const setMapOpen = useGameStore((s) => s.setMapOpen);
    const enterBuilding = useGameStore((s) => s.enterBuilding);
    const openShop = useGroceryStore((s) => s.openShop);

    const isFavorite = favorites.includes(place.id);
    const enterable = canEnterPlaceInterior(place);
    const shopId = shopForSubType(place.subType);

    return (
        <div className="border-b border-white/10 p-4">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <div className="font-mono-hud flex flex-wrap items-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em]">
                        <MapPin className="h-3.5 w-3.5 text-[#e1c391]" aria-hidden="true" />
                        {place.source === 'landmark' && landmarkNumber !== undefined && (
                            <span className="text-[#e1c391]">#{landmarkNumber} ·</span>
                        )}
                        <span style={{ color: CATEGORY_MAP[place.category].color }}>
                            {place.categoryLabel}
                        </span>
                    </div>
                    <h3 className="font-display mt-1 text-lg font-bold tracking-wide text-white uppercase">
                        {place.name}
                    </h3>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        audioEngine.playUiConfirm();
                        toggleFavoritePlace(place.id);
                    }}
                    aria-pressed={isFavorite}
                    aria-label={isFavorite ? `Remove ${place.name} from favorites` : `Save ${place.name} to favorites`}
                    title={isFavorite ? 'Remove favorite' : 'Save to favorites'}
                    className={`inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-[2px] border transition ${
                        isFavorite
                            ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                            : 'border-white/15 bg-white/5 text-slate-400 hover:border-white/35 hover:text-white'
                    }`}
                >
                    <Star className={`h-4 w-4 ${isFavorite ? 'fill-amber-300' : ''}`} aria-hidden="true" />
                </button>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                        enterable
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : 'bg-slate-700/70 text-slate-300'
                    }`}
                >
                    {enterable ? 'Enterable Interior' : 'Exterior Site'}
                </span>
                <span className="text-xs text-slate-400">· {place.subTypeLabel}</span>
            </div>

            <div className="mt-2 space-y-0.5 text-xs text-slate-300">
                <div className="font-mono-hud text-cyan-300">{place.geo.formatted}</div>
                <div>
                    {DISTRICT_INFO[place.district].name} · {place.street} · {place.hours}
                </div>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-300">{place.description}</p>

            {place.services.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {place.services.slice(0, 4).map((srv) => (
                        <span
                            key={srv}
                            className="rounded-[2px] border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-200"
                        >
                            {srv}
                        </span>
                    ))}
                </div>
            )}

            <div className="font-mono-hud mt-3 flex items-center justify-between rounded-[2px] border border-white/10 bg-white/5 px-3 py-2 text-xs">
                <span className="text-slate-400">ESTIMATED ROUTE</span>
                <span className="font-bold text-[#e1c391]">
                    {tripSummary(routePreview.distanceMeters, routePreview.etaSeconds)}
                </span>
            </div>

            {visitCount !== undefined && (
                <div className="font-mono-hud mt-1.5 flex items-center justify-between rounded-[2px] border border-white/10 bg-white/5 px-3 py-1.5 text-xs">
                    <span className="text-slate-400">CITY VISITS</span>
                    <span className="font-bold text-emerald-300 tabular-nums">{visitCount} recorded</span>
                </div>
            )}

            <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={() => onSetRoute(place)}
                        className="font-mono-hud inline-flex min-h-[44px] flex-col items-center justify-center rounded-[2px] bg-[#e1c391] px-3 py-1.5 text-xs font-bold text-[#070a10] uppercase hover:brightness-110"
                    >
                        <span className="inline-flex items-center gap-1.5">
                            <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                            Set GPS
                        </span>
                        <span className="text-[10px] font-medium opacity-80">Guide me there</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onFastTravel(place)}
                        className="font-mono-hud inline-flex min-h-[44px] flex-col items-center justify-center rounded-[2px] border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 text-xs font-bold text-cyan-200 uppercase hover:bg-cyan-500/22"
                    >
                        <span className="inline-flex items-center gap-1.5">
                            <Compass className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                            Fast Travel
                        </span>
                        <span className="text-[10px] font-medium text-cyan-300/80">Instant warp</span>
                    </button>
                </div>

                {place.landmarkDest && (
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                audioEngine.playDoorTransition();
                                setMapOpen(false);
                                enterBuilding(place.landmarkDest!.id);
                            }}
                            className="font-mono-hud inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border border-emerald-400/45 bg-emerald-400/12 px-2.5 py-2 text-xs font-bold text-emerald-200 uppercase hover:bg-emerald-400/22"
                        >
                            <DoorOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            Enter Interior
                        </button>
                        <a
                            href={safeExternalHref(place.landmarkDest.websiteUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono-hud inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-2 text-xs font-semibold text-slate-200 uppercase hover:border-white/35"
                        >
                            Website <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                    </div>
                )}

                {!place.landmarkDest && enterable && (
                    <button
                        type="button"
                        onClick={() => {
                            audioEngine.playDoorTransition();
                            setMapOpen(false);
                            enterBuilding(place.id);
                        }}
                        className="font-mono-hud inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[2px] border border-emerald-400/45 bg-emerald-400/12 px-3 py-2 text-xs font-bold text-emerald-200 uppercase hover:bg-emerald-400/22"
                    >
                        <DoorOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        Enter {place.name}
                    </button>
                )}

                {shopId && (
                    <button
                        type="button"
                        onClick={() => {
                            audioEngine.playUiConfirm();
                            setMapOpen(false);
                            if (!openWardrobeFor(shopId, place.name)) {
                                openShop(shopId, place.name);
                            }
                        }}
                        className="font-mono-hud inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[2px] border border-emerald-400/45 bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-200 uppercase hover:bg-emerald-400/20"
                    >
                        <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                        Shop at {place.name}
                    </button>
                )}
            </div>
        </div>
    );
}
