import { HudWidget, useHudLayout, useNeedsTouchMenu } from './hud/HudLayout';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Settings, Camera, Plane, Sparkles, Volume2 } from 'lucide-react';
import { getCityPlaceById } from '../config/cityPlaces';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { subscribeConversations, getConversationHistory } from '../social/conversationDirector';
import { useGameStore, type VehicleRuntimeState } from '../store/useGameStore';
import { ClockDrawer } from './hud/ClockDrawer';
import { CommsDrawer } from './hud/CommsDrawer';
import { ControlHintsBar } from './hud/ControlHintsBar';
import { DialoguePanel } from './hud/DialoguePanel';
import { formatClock24h } from './hud/HUDUtils';
import { InteractionPrompt } from './hud/InteractionPrompt';
import { InteriorDesktopStrip } from './hud/InteriorQuickNav';
import { MiniMap } from './hud/MiniMap';
import { TopStatusBar } from './hud/TopStatusBar';
import { TutorialOverlay } from './hud/TutorialOverlay';
import { VehicleTelemetry } from './hud/VehicleTelemetry';
import { MissionTracker } from './hud/MissionTracker';
import { StreetStatusBar } from './hud/StreetStatusBar';
import { TrainJourneyPanel } from './hud/TrainJourneyPanel';

export { formatClock24h };

export function HUD() {
    const [commsOpen, setCommsOpen] = useState(false);
    const [clockOpen, setClockOpen] = useState(false);
    const [roomsOpen, setRoomsOpen] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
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
    const timeOfDay = useGameStore((s) => s.timeOfDay);
    const cameraPerspective = useGameStore((s) => s.cameraPerspective);
    const activePrompt = useGameStore((s) => s.activePrompt);
    const activeVehicleId = useGameStore((s) => s.activeVehicleId);
    const activeVehicleName = useGameStore((s) => (s.activeVehicleId ? s.vehicles[s.activeVehicleId]?.name ?? null : null));
    const vehicleSpeedKmh = useGameStore((s) => s.vehicleSpeedKmh);
    const vehicleGear = useGameStore((s) => s.vehicleGear);
    const headlightsOn = useGameStore((s) => s.headlightsOn);
    const turnSignal = useGameStore((s) => s.turnSignal);
    const transitionLabel = useGameStore((s) => s.transitionLabel);
    const photoMode = useGameStore((s) => s.photoMode);
    const togglePhotoMode = useGameStore((s) => s.togglePhotoMode);
    const rewardToast = useGameStore((s) => s.rewardToast);
    const setRewardToast = useGameStore((s) => s.setRewardToast);
    const airportAnnouncement = useGameStore((s) => s.airportAnnouncement);
    const setAirportAnnouncement = useGameStore((s) => s.setAirportAnnouncement);
    const helicopterActive = useGameStore((s) => s.helicopterActive);
    const helicopterAltitude = useGameStore((s) => s.helicopterAltitude);
    const helicopterSpeedKmh = useGameStore((s) => s.helicopterSpeedKmh);
    const towerClimbMode = useGameStore((s) => s.towerClimbMode);
    const towerAltitude = useGameStore((s) => s.towerAltitude);
    const activeNpcDialogue = useGameStore((s) => s.activeNpcDialogue);
    const activeExhibit = useGameStore((s) => s.activeExhibit);
    const needsTouchMenu = useNeedsTouchMenu();
    const streetHud = useHudLayout(s => s.preset === 'Street') && !activeInteriorId;
    const isPaused = useGameStore((s) => s.isPaused);
    const isMapOpen = useGameStore((s) => s.isMapOpen);
    const websiteOverlay = useGameStore((s) => s.websiteOverlay);
    const triggerAction = useGameStore((s) => s.triggerAction);
    const triggerVehicleToggle = useGameStore((s) => s.triggerVehicleToggle);

    const promptKey = activePrompt ? `${activePrompt.actionType}:${activePrompt.targetId}` : '';

    useEffect(() => {
        setPromptHidden(false);
        if (!promptKey) return;
        if (activePrompt?.actionType !== 'sit-seat' && activePrompt?.actionType !== 'stand-up') {
            return;
        }
        const hideAfterMs = activePrompt?.actionType === 'stand-up' ? 1800 : 2800;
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

    useEffect(() => {
        if (isPaused || isMapOpen || websiteOverlay) {
            setClockOpen(false);
            setCommsOpen(false);
            setRoomsOpen(false);
            setHelpOpen(false);
        }
    }, [isPaused, isMapOpen, websiteOverlay]);

    const activeVehicle = useMemo(
        () => (activeVehicleName ? ({ name: activeVehicleName } as VehicleRuntimeState) : null),
        [activeVehicleName],
    );

    if (introPlaying) return null;

    if (photoMode) {
        return (
            <div className="pointer-events-none fixed inset-0 z-30 flex items-end justify-end p-4">
                <button
                    type="button"
                    onClick={() => togglePhotoMode()}
                    className="font-mono-hud pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-[2px] border border-[#ffc23a]/50 bg-black/90 px-4 py-2 text-xs font-bold tracking-wider text-white uppercase hover:border-[#ffc23a]"
                >
                    <Camera className="h-4 w-4 text-[#ffc23a]" aria-hidden="true" />
                    Photo Mode · [P] Restore HUD
                </button>
            </div>
        );
    }

    const { clockWithSec, label: timeLabel } = formatClock24h(timeOfDay);
    const activeDest = BUILDING_DESTINATIONS.find((d) => d.id === activeInteriorId);
    const activeFacilityPlace = !activeDest && activeInteriorId ? getCityPlaceById(activeInteriorId) : undefined;

    const handleToggleClock = () => {
        setClockOpen((prev) => {
            const next = !prev;
            if (next) {
                setCommsOpen(false);
                setRoomsOpen(false);
            }
            return next;
        });
    };

    const handleToggleComms = () => {
        setCommsOpen((prev) => {
            const next = !prev;
            if (next) {
                setClockOpen(false);
                setRoomsOpen(false);
            }
            return next;
        });
    };

    const handleToggleRooms = () => {
        setRoomsOpen((prev) => {
            const next = !prev;
            if (next) {
                setClockOpen(false);
                setCommsOpen(false);
            }
            return next;
        });
    };

    return (
        <>
            {!isPaused && !isMapOpen && !websiteOverlay && <TrainJourneyPanel />}
            {cameraPerspective === 'first-person' && !activeVehicleId && (
                <HudWidget name="Reticle"><div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
                    <div className="h-1.5 w-1.5 rounded-full bg-white/85 ring-2 ring-black/45" />
                </div></HudWidget>
            )}

            {transitionLabel && (
                <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#05080e]/95">
                    <div className="border-l-2 border-[#ffc23a] pl-5 text-left">
                        <div className="font-mono-hud text-xs font-medium tracking-[0.22em] text-[#ffc23a] uppercase">
                            FreeCity Transit
                        </div>
                        <div className="font-display mt-1 text-2xl font-bold tracking-[0.12em] text-white uppercase sm:text-3xl">
                            {transitionLabel}
                        </div>
                    </div>
                </div>
            )}

            <div className={`hud-landscape-compact pointer-events-none fixed inset-0 z-20 flex h-dvh w-screen flex-col justify-between overflow-hidden p-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5 sm:pb-[max(1rem,env(safe-area-inset-bottom))] ${streetHud ? "street-hud" : ""}`}>
                {needsTouchMenu && !isPaused && !isMapOpen && !websiteOverlay && (
                    <button type="button" aria-label="Open settings" onClick={() => useGameStore.getState().setPaused(true)}
                        className="hud-touch-menu pointer-events-auto fixed right-3 top-3 z-50 rounded-full bg-black/60 p-3 text-white">
                        <Settings size={20} />
                    </button>
                )}
                <HudWidget name="Status">{streetHud ? <StreetStatusBar clockWithSec={clockWithSec} timeLabel={timeLabel} onToggleComms={handleToggleComms}/> : <TopStatusBar
                    clockWithSec={clockWithSec}
                    timeLabel={timeLabel}
                    clockOpen={clockOpen}
                    commsOpen={commsOpen}
                    roomsOpen={roomsOpen}
                    helpOpen={helpOpen}
                    commsHistory={commsHistory}
                    activeDest={activeDest}
                    activeFacilityPlace={activeFacilityPlace}
                    onToggleClock={handleToggleClock}
                    onToggleComms={handleToggleComms}
                    onToggleRooms={handleToggleRooms}
                    onCloseRooms={() => setRoomsOpen(false)}
                    onToggleHelp={() => setHelpOpen((v) => !v)}
                />}</HudWidget>

                {clockOpen && (
                    <ClockDrawer
                        clockWithSec={clockWithSec}
                        timeLabel={timeLabel}
                        onClose={() => setClockOpen(false)}
                    />
                )}

                {commsOpen && (
                    <CommsDrawer
                        history={commsHistory}
                        onClose={() => setCommsOpen(false)}
                    />
                )}

                <TutorialOverlay forceOpen={helpOpen} onCloseHelp={() => setHelpOpen(false)} />

                {rewardToast && (
                    <div className="pointer-events-none fixed top-16 inset-x-0 z-30 flex justify-center px-3 sm:top-[76px]">
                        <div className="font-mono-hud border border-[#ffc23a]/70 bg-[#07101b]/95 px-4 py-2 text-xs font-bold tracking-wider text-[#ffc23a] uppercase shadow-xl">
                            <Sparkles className="mr-2 inline h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                            {rewardToast}
                        </div>
                    </div>
                )}

                {airportAnnouncement && !isPaused && !isMapOpen && (
                    <div className="pointer-events-none fixed inset-x-0 top-24 z-30 flex justify-center px-3 sm:top-24">
                        <div className="hud-arch flex max-w-[min(560px,calc(100vw-24px))] items-center gap-2.5 border border-cyan-400/70 bg-[#071220]/95 px-3.5 py-2 text-slate-100 shadow-2xl">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-cyan-500/20 text-cyan-300">
                                <Plane className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                                <div className="font-mono-hud flex items-center gap-2 text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
                                    <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#ffc23a]" aria-hidden="true" />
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

                {activeNpcDialogue &&
                !activeInteriorId &&
                !activeVehicleId &&
                !isPaused &&
                !isMapOpen &&
                !websiteOverlay ? (
                    <DialoguePanel dialogue={activeNpcDialogue} />
                ) : (
                    activePrompt &&
                    !promptHidden &&
                    !activeExhibit && (
                        <HudWidget name="Prompts"><InteractionPrompt
                            prompt={activePrompt}
                            activeInteriorId={activeInteriorId}
                            onTriggerAction={triggerAction}
                            onTriggerVehicle={triggerVehicleToggle}
                        /></HudWidget>
                    )
                )}

                <div className="flex max-w-full items-end justify-between gap-2">
                    {!activeInteriorId ? (
                        <>
                            <HudWidget name="Map"><MiniMap street={streetHud} /></HudWidget>
                            <HudWidget name="Mission"><MissionTracker /></HudWidget>
                        </>
                    ) : (
                        <InteriorDesktopStrip
                            activeInteriorId={activeInteriorId}
                            activeFacilityPlace={activeFacilityPlace}
                            liftPanelOpen={liftPanelOpen}
                            liftBandStart={liftBandStart}
                            onToggleLiftPanel={() => setLiftPanelOpen((v) => !v)}
                            onCloseLiftPanel={() => setLiftPanelOpen(false)}
                            onSelectLiftBand={setLiftBandStart}
                        />
                    )}

                    {helicopterActive || towerClimbMode === 'climbing' || activeVehicle ? (
                        <HudWidget name="Instruments"><VehicleTelemetry
                            helicopterActive={helicopterActive}
                            helicopterAltitude={helicopterAltitude}
                            helicopterSpeedKmh={helicopterSpeedKmh}
                            towerClimbMode={towerClimbMode}
                            towerAltitude={towerAltitude}
                            activeVehicle={activeVehicle}
                            vehicleSpeedKmh={vehicleSpeedKmh}
                            vehicleGear={vehicleGear}
                            headlightsOn={headlightsOn}
                            turnSignal={turnSignal}
                        /></HudWidget>
                    ) : (
                        <HudWidget name="Hints"><ControlHintsBar /></HudWidget>
                    )}
                </div>
            </div>
        </>
    );
}

