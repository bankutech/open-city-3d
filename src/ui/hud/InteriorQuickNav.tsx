import { audioEngine } from '../../audio/AudioEngine';
import type { CityPlace } from '../../config/cityPlaces';
import { DREAM_HOUSE_ROOMS } from '../../config/dreamHouseData';
import { CINEMA_QUICK_SPOTS } from '../../interiors/cinemaLayout';
import { getPlayableFloorDirectory } from '../../interiors/facilityStairs';
import { UNIVERSITY_FLOORS, type UniversityFloorId } from '../../interiors/university/universityConfig';
import {
    HOLOGRAM_MODES,
    useGameStore,
    type CinemaLightingMode,
    type CinemaScreenMode,
} from '../../store/useGameStore';

export function InteriorMobileDrawer({
    activeInteriorId,
    roomsOpen,
    onToggleRooms,
    onCloseRooms,
}: {
    activeInteriorId: string | null;
    roomsOpen: boolean;
    onToggleRooms: () => void;
    onCloseRooms: () => void;
}) {
    const navigateDreamHouseRoom = useGameStore((s) => s.navigateDreamHouseRoom);
    const navigateCinemaSpot = useGameStore((s) => s.navigateCinemaSpot);
    const cinemaLightingMode = useGameStore((s) => s.cinemaLightingMode);
    const setCinemaLightingMode = useGameStore((s) => s.setCinemaLightingMode);
    const cinemaCurtainsOpen = useGameStore((s) => s.cinemaCurtainsOpen);
    const toggleCinemaCurtains = useGameStore((s) => s.toggleCinemaCurtains);
    const cinemaScreenMode = useGameStore((s) => s.cinemaScreenMode);
    const cinemaMuted = useGameStore((s) => s.cinemaMuted);
    const toggleCinemaMuted = useGameStore((s) => s.toggleCinemaMuted);
    const universityFloor = useGameStore((s) => s.universityFloor);
    const navigateUniversityRoom = useGameStore((s) => s.navigateUniversityRoom);

    if (activeInteriorId === 'personal-hq') {
        return (
            <div className="pointer-events-auto md:hidden">
                <button
                    type="button"
                    onClick={() => {
                        audioEngine.playUiConfirm();
                        onToggleRooms();
                    }}
                    className={`hud-arch font-mono-hud inline-flex min-h-[40px] items-center gap-1.5 border-l-2 border-l-[#22d3ee] px-3 text-xs font-bold tracking-wider uppercase ${
                        roomsOpen ? 'text-[#22d3ee]' : 'text-white'
                    }`}
                >
                    ROOMS {roomsOpen ? '▲' : '▾'}
                </button>
                {roomsOpen && (
                    <div className="hud-arch mt-1.5 flex max-w-[calc(100vw-24px)] flex-wrap gap-1.5 border border-white/15 bg-[#070d18]/95 p-2.5">
                        {DREAM_HOUSE_ROOMS.map((room) => (
                            <button
                                key={room.id}
                                type="button"
                                onClick={() => {
                                    audioEngine.playUiConfirm();
                                    navigateDreamHouseRoom(room.floor, room.entryPos, room.entryYaw);
                                    onCloseRooms();
                                }}
                                className="min-h-[38px] rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-[#22d3ee]"
                            >
                                {room.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        );
    }

    if (activeInteriorId === 'grand-cinema') {
        return (
            <div className="pointer-events-auto md:hidden">
                <button
                    type="button"
                    onClick={() => {
                        audioEngine.playUiConfirm();
                        onToggleRooms();
                    }}
                    className={`hud-arch font-mono-hud inline-flex min-h-[40px] items-center gap-1.5 border-l-2 border-l-[#ffc23a] px-3 text-xs font-bold tracking-wider uppercase ${
                        roomsOpen ? 'text-[#ffc23a]' : 'text-white'
                    }`}
                >
                    THEATER {roomsOpen ? '▲' : '▾'}
                </button>
                {roomsOpen && (
                    <div className="hud-arch mt-1.5 flex max-w-[calc(100vw-24px)] flex-wrap gap-1.5 border border-white/15 bg-[#070d18]/95 p-2.5">
                        {CINEMA_QUICK_SPOTS.map((spot) => (
                            <button
                                key={spot.id}
                                type="button"
                                onClick={() => {
                                    audioEngine.playUiConfirm();
                                    navigateCinemaSpot(spot.pos, spot.yaw, spot.seatId);
                                    onCloseRooms();
                                }}
                                className="min-h-[38px] rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-[#ffc23a]"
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
                            className="min-h-[38px] rounded-[2px] border border-[#ffc23a]/50 bg-[#ffc23a]/15 px-2.5 py-1 text-xs font-bold text-[#ffc23a]"
                        >
                            Lights: {cinemaLightingMode === 'intermission' ? 'House' : cinemaLightingMode}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                audioEngine.playUiConfirm();
                                toggleCinemaCurtains();
                            }}
                            className="min-h-[38px] rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                            Curtains: {cinemaCurtainsOpen ? 'Open' : 'Closed'}
                        </button>
                        {cinemaScreenMode === 'feature' && (
                            <button
                                type="button"
                                onClick={() => {
                                    audioEngine.playUiConfirm();
                                    toggleCinemaMuted();
                                }}
                                className="min-h-[38px] rounded-[2px] border border-cyan-400/50 bg-cyan-400/15 px-2.5 py-1 text-xs font-bold text-cyan-300"
                            >
                                {cinemaMuted ? 'Unmute Film' : 'Mute Film'}
                            </button>
                        )}
                    </div>
                )}
            </div>
        );
    }

    if (activeInteriorId === 'open-university') {
        return (
            <div className="pointer-events-auto md:hidden">
                <button
                    type="button"
                    onClick={() => {
                        audioEngine.playUiConfirm();
                        onToggleRooms();
                    }}
                    className={`hud-arch font-mono-hud inline-flex min-h-[40px] items-center gap-1.5 border-l-2 border-l-[#ffc23a] px-3 text-xs font-bold tracking-wider uppercase ${
                        roomsOpen ? 'text-[#ffc23a]' : 'text-white'
                    }`}
                >
                    CAMPUS {universityFloor === 0 ? 'Ground' : `${universityFloor}F`} {roomsOpen ? '▲' : '▾'}
                </button>
                {roomsOpen && (
                    <div className="hud-arch mt-1.5 flex max-w-[calc(100vw-24px)] flex-wrap gap-1.5 border border-white/15 bg-[#070d18]/95 p-2.5">
                        {([0, 1, 2] as UniversityFloorId[]).flatMap((fl) =>
                            UNIVERSITY_FLOORS[fl].rooms
                                .filter((r) => Boolean(r.quickSpot))
                                .map((r) => (
                                    <button
                                        key={r.id}
                                        type="button"
                                        onClick={() => {
                                            audioEngine.playUiConfirm();
                                            navigateUniversityRoom(
                                                fl,
                                                [r.quickSpot!.x, 0, r.quickSpot!.z],
                                                r.quickSpot!.yaw,
                                            );
                                            onCloseRooms();
                                        }}
                                        className="min-h-[38px] rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-[#ffc23a]"
                                    >
                                        {fl === 0 ? 'G' : `${fl}F`} · {r.label}
                                    </button>
                                )),
                        )}
                    </div>
                )}
            </div>
        );
    }

    return null;
}

export function InteriorDesktopStrip({
    activeInteriorId,
    activeFacilityPlace,
    liftPanelOpen,
    liftBandStart,
    onToggleLiftPanel,
    onCloseLiftPanel,
    onSelectLiftBand,
}: {
    activeInteriorId: string | null;
    activeFacilityPlace?: CityPlace;
    liftPanelOpen: boolean;
    liftBandStart: number;
    onToggleLiftPanel: () => void;
    onCloseLiftPanel: () => void;
    onSelectLiftBand: (band: number) => void;
}) {
    const personalHqFloor = useGameStore((s) => s.personalHqFloor);
    const facilityFloor = useGameStore((s) => s.facilityFloor);
    const rideElevatorTo = useGameStore((s) => s.rideElevatorTo);
    const rideFacilityElevatorTo = useGameStore((s) => s.rideFacilityElevatorTo);
    const hologramMode = useGameStore((s) => s.hologramMode);
    const setHologramMode = useGameStore((s) => s.setHologramMode);
    const navigateDreamHouseRoom = useGameStore((s) => s.navigateDreamHouseRoom);
    const cinemaLightingMode = useGameStore((s) => s.cinemaLightingMode);
    const setCinemaLightingMode = useGameStore((s) => s.setCinemaLightingMode);
    const cinemaCurtainsOpen = useGameStore((s) => s.cinemaCurtainsOpen);
    const toggleCinemaCurtains = useGameStore((s) => s.toggleCinemaCurtains);
    const cinemaScreenMode = useGameStore((s) => s.cinemaScreenMode);
    const setCinemaScreenMode = useGameStore((s) => s.setCinemaScreenMode);
    const cinemaMuted = useGameStore((s) => s.cinemaMuted);
    const toggleCinemaMuted = useGameStore((s) => s.toggleCinemaMuted);
    const navigateCinemaSpot = useGameStore((s) => s.navigateCinemaSpot);
    const universityFloor = useGameStore((s) => s.universityFloor);
    const navigateUniversityRoom = useGameStore((s) => s.navigateUniversityRoom);

    if (activeInteriorId === 'personal-hq') {
        return (
            <div className="hidden max-w-[540px] flex-col gap-1.5 md:flex">
                <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-wrap items-center gap-1 border-l-2 border-l-[#ffc23a] px-2.5 py-1.5 text-[11px] uppercase">
                    <span className="mr-1 font-bold text-[#ffc23a]">Rooms:</span>
                    {DREAM_HOUSE_ROOMS.map((room) => (
                        <button
                            key={room.id}
                            type="button"
                            onClick={() => {
                                audioEngine.playUiConfirm();
                                navigateDreamHouseRoom(room.floor, room.entryPos, room.entryYaw);
                            }}
                            title={room.subtitle}
                            className={`rounded-[2px] border px-2 py-0.5 text-[11px] font-bold uppercase transition ${
                                personalHqFloor === room.floor
                                    ? 'border-white/25 bg-white/10 text-white hover:border-[#22d3ee]'
                                    : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/30 hover:text-white'
                            }`}
                        >
                            {room.label}
                        </button>
                    ))}
                </div>
                {personalHqFloor === 1 && (
                    <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-wrap items-center gap-1.5 border-l-2 border-l-[#22d3ee] px-2.5 py-1.5 text-[11px] uppercase">
                        <span className="mr-1 text-cyan-300">Display:</span>
                        {HOLOGRAM_MODES.map((m, idx) => (
                            <button
                                key={m}
                                type="button"
                                onClick={() => {
                                    audioEngine.playUiConfirm();
                                    setHologramMode(m);
                                }}
                                className={`rounded-[2px] border px-2 py-0.5 text-[11px] font-bold uppercase transition ${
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
                <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-col gap-1 border-l-2 border-l-cyan-400 px-2.5 py-1.5 text-[11px] uppercase">
                    <div className="flex flex-wrap items-center gap-1">
                        <span className="mr-1 font-bold text-cyan-300">Lift ({personalHqFloor}/144F):</span>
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
                                onToggleLiftPanel();
                            }}
                            className="ml-1 rounded-[2px] border border-cyan-400/50 bg-cyan-400/15 px-1.5 py-0.5 font-bold text-cyan-200 hover:bg-cyan-400/25"
                        >
                            {liftPanelOpen ? 'Hide 1–144F ▲' : 'All Floors 1–144F ▾'}
                        </button>
                    </div>
                    {liftPanelOpen && (
                        <div className="mt-1 border-t border-white/10 pt-1.5">
                            <div className="mb-1 flex flex-wrap gap-1">
                                {[1, 25, 49, 73, 97, 121].map((band) => (
                                    <button
                                        key={`band-${band}`}
                                        type="button"
                                        onClick={() => onSelectLiftBand(band)}
                                        className={`rounded-[2px] border px-1.5 py-0.5 text-[10px] font-bold ${
                                            liftBandStart === band
                                                ? 'border-cyan-400 bg-cyan-400/20 text-white'
                                                : 'border-white/10 bg-black/40 text-slate-300'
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
                                            onCloseLiftPanel();
                                        }}
                                        className={`rounded-[2px] border py-0.5 text-[11px] font-bold transition ${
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
        );
    }

    if (activeInteriorId === 'grand-cinema') {
        return (
            <div className="hidden min-w-0 max-w-[min(640px,56vw)] flex-col gap-1 md:flex">
                <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-wrap items-center gap-1 border-l-2 border-l-[#ffc23a] px-2 py-1 text-[11px] uppercase lg:flex-nowrap">
                    <span className="mr-0.5 font-bold text-[#ffc23a]">Seats:</span>
                    {CINEMA_QUICK_SPOTS.map((spot) => (
                        <button
                            key={spot.id}
                            type="button"
                            onClick={() => {
                                audioEngine.playUiConfirm();
                                navigateCinemaSpot(spot.pos, spot.yaw, spot.seatId);
                            }}
                            className="whitespace-nowrap rounded-[2px] border border-white/15 bg-black/30 px-2 py-0.5 text-[11px] font-bold text-slate-200 uppercase transition hover:border-[#ffc23a] hover:text-white"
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
                        className="whitespace-nowrap rounded-[2px] border border-[#ffc23a]/40 bg-[#ffc23a]/15 px-2 py-0.5 text-[11px] font-bold text-[#ffc23a] uppercase hover:bg-[#ffc23a]/25"
                    >
                        [L] Lights: {cinemaLightingMode === 'intermission' ? 'On' : cinemaLightingMode}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            audioEngine.playUiConfirm();
                            toggleCinemaCurtains();
                        }}
                        className="whitespace-nowrap rounded-[2px] border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] font-bold text-slate-200 uppercase hover:border-white/35"
                    >
                        Curtains: {cinemaCurtainsOpen ? 'Open' : 'Closed'}
                    </button>
                </div>
                <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-wrap items-center gap-1 border-l-2 border-l-[#ff7b54] px-2 py-1 text-[11px] uppercase lg:flex-nowrap">
                    <span className="mr-0.5 font-bold text-[#ff7b54]">Screen:</span>
                    {(
                        [
                            ['feature', 'Feature Film'],
                            ['dusk-reel', 'Dusk Reel'],
                            ['storm-cut', 'Storm Cut'],
                            ['countdown', '70mm Leader'],
                        ] as const satisfies readonly [CinemaScreenMode, string][]
                    ).map(([mode, label]) => (
                        <button
                            key={mode}
                            type="button"
                            onClick={() => {
                                audioEngine.playUiConfirm();
                                setCinemaScreenMode(mode);
                            }}
                            className={`whitespace-nowrap rounded-[2px] border px-2 py-0.5 text-[11px] font-bold uppercase transition ${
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
                            className="ml-0.5 whitespace-nowrap rounded-[2px] border border-cyan-400/50 bg-cyan-400/15 px-2 py-0.5 text-[11px] font-bold text-cyan-300 uppercase hover:bg-cyan-400/25"
                        >
                            {cinemaMuted ? 'Unmute Film' : 'Mute Film'}
                        </button>
                    )}
                </div>
            </div>
        );
    }

    if (activeInteriorId === 'open-university') {
        return (
            <div className="hidden min-w-0 max-w-[min(640px,56vw)] flex-col gap-1 md:flex">
                <div className="hud-arch-strip font-mono-hud pointer-events-auto flex flex-wrap items-center gap-1 border-l-2 border-l-[#ffc23a] px-2 py-1 text-[11px] uppercase">
                    <span className="mr-1 font-bold text-[#ffc23a]">Campus:</span>
                    {([0, 1, 2] as UniversityFloorId[]).flatMap((fl) =>
                        UNIVERSITY_FLOORS[fl].rooms
                            .filter((r) => Boolean(r.quickSpot))
                            .map((r) => (
                                <button
                                    key={r.id}
                                    type="button"
                                    onClick={() => {
                                        audioEngine.playUiConfirm();
                                        navigateUniversityRoom(
                                            fl,
                                            [r.quickSpot!.x, 0, r.quickSpot!.z],
                                            r.quickSpot!.yaw,
                                        );
                                    }}
                                    className={`whitespace-nowrap rounded-[2px] border px-2 py-0.5 text-[11px] font-bold uppercase transition ${
                                        universityFloor === fl
                                            ? 'border-white/25 bg-white/10 text-white hover:border-[#ffc23a]'
                                            : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/30 hover:text-white'
                                    }`}
                                >
                                    {fl === 0 ? 'G' : `${fl}F`} {r.shortCode}
                                </button>
                            )),
                    )}
                </div>
            </div>
        );
    }

    if (activeFacilityPlace && getPlayableFloorDirectory(activeFacilityPlace).floors.length > 1) {
        const dir = getPlayableFloorDirectory(activeFacilityPlace);
        return (
            <div className="hidden min-w-0 max-w-[min(560px,54vw)] flex-col gap-1 md:flex">
                <div className="hud-arch-strip font-mono-hud pointer-events-auto flex max-h-24 flex-wrap items-center gap-1 overflow-y-auto border-l-2 border-l-cyan-400 px-2 py-1 text-[11px] uppercase">
                    <span className="mr-1 font-bold text-cyan-300">
                        {dir.hasLift
                            ? `Building Lift (${facilityFloor}/${dir.floors.length}F):`
                            : `Stairs · Floor ${facilityFloor} of ${dir.floors.length}`}
                    </span>
                    {dir.hasLift &&
                        dir.floors.map((fNum) => (
                            <button
                                key={`fac-fl-${fNum}`}
                                type="button"
                                onClick={() => {
                                    audioEngine.playElevatorChime();
                                    rideFacilityElevatorTo(fNum);
                                }}
                                className={`rounded-[2px] border px-2 py-0.5 text-[11px] font-bold transition ${
                                    facilityFloor === fNum
                                        ? 'border-[#ffc23a] bg-[#ffc23a]/20 text-[#ffc23a]'
                                        : 'border-white/10 bg-black/30 text-slate-300 hover:border-cyan-400'
                                }`}
                            >
                                {fNum}F
                            </button>
                        ))}
                    {dir.hasLift && dir.floors.length > 14 && (
                        <button
                            type="button"
                            onClick={() => {
                                const topF = dir.floors[dir.floors.length - 1];
                                audioEngine.playElevatorChime();
                                rideFacilityElevatorTo(topF);
                            }}
                            className="rounded-[2px] border border-white/15 bg-black/35 px-2 py-0.5 text-[11px] font-bold text-cyan-300 hover:border-cyan-400"
                        >
                            TOP ({dir.floors.length}F)
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return <div className="hidden md:block" />;
}
