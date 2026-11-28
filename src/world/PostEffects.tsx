import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useGameStore } from '../store/useGameStore';

export function PostEffects() {
  const introPlaying = useGameStore((s) => s.introPlaying);
  const reflectionsEnabled = useGameStore((s) => s.reflectionsEnabled);
  const antiAliasing = useGameStore((s) => s.antiAliasing);
  const motionBlur = useGameStore((s) => s.motionBlur);
  const quality = useGameStore((s) => s.quality);
  const activeInteriorId = useGameStore((s) => s.activeInteriorId);
  const cinemaScreenMode = useGameStore((s) => s.cinemaScreenMode);
  const cinemaCurtainsOpen = useGameStore((s) => s.cinemaCurtainsOpen);
  const setFps = useGameStore((s) => s.setFps);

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

  // Skip full-screen post-processing during intro flyover or while Grand Cinema renders its live alpha-cutout video screen
  const cinemaVideoCutoutActive =
    activeInteriorId === 'grand-cinema' && cinemaScreenMode === 'feature' && cinemaCurtainsOpen;
  if (introPlaying || !reflectionsEnabled || quality === 'LOW' || cinemaVideoCutoutActive) return null;

  return (
    <EffectComposer multisampling={antiAliasing ? 2 : 0}>
      <Bloom
        mipmapBlur
        levels={4}
        luminanceThreshold={0.86}
        luminanceSmoothing={0.22}
        intensity={0.5}
      />
      <Vignette eskil={false} offset={0.24} darkness={motionBlur ? 0.46 : 0.3} />
    </EffectComposer>
  );
}
