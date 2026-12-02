import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useGameStore } from '../store/useGameStore';
import { detectSoftwareGl } from '../utils/glCaps';
export function PostEffects() {
    const introPlaying = useGameStore((s) => s.introPlaying);
    const reflectionsEnabled = useGameStore((s) => s.reflectionsEnabled);
    const motionBlur = useGameStore((s) => s.motionBlur);
    const quality = useGameStore((s) => s.quality);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const cinemaScreenMode = useGameStore((s) => s.cinemaScreenMode);
    const cinemaCurtainsOpen = useGameStore((s) => s.cinemaCurtainsOpen);
    const reducedCameraMotion = useGameStore((s) => s.reducedCameraMotion);
    const setFps = useGameStore((s) => s.setFps);
    const isSoftGl = detectSoftwareGl();
    const framesRef = useRef(0);
    const lastCheckRef = useRef(performance.now());
    useFrame(() => {
        framesRef.current += 1;
        const now = performance.now();
        if (now - lastCheckRef.current >= 1000) {
            setFps(framesRef.current);
            framesRef.current = 0;
            lastCheckRef.current = now;
        }
    });
    const cinemaVideoCutoutActive = activeInteriorId === 'grand-cinema' && cinemaScreenMode === 'feature' && cinemaCurtainsOpen;
    if (isSoftGl || introPlaying || !reflectionsEnabled || reducedCameraMotion || quality !== 'ULTRA' || cinemaVideoCutoutActive)
        return null;
    return (<EffectComposer multisampling={0}>
      <Bloom mipmapBlur levels={3} luminanceThreshold={0.88} luminanceSmoothing={0.22} intensity={0.38}/>
      <Vignette eskil={false} offset={0.26} darkness={motionBlur && !reducedCameraMotion ? 0.44 : 0.28}/>
    </EffectComposer>);
}
