import { useState } from 'react';
import {
    Briefcase,
    Camera,
    ChevronDown,
    Eye,
    HelpCircle,
    LogOut,
    Map as MapIcon,
    MessageSquare,
    Radio,
    SlidersHorizontal,
    Sparkles,
    Sun,
} from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { getStationMeta } from '../../audio/MusicComposer';
import { getDreamHouseFloorMeta, getBuildingFloorDirectory, DREAM_HOUSE_MAX_FLOOR } from '../../config/buildingFloors';
import { DISTRICT_INFO } from '../../config/cityLayout';
import type { CityPlace } from '../../config/cityPlaces';
import { BUILDING_DESTINATIONS, DESTINATIONS_URLS, type BuildingDestination } from '../../config/destinations';
import { charge } from '../../economy/wallet';
import { MERIDIAN_FLOOR_COUNT, useMeridianRental } from '../../rental/useMeridianRental';
import type { ConversationHistoryEntry } from '../../social/conversationDirector';
import { isCityAudioMutedForVideo, useGameStore, type CameraPerspective } from '../../store/useGameStore';
import { WeatherBadge } from './HUDUtils';
import { InteriorMobileDrawer } from './InteriorQuickNav';

export interface TopStatusBarProps {
    clockWithSec: string;
    timeLabel: string;
    clockOpen: boolean;
    commsOpen: boolean;
    roomsOpen: boolean;
    helpOpen: boolean;
    commsHistory: readonly ConversationHistoryEntry[];
    activeDest?: BuildingDestination;
    activeFacilityPlace?: CityPlace;
    onToggleClock: () => void;
    onToggleComms: () => void;
    onToggleRooms: () => void;
    onCloseRooms: () => void;
    onToggleHelp: () => void;
}

export function TopStatusBar({
    clockWithSec,
    timeLabel,
    clockOpen,
    commsOpen,
    roomsOpen,
    helpOpen,
    commsHistory,
    activeDest,
    activeFacilityPlace,
    onToggleClock,
    onToggleComms,
    onToggleRooms,
    onCloseRooms,
    onToggleHelp,
}: TopStatusBarProps) {
    const [secondaryExpanded, setSecondaryExpanded] = useState(false);

    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const personalHqFloor = useGameStore((s) => s.personalHqFloor);
    const facilityFloor = useGameStore((s) => s.facilityFloor);
    const meridianFloor = useMeridianRental((s) => s.floor);
    const currentDistrict = useGameStore((s) => s.currentDistrict);
    const currentStreet = useGameStore((s) => s.currentStreet);
    const weather = useGameStore((s) => s.weather);
    const autoTimeCycle = useGameStore((s) => s.autoTimeCycle);
    const syncRealTime = useGameStore((s) => s.syncRealTime);
    const playerCash = useGameStore((s) => s.playerCash);
    const wantedLevel = useGameStore((s) => s.wantedLevel);
    const policePursuitActive = useGameStore((s) => s.policePursuitActive);
    const pursuitAlert = useGameStore((s) => s.pursuitAlert);
    const clearWanted = useGameStore((s) => s.clearWanted);
    const cameraPerspective = useGameStore((s) => s.cameraPerspective);
    const setCameraPerspective = useGameStore((s) => s.setCameraPerspective);
    const musicStation = useGameStore((s) => s.musicStation);
    const trackMusicLevel = useGameStore((s) => s.trackMusicLevel);
    const muted = useGameStore((s) => s.muted);
    const setMusicStation = useGameStore((s) => s.setMusicStation);
    const togglePhotoMode = useGameStore((s) => s.togglePhotoMode);
    const collectedTokens = useGameStore((s) => s.collectedTokens);
    const visitedLandmarks = useGameStore((s) => s.visitedLandmarks);
    const universityRoomLabel = useGameStore((s) => s.universityRoomLabel);
    const landmarkFloorLabel = useGameStore((s) => s.landmarkFloorLabel);
    const towerClimbMode = useGameStore((s) => s.towerClimbMode);
    const towerAltitude = useGameStore((s) => s.towerAltitude);
    const helicopterActive = useGameStore((s) => s.helicopterActive);
    const ridingFerris = useGameStore((s) => s.ridingFerris);
    const slidingWaterSlide = useGameStore((s) => s.slidingWaterSlide);
    const swimTubeId = useGameStore((s) => s.swimTubeId);
    const swimmingActive = useGameStore((s) => s.swimmingActive);
    const surfingActive = useGameStore((s) => s.surfingActive);
    const boatingActive = useGameStore((s) => s.boatingActive);
    const isCrouching = useGameStore((s) => s.isCrouching);
    const seatedLabel = useGameStore((s) => s.seatedLabel);
    const websiteOverlay = useGameStore((s) => s.websiteOverlay);
    const setMapOpen = useGameStore((s) => s.setMapOpen);
    const setPaused = useGameStore((s) => s.setPaused);
    const openWebsiteOverlay = useGameStore((s) => s.openWebsiteOverlay);
    const exitBuilding = useGameStore((s) => s.exitBuilding);
    const cycleMusicStation = useGameStore((s) => s.cycleMusicStation);
    const updateSettings = useGameStore((s) => s.updateSettings);

    const districtMeta = DISTRICT_INFO[currentDistrict];
    const stationMeta = getStationMeta(musicStation);
    const videoSilenced = isCityAudioMutedForVideo({ activeInteriorId, websiteOverlay });
    const effectiveMuted = muted || videoSilenced;
    const isOstActive = trackMusicLevel !== 'off';
    const musicActive = !effectiveMuted && (isOstActive || musicStation !== 'off');

    const cycleCamera = () => {
        const order: CameraPerspective[] = ['third-person', 'first-person', 'aerial', 'cinematic'];
        const next = order[(order.indexOf(cameraPerspective) + 1) % order.length];
        setCameraPerspective(next);
    };

    const subStatusText = activeInteriorId
        ? activeDest?.id === 'personal-hq'
            ? getDreamHouseFloorMeta(personalHqFloor).title
            : activeDest?.id === 'open-university'
              ? universityRoomLabel
              : activeDest
                ? landmarkFloorLabel
                : activeFacilityPlace
                  ? activeFacilityPlace.id === 'fac-luxury-car-rental'
                      ? `${activeFacilityPlace.subTypeLabel} · Floor ${meridianFloor}/${MERIDIAN_FLOOR_COUNT}`
                      : `${activeFacilityPlace.subTypeLabel} · Floor ${facilityFloor}/${getBuildingFloorDirectory(activeFacilityPlace).floors.length}`
                  : 'Interior Floor'
        : towerClimbMode === 'climbing'
          ? `Skywatch Ladder · ${towerAltitude}m`
          : towerClimbMode === 'deck'
            ? 'Skywatch Deck · 140m Overlook'
            : helicopterActive
              ? 'Air-1 Helicopter Flight'
              : ridingFerris
                ? 'Bayview Ferris Wheel'
                : slidingWaterSlide
                  ? 'Bayview Aqua Slide'
                  : swimTubeId
                    ? 'Swim Tube · Bayview Sea'
                    : swimmingActive
                      ? surfingActive
                          ? 'Surfing · Bayview Sea'
                          : 'Swimming · Bayview Sea'
                      : boatingActive
                        ? 'Bayview Cruiser'
                        : currentStreet;

    return (
        <div className="flex max-w-full flex-col-reverse items-stretch justify-between gap-1.5 lg:flex-row lg:items-start lg:gap-3">
            <div className="flex min-w-0 max-w-full flex-col items-start gap-1.5 lg:flex-1">
                <div className="hud-arch pointer-events-auto relative max-w-full border-l-2 border-l-[#ffc23a] px-3 py-2 sm:px-3.5">
                    <div className="flex items-center justify-between gap-3">
                        <div className="font-display truncate text-xs font-bold tracking-[0.06em] text-white uppercase sm:text-base sm:tracking-[0.12em]">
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
                        <button
                            type="button"
                            onClick={() => setSecondaryExpanded((v) => !v)}
                            aria-expanded={secondaryExpanded}
                            aria-label="Toggle city progress and weather details"
                            className="inline-flex h-6 items-center gap-1 rounded border border-white/15 bg-white/5 px-1.5 text-[11px] font-medium text-slate-300 hover:border-white/30 sm:hidden"
                        >
                            <span>${playerCash.toLocaleString()}</span>
                            <ChevronDown className={`h-3 w-3 transition-transform ${secondaryExpanded ? 'rotate-180' : ''}`} aria-hidden="true" />
                        </button>
                    </div>

                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-300">
                        <span className="truncate font-medium text-[#ffc23a]">{subStatusText}</span>
                        {seatedLabel && <span className="text-cyan-300">Seated · {seatedLabel}</span>}
                        {!seatedLabel && isCrouching && <span className="text-cyan-300">Crouching</span>}
                    </div>

                    <div
                        className={`mt-1 flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-1 text-xs ${
                            secondaryExpanded ? 'flex' : 'hidden sm:flex'
                        }`}
                    >
                        {!activeInteriorId && <WeatherBadge weather={weather} />}
                        <span className="inline-flex items-center gap-1 text-cyan-200">
                            <Sparkles className="h-3.5 w-3.5 text-[#ffc23a]" aria-hidden="true" />
                            <span>
                                {visitedLandmarks.length}/{BUILDING_DESTINATIONS.length} Landmarks · {collectedTokens.length}/8 Tokens
                            </span>
                        </span>
                        <span className="font-semibold text-emerald-300">
                            ${playerCash.toLocaleString()}
                        </span>
                    </div>
                </div>

                {policePursuitActive && (
                    <div
                        role="status"
                        aria-label="FreeCity PD Pursuit Status"
                        className="hud-arch pointer-events-auto flex flex-wrap items-center gap-2 border-l-2 border-l-rose-500 bg-rose-950/90 px-3 py-1.5 text-xs text-rose-100"
                    >
                        <span className="font-mono-hud animate-pulse font-bold tracking-wider text-rose-300 uppercase">
                            {'★'.repeat(wantedLevel)}
                            {'☆'.repeat(Math.max(0, 3 - wantedLevel))} Wanted
                        </span>
                        <span className="text-xs text-white/95">
                            {pursuitAlert ?? 'FreeCity Police in pursuit'}
                        </span>
                        <button
                            type="button"
                            onClick={() => {
                                if (
                                    playerCash >= 500 &&
                                    charge({
                                        businessId: 'freecity-pd',
                                        businessName: 'Bail Office',
                                        description: 'Bail payment',
                                        amountCents: 50000,
                                        idempotencyKey: `bail:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`,
                                    })
                                ) {
                                    clearWanted(false);
                                }
                            }}
                            className="min-h-[32px] rounded-[2px] border border-white/25 bg-white/10 px-2 py-0.5 text-xs font-bold text-white hover:bg-white/20"
                        >
                            Pay Bail $500
                        </button>
                    </div>
                )}

                <button
                    type="button"
                    onClick={() => {
                        audioEngine.playUiConfirm();
                        onToggleClock();
                    }}
                    aria-expanded={clockOpen}
                    aria-label="Open 24-Hour Sky and Clock Controls"
                    className={`hud-arch font-mono-hud pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-semibold text-white transition hover:border-[#ffc23a] sm:hidden ${
                        clockOpen ? 'border-[#ffc23a]' : ''
                    }`}
                >
                    <Sun className="h-3.5 w-3.5 text-[#ffc23a]" aria-hidden="true" />
                    <span className="tabular-nums">{clockWithSec.slice(0, 5)}</span>
                    <span className="text-[#ffc23a]">{timeLabel}</span>
                </button>

                <InteriorMobileDrawer
                    activeInteriorId={activeInteriorId}
                    roomsOpen={roomsOpen}
                    onToggleRooms={onToggleRooms}
                    onCloseRooms={onCloseRooms}
                />
            </div>

            <div className="pointer-events-auto flex max-w-full flex-wrap items-stretch justify-end gap-1 sm:gap-1.5 lg:shrink-0 lg:flex-nowrap">
                <button
                    type="button"
                    onClick={() => {
                        audioEngine.playUiConfirm();
                        onToggleClock();
                    }}
                    aria-expanded={clockOpen}
                    title="Open 24-Hour Time & Sunrise/Sunset Controls (or press T)"
                    className={`hud-arch font-mono-hud hidden min-h-10 flex-col justify-center px-3 py-1.5 text-right transition hover:border-[#ffc23a] sm:flex ${
                        clockOpen ? 'border-[#ffc23a]' : ''
                    }`}
                >
                    <div className="tabular-nums text-xs font-semibold text-white">
                        {clockWithSec} <span className="text-[#ffc23a]">{timeLabel}</span>
                    </div>
                    <div className="tabular-nums text-[10px] tracking-[0.08em] text-slate-300">
                        24H {syncRealTime ? 'LIVE CLOCK' : autoTimeCycle ? 'AUTO CYCLE' : 'MANUAL'}
                    </div>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        audioEngine.resume();
                        audioEngine.playUiConfirm();
                        if (muted) {
                            updateSettings({ muted: false, trackMusicLevel: 'off' });
                            if (musicStation === 'off')
                                setMusicStation('skyline-lofi');
                        }
                        else if (isOstActive) {
                            updateSettings({ trackMusicLevel: 'off' });
                            if (musicStation === 'off')
                                setMusicStation('skyline-lofi');
                            else
                                cycleMusicStation();
                        }
                        else {
                            cycleMusicStation();
                        }
                    }}
                    title={
                        videoSilenced
                            ? 'City Audio OFF during video playback'
                            : isOstActive
                              ? `Background Soundtrack (${trackMusicLevel.toUpperCase()}) · Click or press R for Radio`
                              : `Radio: ${stationMeta.name} (Press R to switch)`
                    }
                    aria-label={`Switch music station (current: ${effectiveMuted ? 'Muted' : isOstActive ? `Soundtrack ${trackMusicLevel}` : stationMeta.name})`}
                    className="font-mono-hud game-btn !px-2.5 text-xs font-medium uppercase sm:!px-3"
                >
                    <Radio
                        className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5"
                        style={{ color: musicActive ? (isOstActive ? '#ffc23a' : stationMeta.accent) : '#94a3b8' }}
                        aria-hidden="true"
                    />
                    <span className="hidden lg:inline">
                        {videoSilenced ? 'Audio Off' : muted ? 'Muted' : isOstActive ? `OST · ${trackMusicLevel.toUpperCase()}` : stationMeta.shortName}
                    </span>
                </button>

                {activeInteriorId ? (
                    <button
                        type="button"
                        onClick={exitBuilding}
                        aria-label="Exit building"
                        className="font-mono-hud game-btn !px-2.5 text-xs font-semibold uppercase sm:!px-3"
                    >
                        <LogOut className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Exit</span>
                    </button>
                ) : (
                    <>
                        <button
                            type="button"
                            onClick={cycleCamera}
                            title="Switch Camera Perspective (V)"
                            aria-label={`Switch camera view (current: ${cameraPerspective.replace('-', ' ')})`}
                            className="font-mono-hud game-btn hidden !px-2.5 text-xs font-medium uppercase sm:inline-flex sm:!px-3"
                        >
                            <Eye className="h-3.5 w-3.5 text-[#ffc23a]" aria-hidden="true" />
                            <span className="hidden md:inline">{cameraPerspective.replace('-', ' ')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setMapOpen(true)}
                            aria-label="Open full screen city map"
                            title="FreeCity Map (M)"
                            className="font-mono-hud game-btn !px-2.5 text-xs font-medium uppercase sm:!px-3"
                        >
                            <MapIcon className="h-4 w-4 text-[#ffc23a] sm:h-3.5 sm:w-3.5" aria-hidden="true" />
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
                    className="font-mono-hud game-btn !px-2.5 text-xs font-medium uppercase sm:!px-3"
                >
                    <Briefcase className="h-4 w-4 text-[#ffc23a] sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Portfolio</span>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        audioEngine.resume();
                        audioEngine.playUiConfirm();
                        onToggleComms();
                    }}
                    aria-expanded={commsOpen}
                    aria-label="Toggle city resident dialogue log"
                    title="City Resident Dialogue & Maya Log"
                    className={`font-mono-hud game-btn relative !px-2.5 text-xs font-medium uppercase sm:!px-3 ${
                        commsOpen ? 'border-[#34d399] text-[#34d399]' : ''
                    }`}
                >
                    <MessageSquare className="h-4 w-4 text-[#34d399] sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                    <span className="hidden md:inline">Log</span>
                    {commsHistory.length > 0 && (
                        <>
                            <span className="h-1.5 w-1.5 rounded-full bg-[#34d399] sm:hidden" />
                            <span className="font-mono-hud ml-0.5 hidden rounded-[2px] bg-[#34d399]/20 px-1 text-[10px] font-bold text-[#34d399] sm:inline">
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
                    className="font-mono-hud game-btn hidden !px-2.5 text-xs font-medium uppercase lg:inline-flex"
                >
                    <Camera className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                </button>

                <button
                    type="button"
                    onClick={() => {
                        audioEngine.playUiConfirm();
                        onToggleHelp();
                    }}
                    aria-expanded={helpOpen}
                    title="Controls & Quick Start Guide"
                    aria-label="Toggle controls guide"
                    className={`font-mono-hud game-btn hidden !px-2.5 text-xs font-medium uppercase md:inline-flex ${
                        helpOpen ? 'border-[#22d3ee] text-cyan-200' : ''
                    }`}
                >
                    <HelpCircle className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                </button>

                <button
                    type="button"
                    onClick={() => setPaused(true)}
                    title="Settings & World Menu (ESC)"
                    aria-label="Open settings and world menu"
                    className="font-mono-hud game-btn !px-2.5 text-xs font-medium uppercase sm:!px-3"
                >
                    <SlidersHorizontal className="h-4 w-4 text-[#ffc23a] sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Menu</span>
                </button>
            </div>
        </div>
    );
}
