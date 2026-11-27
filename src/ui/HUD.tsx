import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Camera,
  Cloud,
  CloudLightning,
  CloudRain,
  Compass,
  Eye,
  LogOut,
  Map as MapIcon,
  MessageSquare,
  Radio,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { DISTRICT_INFO } from '../config/cityLayout';
import { getSatelliteCityMap, MAP_WORLD_SPAN, worldToMapPx } from '../navigation/mapRenderer';
import {
  HOLOGRAM_MODES,
  useGameStore,
  type CameraPerspective,
  type WeatherType,
} from '../store/useGameStore';
import { audioEngine } from '../audio/AudioEngine';
import { getStationMeta } from '../audio/MusicComposer';
import { livePedestrians } from '../vehicles/liveMotion';
import { RESIDENT_INDEX } from '../social/persona';
import {
  getConversationHistory,
  subscribeConversations,
} from '../social/conversationDirector';

export function formatClock24h(hourFloat: number) {
  const hNorm = ((hourFloat % 24) + 24) % 24;
  const totalSec = Math.round(hNorm * 3600) % 86400;
  const hh = Math.floor(totalSec / 3600);
  const mm = Math.floor((totalSec % 3600) / 60);
  const ss = totalSec % 60;
  const label =
    hNorm >= 4.8 && hNorm < 5.7
      ? 'DAWN'
      : hNorm >= 5.7 && hNorm < 7.3
        ? 'SUNRISE'
        : hNorm >= 7.3 && hNorm < 10.5
          ? 'MORNING'
          : hNorm >= 10.5 && hNorm < 16.5
            ? 'DAYLIGHT'
            : hNorm >= 16.5 && hNorm < 17.6
              ? 'GOLDEN HR'
              : hNorm >= 17.6 && hNorm < 18.9
                ? 'SUNSET'
                : hNorm >= 18.9 && hNorm < 20.1
                  ? 'TWILIGHT'
                  : 'NIGHT';
  return {
    clock: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    clockWithSec: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`,
    label,
  };
}

function WeatherBadge({ weather }: { weather: WeatherType }) {
  const Icon =
    weather === 'storm'
      ? CloudLightning
      : weather === 'rain' || weather === 'heavy-rain'
        ? CloudRain
        : weather === 'cloudy' || weather === 'fog'
          ? Cloud
          : Sun;
  const labels: Record<WeatherType, string> = {
    clear: 'CLEAR',
    cloudy: 'OVERCAST',
    rain: 'RAIN',
    'heavy-rain': 'HEAVY RAIN',
    fog: 'COASTAL FOG',
    storm: 'STORM',
  };
  return (
    <span className="font-mono-hud inline-flex items-center gap-1.5 text-[10px] tracking-[0.12em] text-slate-300 uppercase">
      <Icon className="h-3 w-3 text-[#ffc23a]" />
      {labels[weather]}
    </span>
  );
}

export function HUD() {
  const [commsOpen, setCommsOpen] = useState(false);
  const [clockOpen, setClockOpen] = useState(false);
  const [promptHidden, setPromptHidden] = useState(false);
  const commsHistory = useSyncExternalStore(
    subscribeConversations,
    getConversationHistory,
    getConversationHistory,
  );
  const introPlaying = useGameStore((s) => s.introPlaying);
  const activeInteriorId = useGameStore((s) => s.activeInteriorId);
  const personalHqFloor = useGameStore((s) => s.personalHqFloor);
  const currentDistrict = useGameStore((s) => s.currentDistrict);
  const currentStreet = useGameStore((s) => s.currentStreet);
  const weather = useGameStore((s) => s.weather);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const autoTimeCycle = useGameStore((s) => s.autoTimeCycle);
  const syncRealTime = useGameStore((s) => s.syncRealTime);
  const setTimeOfDay = useGameStore((s) => s.setTimeOfDay);
  const setAutoTimeCycle = useGameStore((s) => s.setAutoTimeCycle);
  const setSyncRealTime = useGameStore((s) => s.setSyncRealTime);
  const fps = useGameStore((s) => s.fps);
  void fps;
  const cameraPerspective = useGameStore((s) => s.cameraPerspective);
  const activePrompt = useGameStore((s) => s.activePrompt);
  const activeVehicleId = useGameStore((s) => s.activeVehicleId);
  const vehicles = useGameStore((s) => s.vehicles);
  const vehicleSpeedKmh = useGameStore((s) => s.vehicleSpeedKmh);
  const vehicleGear = useGameStore((s) => s.vehicleGear);
  const headlightsOn = useGameStore((s) => s.headlightsOn);
  const gpsDestinationId = useGameStore((s) => s.gpsDestinationId);
  const gpsDistanceMeters = useGameStore((s) => s.gpsDistanceMeters);
  const gpsEtaSeconds = useGameStore((s) => s.gpsEtaSeconds);
  const transitionLabel = useGameStore((s) => s.transitionLabel);
  const musicStation = useGameStore((s) => s.musicStation);
  const muted = useGameStore((s) => s.muted);
  const photoMode = useGameStore((s) => s.photoMode);
  const togglePhotoMode = useGameStore((s) => s.togglePhotoMode);
  const collectedTokens = useGameStore((s) => s.collectedTokens);
  const visitedLandmarks = useGameStore((s) => s.visitedLandmarks);
  const rewardToast = useGameStore((s) => s.rewardToast);
  const setRewardToast = useGameStore((s) => s.setRewardToast);
  const hologramMode = useGameStore((s) => s.hologramMode);
  const setHologramMode = useGameStore((s) => s.setHologramMode);
  const ridingFerris = useGameStore((s) => s.ridingFerris);
  const boatingActive = useGameStore((s) => s.boatingActive);
  const isCrouching = useGameStore((s) => s.isCrouching);
  const seatedLabel = useGameStore((s) => s.seatedLabel);

  const promptKey = activePrompt ? `${activePrompt.actionType}:${activePrompt.targetId}` : '';
  useEffect(() => {
    setPromptHidden(false);
    if (!promptKey) return;
    const hideAfterMs =
      activePrompt?.actionType === 'stand-up'
        ? 2600
        : activePrompt?.actionType === 'sit-seat'
          ? 3600
          : 4800;
    const timer = globalThis.setTimeout(() => setPromptHidden(true), hideAfterMs);
    return () => globalThis.clearTimeout(timer);
  }, [promptKey, activePrompt?.actionType]);

  useEffect(() => {
    if (!rewardToast) return;
    const timer = window.setTimeout(() => setRewardToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [rewardToast, setRewardToast]);

  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const setPaused = useGameStore((s) => s.setPaused);
  const setCameraPerspective = useGameStore((s) => s.setCameraPerspective);
  const exitBuilding = useGameStore((s) => s.exitBuilding);
  const cycleMusicStation = useGameStore((s) => s.cycleMusicStation);
  const triggerAction = useGameStore((s) => s.triggerAction);
  const triggerVehicleToggle = useGameStore((s) => s.triggerVehicleToggle);

  const minimapRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (introPlaying || activeInteriorId) return;
    const mapCanvas = getSatelliteCityMap();
    let raf = 0;
    const renderMinimap = () => {
      const canvas = minimapRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const s = useGameStore.getState();
          const W = canvas.width;
          const H = canvas.height;
          const [px, , pz] = s.playerPos;
          const zoom = 0.42;
          const mapPxPerMeter = mapCanvas.width / MAP_WORLD_SPAN;
          const [pMapX, pMapY] = worldToMapPx(px, pz);

          ctx.clearRect(0, 0, W, H);
          ctx.fillStyle = '#071422';
          ctx.fillRect(0, 0, W, H);

          const halfViewMapPx = (W / 2 / zoom) * mapPxPerMeter;
          ctx.drawImage(
            mapCanvas,
            pMapX - halfViewMapPx,
            pMapY - halfViewMapPx,
            halfViewMapPx * 2,
            halfViewMapPx * 2,
            0,
            0,
            W,
            H,
          );

          ctx.save();
          ctx.translate(W / 2, H / 2);

          const toMapX = (wx: number) => (wx - px) * zoom;
          const toMapY = (wz: number) => (wz - pz) * zoom;

          if (s.gpsRoutePoints.length > 1) {
            ctx.strokeStyle = '#ffc23a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            s.gpsRoutePoints.forEach(([rx, rz], idx) => {
              const mx = toMapX(rx);
              const my = toMapY(rz);
              if (idx === 0) ctx.moveTo(mx, my);
              else ctx.lineTo(mx, my);
            });
            ctx.stroke();
          }

          for (const d of BUILDING_DESTINATIONS) {
            const mx = toMapX(d.position[0]);
            const my = toMapY(d.position[2]);
            if (Math.abs(mx) > W * 0.65 || Math.abs(my) > H * 0.65) continue;
            ctx.fillStyle = d.accentColor;
            ctx.beginPath();
            ctx.arc(mx, my, d.id === s.gpsDestinationId ? 5 : 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#0b1018';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }

          ctx.fillStyle = '#94a3b8';
          for (const v of Object.values(s.vehicles)) {
            if (v.occupied) continue;
            const vx = toMapX(v.position[0]);
            const vy = toMapY(v.position[2]);
            if (Math.abs(vx) > W * 0.55 || Math.abs(vy) > H * 0.55) continue;
            ctx.fillRect(vx - 1.5, vy - 1.5, 3, 3);
          }

          if (livePedestrians.count > RESIDENT_INDEX) {
            const rx = livePedestrians.x[RESIDENT_INDEX];
            const rz = livePedestrians.z[RESIDENT_INDEX];
            if (Number.isFinite(rx) && Number.isFinite(rz)) {
              const mx = toMapX(rx);
              const my = toMapY(rz);
              if (Math.abs(mx) <= W * 0.6 && Math.abs(my) <= H * 0.6) {
                ctx.fillStyle = '#34d399';
                ctx.beginPath();
                ctx.arc(mx, my, 3.6, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#0b1018';
                ctx.lineWidth = 1.2;
                ctx.stroke();
              }
            }
          }

          ctx.rotate(-s.playerYaw + Math.PI);
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#0b1018';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(0, -7.5);
          ctx.lineTo(5, 5.5);
          ctx.lineTo(0, 2.5);
          ctx.lineTo(-5, 5.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.restore();
        }
      }
      raf = requestAnimationFrame(renderMinimap);
    };
    raf = requestAnimationFrame(renderMinimap);
    return () => cancelAnimationFrame(raf);
  }, [introPlaying, activeInteriorId]);

  if (introPlaying) return null;

  if (photoMode) {
    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex items-end justify-end p-4">
        <button
          type="button"
          onClick={() => togglePhotoMode()}
          className="font-mono-hud pointer-events-auto inline-flex items-center gap-2 rounded-[2px] border border-[#ffc23a]/50 bg-black/75 px-3.5 py-2 text-[11px] font-bold tracking-wider text-white uppercase backdrop-blur-sm hover:border-[#ffc23a]"
        >
          <Camera className="h-3.5 w-3.5 text-[#ffc23a]" />
          PHOTO MODE · [P] RESTORE HUD
        </button>
      </div>
    );
  }

  const { clockWithSec, label: timeLabel } = formatClock24h(timeOfDay);
  const districtMeta = DISTRICT_INFO[currentDistrict];
  const activeDest = BUILDING_DESTINATIONS.find((d) => d.id === activeInteriorId);
  const gpsDest = BUILDING_DESTINATIONS.find((d) => d.id === gpsDestinationId);
  const activeVehicle = activeVehicleId ? vehicles[activeVehicleId] : null;
  const speedBarPct = Math.min(100, Math.round((vehicleSpeedKmh / 160) * 100));
  const stationMeta = getStationMeta(musicStation);
  const musicActive = musicStation !== 'off' && !muted;

  const cycleCamera = () => {
    const order: CameraPerspective[] = ['third-person', 'first-person', 'aerial', 'cinematic'];
    const next = order[(order.indexOf(cameraPerspective) + 1) % order.length];
    setCameraPerspective(next);
  };

  return (
    <>
      {cameraPerspective === 'first-person' && !activeVehicleId && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="h-1.5 w-1.5 rounded-full bg-white/85 ring-2 ring-black/45" />
        </div>
      )}

      {transitionLabel && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#05080e]/90 backdrop-blur-md">
          <div className="border-l-2 border-[#ffc23a] pl-5 text-left">
            <div className="font-mono-hud text-[11px] font-medium tracking-[0.26em] text-[#ffc23a] uppercase">
              OPENCITY // TRANSIT
            </div>
            <div className="font-display mt-1 text-2xl font-bold tracking-[0.12em] text-white uppercase sm:text-3xl">
              {transitionLabel}
            </div>
          </div>
        </div>
      )}

      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-6">
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 flex-col items-start gap-1.5">
            <div className="hud-arch pointer-events-auto relative max-w-[44vw] border-l-2 border-l-[#ffc23a] px-2.5 py-1.5 sm:max-w-none sm:px-3.5 sm:py-2">
              <span className="pointer-events-none absolute top-0 right-0 h-1.5 w-1.5 border-t border-r border-white/30" />
              <div className="font-display truncate text-xs font-bold tracking-[0.12em] text-white uppercase sm:text-base sm:tracking-[0.14em]">
                {activeInteriorId && activeDest
                  ? `${activeDest.signText}${activeDest.id === 'personal-hq' ? ` · FL ${personalHqFloor}` : ''}`
                  : districtMeta.name}
              </div>
              <div className="font-mono-hud mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] tracking-[0.08em] text-slate-300 uppercase sm:gap-x-2.5 sm:text-[10px] sm:tracking-[0.09em]">
                <span className="truncate text-[#ffc23a]">
                  {activeInteriorId ? 'INTERIOR FLOOR' : ridingFerris ? 'BAYVIEW FERRIS WHEEL' : boatingActive ? 'BAYVIEW CRUISER' : currentStreet}
                </span>
                {seatedLabel && (
                  <span className="inline-flex items-center gap-1 text-cyan-300">
                    <span className="text-white/25">//</span>
                    SEATED · {seatedLabel}
                  </span>
                )}
                {!seatedLabel && isCrouching && (
                  <span className="inline-flex items-center gap-1 text-cyan-300">
                    <span className="text-white/25">//</span>
                    CROUCHING
                  </span>
                )}
                {!activeInteriorId && (
                  <span className="hidden items-center gap-x-2 sm:inline-flex">
                    <span className="text-white/25">//</span>
                    <WeatherBadge weather={weather} />
                  </span>
                )}
                <span className="hidden items-center gap-x-1.5 text-cyan-300 md:inline-flex">
                  <span className="text-white/25">//</span>
                  <Sparkles className="h-3 w-3 text-[#ffc23a]" />
                  {visitedLandmarks.length}/11 · {collectedTokens.length}/8
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                audioEngine.playUiConfirm();
                setClockOpen((v) => !v);
              }}
              aria-expanded={clockOpen}
              aria-label="Open 24-Hour Sky and Clock Controls"
              className={`hud-arch font-mono-hud pointer-events-auto inline-flex min-h-10 items-center gap-1.5 px-2.5 text-[10px] font-semibold tracking-[0.08em] text-white transition hover:border-[#ffc23a] sm:hidden ${
                clockOpen ? 'border-[#ffc23a]' : ''
              }`}
            >
              <Sun className="h-3.5 w-3.5 text-[#ffc23a]" />
              <span className="tabular-nums">{clockWithSec.slice(0, 5)}</span>
              <span className="text-[#ffc23a]">{timeLabel}</span>
            </button>
          </div>

          <div className="pointer-events-auto flex shrink-0 items-stretch gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiConfirm();
                setClockOpen((v) => !v);
              }}
              aria-expanded={clockOpen}
              title="Open 24-Hour Time & Sunrise/Sunset Controls (or press T)"
              className={`hud-arch font-mono-hud hidden min-h-10 flex-col justify-center px-3 py-1.5 text-right transition hover:border-[#ffc23a] sm:flex ${
                clockOpen ? 'border-[#ffc23a]' : ''
              }`}
            >
              <div className="tabular-nums text-[11px] font-semibold tracking-[0.1em] text-white">
                {clockWithSec} <span className="text-[#ffc23a]">{timeLabel}</span>
              </div>
              <div className="tabular-nums text-[9px] tracking-[0.12em] text-slate-400">
                24H {syncRealTime ? 'LIVE CLOCK' : autoTimeCycle ? 'AUTO CYCLE' : 'MANUAL'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                audioEngine.resume();
                audioEngine.playUiConfirm();
                cycleMusicStation();
              }}
              title={`Radio: ${stationMeta.name} (Press R to switch)`}
              aria-label={`Switch music station (current: ${muted ? 'Muted' : stationMeta.name})`}
              className="font-mono-hud game-btn !px-2 text-[11px] font-medium tracking-[0.1em] uppercase sm:!px-3"
            >
              <Radio
                className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5"
                style={{ color: musicActive ? stationMeta.accent : '#64748b' }}
              />
              <span className="hidden lg:inline">
                {muted ? 'MUTED' : stationMeta.shortName}
              </span>
            </button>

            {activeInteriorId ? (
              <button
                type="button"
                onClick={exitBuilding}
                className="font-mono-hud game-btn !px-2.5 text-[11px] font-semibold tracking-[0.12em] uppercase sm:!px-3"
              >
                <LogOut className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span>Exit</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={cycleCamera}
                  title="Switch Camera Perspective (V)"
                  className="font-mono-hud game-btn group hidden !px-2 text-[11px] font-medium tracking-[0.1em] uppercase sm:inline-flex sm:!px-3"
                >
                  <Eye className="h-3.5 w-3.5 text-[#ffc23a]" />
                  <span className="hidden md:inline">{cameraPerspective.replace('-', ' ')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMapOpen(true)}
                  title="Open City Map (M)"
                  className="font-mono-hud game-btn !px-2 text-[11px] font-medium tracking-[0.1em] uppercase sm:!px-3"
                >
                  <MapIcon className="h-4 w-4 text-[#ffc23a] sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">Map</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                audioEngine.resume();
                audioEngine.playUiConfirm();
                setCommsOpen((prev) => !prev);
              }}
              aria-expanded={commsOpen}
              aria-label="Toggle city resident dialogue log"
              title="Overheard City Dialogue & Maya Log"
              className={`font-mono-hud game-btn relative !px-2 text-[11px] font-medium tracking-[0.1em] uppercase sm:!px-3 ${
                commsOpen ? 'border-[#ffc23a] text-[#ffc23a]' : ''
              }`}
            >
              <MessageSquare className="h-4 w-4 text-[#34d399] sm:h-3.5 sm:w-3.5" />
              <span className="hidden md:inline">Log</span>
              {commsHistory.length > 0 && (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#34d399] sm:hidden" />
                  <span className="font-mono-hud ml-0.5 hidden rounded-[2px] bg-[#34d399]/20 px-1 text-[9px] font-bold text-[#34d399] sm:inline">
                    {commsHistory.length}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                audioEngine.playUiConfirm();
                togglePhotoMode();
              }}
              title="Toggle Photo Mode HUD (P)"
              aria-label="Toggle Photo Mode"
              className="font-mono-hud game-btn hidden !px-2.5 text-[11px] font-medium tracking-[0.1em] uppercase sm:inline-flex"
            >
              <Camera className="h-3.5 w-3.5 text-cyan-300" />
            </button>

            <button
              type="button"
              onClick={() => setPaused(true)}
              title="Settings & World Menu (ESC)"
              aria-label="Open settings and world menu"
              className="font-mono-hud game-btn !px-2 text-[11px] font-medium tracking-[0.1em] uppercase sm:!px-3"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#ffc23a] sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>
        </div>

        {clockOpen && (
          <aside
            aria-label="24-Hour Sky & Time Controls"
            className="hud-arch pointer-events-auto fixed top-[112px] right-3 left-3 z-30 border-r-2 border-r-[#ffc23a] p-3.5 sm:left-auto sm:top-[82px] sm:right-6 sm:w-80 md:top-24"
          >
            <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-1.5">
              <span className="font-mono-hud text-[10px] font-bold tracking-[0.14em] text-[#ffc23a] uppercase">
                24H SKY &amp; SOLAR CLOCK
              </span>
              <span className="font-mono-hud tabular-nums text-[11px] font-bold text-white">
                {clockWithSec} ({timeLabel})
              </span>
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
                  className="font-mono-hud rounded-[2px] border border-white/15 bg-white/5 py-1.5 text-[10px] font-semibold text-white uppercase hover:border-[#ffc23a] hover:text-[#ffc23a]"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <input
              type="range"
              aria-label="24-hour time slider"
              min={0}
              max={23.95}
              step={0.05}
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
              className="mt-3 w-full accent-[#ffc23a]"
            />
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiConfirm();
                  if (syncRealTime) setSyncRealTime(false);
                  setAutoTimeCycle(!autoTimeCycle);
                }}
                className={`font-mono-hud rounded-[2px] border py-1.5 text-[10px] font-bold uppercase ${
                  autoTimeCycle && !syncRealTime
                    ? 'border-[#ffc23a] bg-[#ffc23a] text-[#070a10]'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                Auto 24h: {autoTimeCycle && !syncRealTime ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiConfirm();
                  const next = !syncRealTime;
                  setSyncRealTime(next);
                  if (next) {
                    const d = new Date();
                    useGameStore.setState({
                      timeOfDay: d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600,
                    });
                  }
                }}
                className={`font-mono-hud rounded-[2px] border py-1.5 text-[10px] font-bold uppercase ${
                  syncRealTime
                    ? 'border-cyan-400 bg-cyan-400 text-[#070a10]'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                Real Clock: {syncRealTime ? 'ON' : 'OFF'}
              </button>
            </div>
          </aside>
        )}

        {commsOpen && (
          <aside
            aria-label="Nearby city conversation log"
            className="hud-arch pointer-events-auto fixed top-[66px] left-3 z-20 max-h-60 w-[min(320px,calc(100vw-112px))] overflow-hidden border-l-2 border-l-[#34d399] p-3 sm:top-[82px] sm:left-6 sm:w-80 md:top-24"
          >
            <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
              <span className="font-mono-hud text-[10px] font-bold tracking-[0.14em] text-[#34d399] uppercase">
                Street Comms & Maya Log
              </span>
              <span className="font-mono-hud text-[9px] text-slate-400">
                {commsHistory.length} RECORDED
              </span>
            </div>
            {commsHistory.length === 0 ? (
              <p className="text-[11px] leading-relaxed text-slate-400">
                Walk near sidewalks or visit Maya on the café plaza (green pin on radar) to pick up street chatter.
              </p>
            ) : (
              <ul className="max-h-44 space-y-1.5 overflow-y-auto pr-1 text-[11px]">
                {commsHistory.map((entry) => (
                  <li
                    key={entry.id}
                    className={`rounded-[2px] border px-2 py-1.5 ${
                      entry.isResident
                        ? 'border-[#34d399]/40 bg-[#34d399]/10'
                        : 'border-white/10 bg-black/35'
                    }`}
                  >
                    <div className="font-mono-hud flex items-center justify-between text-[9px] uppercase">
                      <span className={entry.isResident ? 'font-bold text-[#34d399]' : 'font-semibold text-[#ffc23a]'}>
                        {entry.speakerName} · {entry.role}
                      </span>
                      {entry.isResident && <span className="text-[#34d399]">RESIDENT</span>}
                    </div>
                    <p className="mt-0.5 leading-snug text-slate-200">{entry.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}

        {rewardToast && (
          <div className="pointer-events-none fixed top-28 inset-x-0 z-30 flex justify-center px-3 sm:top-20">
            <div className="font-mono-hud border border-[#ffc23a]/70 bg-[#07101b]/95 px-4 py-2 text-xs font-bold tracking-wider text-[#ffc23a] uppercase shadow-xl">
              <Sparkles className="mr-2 inline h-3.5 w-3.5 text-cyan-300" />
              {rewardToast}
            </div>
          </div>
        )}

        <div />

        {activePrompt && !promptHidden && (
          <div className="pointer-events-none fixed bottom-24 left-1/2 z-20 -translate-x-1/2 sm:bottom-14">
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiConfirm();
                if (activePrompt.actionType === 'enter-vehicle') {
                  triggerVehicleToggle();
                } else {
                  triggerAction();
                }
              }}
              className="hud-arch pointer-events-auto relative flex items-center gap-2 border-l-2 border-l-[#ffc23a] bg-[#070b14]/90 px-2.5 py-1.5 text-left transition hover:border-[#ffc23a]"
            >
              <span className="font-mono-hud flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] bg-[#ffc23a] text-[10px] font-bold text-[#070a10]">
                {activePrompt.key}
              </span>
              <div className="leading-tight">
                <div className="font-display whitespace-nowrap text-[11px] font-bold tracking-[0.08em] text-white uppercase sm:text-xs">
                  {activePrompt.label}
                </div>
                {activePrompt.sublabel &&
                  activePrompt.actionType !== 'stand-up' &&
                  activePrompt.actionType !== 'sit-seat' && (
                    <div className="font-mono-hud hidden whitespace-nowrap text-[9px] tracking-[0.05em] text-slate-400 uppercase sm:block">
                      {activePrompt.sublabel}
                    </div>
                  )}
              </div>
            </button>
          </div>
        )}

        <div className="flex items-end justify-between gap-2">
          {!activeInteriorId ? (
            <button
              type="button"
              onClick={() => setMapOpen(true)}
              aria-label="Open full screen city map"
              className="hud-arch pointer-events-auto fixed top-[66px] right-3 z-20 p-1 text-left transition hover:border-[#ffc23a] md:static md:p-1.5"
            >
              <div className="relative h-[74px] w-[74px] overflow-hidden rounded-[2px] border border-white/10 sm:h-24 sm:w-24 md:h-36 md:w-36">
                <canvas ref={minimapRef} width={160} height={160} className="h-full w-full" />
                <div className="font-mono-hud pointer-events-none absolute top-1 left-1 bg-black/75 px-1 py-0.5 text-[8px] font-bold tracking-widest text-[#ffc23a]">
                  N
                </div>
                <div className="font-mono-hud pointer-events-none absolute top-1 right-1 bg-black/75 px-1 py-0.5 text-[9px] font-bold text-slate-200">
                  M
                </div>
              </div>
              {gpsDest && (
                <div className="font-mono-hud mt-1.5 hidden items-center justify-between gap-2 border-t border-white/10 px-1 pt-1 text-[10px] md:flex">
                  <span className="flex items-center gap-1 truncate font-semibold text-[#ffc23a]">
                    <Compass className="h-3 w-3 shrink-0" />
                    <span className="max-w-[84px] truncate">{gpsDest.signText}</span>
                  </span>
                  <span className="tabular-nums text-slate-300">
                    {gpsDistanceMeters}m · {gpsEtaSeconds}s
                  </span>
                </div>
              )}
            </button>
          ) : activeInteriorId === 'personal-hq' && personalHqFloor !== 30 ? (
            <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-wrap items-center gap-1.5 border-l-2 border-l-[#22d3ee] px-2.5 py-2 text-[10px] uppercase">
              <span className="mr-1 hidden text-cyan-300 sm:inline">HOLOGRAM:</span>
              {HOLOGRAM_MODES.map((m, idx) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    setHologramMode(m);
                  }}
                  className={`rounded-[2px] border px-2 py-1 text-[10px] font-bold uppercase transition ${
                    hologramMode === m
                      ? 'border-[#22d3ee] bg-[#22d3ee]/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/30'
                  }`}
                >
                  [{idx + 1}] {m}
                </button>
              ))}
            </div>
          ) : (
            <div className="hidden md:block" />
          )}

          {activeVehicle ? (
            <div className="hud-arch pointer-events-auto relative ml-auto mb-20 min-w-[210px] border-r-2 border-r-[#ffc23a] px-4 py-3 text-right md:mb-0">
              <div className="font-mono-hud flex items-center justify-end gap-2 text-[10px] font-semibold tracking-[0.14em] text-[#ffc23a] uppercase">
                <span>{headlightsOn ? 'LIGHTS ON' : 'LIGHTS OFF'}</span>
                <span className="text-white/25">//</span>
                <span>{activeVehicle.name}</span>
              </div>
              <div className="mt-1 flex items-baseline justify-end gap-2">
                <span className="font-display tabular-nums text-4xl font-bold tracking-tight text-white">
                  {vehicleSpeedKmh}
                </span>
                <span className="font-mono-hud text-[11px] font-semibold text-slate-400">KM/H</span>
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
              <div className="font-mono-hud mt-2 hidden text-[10px] tracking-[0.06em] text-slate-400 uppercase sm:block">
                W/S DRIVE · A/D STEER · SPACE DRIFT · L LIGHTS · H HORN · R RADIO · F EXIT
              </div>
            </div>
          ) : (
            <div className="hud-arch-strip font-mono-hud pointer-events-auto ml-auto hidden px-3.5 py-2 text-[10px] tracking-[0.09em] text-slate-300 uppercase md:block">
              <span className="font-bold text-white">WASD</span> MOVE ·{' '}
              <span className="font-bold text-white">MOUSE</span> 360° LOOK ·{' '}
              <span className="font-bold text-white">SHIFT</span> SPRINT ·{' '}
              <span className="font-bold text-white">C</span> CROUCH ·{' '}
              <span className="font-bold text-[#ffc23a]">E</span> INTERACT/SIT ·{' '}
              {!activeInteriorId ? (
                <>
                  <span className="font-bold text-[#ffc23a]">F</span> DRIVE ·{' '}
                  <span className="font-bold text-white">T</span> SKY ·{' '}
                </>
              ) : (
                <>
                  <span className="font-bold text-white">ESC</span> EXIT ·{' '}
                </>
              )}
              <span className="font-bold text-white">R</span> RADIO ·{' '}
              <span className="font-bold text-white">V</span> VIEW
            </div>
          )}
        </div>
      </div>
    </>
  );
}
