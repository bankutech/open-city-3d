import { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, ExternalLink, Image as ImageIcon, Layers, MapPin, Navigation, Search, X } from 'lucide-react';
import { BUILDING_DESTINATIONS, isPersonalDestination, type BuildingDestination } from '../config/destinations';
import { LANDMARK_LAYOUT } from '../config/landmarkLayout';
import { DISTRICT_INFO } from '../config/cityLayout';
import {
  BUILDING_HEIGHT_MAX_M,
  BUILDING_HEIGHT_MIN_M,
  clampPanToMap,
  getSatelliteCityMap,
  MAP_CANVAS_SIZE,
  MAP_WORLD_SPAN,
  mapPxToWorld,
  pickScaleBar,
  worldToMapPx,
} from '../navigation/mapRenderer';
import { computeCityRoute } from '../navigation/pathfinder';
import { useGameStore } from '../store/useGameStore';
import { audioEngine } from '../audio/AudioEngine';
import { fetchLandmarkStats } from '../utils/apiClient';
import { safeExternalHref } from '../utils/safeUrl';
import { getCityBlueprint } from '../world/cityData';

type MapViewMode = 'atlas' | 'tactical';

/** Calibrated overlay percentages [left%, top%] matching the 11 buildings on /open-city-atlas.jpg */
const ATLAS_PIN_COORDS: Record<string, readonly [number, number]> = Object.fromEntries(
  Object.entries(LANDMARK_LAYOUT).map(([id, entry]) => [id, entry.atlasPct]),
);

function projectWorldToAtlasPct(wx: number, wz: number): [number, number] {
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
  const tw = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(7, 13, 22, 0.82)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - tw / 2, y - 13, tw, 26, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function FullMapModal() {
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const playerPos = useGameStore((s) => s.playerPos);
  const playerYaw = useGameStore((s) => s.playerYaw);
  const activeVehicleId = useGameStore((s) => s.activeVehicleId);
  const gpsDestinationId = useGameStore((s) => s.gpsDestinationId);
  const vehicles = useGameStore((s) => s.vehicles);
  const setGpsDestination = useGameStore((s) => s.setGpsDestination);
  const setGpsRoute = useGameStore((s) => s.setGpsRoute);
  const fastTravelTo = useGameStore((s) => s.fastTravelTo);
  const fastTravelToCoords = useGameStore((s) => s.fastTravelToCoords);
  const visitedLandmarks = useGameStore((s) => s.visitedLandmarks);
  const collectedTokens = useGameStore((s) => s.collectedTokens);

  const [viewMode, setViewMode] = useState<MapViewMode>('atlas');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(gpsDestinationId ?? 'personal-hq');
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState<[number, number]>([0, 0]);
  const [viewSize, setViewSize] = useState<{ width: number; height: number }>({ width: 600, height: 600 });
  const [visitCounts, setVisitCounts] = useState<Record<string, number>>({});
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const blueprint = useMemo(() => getCityBlueprint(), []);
  const landmarkNumberMap = useMemo(() => {
    const m = new Map<string, number>();
    BUILDING_DESTINATIONS.forEach((d, idx) => m.set(d.id, idx + 1));
    return m;
  }, []);

  // Track the map stage size so pan limits and the scale bar stay correct on resize.
  useEffect(() => {
    if (!isMapOpen) return;
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      setViewSize((prev) =>
        prev.width === r.width && prev.height === r.height ? prev : { width: r.width, height: r.height },
      );
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isMapOpen, viewMode]);

  useEffect(() => {
    if (!isMapOpen) return;
    let cancelled = false;
    void fetchLandmarkStats().then((stats) => {
      if (cancelled || !stats) return;
      const map: Record<string, number> = {};
      for (const s of stats) map[s.buildingId] = s.visitCount;
      setVisitCounts(map);
    });
    return () => {
      cancelled = true;
    };
  }, [isMapOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BUILDING_DESTINATIONS;
    return BUILDING_DESTINATIONS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.district.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q),
    );
  }, [query]);

  const selectedDest = useMemo(
    () => BUILDING_DESTINATIONS.find((d) => d.id === selectedId) ?? BUILDING_DESTINATIONS[0],
    [selectedId],
  );

  const routePreview = useMemo(
    () => computeCityRoute(playerPos[0], playerPos[2], selectedDest, Boolean(activeVehicleId)),
    [playerPos, selectedDest, activeVehicleId],
  );

  // Rendered map side in CSS px. The map is square and fits the shorter viewport side.
  const mapSideCss = Math.min(viewSize.width, viewSize.height) * zoom;
  // Pan is clamped on render too, so zooming out can never leave the map stranded off screen.
  const effectivePan = clampPanToMap(pan, viewSize, mapSideCss);
  const cssPxPerMeter = mapSideCss / MAP_WORLD_SPAN;
  const scaleBar = pickScaleBar(cssPxPerMeter);

  useEffect(() => {
    if (!isMapOpen || viewMode !== 'tactical') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseMap = getSatelliteCityMap();
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(300, Math.round(rect.width * dpr));
    const H = Math.max(300, Math.round(rect.height * dpr));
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

    if (routePreview.points.length > 1) {
      ctx.strokeStyle = '#ffc23a';
      ctx.lineWidth = 5 / Math.sqrt(zoom);
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      routePreview.points.forEach(([wx, wz], idx) => {
        const [mx, my] = worldToMapPx(wx, wz);
        if (idx === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const v of Object.values(vehicles)) {
      const [vx, vy] = worldToMapPx(v.position[0], v.position[2]);
      ctx.fillStyle = v.occupied ? '#22d3ee' : '#cbd5e1';
      ctx.fillRect(vx - 4, vy - 4, 8, 8);
    }

    for (const d of filtered) {
      const [mx, my] = worldToMapPx(d.position[0], d.position[2]);
      const isSelected = d.id === selectedDest.id;
      const num = landmarkNumberMap.get(d.id) ?? 0;

      if (isSelected) {
        ctx.fillStyle = `${d.accentColor}44`;
        ctx.beginPath();
        ctx.arc(mx, my, 25, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = isSelected ? '#ffc23a' : d.accentColor;
      ctx.beginPath();
      ctx.arc(mx, my, isSelected ? 14 : 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#070a10';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#070a10';
      ctx.font = '800 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), mx, my + 0.5);

      if (isSelected || zoom >= 1.45) {
        ctx.font = '700 13px "JetBrains Mono", monospace';
        const label = `${num}. ${d.signText}`;
        const tw = ctx.measureText(label).width + 14;
        ctx.fillStyle = 'rgba(7, 11, 18, 0.9)';
        ctx.fillRect(mx - tw / 2, my - 35, tw, 20);
        ctx.fillStyle = isSelected ? '#ffc23a' : '#f8fafc';
        ctx.fillText(label, mx, my - 25);
      }
    }

    const [px, py] = worldToMapPx(playerPos[0], playerPos[2]);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0b1018';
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
  }, [isMapOpen, viewMode, zoom, effectivePan, filtered, selectedDest, routePreview, playerPos, playerYaw, vehicles, landmarkNumberMap]);

  if (!isMapOpen) return null;

  const handleSetRoute = (dest: BuildingDestination) => {
    audioEngine.playUiConfirm();
    setGpsDestination(dest.id);
    setGpsRoute(routePreview.points, routePreview.distanceMeters, routePreview.etaSeconds);
    setMapOpen(false);
  };

  const handleCanvasClick = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = canvas.width;
    const H = canvas.height;
    const baseFit = Math.min(W, H) / MAP_CANVAS_SIZE;
    const scale = baseFit * zoom;

    const sx = (clientX - rect.left) * dpr;
    const sy = (clientY - rect.top) * dpr;
    const mapX = (sx - W / 2 - effectivePan[0] * dpr) / scale + MAP_CANVAS_SIZE / 2;
    const mapY = (sy - H / 2 - effectivePan[1] * dpr) / scale + MAP_CANVAS_SIZE / 2;
    const [wx, wz] = mapPxToWorld(mapX, mapY);

    let closest: BuildingDestination | null = null;
    let bestD = 55;
    for (const d of filtered) {
      const dist = Math.hypot(wx - d.position[0], wz - d.position[2]);
      if (dist < bestD) {
        bestD = dist;
        closest = d;
      }
    }
    if (closest) {
      audioEngine.playUiConfirm();
      setSelectedId(closest.id);
    }
  };

  const [playerAtlasX, playerAtlasY] = projectWorldToAtlasPct(playerPos[0], playerPos[2]);
  const selectedAtlasCoord = ATLAS_PIN_COORDS[selectedDest.id] ?? projectWorldToAtlasPct(selectedDest.position[0], selectedDest.position[2]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-3 sm:p-5 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Open City Tactical Map"
    >
      <div className="hud-arch flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden border border-white/15">

        <div className="flex flex-col gap-2.5 border-b border-white/10 bg-black/55 px-4 py-3 sm:px-6">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 border-l-2 border-[#ffc23a] pl-3">
              <div className="font-mono-hud flex flex-wrap items-center gap-x-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#ffc23a]">
                <span>MAP OF THE LIVING COASTAL METROPOLIS</span>
                <span className="hidden text-slate-400 sm:inline">
                  // SECTOR 01 · {blueprint.buildings.length} BUILDINGS · {blueprint.props.length} PROPS · {BUILDING_DESTINATIONS.length} LANDMARKS
                </span>
              </div>
              <h2 className="font-display text-base font-bold tracking-wider text-white uppercase sm:text-xl">
                OPEN<span className="text-[#ffc23a]">CITY</span>{' '}
                <span className="text-xs font-semibold text-slate-300 sm:text-base">· City Districts &amp; Landmarks</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setMapOpen(false)}
              aria-label="Close city map"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-white hover:border-[#ffc23a]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-[2px] border border-white/15 bg-black/50 p-0.5">
              <button
                type="button"
                onClick={() => {
                  setViewMode('atlas');
                  setZoom(1);
                  setPan([0, 0]);
                }}
                className={`font-mono-hud inline-flex min-h-[34px] items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[11px] font-bold uppercase transition ${
                  viewMode === 'atlas' ? 'bg-[#ffc23a] text-[#070a10]' : 'text-slate-300 hover:text-white'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Illustrated Map
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('tactical');
                  setZoom(1.08);
                  setPan([0, 0]);
                }}
                className={`font-mono-hud inline-flex min-h-[34px] items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[11px] font-bold uppercase transition ${
                  viewMode === 'tactical' ? 'bg-[#ffc23a] text-[#070a10]' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                2D Radar GPS
              </button>
            </div>

            <div className="flex flex-1 items-center gap-1.5 sm:flex-initial">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search city…"
                  className="font-mono-hud min-h-[34px] w-full rounded-[2px] border border-white/15 bg-black/55 py-1.5 pr-3 pl-8 text-xs text-white outline-none focus:border-[#ffc23a] sm:w-64"
                />
              </div>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.85, z - 0.3))}
                className="min-h-[34px] min-w-[34px] rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-bold text-white hover:border-[#ffc23a]"
              >
                -
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3.5, z + 0.3))}
                className="min-h-[34px] min-w-[34px] rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-bold text-white hover:border-[#ffc23a]"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(viewMode === 'atlas' ? 1 : 1.08);
                  setPan([0, 0]);
                }}
                className="font-mono-hud hidden min-h-[34px] rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-300 uppercase hover:border-[#ffc23a] sm:inline-flex sm:items-center"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:grid lg:grid-cols-[1fr_340px]">
          <div ref={stageRef} className="relative h-[42vh] min-h-[240px] shrink-0 overflow-hidden bg-[#051f33] lg:h-full">
            {viewMode === 'tactical' ? (
              <canvas
                ref={canvasRef}
                onPointerDown={(e) => {
                  draggingRef.current = { x: e.clientX, y: e.clientY, moved: false };
                }}
                onPointerMove={(e) => {
                  if (!draggingRef.current) return;
                  const dx = e.clientX - draggingRef.current.x;
                  const dy = e.clientY - draggingRef.current.y;
                  if (Math.abs(dx) > 3 || Math.abs(dy) > 3) draggingRef.current.moved = true;
                  draggingRef.current.x = e.clientX;
                  draggingRef.current.y = e.clientY;
                  setPan(([px, py]) =>
                    clampPanToMap([px + dx, py + dy], viewSize, mapSideCss),
                  );
                }}
                onPointerUp={(e) => {
                  if (draggingRef.current && !draggingRef.current.moved) {
                    handleCanvasClick(e.clientX, e.clientY);
                  }
                  draggingRef.current = null;
                }}
                onWheel={(e) => {
                  e.preventDefault();
                  setZoom((z) => Math.max(0.85, Math.min(3.5, z * (e.deltaY > 0 ? 0.9 : 1.1))));
                }}
                className="h-full w-full cursor-grab active:cursor-grabbing"
              />
            ) : (
              <div
                onPointerDown={(e) => {
                  draggingRef.current = { x: e.clientX, y: e.clientY, moved: false };
                }}
                onPointerMove={(e) => {
                  if (!draggingRef.current) return;
                  const dx = e.clientX - draggingRef.current.x;
                  const dy = e.clientY - draggingRef.current.y;
                  if (Math.abs(dx) > 3 || Math.abs(dy) > 3) draggingRef.current.moved = true;
                  draggingRef.current.x = e.clientX;
                  draggingRef.current.y = e.clientY;
                  setPan(([px, py]) =>
                    clampPanToMap([px + dx, py + dy], viewSize, mapSideCss),
                  );
                }}
                onPointerUp={() => {
                  draggingRef.current = null;
                }}
                onWheel={(e) => {
                  e.preventDefault();
                  setZoom((z) => Math.max(0.85, Math.min(3.5, z * (e.deltaY > 0 ? 0.9 : 1.1))));
                }}
                className="flex h-full w-full cursor-grab items-center justify-center overflow-hidden bg-[#041827] p-2 active:cursor-grabbing"
              >
                <div
                  style={{
                    transform: `translate(${effectivePan[0]}px, ${effectivePan[1]}px) scale(${zoom})`,
                  }}
                  className="relative aspect-square h-full max-h-full max-w-full select-none transition-transform duration-75"
                >
                  <img
                    src="/open-city-atlas.jpg"
                    alt="Open City Illustrated Coastal Metropolis Map"
                    draggable={false}
                    className="h-full w-full rounded-[2px] object-contain shadow-2xl"
                  />

                  {/* Subtle dashed GPS preview connector onto selected building */}
                  <svg
                    viewBox="0 0 100 100"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    <line
                      x1={playerAtlasX}
                      y1={playerAtlasY}
                      x2={selectedAtlasCoord[0]}
                      y2={selectedAtlasCoord[1]}
                      stroke="#ffc23a"
                      strokeWidth="0.45"
                      strokeDasharray="1.3 0.9"
                      strokeOpacity="0.85"
                    />
                  </svg>

                  {/* Interactive clickable numbered landmark pins #1..#11 aligned on the poster */}
                  {filtered.map((d) => {
                    const num = landmarkNumberMap.get(d.id) ?? 0;
                    const [lx, ly] = ATLAS_PIN_COORDS[d.id] ?? projectWorldToAtlasPct(d.position[0], d.position[2]);
                    const isSelected = d.id === selectedDest.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          audioEngine.playUiConfirm();
                          setSelectedId(d.id);
                        }}
                        title={`#${num} ${d.name}`}
                        style={{
                          left: `${lx}%`,
                          top: `${ly}%`,
                          backgroundColor: isSelected ? '#ffc23a' : d.accentColor,
                        }}
                        className={`font-mono-hud absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#070a10] font-extrabold text-[#070a10] shadow-lg transition hover:scale-125 ${
                          isSelected
                            ? 'z-20 h-8 w-8 text-[11px] ring-4 ring-[#ffc23a]/45'
                            : 'z-10 h-7 w-7 text-[10px]'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}

                  {/* Live player beacon projected onto the illustrated map */}
                  <div
                    style={{ left: `${playerAtlasX}%`, top: `${playerAtlasY}%` }}
                    title="Your current live position"
                    className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
                  >
                    <span className="absolute -inset-2 animate-ping rounded-full bg-white/60" />
                    <span className="relative block h-3.5 w-3.5 rounded-full border-2 border-[#070a10] bg-white shadow" />
                  </div>
                </div>
              </div>
            )}

            {viewMode === 'tactical' && (
              <>
                <div className="font-mono-hud pointer-events-none absolute top-3 right-3 flex flex-col items-center rounded-[2px] border border-white/15 bg-black/75 px-2 py-1 text-[10px] font-bold text-white">
                  <span className="text-[#ffc23a]">▲</span>
                  <span>N</span>
                </div>
                <div className="font-mono-hud pointer-events-none absolute right-3 bottom-3 hidden rounded-[2px] border border-white/15 bg-black/80 px-3 py-2 text-[10px] text-slate-200 md:block">
                  <div className="mb-1.5 font-bold tracking-[0.14em] text-[#ffc23a] uppercase">Legend</div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                    <span className="flex items-center gap-1.5"><span className="h-2 w-3 bg-[#161c25] ring-1 ring-white/25" /> Asphalt Road</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-3 bg-[#366b43]" /> Park</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-3 bg-[#dcc898]" /> Beach</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-3 bg-[#17879b]" /> Ocean</span>
                  </div>
                  <div className="mt-2 border-t border-white/10 pt-2">
                    <div className="mb-1 font-bold tracking-[0.14em] text-[#ffc23a] uppercase">Building Height</div>
                    <div className="h-1.5 w-full rounded-[1px]" style={{ background: 'linear-gradient(to right, #334155, #94a3b8, #f1f5f9)' }} />
                    <div className="mt-0.5 flex justify-between text-[9px] text-slate-400">
                      <span>{BUILDING_HEIGHT_MIN_M} m</span>
                      <span>{BUILDING_HEIGHT_MAX_M} m</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1.5">
              {viewMode === 'tactical' && (
                <div
                  className="font-mono-hud inline-flex items-center gap-2 rounded-[2px] border border-white/15 bg-black/75 px-2.5 py-1 text-[10px] text-slate-200"
                  aria-label={`Scale bar: ${scaleBar.meters} metres`}
                >
                  <span
                    className="h-1.5 border-x border-b border-[#ffc23a] bg-white/10"
                    style={{ width: `${scaleBar.widthPx}px` }}
                  />
                  <span className="font-bold text-[#ffc23a]">0 – {scaleBar.meters.toLocaleString()} m</span>
                </div>
              )}
              <div className="font-mono-hud hidden rounded-[2px] bg-black/80 px-2.5 py-1 text-[10px] text-slate-300 sm:block">
                {viewMode === 'tactical'
                  ? 'Drag to pan · Scroll/pinch to zoom · Tap numbered pin 1–11'
                  : 'Tap pins 1–11 · Drag to pan · Pinch to zoom'}
              </div>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto border-t border-white/10 bg-black/40 lg:border-t-0 lg:border-l">
            <div className="border-b border-white/10 p-4">
              <div className="font-mono-hud flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffc23a]">
                <MapPin className="h-3.5 w-3.5" />
                <span>#{landmarkNumberMap.get(selectedDest.id)} · {DISTRICT_INFO[selectedDest.district].name}</span>
              </div>
              <h3 className="font-display mt-1 text-lg font-bold tracking-wide text-white uppercase">
                {selectedDest.name}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{selectedDest.description}</p>

              <div className="font-mono-hud mt-3 flex items-center justify-between rounded-[2px] border border-white/10 bg-white/5 px-3 py-2 text-xs">
                <span className="text-slate-400">GPS ROUTE</span>
                <span className="font-bold text-[#ffc23a]">
                  {routePreview.distanceMeters} m · ~{routePreview.etaSeconds} s
                </span>
              </div>
              {selectedDest.id in visitCounts && (
                <div className="font-mono-hud mt-1.5 flex items-center justify-between rounded-[2px] border border-white/10 bg-white/5 px-3 py-1.5 text-[11px]">
                  <span className="text-slate-400">SERVER VISITS</span>
                  <span className="font-bold text-emerald-300 tabular-nums">
                    {visitCounts[selectedDest.id]} RECORDED
                  </span>
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleSetRoute(selectedDest)}
                  className="font-mono-hud inline-flex items-center justify-center gap-1.5 rounded-[2px] bg-[#ffc23a] px-3 py-2 text-xs font-bold text-[#070a10] uppercase hover:brightness-110"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Set GPS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    fastTravelTo(selectedDest);
                  }}
                  className="font-mono-hud inline-flex items-center justify-center gap-1.5 rounded-[2px] border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-white uppercase hover:border-[#ffc23a]"
                >
                  <Compass className="h-3.5 w-3.5 text-[#ffc23a]" />
                  Fast Travel
                </button>
              </div>
              <a
                href={safeExternalHref(selectedDest.websiteUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-hud mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-[2px] border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 uppercase hover:border-white/30"
              >
                Open Website <ExternalLink className="h-3.5 w-3.5" />
              </a>

              {/* Explorer Passport Summary */}
              <div className="font-mono-hud mt-3 flex items-center justify-between rounded-[2px] border border-[#ffc23a]/30 bg-[#ffc23a]/10 px-3 py-2 text-[10px] font-bold uppercase">
                <span className="text-[#ffc23a]">PASSPORT: {visitedLandmarks.length}/11 LANDMARKS</span>
                <span className="text-cyan-300">{collectedTokens.length}/8 TOKENS</span>
              </div>

              {/* Quick District & Waterfront Jumps */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[
                  { label: 'Skywatch Tower', pos: [-120, 0.2, 463.8] as [number, number, number], yaw: 0 },
                  { label: 'Bayview Heliport', pos: [240, 0.25, 483.0] as [number, number, number], yaw: Math.PI },
                  { label: 'Suburbs', pos: [-420, 0.35, -240] as [number, number, number], yaw: Math.PI / 2 },
                  { label: 'Ferris Wheel', pos: [14, 0.45, 530] as [number, number, number], yaw: 0 },
                  { label: 'Harbor Boat', pos: [180, 0.72, 646] as [number, number, number], yaw: 0 },
                  { label: 'City Park', pos: [-120, 0.35, 148] as [number, number, number], yaw: Math.PI },
                  { label: 'Bayview Bridge', pos: [-300, 0.35, 745] as [number, number, number], yaw: 0 },
                ].map((spot) => (
                  <button
                    key={spot.label}
                    type="button"
                    onClick={() => {
                      audioEngine.playUiConfirm();
                      fastTravelToCoords(spot.pos, spot.yaw);
                    }}
                    className="font-mono-hud rounded-[2px] border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-semibold text-slate-200 uppercase hover:border-cyan-400 hover:text-cyan-300"
                  >
                    {spot.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="min-h-[190px] flex-1 space-y-1.5 overflow-y-auto p-3">
              {(['Personal', 'Other'] as const).map((section) => {
                const items = filtered.filter((d) => isPersonalDestination(d.id) === (section === 'Personal'));
                if (items.length === 0) return null;
                return (
                  <div key={section} className="space-y-1.5">
                    <div className="font-mono-hud flex items-center justify-between px-1 pt-1 text-[10px] font-bold tracking-widest text-[#ffc23a] uppercase">
                      <span>{section}</span>
                      <span className="text-slate-500">{items.length}</span>
                    </div>
                    {items.map((d) => {
                      const num = landmarkNumberMap.get(d.id) ?? 0;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setSelectedId(d.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-[2px] border px-3 py-2 text-left transition ${
                            d.id === selectedDest.id
                              ? 'border-[#ffc23a] bg-[#ffc23a]/15 text-white'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className="font-mono-hud flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold text-[#070a10]"
                              style={{ backgroundColor: d.accentColor }}
                            >
                              {num}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 truncate text-xs font-bold">
                                <span className="truncate">{d.name}</span>
                                {visitedLandmarks.includes(d.id) && (
                                  <span className="font-mono-hud shrink-0 text-[9px] text-emerald-300">✓</span>
                                )}
                              </div>
                              <div className="font-mono-hud truncate text-[10px] text-slate-400">{d.category}</div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
