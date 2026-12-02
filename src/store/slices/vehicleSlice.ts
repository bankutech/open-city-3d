import { isTrafficHeadlightsActive } from '../../cityLife/trafficRules';
import { getSurfaceHeight, INITIAL_PARKED_VEHICLES } from '../../config/cityLayout';
import { resolveWorldMovement } from '../../physics/cityCollision';
import { liveActiveVehicle } from '../../vehicles/liveMotion';
import type { TurnSignalState } from '../../vehicles/vehicleLighting';
import type { GameSliceCreator, GameState, VehicleRuntimeState } from './types';

function createInitialVehicles(): Record<string, VehicleRuntimeState> {
    const map: Record<string, VehicleRuntimeState> = {};
    for (const v of INITIAL_PARKED_VEHICLES) {
        map[v.id] = {
            ...v,
            vx: 0,
            vz: 0,
            speed: 0,
            steerAngle: 0,
            occupied: false,
            headlights: false,
        };
    }
    return map;
}

export function createVehicleSlice(): GameSliceCreator<
    Pick<
        GameState,
        | 'vehicles'
        | 'activeVehicleId'
        | 'vehicleSpeedKmh'
        | 'vehicleGear'
        | 'headlightsOn'
        | 'turnSignal'
        | 'enterVehicle'
        | 'exitVehicle'
        | 'updateVehiclePose'
        | 'toggleHeadlights'
        | 'setTurnSignal'
        | 'toggleTurnSignal'
        | 'spawnOrWarpVehicleNearPlayer'
    >
> {
    return (set, get) => ({
        vehicles: createInitialVehicles(),
        activeVehicleId: null,
        vehicleSpeedKmh: 0,
        vehicleGear: 'N',
        headlightsOn: true,
        turnSignal: 'off',
        enterVehicle: (vehicleId) => {
            const v = get().vehicles[vehicleId];
            if (!v) return;
            set((s) => {
                const autoLights = isTrafficHeadlightsActive(s.timeOfDay, s.weather) || v.headlights;
                return {
                    activeVehicleId: vehicleId,
                    cameraPerspective: 'third-person',
                    activePrompt: null,
                    activeNpcDialogue: null,
                    headlightsOn: autoLights,
                    turnSignal: 'off',
                    vehicles: {
                        ...s.vehicles,
                        [vehicleId]: {
                            ...s.vehicles[vehicleId],
                            occupied: true,
                            headlights: autoLights,
                        },
                    },
                };
            });
        },
        exitVehicle: () => {
            const { activeVehicleId, vehicles } = get();
            if (!activeVehicleId) return;
            const v = vehicles[activeVehicleId];
            const live = liveActiveVehicle.activeId === activeVehicleId ? liveActiveVehicle : null;
            const vx = live ? live.position.x : v.position[0];
            const vy = live ? live.position.y : v.position[1];
            const vz = live ? live.position.z : v.position[2];
            const vyaw = live ? live.yaw : v.yaw;
            const sideOffset = 2.6;
            const rawExitX = vx - Math.cos(vyaw) * sideOffset;
            const rawExitZ = vz + Math.sin(vyaw) * sideOffset;
            const [exitX, exitZ] = resolveWorldMovement(rawExitX, rawExitZ, 0.6, vy);
            set((s) => ({
                activeVehicleId: null,
                vehicleSpeedKmh: 0,
                vehicleGear: 'N',
                turnSignal: 'off',
                teleportTarget: {
                    pos: [exitX, vy + 0.15, exitZ],
                    playerYaw: vyaw,
                    cameraYaw: vyaw + Math.PI,
                },
                vehicles: {
                    ...s.vehicles,
                    [activeVehicleId]: { ...s.vehicles[activeVehicleId], occupied: false, speed: 0 },
                },
            }));
        },
        updateVehiclePose: (vehicleId, position, yaw, speed, steerAngle) =>
            set((s) => {
                if (
                    !Number.isFinite(position[0]) ||
                    !Number.isFinite(position[1]) ||
                    !Number.isFinite(position[2]) ||
                    !Number.isFinite(yaw) ||
                    !Number.isFinite(speed) ||
                    !Number.isFinite(steerAngle)
                ) {
                    return s;
                }
                const prev = s.vehicles[vehicleId];
                if (!prev) return s;
                const kmh = Math.round(Math.abs(speed) * 3.6);
                const gear =
                    speed < -0.5 ? 'R' : kmh < 2 ? 'N' : kmh < 30 ? '1' : kmh < 60 ? '2' : kmh < 95 ? '3' : kmh < 130 ? '4' : '5';
                const unchangedPose =
                    prev.position[0] === position[0] &&
                    prev.position[1] === position[1] &&
                    prev.position[2] === position[2] &&
                    prev.yaw === yaw &&
                    prev.speed === speed &&
                    prev.steerAngle === steerAngle;
                if (unchangedPose) {
                    if (!prev.occupied || (s.vehicleSpeedKmh === kmh && s.vehicleGear === gear)) return s;
                    return { vehicleSpeedKmh: kmh, vehicleGear: gear };
                }
                const nextVehicles = {
                    ...s.vehicles,
                    [vehicleId]: {
                        ...prev,
                        position: [position[0], position[1], position[2]] as [number, number, number],
                        yaw,
                        speed,
                        steerAngle,
                    },
                };
                if (!prev.occupied) return { vehicles: nextVehicles };
                return {
                    vehicles: nextVehicles,
                    vehicleSpeedKmh: kmh,
                    vehicleGear: gear,
                };
            }),
        toggleHeadlights: () =>
            set((s) => {
                const next = !s.headlightsOn;
                if (!s.activeVehicleId) return { headlightsOn: next };
                const v = s.vehicles[s.activeVehicleId];
                return {
                    headlightsOn: next,
                    vehicles: {
                        ...s.vehicles,
                        [s.activeVehicleId]: { ...v, headlights: next },
                    },
                };
            }),
        setTurnSignal: (signal: TurnSignalState) =>
            set((s) => (s.turnSignal === signal ? s : { turnSignal: signal })),
        toggleTurnSignal: (mode) =>
            set((s) => ({
                turnSignal: s.turnSignal === mode ? 'off' : mode,
            })),
        spawnOrWarpVehicleNearPlayer: (vClass) => {
            const { vehicles, playerPos, playerYaw, activeVehicleId, timeOfDay, weather } = get();
            const match = Object.values(vehicles).find((v) => v.vehicleClass === vClass) ?? Object.values(vehicles)[0];
            if (!match) return;
            const [spawnX, spawnZ] = resolveWorldMovement(
                playerPos[0] + Math.sin(playerYaw) * 5.5,
                playerPos[2] + Math.cos(playerYaw) * 5.5,
                2.0,
                playerPos[1],
            );
            const spawnY = getSurfaceHeight(spawnX, spawnZ, playerPos[1]) + 0.08;
            const autoLights = isTrafficHeadlightsActive(timeOfDay, weather) || match.headlights;
            const nextVehicles = { ...vehicles };
            if (activeVehicleId && nextVehicles[activeVehicleId]) {
                nextVehicles[activeVehicleId] = { ...nextVehicles[activeVehicleId], occupied: false, speed: 0 };
            }
            nextVehicles[match.id] = {
                ...match,
                position: [spawnX, spawnY, spawnZ],
                yaw: playerYaw,
                speed: 0,
                occupied: true,
                headlights: autoLights,
            };
            set({
                activeInteriorId: null,
                websiteOverlay: null,
                isMapOpen: false,
                isPaused: false,
                activeVehicleId: match.id,
                headlightsOn: autoLights,
                turnSignal: 'off',
                vehicles: nextVehicles,
            });
        },
    });
}
