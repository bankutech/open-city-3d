import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
    Bloom,
    BrightnessContrast,
    EffectComposer,
    HueSaturation,
    ToneMapping,
    Vignette,
} from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useGameStore, type WeatherType } from '../store/useGameStore';
import { detectSoftwareGl } from '../utils/glCaps';
import { liveAtmosphere } from './AtmosphereSystem';

export interface ColorGradingParams {
    brightness: number;
    contrast: number;
    saturation: number;
    hue: number;
}

export function getColorGradingParams(
    nightFactor: number,
    warmthFactor: number,
    weather: WeatherType,
): ColorGradingParams {
    const isStormy = weather === 'storm' || weather === 'heavy-rain' || weather === 'rain' || weather === 'fog';
    const brightness = nightFactor > 0.65 ? 0.03 : isStormy ? -0.02 : 0.01;
    const contrast = nightFactor > 0.65 ? 0.14 : warmthFactor > 0.45 ? 0.1 : isStormy ? 0.06 : 0.08;
    const saturation = isStormy ? -0.14 : nightFactor > 0.65 ? 0.06 : warmthFactor > 0.45 ? 0.1 : 0.04;
    const hue = warmthFactor > 0.45 ? 0.015 : nightFactor > 0.65 ? -0.02 : 0;
    return { brightness, contrast, saturation, hue };
}

export function PostEffects() {
    const introPlaying = useGameStore((s) => s.introPlaying);
    const reflectionsEnabled = useGameStore((s) => s.reflectionsEnabled);
    const motionBlur = useGameStore((s) => s.motionBlur);
    const quality = useGameStore((s) => s.quality);
    const weather = useGameStore((s) => s.weather);
    const timeOfDay = useGameStore((s) => s.timeOfDay);
    const autoQuality = useGameStore((s) => s.autoQuality);
    const isPaused = useGameStore((s) => s.isPaused);
    const isMapOpen = useGameStore((s) => s.isMapOpen);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const cinemaScreenMode = useGameStore((s) => s.cinemaScreenMode);
    const cinemaCurtainsOpen = useGameStore((s) => s.cinemaCurtainsOpen);
    const reducedCameraMotion = useGameStore((s) => s.reducedCameraMotion);
    const setFps = useGameStore((s) => s.setFps);
    const applyQualityPreset = useGameStore((s) => s.applyQualityPreset);
    const isSoftGl = detectSoftwareGl();
    const framesRef = useRef(0);
    const lastCheckRef = useRef(performance.now());
    const lowFpsStreakRef = useRef(0);
    const highFpsStreakRef = useRef(0);

    useFrame(() => {
        framesRef.current += 1;
        const now = performance.now();
        if (now - lastCheckRef.current >= 1000) {
            const measuredFps = framesRef.current;
            setFps(measuredFps);
            framesRef.current = 0;
            lastCheckRef.current = now;
            if (autoQuality && !isSoftGl && !introPlaying && !isPaused && !isMapOpen) {
                const order = ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'] as const;
                const idx = order.indexOf(quality);
                if (measuredFps < 24) {
                    lowFpsStreakRef.current += 1;
                    highFpsStreakRef.current = 0;
                    if (lowFpsStreakRef.current >= 3 && idx > 0) {
                        lowFpsStreakRef.current = 0;
                        applyQualityPreset(order[idx - 1], true);
                    }
                }
                else if (measuredFps >= 52) {
                    highFpsStreakRef.current += 1;
                    lowFpsStreakRef.current = 0;
                    if (highFpsStreakRef.current >= 8 && idx < order.length - 1) {
                        highFpsStreakRef.current = 0;
                        applyQualityPreset(order[idx + 1], true);
                    }
                }
                else {
                    lowFpsStreakRef.current = 0;
                    highFpsStreakRef.current = 0;
                }
            }
            else {
                lowFpsStreakRef.current = 0;
                highFpsStreakRef.current = 0;
            }
        }
    });

    const cinemaVideoCutoutActive = activeInteriorId === 'grand-cinema' && cinemaScreenMode === 'feature' && cinemaCurtainsOpen;
    if (isSoftGl || introPlaying || !reflectionsEnabled || reducedCameraMotion || (quality !== 'HIGH' && quality !== 'ULTRA') || cinemaVideoCutoutActive)
        return null;

    const h = ((timeOfDay % 24) + 24) % 24;
    const warmth = h >= 5 && h <= 8.5 ? 1 - Math.abs(h - 6.6) / 2.0 : h >= 16.2 && h <= 19.3 ? 1 - Math.abs(h - 17.8) / 1.8 : 0.08;
    const grading = getColorGradingParams(liveAtmosphere.nightFactor, Math.max(0, warmth), weather);
    const bloomIntensity = quality === 'ULTRA' ? 0.38 : 0.24;

    return (
        <EffectComposer multisampling={0}>
            <Bloom mipmapBlur levels={3} luminanceThreshold={0.9} luminanceSmoothing={0.22} intensity={bloomIntensity} />
            <BrightnessContrast brightness={grading.brightness} contrast={grading.contrast} />
            <HueSaturation hue={grading.hue} saturation={grading.saturation} />
            <Vignette eskil={false} offset={0.26} darkness={motionBlur && !reducedCameraMotion ? 0.42 : 0.26} />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
    );
}
