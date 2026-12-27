import { getNextStation, type MusicStationId } from '../../audio/MusicComposer';
import { isTrackLevel } from '../../audio/trackCatalog';
import type { TrophyLevel } from '../../config/dreamHouseData';
import type { GameSliceCreator, GameState, GraphicsQuality } from './types';

export const GAME_STATE_VERSION = 2;

const VALID_QUALITIES = new Set<GraphicsQuality>(['LOW', 'MEDIUM', 'HIGH', 'ULTRA']);
const VALID_MUSIC_STATIONS = new Set<MusicStationId>([
    'skyline-lofi',
    'coastal-synth',
    'rain-jazz',
    'ambient-pulse',
    'off',
]);

function clampFinite(value: unknown, min: number, max: number, fallback: number): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, value));
}

function readBoolean(value: unknown, fallback: boolean): boolean {
    return typeof value === 'boolean' ? value : fallback;
}

function readStringArray(value: unknown, limit: number, fallback: string[]): string[] {
    if (!Array.isArray(value)) return fallback;
    return value.filter((v): v is string => typeof v === 'string' && v.length > 0 && v.length <= 80).slice(0, limit);
}

export const QUALITY_PRESETS: Record<
    GraphicsQuality,
    {
        shadowsEnabled: boolean;
        reflectionsEnabled: boolean;
        antiAliasing: boolean;
        motionBlur: boolean;
        renderScale: number;
        renderDistance: number;
        fpsLimit: number;
    }
> = {
    LOW: {
        shadowsEnabled: false,
        reflectionsEnabled: false,
        antiAliasing: false,
        motionBlur: false,
        renderScale: 0.7,
        renderDistance: 360,
        fpsLimit: 30,
    },
    MEDIUM: {
        shadowsEnabled: true,
        reflectionsEnabled: false,
        antiAliasing: false,
        motionBlur: false,
        renderScale: 0.85,
        renderDistance: 520,
        fpsLimit: 60,
    },
    HIGH: {
        shadowsEnabled: true,
        reflectionsEnabled: false,
        antiAliasing: true,
        motionBlur: false,
        renderScale: 1.0,
        renderDistance: 780,
        fpsLimit: 60,
    },
    ULTRA: {
        shadowsEnabled: true,
        reflectionsEnabled: true,
        antiAliasing: true,
        motionBlur: true,
        renderScale: 1.25,
        renderDistance: 1050,
        fpsLimit: 60,
    },
};

export const DEFAULT_SETTINGS_STATE = {
    timeOfDay: 16.65,
    autoTimeCycle: true,
    syncRealTime: false,
    weather: 'clear' as const,
    wetness: 0.05,
    quality: 'MEDIUM' as GraphicsQuality,
    autoQuality: true,
    shadowsEnabled: true,
    reflectionsEnabled: false,
    antiAliasing: true,
    motionBlur: false,
    renderScale: 1,
    renderDistance: 780,
    fpsLimit: 60,
    cameraSensitivity: 1.0,
    masterVolume: 0.65,
    musicVolume: 0.55,
    ambienceVolume: 0.7,
    sfxVolume: 0.85,
    muted: false,
    trackMusicLevel: 'low' as const,
    musicStation: 'skyline-lofi' as MusicStationId,
    reducedCameraMotion: false,
    tutorialDismissed: false,
    onboardingStep: 0,
};

export function createSettingsSlice(): GameSliceCreator<
    Pick<
        GameState,
        | keyof typeof DEFAULT_SETTINGS_STATE
        | 'webglContextLost'
        | 'fps'
        | 'setWebglContextLost'
        | 'setReducedCameraMotion'
        | 'setTutorialDismissed'
        | 'setOnboardingStep'
        | 'setTimeOfDay'
        | 'setAutoTimeCycle'
        | 'setSyncRealTime'
        | 'setWeather'
        | 'setWetness'
        | 'applyQualityPreset'
        | 'updateSettings'
        | 'resetSettings'
        | 'setMusicStation'
        | 'cycleMusicStation'
        | 'setFps'
    >
> {
    return (set) => ({
        ...DEFAULT_SETTINGS_STATE,
        webglContextLost: false,
        fps: 60,
        setWebglContextLost: (webglContextLost) => set({ webglContextLost }),
        setReducedCameraMotion: (reducedCameraMotion) => set({ reducedCameraMotion }),
        setTutorialDismissed: (tutorialDismissed) => set({ tutorialDismissed }),
        setOnboardingStep: (onboardingStep) => set({ onboardingStep: Math.max(0, Math.round(onboardingStep)) }),
        setTimeOfDay: (timeOfDay) => set({ timeOfDay: ((timeOfDay % 24) + 24) % 24, syncRealTime: false }),
        setAutoTimeCycle: (autoTimeCycle) => set({ autoTimeCycle }),
        setSyncRealTime: (syncRealTime) => set({ syncRealTime }),
        setWeather: (weather) => set({ weather }),
        setWetness: (wetness) => set({ wetness }),
        applyQualityPreset: (quality, fromAuto = false) => {
            const validQuality: GraphicsQuality = VALID_QUALITIES.has(quality) ? quality : 'HIGH';
            const preset = QUALITY_PRESETS[validQuality];
            set((state) => ({
                quality: validQuality,
                ...preset,
                autoQuality: fromAuto ? state.autoQuality : false,
            }));
        },
        updateSettings: (partial) => set(partial),
        resetSettings: () =>
            set({
                ...DEFAULT_SETTINGS_STATE,
                rewardToast: 'SETTINGS RESTORED TO DEFAULTS',
            }),
        setMusicStation: (musicStation) => set({ musicStation }),
        cycleMusicStation: () => set((s) => ({ musicStation: getNextStation(s.musicStation) })),
        setFps: (fps) => set({ fps }),
    });
}

export function migratePersistedGameState(persisted: unknown, fromVersion: number): Record<string, unknown> {
    if (!persisted || typeof persisted !== 'object' || Array.isArray(persisted)) {
        return {};
    }
    const next: Record<string, unknown> = { ...(persisted as Record<string, unknown>) };
    if (!VALID_QUALITIES.has(next.quality as GraphicsQuality)) {
        next.quality = 'HIGH';
    }
    next.renderScale = clampFinite(next.renderScale, 0.5, 2.0, DEFAULT_SETTINGS_STATE.renderScale);
    if (fromVersion < 2) {
        if (!Array.isArray(next.favorites)) next.favorites = [];
        if (!Array.isArray(next.recentPlaces)) next.recentPlaces = [];
        if (typeof next.tutorialDismissed !== 'boolean') next.tutorialDismissed = false;
        if (typeof next.reducedCameraMotion !== 'boolean') next.reducedCameraMotion = false;
    }
    delete next.accessible2dMode;
    return next;
}

export function sanitizePersistedSettings(persisted: unknown, current: GameState): GameState {
    if (!persisted || typeof persisted !== 'object' || Array.isArray(persisted)) {
        return current;
    }
    const raw = persisted as Record<string, unknown>;
    const quality: GraphicsQuality = VALID_QUALITIES.has(raw.quality as GraphicsQuality)
        ? (raw.quality as GraphicsQuality)
        : current.quality;
    const musicStation = VALID_MUSIC_STATIONS.has(raw.musicStation as MusicStationId)
        ? (raw.musicStation as MusicStationId)
        : current.musicStation;
    const rawVisited = readStringArray(raw.visitedLandmarks, 24, current.visitedLandmarks);
    const rawTokens = readStringArray(raw.collectedTokens, 24, current.collectedTokens);
    const rawFavorites = readStringArray(raw.favorites, 32, current.favorites);
    const rawRecent = readStringArray(raw.recentPlaces, 16, current.recentPlaces);
    const rawOverrides: Record<string, TrophyLevel> = {};
    if (raw.skillLevelOverrides && typeof raw.skillLevelOverrides === 'object' && !Array.isArray(raw.skillLevelOverrides)) {
        for (const [k, v] of Object.entries(raw.skillLevelOverrides as Record<string, unknown>)) {
            if (k.length <= 48 && (v === 1 || v === 2 || v === 3 || v === 4)) {
                rawOverrides[k] = v;
            }
        }
    }
    return {
        ...current,
        skillLevelOverrides: rawOverrides,
        quality,
        autoQuality: readBoolean(raw.autoQuality, current.autoQuality),
        shadowsEnabled: readBoolean(raw.shadowsEnabled, current.shadowsEnabled),
        reflectionsEnabled: readBoolean(raw.reflectionsEnabled, current.reflectionsEnabled),
        antiAliasing: readBoolean(raw.antiAliasing, current.antiAliasing),
        motionBlur: readBoolean(raw.motionBlur, current.motionBlur),
        renderScale: clampFinite(raw.renderScale, 0.5, 2.0, current.renderScale),
        renderDistance: Math.round(clampFinite(raw.renderDistance, 180, 1200, current.renderDistance)),
        fpsLimit: Math.round(clampFinite(raw.fpsLimit, 30, 144, current.fpsLimit)),
        cameraSensitivity: clampFinite(raw.cameraSensitivity, 0.2, 3.0, current.cameraSensitivity),
        masterVolume: clampFinite(raw.masterVolume, 0, 1, current.masterVolume),
        musicVolume: clampFinite(raw.musicVolume, 0, 1, current.musicVolume),
        ambienceVolume: clampFinite(raw.ambienceVolume, 0, 1, current.ambienceVolume),
        sfxVolume: clampFinite(raw.sfxVolume, 0, 1, current.sfxVolume),
        muted: readBoolean(raw.muted, current.muted),
        trackMusicLevel: isTrackLevel(raw.trackMusicLevel) ? raw.trackMusicLevel : current.trackMusicLevel,
        musicStation,
        visitedLandmarks: rawVisited,
        collectedTokens: rawTokens,
        favorites: rawFavorites,
        recentPlaces: rawRecent,
        tutorialDismissed: readBoolean(raw.tutorialDismissed, current.tutorialDismissed),
        reducedCameraMotion: readBoolean(raw.reducedCameraMotion, current.reducedCameraMotion),
        playerCash: clampFinite(raw.playerCash, 0, 1e9, current.playerCash),
        bankBalance: clampFinite(raw.bankBalance, 0, 1e9, current.bankBalance),
    };
}
