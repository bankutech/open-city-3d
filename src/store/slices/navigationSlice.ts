import { BUILDING_DESTINATIONS } from '../../config/destinations';
import { computePlaceExitPose, getCityPlaceById } from '../../config/cityPlaces';
import { canEnterPlaceInterior } from '../../config/placeActions';
import { LANDMARK_PROGRAMS } from '../../interiors/landmarks/landmarkPrograms';
import { recordServerLandmarkVisit } from '../../utils/apiClient';
import { clearedLocomotionFlags } from '../playerModeMachine';
import type { GameSliceCreator, GameState } from './types';

export function createNavigationSlice(autoStartRequested: boolean): GameSliceCreator<
    Pick<
        GameState,
        | 'introPlaying'
        | 'isPaused'
        | 'isMapOpen'
        | 'transitionLabel'
        | 'selectedPlaceId'
        | 'activePrompt'
        | 'activeNpcDialogue'
        | 'gpsDestinationId'
        | 'gpsRoutePoints'
        | 'gpsDistanceMeters'
        | 'gpsEtaSeconds'
        | 'teleportTarget'
        | 'favorites'
        | 'recentPlaces'
        | 'finishIntro'
        | 'setPaused'
        | 'setMapOpen'
        | 'setSelectedPlaceId'
        | 'setActivePrompt'
        | 'setActiveNpcDialogue'
        | 'enterBuilding'
        | 'exitBuilding'
        | 'toggleFavoritePlace'
        | 'recordRecentPlace'
        | 'setGpsDestination'
        | 'setGpsRoute'
        | 'fastTravelTo'
        | 'fastTravelToCoords'
        | 'clearTeleport'
        | 'returnToCentralPlaza'
    >
> {
    return (set, get) => ({
        introPlaying: !autoStartRequested,
        isPaused: false,
        isMapOpen: false,
        transitionLabel: null,
        selectedPlaceId: null,
        activePrompt: null,
        activeNpcDialogue: null,
        gpsDestinationId: null,
        gpsRoutePoints: [],
        gpsDistanceMeters: 0,
        gpsEtaSeconds: 0,
        teleportTarget: null,
        favorites: [],
        recentPlaces: [],
        finishIntro: () =>
            set({
                introPlaying: false,
                cameraPerspective: 'third-person',
                cameraYaw: 0,
                cameraPitch: 0.06,
                cameraZoom: 7.2,
            }),
        setPaused: (isPaused) => set({ isPaused }),
        setMapOpen: (isMapOpen) => set({ isMapOpen }),
        setSelectedPlaceId: (selectedPlaceId) => set({ selectedPlaceId }),
        setActivePrompt: (activePrompt) => set({ activePrompt }),
        setActiveNpcDialogue: (activeNpcDialogue) => set({ activeNpcDialogue }),
        toggleFavoritePlace: (placeId) =>
            set((s) => {
                const exists = s.favorites.includes(placeId);
                return {
                    favorites: exists
                        ? s.favorites.filter((id) => id !== placeId)
                        : [placeId, ...s.favorites].slice(0, 32),
                };
            }),
        recordRecentPlace: (placeId) =>
            set((s) => ({
                recentPlaces: [placeId, ...s.recentPlaces.filter((id) => id !== placeId)].slice(0, 12),
            })),
        enterBuilding: (destId) => {
            if (get().transitionLabel) return;
            const dest = BUILDING_DESTINATIONS.find((d) => d.id === destId);
            const place = dest ? undefined : getCityPlaceById(destId);
            if (!dest && (!place || !canEnterPlaceInterior(place))) return;
            const entryId = dest ? dest.id : place!.id;
            const entryName = dest ? dest.name : place!.name;
            get().recordRecentPlace(entryId);
            set({
                transitionLabel: `ENTERING ${entryName.toUpperCase()}`,
                selectedPlaceId: null,
                activePrompt: null,
                activeNpcDialogue: null,
                activeExhibit: null,
                interiorWaypoint: null,
                isMapOpen: false,
                isPaused: false,
            });
            globalThis.setTimeout(() => {
                set((s) => {
                    const nextVehicles =
                        s.activeVehicleId && s.vehicles[s.activeVehicleId]
                            ? {
                                  ...s.vehicles,
                                  [s.activeVehicleId]: {
                                      ...s.vehicles[s.activeVehicleId],
                                      occupied: false,
                                      speed: 0,
                                  },
                              }
                            : s.vehicles;
                    return {
                        activeInteriorId: entryId,
                        personalHqFloor: 1,
                        facilityFloor: 1,
                        elevatorMoving: false,
                        transitionLabel: null,
                        activePrompt: null,
                        activeVehicleId: null,
                        vehicles: nextVehicles,
                        ...clearedLocomotionFlags(),
                        ...(entryId === 'grand-cinema'
                            ? {
                                  cinemaLightingMode: 'movie' as const,
                                  cinemaCurtainsOpen: true,
                                  cinemaMuted: false,
                                  cinemaHasSnacks: false,
                              }
                            : {}),
                        ...(entryId === 'open-university'
                            ? {
                                  universityFloor: 0 as const,
                                  universityRoomLabel: 'Main Lobby · Ground Floor',
                                  universityOpenDoors: {},
                              }
                            : {}),
                        ...(entryId === 'social-hub'
                            ? {
                                  socialHubFloor: 1 as const,
                                  socialHubRoomLabel: 'Reception Lobby · Floor 1',
                              }
                            : {}),
                        ...(entryId && LANDMARK_PROGRAMS[entryId]
                            ? {
                                  landmarkFloor: 1 as const,
                                  landmarkFloorLabel: 'Ground Floor · Arrival Atrium',
                              }
                            : {}),
                        visitedLandmarks:
                            dest && !s.visitedLandmarks.includes(dest.id)
                                ? [...s.visitedLandmarks, dest.id]
                                : s.visitedLandmarks,
                    };
                });
                if (dest) void recordServerLandmarkVisit(dest.id);
            }, 450);
        },
        exitBuilding: () => {
            if (get().transitionLabel) return;
            const { activeInteriorId } = get();
            const dest = BUILDING_DESTINATIONS.find((d) => d.id === activeInteriorId);
            const place = dest ? undefined : getCityPlaceById(activeInteriorId);
            set({
                transitionLabel: 'RETURNING TO FREECITY',
                websiteOverlay: null,
                activeExhibit: null,
                interiorWaypoint: null,
                selectedPlaceId: null,
                activePrompt: null,
            });
            globalThis.setTimeout(() => {
                let ex = 0;
                let ez = 58;
                let outwardAngle = 0;
                if (dest) {
                    ex = dest.position[0] + dest.entranceOffset[0] * 1.32;
                    ez = dest.position[2] + dest.entranceOffset[1] * 1.32;
                    outwardAngle = Math.atan2(ex - dest.position[0], ez - dest.position[2]);
                } else if (place) {
                    const pose = computePlaceExitPose(place);
                    ex = pose.pos[0];
                    ez = pose.pos[2];
                    outwardAngle = pose.yaw;
                }
                set({
                    activeInteriorId: null,
                    transitionLabel: null,
                    activePrompt: null,
                    selectedPlaceId: null,
                    activeVehicleId: null,
                    ...clearedLocomotionFlags(),
                    teleportTarget: {
                        pos: [ex, 0.25, ez],
                        playerYaw: outwardAngle,
                        cameraYaw: outwardAngle,
                    },
                });
            }, 380);
        },
        setGpsDestination: (gpsDestinationId) => {
            if (gpsDestinationId) {
                get().recordRecentPlace(gpsDestinationId);
                set({ gpsDestinationId });
            } else {
                set({
                    gpsDestinationId: null,
                    gpsRoutePoints: [],
                    gpsDistanceMeters: 0,
                    gpsEtaSeconds: 0,
                });
            }
        },
        setGpsRoute: (gpsRoutePoints, gpsDistanceMeters, gpsEtaSeconds) =>
            set({ gpsRoutePoints, gpsDistanceMeters, gpsEtaSeconds }),
        fastTravelTo: (dest) => {
            get().recordRecentPlace(dest.id);
            const ex = dest.position[0] + dest.entranceOffset[0] * 1.24;
            const ez = dest.position[2] + dest.entranceOffset[1] * 1.24;
            const dx = dest.position[0] - ex;
            const dz = dest.position[2] - ez;
            set({
                isMapOpen: false,
                isPaused: false,
                activeInteriorId: null,
                websiteOverlay: null,
                activeNpcDialogue: null,
                activeVehicleId: null,
                ...clearedLocomotionFlags(),
                gpsDestinationId: null,
                gpsRoutePoints: [],
                gpsDistanceMeters: 0,
                gpsEtaSeconds: 0,
                teleportTarget: {
                    pos: [ex, 0.22, ez],
                    playerYaw: Math.atan2(dx, dz),
                    cameraYaw: Math.atan2(-dx, -dz),
                },
            });
        },
        fastTravelToCoords: (pos, playerYaw = Math.PI) => {
            set({
                isMapOpen: false,
                isPaused: false,
                activeInteriorId: null,
                websiteOverlay: null,
                activeNpcDialogue: null,
                activeVehicleId: null,
                ...clearedLocomotionFlags(),
                gpsDestinationId: null,
                gpsRoutePoints: [],
                gpsDistanceMeters: 0,
                gpsEtaSeconds: 0,
                teleportTarget: {
                    pos,
                    playerYaw,
                    cameraYaw: playerYaw + Math.PI,
                },
            });
        },
        clearTeleport: () => set({ teleportTarget: null }),
        returnToCentralPlaza: () => {
            set({
                isMapOpen: false,
                isPaused: false,
                activeInteriorId: null,
                websiteOverlay: null,
                activeNpcDialogue: null,
                activeVehicleId: null,
                selectedPlaceId: null,
                ...clearedLocomotionFlags(),
                cameraPerspective: 'third-person',
                cameraYaw: 0,
                cameraPitch: 0.06,
                cameraZoom: 7.2,
                teleportTarget: {
                    pos: [0, 0.2, 56],
                    playerYaw: Math.PI,
                    cameraYaw: 0,
                },
                rewardToast: 'RETURNED TO MERIDIAN CENTRAL PLAZA',
            });
        },
    });
}
