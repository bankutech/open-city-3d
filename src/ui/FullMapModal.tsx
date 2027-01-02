import { centerOn, nearestPin, streetNames, zoomAt, type MapPin } from '../navigation/streetMap';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, Layers, RotateCcw, Search, Star, Clock, X } from 'lucide-react';
import { CATEGORY_MAP, PLACE_CATEGORIES, type PlaceCategoryId } from '../config/cityCatalog';
import { ALL_CITY_PLACES, filterCityPlaces, getCityPlaceById, placeToRouteTarget, type CityPlace, } from '../config/cityPlaces';
import { BUILDING_DESTINATIONS, isPersonalDestination } from '../config/destinations';
import { LANDMARK_LAYOUT } from '../config/landmarkLayout';
import { BUILDING_HEIGHT_MAX_M, BUILDING_HEIGHT_MIN_M, clampPanToMap, getSatelliteCityMap, MAP_CANVAS_SIZE, MAP_WORLD_SPAN, pickScaleBar, worldToMapPx, } from '../navigation/mapRenderer';
import { computeCityRoute } from '../navigation/pathfinder';
import { useGameStore } from '../store/useGameStore';
import { audioEngine } from '../audio/AudioEngine';
import { fetchLandmarkStats } from '../utils/apiClient';
import { getCityBlueprint } from '../world/cityData';
import { ModalDialog } from './shared/ModalDialog';
import { PlaceInspectorCard } from './map/PlaceInspectorCard';
import { DirectorySidebar } from './map/DirectorySidebar';
type MapViewMode = 'atlas' | 'tactical';
type CategoryFilter = PlaceCategoryId | 'all' | 'landmarks' | 'favorites' | 'recent';
const ATLAS_PIN_COORDS: Record<string, readonly [
    number,
    number
]> = Object.fromEntries(Object.entries(LANDMARK_LAYOUT).map(([id, entry]) => [id, entry.atlasPct]));
function projectWorldToAtlasPct(wx: number, wz: number): [
    number,
    number
] {
    const nz = Math.max(-1.1, Math.min(1.65, wz / 560));
    const perspectiveTaper = 1 - nz * 0.08;
    const x = 50.5 + (wx / 560) * 32.5 * perspectiveTaper;
    const y = 39.5 + (wz / 560) * 26.5;
    return [Math.max(4, Math.min(96, x)), Math.max(4, Math.min(94, y))];
}
function drawHighwayShield(ctx: CanvasRenderingContext2D, text: string, wx: number, wz: number) {
    const [x, y] = worldToMapPx(wx, wz);
    ctx.font = '700 13px "JetBrains Mono", monospace';
    const tw = ctx.measureText(text).width + 20;
    ctx.fillStyle = '#0f5132';
    ctx.strokeStyle = '#d1fae5';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - tw / 2, y - 11, tw, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
}
function drawDistrictBadge(ctx: CanvasRenderingContext2D, text: string, wx: number, wz: number) {
    const [x, y] = worldToMapPx(wx, wz);
    ctx.font = '800 17px "Oswald", system-ui, sans-serif';
    ctx.fillStyle = '#f0e9d5';
    ctx.strokeStyle = 'rgba(22, 31, 35, 0.94)';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
}
export function FullMapModal() {
    const isMapOpen = useGameStore((s) => s.isMapOpen);
    const setMapOpen = useGameStore((s) => s.setMapOpen);
    const playerPos = useGameStore((s) => s.playerPos);
    const playerYaw = useGameStore((s) => s.playerYaw);
    const activeVehicleId = useGameStore((s) => s.activeVehicleId);
    const gpsDestinationId = useGameStore((s) => s.gpsDestinationId);
    const storeSelectedPlaceId = useGameStore((s) => s.selectedPlaceId);
    const vehicles = useGameStore((s) => s.vehicles);
    const setGpsDestination = useGameStore((s) => s.setGpsDestination);
    const setGpsRoute = useGameStore((s) => s.setGpsRoute);
    const fastTravelTo = useGameStore((s) => s.fastTravelTo);
    const fastTravelToCoords = useGameStore((s) => s.fastTravelToCoords);
    const spawnOrWarpVehicleNearPlayer = useGameStore((s) => s.spawnOrWarpVehicleNearPlayer);
    const visitedLandmarks = useGameStore((s) => s.visitedLandmarks);
    const collectedTokens = useGameStore((s) => s.collectedTokens);
    const favorites = useGameStore((s) => s.favorites);
    const recentPlaces = useGameStore((s) => s.recentPlaces);
    const [viewMode, setViewMode] = useState<MapViewMode>('tactical');
    const [query, setQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
    const [selectedId, setSelectedId] = useState<string>(storeSelectedPlaceId ?? gpsDestinationId ?? 'personal-hq');
    const [zoom, setZoom] = useState(1.0);
    const [pan, setPan] = useState<[
        number,
        number
    ]>([0, 0]);
    const [viewSize, setViewSize] = useState<{
        width: number;
        height: number;
    }>({ width: 600, height: 600 });
    const [visitCounts, setVisitCounts] = useState<Record<string, number>>({});
    const pins = useRef<MapPin[]>([]);
    const fingers = useRef(new Map<number, [number, number]>());
    const pinch = useRef<{ span: number; zoom: number; x: number; y: number } | null>(null);
    function fingerPair() {
        const [first, second] = fingers.current.values();
        const rect = canvasRef.current!.getBoundingClientRect();
        return {
            x: (first[0] + second[0] - rect.width) / 2 - rect.left,
            y: (first[1] + second[1] - rect.height) / 2 - rect.top,
            span: Math.max(1, Math.hypot(first[0] - second[0], first[1] - second[1])),
        };
    }
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const draggingRef = useRef<{
        x: number;
        y: number;
        moved: boolean;
    } | null>(null);
    const blueprint = useMemo(() => getCityBlueprint(), []);
    const landmarkNumberMap = useMemo(() => {
        const m = new Map<string, number>();
        BUILDING_DESTINATIONS.forEach((d, idx) => m.set(d.id, idx + 1));
        return m;
    }, []);
    const categoryCounts = useMemo(() => {
        const counts = Object.fromEntries(PLACE_CATEGORIES.map((c) => [c.id, 0])) as Record<PlaceCategoryId, number>;
        for (const p of ALL_CITY_PLACES)
            counts[p.category] += 1;
        return counts;
    }, []);
    useEffect(() => {
        if (!isMapOpen)
            return;
        if (storeSelectedPlaceId && getCityPlaceById(storeSelectedPlaceId)) {
            setSelectedId(storeSelectedPlaceId);
        }
        else if (gpsDestinationId && getCityPlaceById(gpsDestinationId)) {
            setSelectedId(gpsDestinationId);
        }
    }, [isMapOpen, storeSelectedPlaceId, gpsDestinationId]);
    useEffect(() => {
        if (!isMapOpen)
            return;
        const el = stageRef.current;
        if (!el)
            return;
        const update = () => {
            const r = el.getBoundingClientRect();
            setViewSize((prev) => prev.width === r.width && prev.height === r.height ? prev : { width: r.width, height: r.height });
        };
        update();
        if (viewMode === 'tactical') {
            const r = el.getBoundingClientRect();
            const state = useGameStore.getState();
            const destination = getCityPlaceById(state.selectedPlaceId ?? state.gpsDestinationId ?? '');
            const [x, , z] = destination?.position ?? state.playerPos;
            const level = destination ? 4.5 : 1.65;
            setZoom(level);
            setPan(destination ? centerOn(x, z, Math.min(r.width, r.height) * level) : [0, 0]);
        }
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, [isMapOpen]);
    useEffect(() => {
        if (!isMapOpen)
            return;
        let cancelled = false;
        void fetchLandmarkStats().then((stats) => {
            if (cancelled || !stats)
                return;
            const map: Record<string, number> = {};
            for (const s of stats)
                map[s.buildingId] = s.visitCount;
            setVisitCounts(map);
        });
        return () => {
            cancelled = true;
        };
    }, [isMapOpen]);
    const filteredPlaces = useMemo(() => {
        if (categoryFilter === 'favorites') {
            return filterCityPlaces(query, 'all').filter((p) => favorites.includes(p.id));
        }
        if (categoryFilter === 'recent') {
            const byOrder = new Map(recentPlaces.map((id, idx) => [id, idx]));
            return filterCityPlaces(query, 'all')
                .filter((p) => byOrder.has(p.id))
                .sort((a, b) => (byOrder.get(a.id) ?? 99) - (byOrder.get(b.id) ?? 99));
        }
        return filterCityPlaces(query, categoryFilter);
    }, [query, categoryFilter, favorites, recentPlaces]);
    const selectedPlace = useMemo<CityPlace>(() => filteredPlaces.find(p => p.id === selectedId) ?? filteredPlaces[0] ?? getCityPlaceById(selectedId) ?? ALL_CITY_PLACES[0], [selectedId, filteredPlaces]);
    const routePreview = useMemo(() => computeCityRoute(playerPos[0], playerPos[2], placeToRouteTarget(selectedPlace), Boolean(activeVehicleId)), [playerPos, selectedPlace, activeVehicleId]);
    const mapSideCss = Math.min(viewSize.width, viewSize.height) * zoom;
    const effectivePan = clampPanToMap(pan, viewSize, mapSideCss);
    const fit = Math.min(viewSize.width, viewSize.height);
    function focusPoint(x: number, z: number, level: number) {
        setViewMode('tactical');
        setZoom(level);
        setPan(centerOn(x, z, fit * level));
    }
    function selectPlace(id: string) {
        setSelectedId(id);
        const place = getCityPlaceById(id);
        if (place) focusPoint(place.position[0], place.position[2], Math.max(zoom, 7));
    }
    function changeZoom(factor: number, x = 0, y = 0) {
        const next = Math.max(0.85, Math.min(viewMode === 'tactical' ? 16 : 3.5, zoom * factor));
        const ratio = next / zoom;
        setPan([zoomAt(effectivePan[0], x, ratio), zoomAt(effectivePan[1], y, ratio)]);
        setZoom(next);
    }
    const cssPxPerMeter = mapSideCss / MAP_WORLD_SPAN;
    const scaleBar = pickScaleBar(cssPxPerMeter);
    useEffect(() => {
        if (!isMapOpen || viewMode !== 'tactical')
            return;
        const canvas = canvasRef.current;
        if (!canvas)
            return;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return;
        const baseMap = getSatelliteCityMap();
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const W = Math.max(1, Math.round(rect.width * dpr));
        const H = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== W || canvas.height !== H) {
            canvas.width = W;
            canvas.height = H;
        }
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#062c44';
        ctx.fillRect(0, 0, W, H);
        const baseFit = Math.min(W, H) / MAP_CANVAS_SIZE;
        const scale = baseFit * zoom;
        ctx.save();
        ctx.translate(W / 2 + effectivePan[0] * dpr, H / 2 + effectivePan[1] * dpr);
        ctx.scale(scale, scale);
        ctx.translate(-MAP_CANVAS_SIZE / 2, -MAP_CANVAS_SIZE / 2);
        ctx.drawImage(baseMap, 0, 0);
        if (zoom < 4) {
        const [ocX, ocY] = worldToMapPx(-560, 795);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.font = 'italic 600 26px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('P A C I F I C   O C E A N', ocX, ocY);
        for (const [label, wx, wz] of [
            ['PALMWOOD SUBURBS', -365, -390],
            ['HARBOR INDUSTRIAL', 240, -395],
            ['MIDTOWN', -365, 65],
            ['DOWNTOWN CORE', 0, -90],
            ['TECH CORRIDOR', 425, -80],
            ['OPEN UNIVERSITY', 375, 295],
            ['NEON MILE & ARTS', 0, 295],
            ['OCEANFRONT & MARINA', 120, 565],
            ['BAYVIEW', -300, 815],
        ] as const) {
            drawDistrictBadge(ctx, label, wx, wz);
        }
        drawHighwayShield(ctx, 'HWY 1 · COAST LINE', -370, -180);
        drawHighwayShield(ctx, 'CAUSEWAY', -170, 795);
        }
        ctx.restore();
        ctx.save();
        ctx.scale(dpr, dpr);
        const project = (x: number, z: number): [number, number] => {
            const [u, v] = worldToMapPx(x, z);
            return [rect.width / 2 + effectivePan[0] + (u - MAP_CANVAS_SIZE / 2) * scale / dpr,
                rect.height / 2 + effectivePan[1] + (v - MAP_CANVAS_SIZE / 2) * scale / dpr];
        };
        if (zoom >= 4) streetNames(ctx, project, rect.width, rect.height);
        const matches = filteredPlaces.some(p => p.id === selectedPlace.id);
        if (matches && routePreview.points.length > 1) {
            ctx.lineJoin = ctx.lineCap = 'round';
            ctx.beginPath();
            routePreview.points.forEach(([x, z], i) => {
                const point = project(x, z);
                if (i) ctx.lineTo(...point);
                else ctx.moveTo(...point);
            });
            ctx.strokeStyle = '#082943';
            ctx.lineWidth = 7;
            ctx.stroke();
            ctx.strokeStyle = '#72d8ff';
            ctx.lineWidth = 4;
            ctx.stroke();
        }
        if (zoom >= 6) for (const v of Object.values(vehicles)) {
            const [x, y] = project(v.position[0], v.position[2]);
            ctx.fillStyle = v.occupied ? '#22d3ee' : '#cbd5e1';
            ctx.fillRect(x - 2, y - 2, 4, 4);
        }
        const [px, py] = project(playerPos[0], playerPos[2]);
        ctx.beginPath();
        ctx.arc(px, py, 21, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(48,164,255,0.32)';
        ctx.fill();
        const visible: MapPin[] = [];
        const labels: number[][] = [[px - 18, py - 11, 36], [8, 20, 242], [10, rect.height - 42, 240]];
        const searching = categoryFilter !== 'all' || Boolean(query.trim());
        const priority = (p: CityPlace) => p.id === selectedPlace.id ? 2 : p.source === 'landmark' ? 1 : 0;
        const sorted = [...filteredPlaces].sort((a, b) => priority(b) - priority(a));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const place of sorted) {
            const [x, y] = project(place.position[0], place.position[2]);
            if (x < -12 || x > rect.width + 12 || y < -12 || y > rect.height + 12) continue;
            const selected = selectedPlace.id === place.id;
            const number = landmarkNumberMap.get(place.id);
            if (!selected && !number && !searching && zoom < 4) continue;
            if (!selected && labels.some(([l,t,w]) => x > l-6 && x < l+w+6 && Math.abs(y-t-11) < 16)) continue;
            if (!selected && visible.some(p => Math.hypot(p.x - x, p.y - y) < 23)) continue;
            visible.push({ id: place.id, x, y });
            const color = selected ? '#ffe1a6' : CATEGORY_MAP[place.category].color;
            const radius = selected ? 11 : number ? 9 : zoom >= 5 || searching ? 6 : 3.5;
            ctx.fillStyle = color;
            ctx.strokeStyle = '#09131f';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            if (number || selected) {
                ctx.font = '700 11px system-ui';
                ctx.fillStyle = '#071521';
                ctx.fillText(number ? String(number) : '●', x, y);
            }
            if (!selected && !searching && zoom < (number ? 4 : 8)) continue;
            ctx.font = selected ? '700 13px system-ui' : '600 11px system-ui';
            const width = Math.min(188, ctx.measureText(place.name).width + 16);
            const left = Math.max(2, Math.min(rect.width - width - 2, x - width / 2));
            const top = y < 50 ? y + 14 : y - 38;
            if (!selected && (top < 8 || top > rect.height - 36)) continue;
            if (!selected && visible.some(p => p.x > left-6 && p.x < left+width+6 && Math.abs(p.y-top-11) < 16)) continue;
            if (!selected && labels.some(([l,t,w]) => left < l+w+14 && left+width+14 > l && Math.abs(top-t) < 37)) continue;
            labels.push([left, top, width]);
            if (selected) {
                ctx.fillStyle = '#ffe1a6';
                ctx.beginPath();
                ctx.roundRect(left, top, width, 22, 5);
                ctx.fill();
            } else {
                ctx.lineWidth = 3.5;
                ctx.strokeStyle = '#102130';
                ctx.strokeText(place.name, left + width / 2, top + 11, width - 12);
            }
            ctx.fillStyle = selected ? '#0b1621' : '#f2f6fa';
            ctx.fillText(place.name, left + width / 2, top + 11, width - 12);
        }
        pins.current = visible;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-playerYaw + Math.PI);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#136ea0';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(10, 10);
        ctx.lineTo(0, 4);
        ctx.lineTo(-10, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.restore();
    }, [
        isMapOpen,
        viewMode,
        zoom,
        effectivePan,
        filteredPlaces,
        selectedPlace,
        routePreview,
        playerPos,
        playerYaw,
        vehicles,
        landmarkNumberMap,
        categoryFilter,
        query,
    ]);
    if (!isMapOpen)
        return null;
    const handleSetRoute = (place: CityPlace) => {
        audioEngine.playUiConfirm();
        const r = computeCityRoute(playerPos[0], playerPos[2], placeToRouteTarget(place), Boolean(activeVehicleId));
        setGpsDestination(place.id);
        setGpsRoute(r.points, r.distanceMeters, r.etaSeconds);
        setMapOpen(false);
    };
    const handleFastTravel = (place: CityPlace) => {
        audioEngine.playUiConfirm();
        if (place.landmarkDest) {
            fastTravelTo(place.landmarkDest);
            return;
        }
        const dx = place.position[0] - place.entrance[0];
        const dz = place.position[2] - place.entrance[1];
        fastTravelToCoords([place.entrance[0], 0.25, place.entrance[1]], Math.atan2(dx, dz));
    };
    const handleCanvasClick = (clientX: number, clientY: number) => {
        const canvas = canvasRef.current;
        if (!canvas)
            return;
        const rect = canvas.getBoundingClientRect();
        const id = nearestPin(pins.current, clientX - rect.left, clientY - rect.top);
        if (id) {
            audioEngine.playUiConfirm();
            setSelectedId(id);
        }
    };
    const resetFilters = () => {
        setQuery('');
        setCategoryFilter('all');
    };
    const [playerAtlasX, playerAtlasY] = projectWorldToAtlasPct(playerPos[0], playerPos[2]);
    const selectedAtlasCoord = ATLAS_PIN_COORDS[selectedPlace.id] ??
        projectWorldToAtlasPct(selectedPlace.position[0], selectedPlace.position[2]);
    const personalLandmarks = filteredPlaces.filter((p) => p.source === 'landmark' && isPersonalDestination(p.id));
    const otherLandmarks = filteredPlaces.filter((p) => p.source === 'landmark' && !isPersonalDestination(p.id));
    const nonLandmarkPlaces = filteredPlaces.filter((p) => p.source !== 'landmark');
    return (<ModalDialog open={isMapOpen} onClose={() => setMapOpen(false)} label="FreeCity Tactical Map" backdropClass="bg-black/92" containerClass="w-full max-w-6xl">
      <div className="hud-arch flex h-[92vh] w-full flex-col overflow-hidden border border-white/15 max-sm:h-full">
        <div className="flex flex-col gap-2 border-b border-white/10 bg-black/55 px-4 py-3 sm:px-6">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 border-l-2 border-[#e1c391] pl-3">
              <div className="font-mono-hud flex flex-wrap items-center gap-x-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e1c391]">
                <span>CITY DIRECTORY</span>
                <span className="hidden text-slate-400 sm:inline">
                  · SECTOR 01 · {blueprint.buildings.length} TOWERS · {ALL_CITY_PLACES.length} PLACES · {PLACE_CATEGORIES.length} CATEGORIES · {BUILDING_DESTINATIONS.length} LANDMARKS
                </span>
              </div>
              <h2 className="font-display text-base font-bold tracking-wider text-white uppercase sm:text-xl">
                FREE<span className="text-[#e1c391]">CITY</span>{' '}
                <span className="text-xs font-semibold text-slate-300 sm:text-base">
                  · City Districts &amp; Routes
                </span>
              </h2>
            </div>
            <button type="button" onClick={() => setMapOpen(false)} aria-label="Close city map" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:border-[#e1c391]">
              <X className="h-4 w-4"/>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-white/15 bg-black/50 p-0.5">
              <button type="button" aria-pressed={viewMode === 'atlas'} onClick={() => {
            setViewMode('atlas');
            setZoom(1);
            setPan([0, 0]);
        }} className={`font-mono-hud inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold uppercase transition ${viewMode === 'atlas' ? 'bg-[#e1c391] text-[#070a10]' : 'text-slate-300 hover:text-white'}`}>
                <ImageIcon className="h-3.5 w-3.5"/>
                Illustrated Map
              </button>
              <button type="button" aria-pressed={viewMode === 'tactical'} onClick={() => {
            setViewMode('tactical');
            setZoom(1.65);
            setPan([0, 0]);
        }} className={`font-mono-hud inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold uppercase transition ${viewMode === 'tactical' ? 'bg-[#e1c391] text-[#070a10]' : 'text-slate-300 hover:text-white'}`}>
                <Layers className="h-3.5 w-3.5"/>
                City map
              </button>
            </div>

            <div className="flex flex-1 items-center gap-1.5 sm:flex-initial">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"/>
                <input value={query} onChange={(e) => {
                const term = e.target.value;
                setQuery(term);
                if (term.trim().length >= 3 && categoryFilter !== 'favorites' && categoryFilter !== 'recent') {
                    const results = filterCityPlaces(term, categoryFilter);
                    if (results.length === 1) selectPlace(results[0].id);
                }
            }} onKeyDown={(e) => {
            if (e.key !== 'Enter' || filteredPlaces.length === 0)
                return;
            e.preventDefault();
            handleSetRoute(filteredPlaces[0]);
        }} placeholder="Place, street or district" aria-label="Search city places or categories, press Enter to set a GPS route to the top match" className="font-mono-hud min-h-[38px] w-full rounded-lg border border-white/15 bg-black/55 py-1.5 pr-3 pl-8 text-xs text-white outline-none focus:border-[#e1c391] sm:w-64"/>
              </div>
              <button type="button" aria-label="Zoom out map" onClick={() => changeZoom(1 / 1.4)} className="min-h-[38px] min-w-[38px] rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-bold text-white hover:border-[#e1c391]">
                -
              </button>
              <button type="button" aria-label="Zoom in map" onClick={() => changeZoom(1.4)} className="min-h-[38px] min-w-[38px] rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-bold text-white hover:border-[#e1c391]">
                +
              </button>
              <button type="button" onClick={() => {
            setZoom(viewMode === 'atlas' ? 1 : 1.08);
            setPan([0, 0]);
        }} className="font-mono-hud hidden min-h-[38px] rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-300 uppercase hover:border-[#e1c391] sm:inline-flex sm:items-center">
                Reset
              </button>
            </div>
          </div>

          
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button type="button" aria-pressed={categoryFilter === 'all'} onClick={() => setCategoryFilter('all')} className={`font-mono-hud min-h-[34px] shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase transition ${categoryFilter === 'all'
            ? 'border-[#e1c391] bg-[#e1c391] text-[#070a10] shadow-sm'
            : 'border-white/15 bg-white/5 text-slate-300 hover:border-white/30'}`}>
              All ({ALL_CITY_PLACES.length})
            </button>
            <button type="button" aria-pressed={categoryFilter === 'landmarks'} onClick={() => setCategoryFilter('landmarks')} className={`font-mono-hud min-h-[34px] shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase transition ${categoryFilter === 'landmarks'
            ? 'border-[#e1c391] bg-[#e1c391] text-[#070a10] shadow-sm'
            : 'border-white/15 bg-white/5 text-slate-300 hover:border-white/30'}`}>
              Landmarks ({BUILDING_DESTINATIONS.length})
            </button>
            <button type="button" aria-pressed={categoryFilter === 'favorites'} onClick={() => setCategoryFilter('favorites')} className={`font-mono-hud inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase transition ${categoryFilter === 'favorites'
            ? 'border-[#e1c391] bg-[#e1c391] text-[#070a10]'
            : 'border-white/15 bg-white/5 text-amber-200 hover:border-amber-400/60'}`}>
              <Star className="h-3 w-3" aria-hidden="true"/>
              Saved ({favorites.length})
            </button>
            <button type="button" aria-pressed={categoryFilter === 'recent'} onClick={() => setCategoryFilter('recent')} className={`font-mono-hud inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase transition ${categoryFilter === 'recent'
            ? 'border-[#22d3ee] bg-[#22d3ee] text-[#070a10]'
            : 'border-white/15 bg-white/5 text-cyan-200 hover:border-cyan-400/60'}`}>
              <Clock className="h-3 w-3" aria-hidden="true"/>
              Recent ({recentPlaces.length})
            </button>
            <button type="button" onClick={() => {
            audioEngine.playUiConfirm();
            fastTravelToCoords([-51, 0.35, 529], 0);
        }} className="font-mono-hud min-h-[34px] shrink-0 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-bold text-cyan-200 uppercase transition hover:bg-cyan-500/30">
              Beach Slides & Sea
            </button>
            <button type="button" onClick={() => {
            audioEngine.playUiConfirm();
            fastTravelToCoords([-120, 0.25, -580], Math.PI / 2);
        }} className="font-mono-hud min-h-[34px] shrink-0 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 uppercase transition hover:bg-emerald-500/30">
              Meridian High Street
            </button>
            {(query.trim() || categoryFilter !== 'all') && (
              <button type="button" onClick={resetFilters} className="font-mono-hud inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-200 uppercase hover:bg-rose-500/20">
                <RotateCcw className="h-3 w-3" aria-hidden="true"/>
                Reset
              </button>
            )}
            {PLACE_CATEGORIES.map((cat) => (<button key={cat.id} type="button" aria-pressed={categoryFilter === cat.id} onClick={() => setCategoryFilter(cat.id)} className={`font-mono-hud inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase transition ${categoryFilter === cat.id
                ? 'border-[#e1c391] bg-[#e1c391]/25 text-white ring-1 ring-[#e1c391]/60'
                : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/30'}`}>
                <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }}/>
                <span>{cat.shortLabel}</span>
                <span className="text-slate-400">({categoryCounts[cat.id]})</span>
              </button>))}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:grid lg:grid-cols-[1fr_360px]">
          <div ref={stageRef} className="relative h-[42vh] min-h-[240px] shrink-0 overflow-hidden bg-[#051f33] lg:h-full">
            <div className="absolute left-3 top-3 z-10 flex gap-1 rounded-lg border border-white/15 bg-[#08131f]/95 p-1 text-xs font-semibold text-slate-100">
              <button type="button" className="rounded px-3 py-2 hover:bg-white/15" onClick={() => focusPoint(playerPos[0], playerPos[2], 8)}>Locate me</button>
              <button type="button" className="rounded px-3 py-2 hover:bg-white/15" onClick={() => focusPoint(0, 0, 2.7)}>City</button>
              <button type="button" className="rounded px-3 py-2 hover:bg-white/15" onClick={() => focusPoint(selectedPlace.position[0], selectedPlace.position[2], 10)}>Destination</button>
            </div>
            {viewMode === 'tactical' ? (<canvas ref={canvasRef} onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                fingers.current.set(e.pointerId, [e.clientX, e.clientY]);
                if (fingers.current.size > 1) {
                    const pair = fingerPair();
                    pinch.current = { span: pair.span, zoom, x: pair.x - effectivePan[0], y: pair.y - effectivePan[1] };
                    draggingRef.current = null;
                    return;
                }
                draggingRef.current = { x: e.clientX, y: e.clientY, moved: false };
            }} onPointerMove={(e) => {
                if (!fingers.current.has(e.pointerId)) return;
                fingers.current.set(e.pointerId, [e.clientX, e.clientY]);
                if (pinch.current && fingers.current.size === 2) {
                    const pair = fingerPair();
                    const start = pinch.current;
                    const next = Math.max(0.85, Math.min(16, start.zoom * pair.span / start.span));
                    setZoom(next);
                    setPan([pair.x - start.x * next / start.zoom, pair.y - start.y * next / start.zoom]);
                    return;
                }
                if (!draggingRef.current) return;
                const dx = e.clientX - draggingRef.current.x;
                const dy = e.clientY - draggingRef.current.y;
                if (Math.abs(dx) > 3 || Math.abs(dy) > 3)
                    draggingRef.current.moved = true;
                draggingRef.current.x = e.clientX;
                draggingRef.current.y = e.clientY;
                setPan(([px, py]) => clampPanToMap([px + dx, py + dy], viewSize, mapSideCss));
            }} onPointerUp={(e) => {
                fingers.current.delete(e.pointerId);
                pinch.current = null;
                if (draggingRef.current && !draggingRef.current.moved) {
                    handleCanvasClick(e.clientX, e.clientY);
                }
                draggingRef.current = null;
            }} onPointerCancel={() => { draggingRef.current = null; fingers.current.clear(); pinch.current = null; }} onWheel={(e) => {
                e.preventDefault();
                const rect = e.currentTarget.getBoundingClientRect();
                changeZoom(e.deltaY > 0 ? 1 / 1.2 : 1.2, e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2);
            }} className="h-full w-full cursor-grab active:cursor-grabbing"/>) : (<div onPointerDown={(e) => {
                draggingRef.current = { x: e.clientX, y: e.clientY, moved: false };
            }} onPointerMove={(e) => {
                if (!draggingRef.current)
                    return;
                const dx = e.clientX - draggingRef.current.x;
                const dy = e.clientY - draggingRef.current.y;
                if (Math.abs(dx) > 3 || Math.abs(dy) > 3)
                    draggingRef.current.moved = true;
                draggingRef.current.x = e.clientX;
                draggingRef.current.y = e.clientY;
                setPan(([px, py]) => clampPanToMap([px + dx, py + dy], viewSize, mapSideCss));
            }} onPointerUp={() => {
                draggingRef.current = null;
            }} onWheel={(e) => {
                e.preventDefault();
                setZoom((z) => Math.max(0.85, Math.min(3.5, z * (e.deltaY > 0 ? 0.9 : 1.1))));
            }} className="flex h-full w-full cursor-grab items-center justify-center overflow-hidden bg-[#041827] p-2 active:cursor-grabbing">
                <div style={{
                transform: `translate(${effectivePan[0]}px, ${effectivePan[1]}px) scale(${zoom})`,
            }} className="relative aspect-square h-full max-h-full max-w-full select-none transition-transform duration-75">
                  <img src="/open-city-atlas.jpg" alt="FreeCity Illustrated Coastal Metropolis Map" draggable={false} className="h-full w-full rounded-lg object-contain shadow-2xl"/>

                  <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full">
                    <line x1={playerAtlasX} y1={playerAtlasY} x2={selectedAtlasCoord[0]} y2={selectedAtlasCoord[1]} stroke="#e1c391" strokeWidth="0.45" strokeDasharray="1.3 0.9" strokeOpacity="0.85"/>
                  </svg>

                  
                  {nonLandmarkPlaces.map((p) => {
                const [lx, ly] = projectWorldToAtlasPct(p.position[0], p.position[2]);
                const isSelected = p.id === selectedPlace.id;
                const catColor = CATEGORY_MAP[p.category].color;
                return (<button key={p.id} type="button" onClick={(e) => {
                        e.stopPropagation();
                        audioEngine.playUiConfirm();
                        setSelectedId(p.id);
                    }} title={`${p.name} · ${p.subTypeLabel}`} style={{
                        left: `${lx}%`,
                        top: `${ly}%`,
                        backgroundColor: isSelected ? '#e1c391' : catColor,
                    }} className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#070a10] shadow transition hover:scale-150 ${isSelected
                        ? 'z-25 h-4 w-4 ring-4 ring-[#e1c391]/50'
                        : categoryFilter !== 'all' || query.trim()
                            ? 'z-15 h-3 w-3 opacity-95'
                            : 'z-5 h-2 w-2 opacity-80'}`}/>);
            })}

                  
                  {filteredPlaces
                .filter((p) => p.source === 'landmark' && p.landmarkDest)
                .map((p) => {
                const d = p.landmarkDest!;
                const num = landmarkNumberMap.get(d.id) ?? 0;
                const [lx, ly] = ATLAS_PIN_COORDS[d.id] ?? projectWorldToAtlasPct(d.position[0], d.position[2]);
                const isSelected = d.id === selectedPlace.id;
                return (<button key={d.id} type="button" onClick={(e) => {
                        e.stopPropagation();
                        audioEngine.playUiConfirm();
                        setSelectedId(d.id);
                    }} title={`#${num} ${d.name}`} style={{
                        left: `${lx}%`,
                        top: `${ly}%`,
                        backgroundColor: isSelected ? '#e1c391' : d.accentColor,
                    }} className={`font-mono-hud absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#070a10] font-extrabold text-[#070a10] shadow-lg transition hover:scale-125 ${isSelected
                        ? 'z-20 h-8 w-8 text-[11px] ring-4 ring-[#e1c391]/45'
                        : 'z-10 h-7 w-7 text-[10px]'}`}>
                          {num}
                        </button>);
            })}

                  <div style={{ left: `${playerAtlasX}%`, top: `${playerAtlasY}%` }} title="Your current live position" className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2">
                    <span className="absolute -inset-2 animate-ping rounded-full bg-white/60"/>
                    <span className="relative block h-3.5 w-3.5 rounded-full border-2 border-[#070a10] bg-white shadow"/>
                  </div>
                </div>
              </div>)}

            {viewMode === 'tactical' && (<>
                <div className="font-mono-hud pointer-events-none absolute top-3 right-3 flex flex-col items-center rounded-lg border border-white/15 bg-black/75 px-2 py-1 text-[10px] font-bold text-white">
                  <span className="text-[#e1c391]">▲</span>
                  <span>N</span>
                </div>
                <details className="absolute right-3 bottom-3 rounded-lg border border-white/15 bg-[#08131f]/95 px-3 py-2 text-xs text-slate-200">
                  <summary className="cursor-pointer font-semibold text-[#e1c391]">Legend</summary>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                    <span className="flex items-center gap-1.5"><span className="h-2 w-3 bg-[#161c25] ring-1 ring-white/25"/> Asphalt Road</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-3 bg-[#366b43]"/> Park</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-3 bg-[#dcc898]"/> Beach</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-3 bg-[#17879b]"/> Ocean</span>
                  </div>
                  <div className="mt-2 border-t border-white/10 pt-2">
                    <div className="mb-1 font-bold tracking-[0.14em] text-[#e1c391] uppercase">Building Height</div>
                    <div className="h-1.5 w-full rounded-[1px]" style={{ background: 'linear-gradient(to right, #334155, #94a3b8, #f1f5f9)' }}/>
                    <div className="mt-0.5 flex justify-between text-[9px] text-slate-400">
                      <span>{BUILDING_HEIGHT_MIN_M} m</span>
                      <span>{BUILDING_HEIGHT_MAX_M} m</span>
                    </div>
                  </div>
                </details>
              </>)}

            <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1.5">
              {viewMode === 'tactical' && (<div className="font-mono-hud inline-flex items-center gap-2 rounded-lg border border-white/15 bg-black/75 px-2.5 py-1 text-[10px] text-slate-200" aria-label={`Scale bar: ${scaleBar.meters} metres`}>
                  <span className="h-1.5 border-x border-b border-[#e1c391] bg-white/10" style={{ width: `${scaleBar.widthPx}px` }}/>
                  <span className="font-bold text-[#e1c391]">0 – {scaleBar.meters.toLocaleString()} m</span>
                </div>)}
              <div className="font-mono-hud hidden rounded-lg bg-black/80 px-2.5 py-1 text-[10px] text-slate-300 sm:block">
                {viewMode === 'tactical'
            ? 'Drag to pan · Scroll or pinch to zoom'
            : 'Tap a landmark · Drag to pan'}
              </div>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto border-t border-white/10 bg-black/40 lg:border-t-0 lg:border-l">
            <PlaceInspectorCard
              place={selectedPlace}
              landmarkNumber={landmarkNumberMap.get(selectedPlace.id)}
              routePreview={routePreview}
              visitCount={selectedPlace.id in visitCounts ? visitCounts[selectedPlace.id] : undefined}
              onSetRoute={handleSetRoute}
              onFastTravel={handleFastTravel}
            />
            <DirectorySidebar
              selectedPlace={selectedPlace}
              personalLandmarks={personalLandmarks}
              otherLandmarks={otherLandmarks}
              nonLandmarkPlaces={nonLandmarkPlaces}
              filteredCount={filteredPlaces.length}
              query={query}
              favorites={favorites}
              visitedLandmarks={visitedLandmarks}
              collectedTokens={collectedTokens}
              landmarkNumberMap={landmarkNumberMap}
              onSelectPlace={selectPlace}
              onFastTravelCoords={fastTravelToCoords}
              onSpawnVehicle={spawnOrWarpVehicleNearPlayer}
              onResetFilters={resetFilters}
            />
          </div>
        </div>
      </div>
    </ModalDialog>);
}


