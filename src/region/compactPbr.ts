import { useEffect, useState } from 'react';
import * as THREE from 'three';

export interface PbrMapSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

const cache = new Map<string, PbrMapSet>();

function getOrLoadMaps(
  prefix: 'clean_asphalt' | 'grass_ground' | 'brushed_concrete' | 'pavement_03',
  repeatX: number,
  repeatY: number,
): PbrMapSet {
  const key = `${prefix}:${repeatX}x${repeatY}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const loader = new THREE.TextureLoader();
  const base = `/textures/compact/${prefix}`;
  const setup = (tex: THREE.Texture, isColor: boolean) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const set: PbrMapSet = {
    map: setup(loader.load(`${base}_diffuse.jpg`), true),
    normalMap: setup(loader.load(`${base}_nor_gl.jpg`), false),
    roughnessMap: setup(loader.load(`${base}_rough.jpg`), false),
  };
  cache.set(key, set);
  return set;
}

export function useCompactPbrMaps(
  prefix: 'clean_asphalt' | 'grass_ground' | 'brushed_concrete' | 'pavement_03',
  repeatX: number,
  repeatY: number,
  enabled = true,
): PbrMapSet | null {
  const [maps, setMaps] = useState<PbrMapSet | null>(() =>
    enabled && typeof window !== 'undefined' ? getOrLoadMaps(prefix, repeatX, repeatY) : null,
  );

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setMaps(null);
      return;
    }
    setMaps(getOrLoadMaps(prefix, repeatX, repeatY));
  }, [prefix, repeatX, repeatY, enabled]);

  return maps;
}
