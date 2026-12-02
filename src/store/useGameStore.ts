import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { resolveSafeStorage } from './safeStorage';
import { createInteriorSlice } from './slices/interiorSlice';
import { createNavigationSlice } from './slices/navigationSlice';
import { createPlayerSlice } from './slices/playerSlice';
import { createProgressionSlice } from './slices/progressionSlice';
import {
    createSettingsSlice,
    GAME_STATE_VERSION,
    migratePersistedGameState,
    sanitizePersistedSettings,
} from './slices/settingsSlice';
import {
    HOLOGRAM_MODES,
    isCityAudioMutedForVideo,
    type ActivePrompt,
    type ActiveWorkoutState,
    type AirportAnnouncement,
    type CameraPerspective,
    type CinemaLightingMode,
    type CinemaScreenMode,
    type ElevatorRideState,
    type ExhibitInspectionTarget,
    type GameState,
    type GraphicsQuality,
    type GymWorkoutKind,
    type HologramMode,
    type InteriorOverlayPayload,
    type InteriorWaypoint,
    type PersonalHqFloor,
    type TowerClimbMode,
    type VehicleRuntimeState,
    type WeatherType,
} from './slices/types';
import { createVehicleSlice } from './slices/vehicleSlice';

export {
    GAME_STATE_VERSION,
    HOLOGRAM_MODES,
    isCityAudioMutedForVideo,
    migratePersistedGameState,
    sanitizePersistedSettings,
};

export type {
    ActivePrompt,
    ActiveWorkoutState,
    AirportAnnouncement,
    CameraPerspective,
    CinemaLightingMode,
    CinemaScreenMode,
    ElevatorRideState,
    ExhibitInspectionTarget,
    GameState,
    GraphicsQuality,
    GymWorkoutKind,
    HologramMode,
    InteriorOverlayPayload,
    InteriorWaypoint,
    PersonalHqFloor,
    TowerClimbMode,
    VehicleRuntimeState,
    WeatherType,
};

const autoStartRequested =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

type DevWindow = Window & {
    __freecity?: {
        store: typeof useGameStore;
        getState: () => GameState;
    };
};

function installDevBridge(store: typeof useGameStore): void {
    if (typeof window === 'undefined') return;
    (window as DevWindow).__freecity = { store, getState: () => store.getState() };
}

export const useGameStore = create<GameState>()(
    persist(
        (...args) => ({
            ...createSettingsSlice()(...args),
            ...createNavigationSlice(autoStartRequested)(...args),
            ...createVehicleSlice()(...args),
            ...createInteriorSlice()(...args),
            ...createPlayerSlice()(...args),
            ...createProgressionSlice()(...args),
        }),
        {
            name: 'open-city-settings',
            version: GAME_STATE_VERSION,
            storage: createJSONStorage(() => resolveSafeStorage('__open_city_probe__')),
            migrate: migratePersistedGameState,
            partialize: (s) => ({
                quality: s.quality,
                autoQuality: s.autoQuality,
                shadowsEnabled: s.shadowsEnabled,
                reflectionsEnabled: s.reflectionsEnabled,
                antiAliasing: s.antiAliasing,
                motionBlur: s.motionBlur,
                renderScale: s.renderScale,
                renderDistance: s.renderDistance,
                fpsLimit: s.fpsLimit,
                cameraSensitivity: s.cameraSensitivity,
                masterVolume: s.masterVolume,
                musicVolume: s.musicVolume,
                ambienceVolume: s.ambienceVolume,
                sfxVolume: s.sfxVolume,
                muted: s.muted,
                trackMusicLevel: s.trackMusicLevel,
                musicStation: s.musicStation,
                visitedLandmarks: s.visitedLandmarks,
                collectedTokens: s.collectedTokens,
                favorites: s.favorites,
                recentPlaces: s.recentPlaces,
                tutorialDismissed: s.tutorialDismissed,
                reducedCameraMotion: s.reducedCameraMotion,
                skillLevelOverrides: s.skillLevelOverrides,
            }),
            merge: (persisted, current) => sanitizePersistedSettings(persisted, current),
        },
    ),
);

if (import.meta.env.DEV) {
    installDevBridge(useGameStore);
}
