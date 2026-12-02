import { audioEngine } from '../../audio/AudioEngine';
import { rideTimeline } from '../../interiors/elevatorRide';
import { LANDMARK_FLOOR_INFO, LANDMARK_FLOOR_SPAWNS } from '../../interiors/landmarks/landmarkPrograms';
import { HOLOGRAM_MODES, type GameSliceCreator, type GameState } from './types';

export function createInteriorSlice(): GameSliceCreator<
    Pick<
        GameState,
        | 'activeInteriorId'
        | 'personalHqFloor'
        | 'facilityFloor'
        | 'hologramMode'
        | 'elevatorMoving'
        | 'elevatorRide'
        | 'websiteOverlay'
        | 'activeExhibit'
        | 'skillLevelOverrides'
        | 'interiorWaypoint'
        | 'cinemaLightingMode'
        | 'cinemaCurtainsOpen'
        | 'cinemaScreenMode'
        | 'cinemaMuted'
        | 'cinemaHasSnacks'
        | 'universityFloor'
        | 'universityRoomLabel'
        | 'socialHubFloor'
        | 'socialHubRoomLabel'
        | 'landmarkFloor'
        | 'landmarkFloorLabel'
        | 'universityOpenDoors'
        | 'setPersonalHqFloor'
        | 'rideElevatorTo'
        | 'rideFacilityElevatorTo'
        | 'takeFacilityStairsTo'
        | 'setHologramMode'
        | 'cycleHologramMode'
        | 'openWebsiteOverlay'
        | 'setActiveExhibit'
        | 'setSkillLevelOverride'
        | 'navigateDreamHouseRoom'
        | 'navigateCinemaSpot'
        | 'setCinemaLightingMode'
        | 'toggleCinemaCurtains'
        | 'setCinemaScreenMode'
        | 'toggleCinemaMuted'
        | 'toggleCinemaSnacks'
        | 'rideUniversityFloor'
        | 'rideSocialHubFloor'
        | 'rideLandmarkFloor'
        | 'setLandmarkFloorLabel'
        | 'setSocialHubRoomLabel'
        | 'navigateUniversityRoom'
        | 'toggleUniversityDoor'
        | 'setUniversityDoorOpen'
        | 'setUniversityRoomLabel'
        | 'clearInteriorWaypoint'
    >
> {
    return (set, get) => ({
        activeInteriorId: null,
        personalHqFloor: 1,
        facilityFloor: 1,
        hologramMode: 'overview',
        elevatorMoving: false,
        elevatorRide: null,
        websiteOverlay: null,
        activeExhibit: null,
        skillLevelOverrides: {},
        interiorWaypoint: null,
        cinemaLightingMode: 'movie',
        cinemaCurtainsOpen: true,
        cinemaScreenMode: 'feature',
        cinemaMuted: false,
        cinemaHasSnacks: false,
        universityFloor: 0,
        universityRoomLabel: 'Main Lobby · Ground Floor',
        socialHubFloor: 1,
        socialHubRoomLabel: 'Reception Lobby · Floor 1',
        landmarkFloor: 1,
        landmarkFloorLabel: 'Ground Floor · Arrival Atrium',
        universityOpenDoors: {},
        setPersonalHqFloor: (personalHqFloor) => {
            const clamped = Math.max(1, Math.min(144, Math.round(personalHqFloor || 1)));
            set({ personalHqFloor: clamped });
        },
        rideElevatorTo: (rawTarget) => {
            const targetFloor = Math.max(1, Math.min(144, Math.round(rawTarget || 1)));
            const from = get().personalHqFloor;
            if (get().elevatorMoving || from === targetFloor) return;
            const label =
                targetFloor === 144
                    ? 'ELEVATOR · ASCENDING TO 144F PINNACLE HELIPAD'
                    : targetFloor === 30
                      ? 'ELEVATOR · ASCENDING TO ROOFTOP TERRACE (30F)'
                      : targetFloor === 25
                        ? 'ELEVATOR · MOVING TO 25F SKILL LABS'
                        : targetFloor === 1
                          ? 'ELEVATOR · DESCENDING TO 1F MAIN FOYER'
                          : `ELEVATOR · MOVING TO FLOOR ${targetFloor} OF 144`;
            const timeline = rideTimeline(from, targetFloor);
            set({
                elevatorMoving: true,
                activeExhibit: null,
                transitionLabel: null,
                elevatorRide: { kind: 'hq', label, timeline, startedAt: performance.now() },
            });
            globalThis.setTimeout(() => {
                set({ personalHqFloor: targetFloor });
            }, timeline.moveEnd);
            globalThis.setTimeout(() => {
                set({ elevatorMoving: false, elevatorRide: null });
            }, timeline.openEnd);
        },
        rideFacilityElevatorTo: (rawTarget) => {
            const targetFloor = Math.max(1, Math.round(rawTarget || 1));
            const from = get().facilityFloor;
            if (get().elevatorMoving || from === targetFloor) return;
            const label =
                targetFloor === 1
                    ? 'LIFT · DESCENDING TO 1F GROUND EXIT'
                    : `LIFT · MOVING TO FLOOR ${targetFloor}`;
            const timeline = rideTimeline(from, targetFloor);
            set({
                elevatorMoving: true,
                transitionLabel: null,
                elevatorRide: { kind: 'facility', label, timeline, startedAt: performance.now() },
            });
            globalThis.setTimeout(() => {
                set({ facilityFloor: targetFloor });
            }, timeline.moveEnd);
            globalThis.setTimeout(() => {
                set({ elevatorMoving: false, elevatorRide: null });
            }, timeline.openEnd);
        },
        takeFacilityStairsTo: (rawTarget) => {
            const targetFloor = Math.max(1, Math.round(rawTarget || 1));
            const from = get().facilityFloor;
            if (get().elevatorMoving || from === targetFloor) return;
            const direction = targetFloor > from ? 'UP' : 'DOWN';
            set({ elevatorMoving: true, transitionLabel: `FIRE STAIR · ${direction} TO ${targetFloor}F` });
            globalThis.setTimeout(() => {
                set({ facilityFloor: targetFloor, elevatorMoving: false, transitionLabel: null });
            }, 900);
        },
        setHologramMode: (hologramMode) => set({ hologramMode }),
        cycleHologramMode: () =>
            set((s) => {
                const idx = HOLOGRAM_MODES.indexOf(s.hologramMode);
                return { hologramMode: HOLOGRAM_MODES[(idx + 1) % HOLOGRAM_MODES.length] };
            }),
        openWebsiteOverlay: (websiteOverlay) => set({ websiteOverlay }),
        setActiveExhibit: (activeExhibit) => set({ activeExhibit }),
        setSkillLevelOverride: (skillId, level) =>
            set((s) => ({
                skillLevelOverrides: { ...s.skillLevelOverrides, [skillId]: level },
            })),
        navigateDreamHouseRoom: (floor, pos, yaw) => {
            const currFloor = get().personalHqFloor;
            if (currFloor === floor) {
                set({ activeExhibit: null, interiorWaypoint: { pos, yaw } });
                return;
            }
            set({
                elevatorMoving: true,
                activeExhibit: null,
                transitionLabel:
                    floor === 30
                        ? 'MOVING TO ROOFTOP SKY TERRACE'
                        : floor === 25
                          ? 'MOVING TO LEVEL 2 SKILL LABS'
                          : 'MOVING TO GROUND FLOOR GALLERY',
            });
            globalThis.setTimeout(() => {
                set({
                    personalHqFloor: floor,
                    elevatorMoving: false,
                    transitionLabel: null,
                    interiorWaypoint: { pos, yaw },
                });
            }, 550);
        },
        navigateCinemaSpot: (pos, yaw, seatId) =>
            set({
                activeExhibit: null,
                interiorWaypoint: { pos, yaw, seatId },
            }),
        setCinemaLightingMode: (cinemaLightingMode) => set({ cinemaLightingMode }),
        toggleCinemaCurtains: () => set((s) => ({ cinemaCurtainsOpen: !s.cinemaCurtainsOpen })),
        setCinemaScreenMode: (cinemaScreenMode) => set({ cinemaScreenMode }),
        toggleCinemaMuted: () => set((s) => ({ cinemaMuted: !s.cinemaMuted })),
        toggleCinemaSnacks: () =>
            set((s) => {
                const next = !s.cinemaHasSnacks;
                return {
                    cinemaHasSnacks: next,
                    rewardToast: next
                        ? 'POPCORN & LARGE SODA READY · ENJOY THE FILM!'
                        : 'SNACK COMBO RETURNED TO CONCESSIONS',
                };
            }),
        rideUniversityFloor: (floor, method, pos = [13.5, 0, 0], yaw = -Math.PI / 2) => {
            const curr = get().universityFloor;
            if (curr === floor || get().elevatorMoving) return;
            const floorTitle = floor === 0 ? 'GROUND FLOOR' : floor === 1 ? 'FLOOR 1 · LIBRARY' : 'FLOOR 2 · FACULTY';
            set({
                elevatorMoving: true,
                activePrompt: null,
                transitionLabel:
                    method === 'elevator' ? `ELEVATOR ARRIVING · ${floorTitle}` : `STAIRWELL · ${floorTitle}`,
            });
            globalThis.setTimeout(() => {
                set({
                    universityFloor: floor,
                    universityRoomLabel:
                        floor === 0
                            ? 'Stairwell & Elevator · Ground Floor'
                            : floor === 1
                              ? 'Central Corridor · Floor 1'
                              : 'Faculty Corridor · Floor 2',
                    elevatorMoving: false,
                    transitionLabel: null,
                    interiorWaypoint: { pos, yaw },
                });
            }, method === 'elevator' ? 620 : 380);
        },
        rideSocialHubFloor: (floor, method, pos, yaw) => {
            const curr = get().socialHubFloor;
            if (curr === floor || get().elevatorMoving) return;
            const labels: Record<number, string> = {
                1: 'FLOOR 1 · RECEPTION LOBBY',
                2: 'FLOOR 2 · CONTENT STUDIOS',
                3: 'FLOOR 3 · BRAND & ANALYTICS',
                4: 'FLOOR 4 · EXECUTIVE & ROOFTOP',
            };
            const spawn = pos ?? [10.4, 0, 0];
            const spawnYaw = yaw ?? -Math.PI / 2;
            set({
                elevatorMoving: true,
                activePrompt: null,
                transitionLabel:
                    method === 'elevator' ? `ELEVATOR · ARRIVING AT ${labels[floor]}` : `STAIRWELL · ${labels[floor]}`,
            });
            globalThis.setTimeout(() => {
                set({
                    socialHubFloor: floor,
                    socialHubRoomLabel: labels[floor],
                    elevatorMoving: false,
                    transitionLabel: null,
                    interiorWaypoint: {
                        pos: floor === 1 ? [0, 0, 10.6] : spawn,
                        yaw: floor === 1 ? Math.PI : spawnYaw,
                    },
                });
                audioEngine.playElevatorChime();
            }, method === 'elevator' ? 640 : 380);
        },
        setSocialHubRoomLabel: (socialHubRoomLabel) => set({ socialHubRoomLabel }),
        rideLandmarkFloor: (floor, method) => {
            const curr = get().landmarkFloor;
            if (curr === floor || get().elevatorMoving) return;
            const spawn = LANDMARK_FLOOR_SPAWNS[floor];
            set({
                elevatorMoving: true,
                activePrompt: null,
                transitionLabel:
                    method === 'elevator'
                        ? `ELEVATOR · ARRIVING AT FLOOR ${floor} · ${LANDMARK_FLOOR_INFO[floor].name.toUpperCase()}`
                        : `STAIRWELL · FLOOR ${floor} · ${LANDMARK_FLOOR_INFO[floor].name.toUpperCase()}`,
            });
            globalThis.setTimeout(() => {
                set({
                    landmarkFloor: floor,
                    landmarkFloorLabel: `Floor ${floor} · ${LANDMARK_FLOOR_INFO[floor].name}`,
                    elevatorMoving: false,
                    transitionLabel: null,
                    interiorWaypoint: { pos: spawn.pos, yaw: spawn.yaw },
                });
                audioEngine.playElevatorChime();
            }, method === 'elevator' ? 640 : 380);
        },
        setLandmarkFloorLabel: (landmarkFloorLabel) => set({ landmarkFloorLabel }),
        navigateUniversityRoom: (floor, pos, yaw) => {
            const curr = get().universityFloor;
            if (curr === floor) {
                set({ activeExhibit: null, interiorWaypoint: { pos, yaw } });
                return;
            }
            const floorTitle = floor === 0 ? 'GROUND FLOOR' : floor === 1 ? 'FLOOR 1' : 'FLOOR 2';
            set({
                elevatorMoving: true,
                activeExhibit: null,
                transitionLabel: `FREECITY UNIVERSITY · ${floorTitle}`,
            });
            globalThis.setTimeout(() => {
                set({
                    universityFloor: floor,
                    elevatorMoving: false,
                    transitionLabel: null,
                    interiorWaypoint: { pos, yaw },
                });
            }, 520);
        },
        toggleUniversityDoor: (doorId) =>
            set((s) => ({
                universityOpenDoors: {
                    ...s.universityOpenDoors,
                    [doorId]: !s.universityOpenDoors[doorId],
                },
            })),
        setUniversityDoorOpen: (doorId, open) =>
            set((s) => ({
                universityOpenDoors: {
                    ...s.universityOpenDoors,
                    [doorId]: open,
                },
            })),
        setUniversityRoomLabel: (universityRoomLabel) => set({ universityRoomLabel }),
        clearInteriorWaypoint: () => set({ interiorWaypoint: null }),
    });
}
