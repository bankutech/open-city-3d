import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Briefcase,
  Camera,
  Cloud,
  CloudLightning,
  CloudRain,
  Compass,
  Eye,
  LogOut,
  Map as MapIcon,
  MessageSquare,
  Plane,
  Radio,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { BUILDING_DESTINATIONS, DESTINATIONS_URLS } from '../config/destinations';
import { ALL_CITY_PLACES, getCityPlaceById } from '../config/cityPlaces';
import { DREAM_HOUSE_ROOMS } from '../config/dreamHouseData';
import {
  DREAM_HOUSE_MAX_FLOOR,
  getBuildingFloorDirectory,
  getDreamHouseFloorMeta,
} from '../config/buildingFloors';
import { CINEMA_QUICK_SPOTS } from '../interiors/cinemaLayout';
import { UNIVERSITY_FLOORS, type UniversityFloorId } from '../interiors/university/universityConfig';
import { DISTRICT_INFO } from '../config/cityLayout';
import { getSatelliteCityMap, MAP_WORLD_SPAN, worldToMapPx } from '../navigation/mapRenderer';
import {
  HOLOGRAM_MODES,
  isCityAudioMutedForVideo,
  useGameStore,
  type CameraPerspective,
  type CinemaLightingMode,
  type CinemaScreenMode,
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
import { closeNpcInteraction, replyToNpcInteraction } from '../social/npcSession';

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

function MobileClockButton({
  clockOpen,
  onToggle,
}: {
  clockOpen: boolean;
  onToggle: () => void;
}) {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const { clockWithSec, label: timeLabel } = formatClock24h(timeOfDay);
  return (
    <button
      type="button"
      onClick={onToggle}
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
  );
}

function DesktopClockButton({
  clockOpen,
  onToggle,
}: {
  clockOpen: boolean;
  onToggle: () => void;
}) {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const autoTimeCycle = useGameStore((s) => s.autoTimeCycle);
  const syncRealTime = useGameStore((s) => s.syncRealTime);
  const gameTimeScale = useGameStore((s) => s.gameTimeScale);
  const { clockWithSec, label: timeLabel } = formatClock24h(timeOfDay);
  return (
    <button
      type="button"
      onClick={onToggle}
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
        {syncRealTime ? 'REAL TIME · LIVE' : autoTimeCycle ? `GAME TIME · ${gameTimeScale}X` : 'GAME TIME · PAUSED'}
      </div>
    </button>
  );
}

function ClockPopover() {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const autoTimeCycle = useGameStore((s) => s.autoTimeCycle);
  const syncRealTime = useGameStore((s) => s.syncRealTime);
  const gameTimeScale = useGameStore((s) => s.gameTimeScale);
  const setTimeOfDay = useGameStore((s) => s.setTimeOfDay);
  const setAutoTimeCycle = useGameStore((s) => s.setAutoTimeCycle);
  const setSyncRealTime = useGameStore((s) => s.setSyncRealTime);
  const setGameTimeScale = useGameStore((s) => s.setGameTimeScale);
  const { clockWithSec, label: timeLabel } = formatClock24h(timeOfDay);
  return (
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
      <div className="mb-2 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => {
            audioEngine.playUiConfirm();
            setSyncRealTime(false);
            setAutoTimeCycle(true);
          }}
          className={`font-mono-hud rounded-[2px] border py-1.5 text-[10px] font-bold uppercase ${
            !syncRealTime
              ? 'border-[#ffc23a] bg-[#ffc23a] text-[#070a10]'
              : 'border-white/15 bg-white/5 text-slate-300'
          }`}
        >
          Game Time
        </button>
        <button
          type="button"
          onClick={() => {
            audioEngine.playUiConfirm();
            setSyncRealTime(true);
          }}
          className={`font-mono-hud rounded-[2px] border py-1.5 text-[10px] font-bold uppercase ${
            syncRealTime
              ? 'border-cyan-400 bg-cyan-400 text-[#070a10]'
              : 'border-white/15 bg-white/5 text-slate-300'
          }`}
        >
          Real Time
        </button>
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
      <div className="mt-2.5">
        <div className="font-mono-hud mb-1 flex items-center justify-between text-[9px] tracking-[0.12em] text-slate-400 uppercase">
          <span>Game Clock Speed</span>
          <span className="text-[#ffc23a]">
            {syncRealTime ? 'LIVE SYSTEM CLOCK' : autoTimeCycle ? `${gameTimeScale}X` : 'PAUSED'}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiConfirm();
              setSyncRealTime(false);
              setAutoTimeCycle(false);
            }}
            className={`font-mono-hud rounded-[2px] border py-1 text-[9px] font-bold uppercase ${
              !syncRealTime && !autoTimeCycle
                ? 'border-[#ffc23a] bg-[#ffc23a] text-[#070a10]'
                : 'border-white/15 bg-white/5 text-slate-300'
            }`}
          >
            Pause
          </button>
          {[0.25, 1, 3, 8].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => {
                audioEngine.playUiConfirm();
                setGameTimeScale(sp);
              }}
              className={`font-mono-hud rounded-[2px] border py-1 text-[9px] font-bold uppercase ${
                !syncRealTime && autoTimeCycle && gameTimeScale === sp
                  ? 'border-[#ffc23a] bg-[#ffc23a] text-[#070a10]'
                  : 'border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}

function VehicleSpeedBadge({ vehicleName }: { vehicleName: string }) {
  const vehicleSpeedKmh = useGameStore((s) => s.vehicleSpeedKmh);
  const vehicleGear = useGameStore((s) => s.vehicleGear);
  const headlightsOn = useGameStore((s) => s.headlightsOn);
  const speedBarPct = Math.min(100, Math.round((vehicleSpeedKmh / 160) * 100));
  return (
    <div className="hud-arch pointer-events-auto relative ml-auto mb-20 min-w-[210px] border-r-2 border-r-[#ffc23a] px-4 py-3 text-right md:mb-0">
      <div className="font-mono-hud flex items-center justify-end gap-2 text-[10px] font-semibold tracking-[0.14em] text-[#ffc23a] uppercase">
        <span>{headlightsOn ? 'LIGHTS ON' : 'LIGHTS OFF'}</span>
        <span className="text-white/25">//</span>
        <span>{vehicleName}</span>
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
  );
}

export function HUD() {
  const [commsOpen, setCommsOpen] = useState(false);
  const [clockOpen, setClockOpen] = useState(false);
  const [roomsOpen, setRoomsOpen] = useState(false);
  const [liftPanelOpen, setLiftPanelOpen] = useState(false);
  const [liftBandStart, setLiftBandStart] = useState(1);
  const [promptHidden, setPromptHidden] = useState(false);
  const commsHistory = useSyncExternalStore(
    subscribeConversations,
    getConversationHistory,
    getConversationHistory,
  );
  const introPlaying = useGameStore((s) => s.introPlaying);
  const activeInteriorId = useGameStore((s) => s.activeInteriorId);
  const personalHqFloor = useGameStore((s) => s.personalHqFloor);
  const facilityFloor = useGameStore((s) => s.facilityFloor);
  const rideElevatorTo = useGameStore((s) => s.rideElevatorTo);
  const rideFacilityElevatorTo = useGameStore((s) => s.rideFacilityElevatorTo);
  const currentDistrict = useGameStore((s) => s.currentDistrict);
  const currentStreet = useGameStore((s) => s.currentStreet);
  const weather = useGameStore((s) => s.weather);
  const fps = useGameStore((s) => s.fps);
  const playerCash = useGameStore((s) => s.playerCash);
  const wantedLevel = useGameStore((s) => s.wantedLevel);
  const policePursuitActive = useGameStore((s) => s.policePursuitActive);
  const pursuitAlert = useGameStore((s) => s.pursuitAlert);
  const clearWanted = useGameStore((s) => s.clearWanted);
  void fps;
  const cameraPerspective = useGameStore((s) => s.cameraPerspective);
  const activePrompt = useGameStore((s) => s.activePrompt);
  const activeVehicleId = useGameStore((s) => s.activeVehicleId);
  const activeVehicleName = useGameStore((s) => (s.activeVehicleId ? s.vehicles[s.activeVehicleId]?.name ?? null : null));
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
  const airportAnnouncement = useGameStore((s) => s.airportAnnouncement);
  const setAirportAnnouncement = useGameStore((s) => s.setAirportAnnouncement);
  const hologramMode = useGameStore((s) => s.hologramMode);
  const setHologramMode = useGameStore((s) => s.setHologramMode);
  const ridingFerris = useGameStore((s) => s.ridingFerris);
  const boatingActive = useGameStore((s) => s.boatingActive);
  const swimmingActive = useGameStore((s) => s.swimmingActive);
  const swimTubeId = useGameStore((s) => s.swimTubeId);
  const slidingWaterSlide = useGameStore((s) => s.slidingWaterSlide);
  const helicopterActive = useGameStore((s) => s.helicopterActive);
  const helicopterAltitude = useGameStore((s) => s.helicopterAltitude);
  const helicopterSpeedKmh = useGameStore((s) => s.helicopterSpeedKmh);
  const towerClimbMode = useGameStore((s) => s.towerClimbMode);
  const towerAltitude = useGameStore((s) => s.towerAltitude);
  const isCrouching = useGameStore((s) => s.isCrouching);
  const seatedLabel = useGameStore((s) => s.seatedLabel);
  const activeNpcDialogue = useGameStore((s) => s.activeNpcDialogue);
  const activeExhibit = useGameStore((s) => s.activeExhibit);
  const navigateDreamHouseRoom = useGameStore((s) => s.navigateDreamHouseRoom);
  const universityFloor = useGameStore((s) => s.universityFloor);
  const universityRoomLabel = useGameStore((s) => s.universityRoomLabel);
  const landmarkFloorLabel = useGameStore((s) => s.landmarkFloorLabel);
  const navigateUniversityRoom = useGameStore((s) => s.navigateUniversityRoom);
  const cinemaLightingMode = useGameStore((s) => s.cinemaLightingMode);
  const setCinemaLightingMode = useGameStore((s) => s.setCinemaLightingMode);
  const cinemaCurtainsOpen = useGameStore((s) => s.cinemaCurtainsOpen);
  const toggleCinemaCurtains = useGameStore((s) => s.toggleCinemaCurtains);
  const cinemaScreenMode = useGameStore((s) => s.cinemaScreenMode);
  const setCinemaScreenMode = useGameStore((s) => s.setCinemaScreenMode);
  const cinemaMuted = useGameStore((s) => s.cinemaMuted);
  const toggleCinemaMuted = useGameStore((s) => s.toggleCinemaMuted);
  const navigateCinemaSpot = useGameStore((s) => s.navigateCinemaSpot);
  const isPaused = useGameStore((s) => s.isPaused);
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const websiteOverlay = useGameStore((s) => s.websiteOverlay);

  const promptKey = activePrompt ? `${activePrompt.actionType}:${activePrompt.targetId}` : '';
  useEffect(() => {
    setPromptHidden(false);
    if (!promptKey) return;
    // Keep building entrance and place prompts visible while standing outside the door.
    if (
      activePrompt?.actionType === 'enter-building' ||
      activePrompt?.actionType === 'inspect-place'
    ) {
      return;
    }
    const hideAfterMs =
      activePrompt?.actionType === 'stand-up'
        ? 1800
        : activePrompt?.actionType === 'sit-seat'
          ? 2400
          : 4800;
    const timer = globalThis.setTimeout(() => setPromptHidden(true), hideAfterMs);
    return () => globalThis.clearTimeout(timer);
  }, [promptKey, activePrompt?.actionType]);

  useEffect(() => {
    if (!rewardToast) return;
    const timer = window.setTimeout(() => setRewardToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [rewardToast, setRewardToast]);

  useEffect(() => {
    if (!airportAnnouncement) return;
    const delay = Math.max(500, airportAnnouncement.expiresAt - Date.now());
    const timer = window.setTimeout(() => setAirportAnnouncement(null), delay);
    return () => window.clearTimeout(timer);
  }, [airportAnnouncement, setAirportAnnouncement]);

  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const setPaused = useGameStore((s) => s.setPaused);
  const openWebsiteOverlay = useGameStore((s) => s.openWebsiteOverlay);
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
    let lastDrawMs = 0;
    const renderMinimap = (now = 0) => {
      if (now - lastDrawMs < 65) {
        raf = requestAnimationFrame(renderMinimap);
        return;
      }
      lastDrawMs = now;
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

          for (const p of ALL_CITY_PLACES) {
            if (p.source === 'landmark') continue;
            const mx = toMapX(p.position[0]);
            const my = toMapY(p.position[2]);
            if (Math.abs(mx) > W * 0.6 || Math.abs(my) > H * 0.6) continue;
            ctx.fillStyle = p.accentColor;
            ctx.beginPath();
            ctx.arc(mx, my, p.id === s.gpsDestinationId ? 4.8 : 2.1, 0, Math.PI * 2);
            ctx.fill();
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
          className="font-mono-hud pointer-events-auto inline-flex items-center gap-2 rounded-[2px] border border-[#ffc23a]/50 bg-black/90 px-3.5 py-2 text-[11px] font-bold tracking-wider text-white uppercase hover:border-[#ffc23a]"
        >
          <Camera className="h-3.5 w-3.5 text-[#ffc23a]" />
          PHOTO MODE · [P] RESTORE HUD
        </button>
      </div>
    );
  }

  const districtMeta = DISTRICT_INFO[currentDistrict];
  const activeDest = BUILDING_DESTINATIONS.find((d) => d.id === activeInteriorId);
  const activeFacilityPlace = !activeDest && activeInteriorId ? getCityPlaceById(activeInteriorId) : undefined;
  const gpsPlace = getCityPlaceById(gpsDestinationId);
  const gpsDestLabel = gpsPlace?.landmarkDest?.signText ?? gpsPlace?.name;
  const stationMeta = getStationMeta(musicStation);
  const videoSilenced = isCityAudioMutedForVideo({ activeInteriorId, websiteOverlay });
  const effectiveMuted = muted || videoSilenced;
  const musicActive = musicStation !== 'off' && !effectiveMuted;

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
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#05080e]/95">
          <div className="border-l-2 border-[#ffc23a] pl-5 text-left">
            <div className="font-mono-hud text-[11px] font-medium tracking-[0.26em] text-[#ffc23a] uppercase">
              FREECITY // TRANSIT
            </div>
            <div className="font-display mt-1 text-2xl font-bold tracking-[0.12em] text-white uppercase sm:text-3xl">
              {transitionLabel}
            </div>
          </div>
        </div>
      )}

      <div className="pointer-events-none fixed inset-0 z-20 flex h-dvh w-screen flex-col justify-between overflow-hidden p-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5 sm:pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex flex-col-reverse items-stretch justify-between gap-1.5 sm:flex-row sm:items-start sm:gap-3">
          <div className="flex min-w-0 max-w-[calc(100%-108px)] flex-col items-start gap-1.5 sm:flex-1 sm:max-w-none">
            <div className="hud-arch pointer-events-auto relative max-w-full border-l-2 border-l-[#ffc23a] px-2.5 py-1.5 sm:max-w-none sm:px-3.5 sm:py-2">
              <span className="pointer-events-none absolute top-0 right-0 h-1.5 w-1.5 border-t border-r border-white/30" />
              <div className="font-display truncate text-[11px] font-bold tracking-[0.06em] text-white uppercase sm:text-base sm:tracking-[0.14em]">
                {activeInteriorId && activeDest ? (
                  <>
                    {activeDest.signText}
                    {activeDest.id === 'personal-hq' && (
                      <span className="hidden sm:inline">
                        {` · ${personalHqFloor}F/${DREAM_HOUSE_MAX_FLOOR}F`}
                      </span>
                    )}
                  </>
                ) : activeInteriorId && activeFacilityPlace ? (
                  activeFacilityPlace.name
                ) : (
                  districtMeta.name
                )}
              </div>
              <div className="font-mono-hud mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] tracking-[0.08em] text-slate-300 uppercase sm:gap-x-2.5 sm:text-[10px] sm:tracking-[0.09em]">
                <span className="truncate text-[#ffc23a]">
                  {activeInteriorId
                    ? activeDest?.id === 'personal-hq'
                      ? getDreamHouseFloorMeta(personalHqFloor).title
                      : activeDest?.id === 'open-university'
                        ? universityRoomLabel
                        : activeDest
                          ? landmarkFloorLabel
                          : activeFacilityPlace
                            ? `${activeFacilityPlace.subTypeLabel} · FL ${facilityFloor}/${getBuildingFloorDirectory(activeFacilityPlace).floors.length}`
                            : 'INTERIOR FLOOR'
                    : towerClimbMode === 'climbing'
                      ? `SKYWATCH LADDER · ${towerAltitude}M`
                      : towerClimbMode === 'deck'
                        ? 'SKYWATCH DECK · 140M OVERLOOK'
                        : helicopterActive
                          ? 'AIR-1 HELICOPTER FLIGHT'
                          : ridingFerris
                            ? 'BAYVIEW FERRIS WHEEL'
                            : slidingWaterSlide
                              ? 'BAYVIEW AQUA SLIDE'
                              : swimTubeId
                                ? 'SWIM TUBE · BAYVIEW SEA'
                                : swimmingActive
                                  ? 'SWIMMING · BAYVIEW SEA'
                                  : boatingActive
                                    ? 'BAYVIEW CRUISER'
                                    : currentStreet}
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
                <span className="hidden items-center gap-1 text-emerald-300 sm:inline-flex">
                  <span className="text-white/25">//</span>
                  ${playerCash.toLocaleString()}
                </span>
              </div>
            </div>

            {policePursuitActive && (
              <div
                role="status"
                aria-label="FreeCity PD Pursuit Status"
                className="hud-arch pointer-events-auto flex flex-wrap items-center gap-2 border-l-2 border-l-rose-500 bg-rose-950/85 px-2.5 py-1.5 text-[10px] text-rose-100"
              >
                <span className="font-mono-hud animate-pulse font-bold tracking-wider text-rose-300 uppercase">
                  {'★'.repeat(wantedLevel)}
                  {'☆'.repeat(Math.max(0, 3 - wantedLevel))} WANTED
                </span>
                <span className="font-mono-hud text-[9px] text-white/90 uppercase">
                  {pursuitAlert ?? 'FREECITY PD IN PURSUIT'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (playerCash >= 500) {
                      useGameStore.setState((s) => ({ playerCash: Math.max(0, s.playerCash - 500) }));
                      clearWanted(false);
                    }
                  }}
                  className="font-mono-hud rounded-[2px] border border-white/25 bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase hover:bg-white/20"
                >
                  Pay Bail $500
                </button>
              </div>
            )}

            <MobileClockButton
              clockOpen={clockOpen}
              onToggle={() => {
                audioEngine.playUiConfirm();
                setClockOpen((v) => !v);
              }}
            />
            {activeInteriorId === 'personal-hq' && (
              <div className="pointer-events-auto md:hidden">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    setRoomsOpen((v) => !v);
                  }}
                  className={`hud-arch font-mono-hud inline-flex min-h-9 items-center gap-1.5 border-l-2 border-l-[#22d3ee] px-2.5 text-[10px] font-bold tracking-wider uppercase ${
                    roomsOpen ? 'text-[#22d3ee]' : 'text-white'
                  }`}
                >
                  ROOMS {roomsOpen ? '▲' : '▾'}
                </button>
                {roomsOpen && (
                  <div className="hud-arch mt-1.5 flex max-w-[calc(100vw-24px)] flex-wrap gap-1 border border-white/15 bg-[#070d18]/95 p-2">
                    {DREAM_HOUSE_ROOMS.map((room) => (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playUiConfirm();
                          navigateDreamHouseRoom(room.floor, room.entryPos, room.entryYaw);
                          setRoomsOpen(false);
                        }}
                        className="font-mono-hud rounded-[2px] border border-white/15 bg-white/5 px-2 py-1 text-[9px] font-bold text-slate-200 uppercase hover:border-[#22d3ee]"
                      >
                        {room.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {activeInteriorId === 'grand-cinema' && (
              <div className="pointer-events-auto md:hidden">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    setRoomsOpen((v) => !v);
                  }}
                  className={`hud-arch font-mono-hud inline-flex min-h-9 items-center gap-1.5 border-l-2 border-l-[#ffc23a] px-2.5 text-[10px] font-bold tracking-wider uppercase ${
                    roomsOpen ? 'text-[#ffc23a]' : 'text-white'
                  }`}
                >
                  THEATER {roomsOpen ? '▲' : '▾'}
                </button>
                {roomsOpen && (
                  <div className="hud-arch mt-1.5 flex max-w-[calc(100vw-24px)] flex-wrap gap-1 border border-white/15 bg-[#070d18]/95 p-2">
                    {CINEMA_QUICK_SPOTS.map((spot) => (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playUiConfirm();
                          navigateCinemaSpot(spot.pos, spot.yaw, spot.seatId);
                          setRoomsOpen(false);
                        }}
                        className="font-mono-hud rounded-[2px] border border-white/15 bg-white/5 px-2 py-1 text-[9px] font-bold text-slate-200 uppercase hover:border-[#ffc23a]"
                      >
                        {spot.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        const next: CinemaLightingMode =
                          cinemaLightingMode === 'movie'
                            ? 'trailers'
                            : cinemaLightingMode === 'trailers'
                              ? 'intermission'
                              : 'movie';
                        setCinemaLightingMode(next);
                      }}
                      className="font-mono-hud rounded-[2px] border border-[#ffc23a]/50 bg-[#ffc23a]/15 px-2 py-1 text-[9px] font-bold text-[#ffc23a] uppercase"
                    >
                      LIGHTS: {cinemaLightingMode === 'intermission' ? 'HOUSE' : cinemaLightingMode}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        toggleCinemaCurtains();
                      }}
                      className="font-mono-hud rounded-[2px] border border-white/15 bg-white/5 px-2 py-1 text-[9px] font-bold text-white uppercase"
                    >
                      CURTAINS: {cinemaCurtainsOpen ? 'OPEN' : 'CLOSED'}
                    </button>
                    {cinemaScreenMode === 'feature' && (
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playUiConfirm();
                          toggleCinemaMuted();
                        }}
                        className="font-mono-hud rounded-[2px] border border-cyan-400/50 bg-cyan-400/15 px-2 py-1 text-[9px] font-bold text-cyan-300 uppercase"
                      >
                        {cinemaMuted ? 'UNMUTE FILM' : 'MUTE FILM'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
            {activeInteriorId === 'open-university' && (
              <div className="pointer-events-auto md:hidden">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    setRoomsOpen((v) => !v);
                  }}
                  className={`hud-arch font-mono-hud inline-flex min-h-9 items-center gap-1.5 border-l-2 border-l-[#ffc23a] px-2.5 text-[10px] font-bold tracking-wider uppercase ${
                    roomsOpen ? 'text-[#ffc23a]' : 'text-white'
                  }`}
                >
                  CAMPUS F{universityFloor} {roomsOpen ? '▲' : '▾'}
                </button>
                {roomsOpen && (
                  <div className="hud-arch mt-1.5 flex max-w-[calc(100vw-24px)] flex-wrap gap-1 border border-white/15 bg-[#070d18]/95 p-2">
                    {([0, 1, 2] as UniversityFloorId[]).flatMap((fl) =>
                      UNIVERSITY_FLOORS[fl].rooms
                        .filter((r) => Boolean(r.quickSpot))
                        .map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              audioEngine.playUiConfirm();
                              navigateUniversityRoom(fl, [r.quickSpot!.x, 0, r.quickSpot!.z], r.quickSpot!.yaw);
                              setRoomsOpen(false);
                            }}
                            className="font-mono-hud rounded-[2px] border border-white/15 bg-white/5 px-2 py-1 text-[9px] font-bold text-slate-200 uppercase hover:border-[#ffc23a]"
                          >
                            {fl === 0 ? 'G' : `${fl}F`} · {r.label}
                          </button>
                        )),
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="pointer-events-auto flex shrink-0 items-stretch justify-end gap-1 sm:gap-1.5">
            <DesktopClockButton
              clockOpen={clockOpen}
              onToggle={() => {
                audioEngine.playUiConfirm();
                setClockOpen((v) => !v);
              }}
            />

            <button
              type="button"
              onClick={() => {
                audioEngine.resume();
                audioEngine.playUiConfirm();
                cycleMusicStation();
              }}
              title={
                videoSilenced
                  ? 'City Audio OFF during video playback'
                  : `Radio: ${stationMeta.name} (Press R to switch)`
              }
              aria-label={`Switch music station (current: ${effectiveMuted ? 'Muted' : stationMeta.name})`}
              className="font-mono-hud game-btn !px-2 text-[11px] font-medium tracking-[0.1em] uppercase sm:!px-3"
            >
              <Radio
                className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5"
                style={{ color: musicActive ? stationMeta.accent : '#64748b' }}
              />
              <span className="hidden lg:inline">
                {videoSilenced ? 'AUDIO OFF' : muted ? 'MUTED' : stationMeta.shortName}
              </span>
            </button>

            {activeInteriorId ? (
              <button
                type="button"
                onClick={exitBuilding}
                aria-label="Exit building"
                className="font-mono-hud game-btn !px-2 text-[11px] font-semibold tracking-[0.12em] uppercase sm:!px-3"
              >
                <LogOut className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden sm:inline">Exit</span>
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
                  title="FreeCity Map (M)"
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
                openWebsiteOverlay({
                  title: 'Sagnik Mitra — Portfolio & Resume',
                  subtitle: 'AI & Full-Stack Engineering Portfolio',
                  url: DESTINATIONS_URLS.personalWebsite,
                  kind: 'portfolio-section',
                  section: 'about',
                });
              }}
              title="Open Portfolio, Projects, Resume & Contact"
              aria-label="Open portfolio and resume"
              className="font-mono-hud game-btn !px-2 text-[11px] font-medium tracking-[0.1em] uppercase sm:!px-3"
            >
              <Briefcase className="h-4 w-4 text-[#ffc23a] sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Portfolio</span>
            </button>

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

        {clockOpen && <ClockPopover />}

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
                Walk near any pedestrian or Maya on the plaza and press E to talk, or pass by sidewalks to hear street chatter.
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
          <div className="pointer-events-none fixed top-16 inset-x-0 z-30 flex justify-center px-3 sm:top-[72px]">
            <div className="font-mono-hud border border-[#ffc23a]/70 bg-[#07101b]/95 px-4 py-2 text-xs font-bold tracking-wider text-[#ffc23a] uppercase shadow-xl">
              <Sparkles className="mr-2 inline h-3.5 w-3.5 text-cyan-300" />
              {rewardToast}
            </div>
          </div>
        )}

        {airportAnnouncement && !isPaused && !isMapOpen && (
          <div className="pointer-events-none fixed inset-x-0 top-24 z-30 flex justify-center px-3 sm:top-24">
            <div className="hud-arch flex max-w-[min(560px,calc(100vw-24px))] items-center gap-2.5 border border-cyan-400/70 bg-[#071220]/95 px-3.5 py-2 text-slate-100 shadow-2xl">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-cyan-500/20 text-cyan-300">
                <Plane className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="font-mono-hud flex items-center gap-2 text-[10px] font-bold tracking-wider text-cyan-300 uppercase">
                  <Volume2 className="h-3 w-3 shrink-0 text-[#ffc23a]" />
                  <span>
                    PA ANNOUNCER · {airportAnnouncement.flight} · {airportAnnouncement.gate}
                  </span>
                </div>
                <p className="mt-0.5 text-xs leading-snug text-slate-100">
                  {airportAnnouncement.text}
                </p>
              </div>
            </div>
          </div>
        )}

        <div />

        {activeNpcDialogue && !activeInteriorId && !activeVehicleId && !isPaused && !isMapOpen && !websiteOverlay ? (
          <section
            aria-label={`Dialogue with ${activeNpcDialogue.name}`}
            className="hud-arch pointer-events-auto fixed bottom-32 left-1/2 z-30 w-[min(460px,calc(100vw-24px))] -translate-x-1/2 border-l-2 border-l-[#34d399] bg-[#070b14]/95 p-3 shadow-2xl md:bottom-14 sm:p-3.5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
              <div className="font-mono-hud flex flex-wrap items-center gap-1.5 text-[10px] uppercase">
                <span className="font-bold tracking-wider text-[#34d399]">{activeNpcDialogue.name}</span>
                <span className="text-white/25">·</span>
                <span className="text-slate-300">{activeNpcDialogue.occupation ?? activeNpcDialogue.role}</span>
                {activeNpcDialogue.isResident && (
                  <span className="rounded-[2px] border border-[#34d399]/40 bg-[#34d399]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#34d399]">
                    RESIDENT
                  </span>
                )}
                {typeof activeNpcDialogue.meetings === 'number' && activeNpcDialogue.meetings > 0 && (
                  <span className="rounded-[2px] border border-cyan-400/35 bg-cyan-500/12 px-1.5 py-0.5 text-[9px] font-semibold text-cyan-300">
                    Met {activeNpcDialogue.meetings}×
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiConfirm();
                  closeNpcInteraction(true);
                }}
                aria-label="Close NPC dialogue"
                className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-slate-300 hover:border-[#ffc23a] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {(activeNpcDialogue.needSummary || activeNpcDialogue.rememberedNote) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                {activeNpcDialogue.needSummary && (
                  <span className="rounded bg-white/5 px-1.5 py-0.5 text-amber-200/90">
                    {activeNpcDialogue.needSummary}
                  </span>
                )}
                {activeNpcDialogue.rememberedNote && (
                  <span className="truncate text-cyan-200/80">Memory: {activeNpcDialogue.rememberedNote}</span>
                )}
              </div>
            )}
            <p className="mt-2 text-xs leading-relaxed text-slate-100 sm:text-[13px]">
              “{activeNpcDialogue.text}”
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => replyToNpcInteraction('area')}
                className="font-mono-hud inline-flex min-h-[32px] items-center gap-1.5 rounded-[2px] border border-[#ffc23a]/50 bg-[#ffc23a]/12 px-2.5 py-1 text-[10px] font-bold text-[#ffc23a] uppercase transition hover:bg-[#ffc23a]/25"
              >
                <span className="rounded-[2px] bg-[#ffc23a] px-1 text-[#070a10]">1</span>
                Area Tip
              </button>
              <button
                type="button"
                onClick={() => replyToNpcInteraction('smalltalk')}
                className="font-mono-hud inline-flex min-h-[32px] items-center gap-1.5 rounded-[2px] border border-white/20 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-white uppercase transition hover:border-cyan-400"
              >
                <span className="rounded-[2px] bg-white/15 px-1 text-slate-100">2</span>
                Chat
              </button>
              <button
                type="button"
                onClick={() => replyToNpcInteraction('curiosity')}
                className="font-mono-hud inline-flex min-h-[32px] items-center gap-1.5 rounded-[2px] border border-cyan-400/40 bg-cyan-500/12 px-2.5 py-1 text-[10px] font-bold text-cyan-200 uppercase transition hover:bg-cyan-500/25"
              >
                <span className="rounded-[2px] bg-cyan-400/20 px-1 text-cyan-100">3</span>
                Curiosity
              </button>
              <button
                type="button"
                onClick={() => replyToNpcInteraction('needs')}
                className="font-mono-hud inline-flex min-h-[32px] items-center gap-1.5 rounded-[2px] border border-emerald-400/40 bg-emerald-500/12 px-2.5 py-1 text-[10px] font-bold text-emerald-200 uppercase transition hover:bg-emerald-500/25"
              >
                <span className="rounded-[2px] bg-emerald-400/20 px-1 text-emerald-100">4</span>
                Routine
              </button>
              <button
                type="button"
                onClick={() => replyToNpcInteraction('bye')}
                className="font-mono-hud inline-flex min-h-[32px] items-center gap-1.5 rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-slate-300 uppercase transition hover:border-white/40 hover:text-white"
              >
                <span className="rounded-[2px] bg-white/10 px-1 text-slate-300">5</span>
                Goodbye
              </button>
            </div>
          </section>
        ) : (
          activePrompt &&
          !promptHidden &&
          !activeExhibit && (
            <div
              className={`pointer-events-none fixed left-1/2 z-20 -translate-x-1/2 ${
                activeInteriorId === 'open-university' ||
                activeInteriorId === 'grand-cinema' ||
                activeInteriorId === 'personal-hq'
                  ? 'bottom-28 sm:bottom-24'
                  : 'bottom-24 sm:bottom-14'
              }`}
            >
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
          )
        )}

        <div className="flex max-w-full items-end justify-between gap-2 overflow-hidden">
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
              {gpsPlace && gpsDestLabel && (
                <div className="font-mono-hud mt-1.5 hidden items-center justify-between gap-2 border-t border-white/10 px-1 pt-1 text-[10px] md:flex">
                  <span className="flex items-center gap-1 truncate font-semibold text-[#ffc23a]">
                    <Compass className="h-3 w-3 shrink-0" />
                    <span className="max-w-[84px] truncate">{gpsDestLabel}</span>
                  </span>
                  <span className="tabular-nums text-slate-300">
                    {gpsDistanceMeters}m · {gpsEtaSeconds}s
                  </span>
                </div>
              )}
            </button>
          ) : activeInteriorId === 'personal-hq' ? (
            <div className="hidden max-w-[540px] flex-col gap-1.5 md:flex">
              <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-wrap items-center gap-1 border-l-2 border-l-[#ffc23a] px-2.5 py-1.5 text-[9px] uppercase">
                <span className="mr-1 font-bold text-[#ffc23a]">ROOMS:</span>
                {DREAM_HOUSE_ROOMS.map((room) => (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playUiConfirm();
                      navigateDreamHouseRoom(room.floor, room.entryPos, room.entryYaw);
                    }}
                    title={room.subtitle}
                    className={`rounded-[2px] border px-1.5 py-0.5 text-[9px] font-bold uppercase transition ${
                      personalHqFloor === room.floor
                        ? 'border-white/25 bg-white/10 text-white hover:border-[#22d3ee]'
                        : 'border-white/10 bg-black/30 text-slate-400 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {room.label}
                  </button>
                ))}
              </div>
              {personalHqFloor === 1 && (
                <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-wrap items-center gap-1.5 border-l-2 border-l-[#22d3ee] px-2.5 py-1.5 text-[10px] uppercase">
                  <span className="mr-1 text-cyan-300">HOLOGRAM:</span>
                  {HOLOGRAM_MODES.map((m, idx) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        audioEngine.playUiConfirm();
                        setHologramMode(m);
                      }}
                      className={`rounded-[2px] border px-2 py-0.5 text-[10px] font-bold uppercase transition ${
                        hologramMode === m
                          ? 'border-[#22d3ee] bg-[#22d3ee]/20 text-white'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      [{idx + 1}] {m}
                    </button>
                  ))}
                </div>
              )}
              <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-col gap-1 border-l-2 border-l-cyan-400 px-2.5 py-1.5 text-[9px] uppercase">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 font-bold text-cyan-300">LIFT ({personalHqFloor}/144F):</span>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playElevatorChime();
                      rideElevatorTo(Math.max(1, personalHqFloor - 1));
                    }}
                    className="rounded-[2px] border border-white/15 bg-white/5 px-1.5 py-0.5 font-bold text-slate-200 hover:border-cyan-400"
                  >
                    ▼ -1F
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playElevatorChime();
                      rideElevatorTo(Math.min(144, personalHqFloor + 1));
                    }}
                    className="rounded-[2px] border border-white/15 bg-white/5 px-1.5 py-0.5 font-bold text-slate-200 hover:border-cyan-400"
                  >
                    ▲ +1F
                  </button>
                  {[1, 25, 30, 75, 100, 144].map((fNum) => (
                    <button
                      key={`ql-${fNum}`}
                      type="button"
                      onClick={() => {
                        audioEngine.playElevatorChime();
                        rideElevatorTo(fNum);
                      }}
                      className={`rounded-[2px] border px-1.5 py-0.5 font-bold transition ${
                        personalHqFloor === fNum
                          ? 'border-[#ffc23a] bg-[#ffc23a]/20 text-[#ffc23a]'
                          : 'border-white/10 bg-black/30 text-slate-300 hover:border-cyan-400'
                      }`}
                    >
                      {fNum}F
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playUiConfirm();
                      setLiftPanelOpen((v) => !v);
                    }}
                    className="ml-1 rounded-[2px] border border-cyan-400/50 bg-cyan-400/15 px-1.5 py-0.5 font-bold text-cyan-200 hover:bg-cyan-400/25"
                  >
                    {liftPanelOpen ? 'HIDE 1–144F ▲' : 'ALL FLOORS 1–144F ▾'}
                  </button>
                </div>
                {liftPanelOpen && (
                  <div className="mt-1 border-t border-white/10 pt-1.5">
                    <div className="mb-1 flex flex-wrap gap-1">
                      {[1, 25, 49, 73, 97, 121].map((band) => (
                        <button
                          key={`band-${band}`}
                          type="button"
                          onClick={() => setLiftBandStart(band)}
                          className={`rounded-[2px] border px-1.5 py-0.5 text-[8px] font-bold ${
                            liftBandStart === band
                              ? 'border-cyan-400 bg-cyan-400/20 text-white'
                              : 'border-white/10 bg-black/40 text-slate-400'
                          }`}
                        >
                          {band}–{band + 23}F
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-8 gap-1">
                      {Array.from({ length: 24 }, (_, idx) => liftBandStart + idx).map((fNum) => (
                        <button
                          key={`fl-${fNum}`}
                          type="button"
                          onClick={() => {
                            audioEngine.playElevatorChime();
                            rideElevatorTo(fNum);
                            setLiftPanelOpen(false);
                          }}
                          className={`rounded-[2px] border py-0.5 text-[9px] font-bold transition ${
                            personalHqFloor === fNum
                              ? 'border-[#ffc23a] bg-[#ffc23a] text-[#070a10]'
                              : 'border-white/10 bg-black/35 text-slate-200 hover:border-cyan-400'
                          }`}
                        >
                          {fNum}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : activeInteriorId === 'grand-cinema' ? (
            <div className="hidden min-w-0 max-w-[min(640px,56vw)] flex-col gap-1 md:flex">
              <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-wrap items-center gap-1 border-l-2 border-l-[#ffc23a] px-2 py-1 text-[9px] uppercase lg:flex-nowrap">
                <span className="mr-0.5 font-bold text-[#ffc23a]">SEATS:</span>
                {CINEMA_QUICK_SPOTS.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playUiConfirm();
                      navigateCinemaSpot(spot.pos, spot.yaw, spot.seatId);
                    }}
                    className="whitespace-nowrap rounded-[2px] border border-white/15 bg-black/30 px-1.5 py-0.5 text-[9px] font-bold text-slate-200 uppercase transition hover:border-[#ffc23a] hover:text-white"
                  >
                    {spot.label}
                  </button>
                ))}
                <span className="mx-0.5 text-white/25">|</span>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    const next: CinemaLightingMode =
                      cinemaLightingMode === 'movie'
                        ? 'trailers'
                        : cinemaLightingMode === 'trailers'
                          ? 'intermission'
                          : 'movie';
                    setCinemaLightingMode(next);
                  }}
                  title="Cycle House Lights (Press L)"
                  className="whitespace-nowrap rounded-[2px] border border-[#ffc23a]/40 bg-[#ffc23a]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#ffc23a] uppercase hover:bg-[#ffc23a]/25"
                >
                  [L] LIGHTS: {cinemaLightingMode === 'intermission' ? 'ON' : cinemaLightingMode}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    toggleCinemaCurtains();
                  }}
                  className="whitespace-nowrap rounded-[2px] border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9px] font-bold text-slate-200 uppercase hover:border-white/35"
                >
                  CURTAINS: {cinemaCurtainsOpen ? 'OPEN' : 'CLOSED'}
                </button>
              </div>
              <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-wrap items-center gap-1 border-l-2 border-l-[#ff7b54] px-2 py-1 text-[9px] uppercase lg:flex-nowrap">
                <span className="mr-0.5 font-bold text-[#ff7b54]">SCREEN:</span>
                {(
                  [
                    ['feature', 'FEATURE FILM'],
                    ['dusk-reel', 'DUSK REEL'],
                    ['storm-cut', 'STORM CUT'],
                    ['countdown', '70MM LEADER'],
                  ] as const satisfies readonly [CinemaScreenMode, string][]
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      audioEngine.playUiConfirm();
                      setCinemaScreenMode(mode);
                    }}
                    className={`whitespace-nowrap rounded-[2px] border px-1.5 py-0.5 text-[9px] font-bold uppercase transition ${
                      cinemaScreenMode === mode
                        ? 'border-[#ff7b54] bg-[#ff7b54]/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                {cinemaScreenMode === 'feature' && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playUiConfirm();
                      toggleCinemaMuted();
                    }}
                    className="ml-0.5 whitespace-nowrap rounded-[2px] border border-cyan-400/50 bg-cyan-400/15 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300 uppercase hover:bg-cyan-400/25"
                  >
                    {cinemaMuted ? 'UNMUTE FILM' : 'MUTE FILM'}
                  </button>
                )}
              </div>
            </div>
          ) : activeInteriorId === 'open-university' ? (
            <div className="hidden min-w-0 max-w-[min(640px,56vw)] flex-col gap-1 md:flex">
              <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-wrap items-center gap-1 border-l-2 border-l-[#ffc23a] px-2 py-1 text-[9px] uppercase">
                <span className="mr-1 font-bold text-[#ffc23a]">CAMPUS:</span>
                {([0, 1, 2] as UniversityFloorId[]).flatMap((fl) =>
                  UNIVERSITY_FLOORS[fl].rooms
                    .filter((r) => Boolean(r.quickSpot))
                    .map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playUiConfirm();
                          navigateUniversityRoom(fl, [r.quickSpot!.x, 0, r.quickSpot!.z], r.quickSpot!.yaw);
                        }}
                        className={`whitespace-nowrap rounded-[2px] border px-1.5 py-0.5 text-[9px] font-bold uppercase transition ${
                          universityFloor === fl
                            ? 'border-white/25 bg-white/10 text-white hover:border-[#ffc23a]'
                            : 'border-white/10 bg-black/30 text-slate-400 hover:border-white/30 hover:text-white'
                        }`}
                      >
                        {fl === 0 ? 'G' : `${fl}F`} {r.shortCode}
                      </button>
                    )),
                )}
              </div>
            </div>
          ) : activeFacilityPlace && getBuildingFloorDirectory(activeFacilityPlace).floors.length > 1 ? (
            <div className="hidden min-w-0 max-w-[min(560px,54vw)] flex-col gap-1 md:flex">
              <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-wrap items-center gap-1 border-l-2 border-l-cyan-400 px-2 py-1 text-[9px] uppercase">
                <span className="mr-1 font-bold text-cyan-300">
                  BUILDING LIFT ({facilityFloor}/{getBuildingFloorDirectory(activeFacilityPlace).floors.length}F):
                </span>
                {getBuildingFloorDirectory(activeFacilityPlace)
                  .floors.slice(0, 14)
                  .map((fNum) => (
                    <button
                      key={`fac-fl-${fNum}`}
                      type="button"
                      onClick={() => {
                        audioEngine.playElevatorChime();
                        rideFacilityElevatorTo(fNum);
                      }}
                      className={`rounded-[2px] border px-1.5 py-0.5 text-[9px] font-bold transition ${
                        facilityFloor === fNum
                          ? 'border-[#ffc23a] bg-[#ffc23a]/20 text-[#ffc23a]'
                          : 'border-white/10 bg-black/30 text-slate-300 hover:border-cyan-400'
                      }`}
                    >
                      {fNum}F
                    </button>
                  ))}
                {getBuildingFloorDirectory(activeFacilityPlace).floors.length > 14 && (
                  <button
                    type="button"
                    onClick={() => {
                      const topF =
                        getBuildingFloorDirectory(activeFacilityPlace).floors[
                          getBuildingFloorDirectory(activeFacilityPlace).floors.length - 1
                        ];
                      audioEngine.playElevatorChime();
                      rideFacilityElevatorTo(topF);
                    }}
                    className="rounded-[2px] border border-white/15 bg-black/35 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300 hover:border-cyan-400"
                  >
                    TOP ({getBuildingFloorDirectory(activeFacilityPlace).floors.length}F)
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden md:block" />
          )}

          {helicopterActive ? (
            <div className="hud-arch pointer-events-auto relative ml-auto mb-20 min-w-[230px] border-r-2 border-r-[#22d3ee] px-4 py-3 text-right md:mb-0">
              <div className="font-mono-hud flex items-center justify-end gap-2 text-[10px] font-semibold tracking-[0.14em] text-cyan-300 uppercase">
                <span>ALT {helicopterAltitude}M</span>
                <span className="text-white/25">//</span>
                <span>AIR-1 SKYCRAFT</span>
              </div>
              <div className="mt-1 flex items-baseline justify-end gap-2">
                <span className="font-display tabular-nums text-4xl font-bold tracking-tight text-white">
                  {helicopterSpeedKmh}
                </span>
                <span className="font-mono-hud text-[11px] font-semibold text-slate-400">KM/H</span>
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
              <div className="font-mono-hud mt-2 hidden text-[10px] tracking-[0.06em] text-slate-400 uppercase sm:block">
                W/S FLY · A/D YAW · SPACE CLIMB · C DESCEND · SHIFT TURBO · F LAND
              </div>
            </div>
          ) : towerClimbMode === 'climbing' ? (
            <div className="hud-arch pointer-events-auto relative ml-auto mb-20 min-w-[230px] border-r-2 border-r-[#22d3ee] px-4 py-3 text-right md:mb-0">
              <div className="font-mono-hud flex items-center justify-end gap-2 text-[10px] font-semibold tracking-[0.14em] text-cyan-300 uppercase">
                <span>140M OBSERVATORY</span>
                <span className="text-white/25">//</span>
                <span>SKYWATCH LADDER</span>
              </div>
              <div className="mt-1 flex items-baseline justify-end gap-2">
                <span className="font-display tabular-nums text-4xl font-bold tracking-tight text-white">
                  {towerAltitude}
                </span>
                <span className="font-mono-hud text-[11px] font-semibold text-slate-400">M / 140M</span>
              </div>
              <div className="mt-2 h-1 w-full overflow-hidden bg-white/10">
                <div
                  className="h-full bg-[#22d3ee] transition-[width] duration-75"
                  style={{ width: `${Math.min(100, Math.round((towerAltitude / 140) * 100))}%` }}
                />
              </div>
              <div className="font-mono-hud mt-2 hidden text-[10px] tracking-[0.06em] text-slate-400 uppercase sm:block">
                W/SPACE CLIMB UP · S/C CLIMB DOWN · SHIFT FAST · DRAG LOOK 360°
              </div>
            </div>
          ) : activeVehicleId && activeVehicleName ? (
            <VehicleSpeedBadge vehicleName={activeVehicleName} />
          ) : (
            <div className="hud-arch-strip font-mono-hud pointer-events-auto ml-auto hidden whitespace-nowrap px-2 py-1 text-[9px] tracking-[0.04em] text-slate-300 uppercase xl:px-2.5 xl:text-[9.5px] md:block">
              <span className="font-bold text-white">WASD</span> MOVE ·{' '}
              <span className="font-bold text-white">DRAG</span> LOOK ·{' '}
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
                  {activeInteriorId === 'grand-cinema' && (
                    <>
                      <span className="font-bold text-[#ffc23a]">L</span> LIGHTS ·{' '}
                    </>
                  )}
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
