import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useCompactRegionStore, type TimeOfDay } from './useCompactRegionStore';

interface SkyPreset {
  top: string;
  mid: string;
  horizon: string;
  sun: string;
  sunDir: [number, number, number];
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambient: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  dirColor: string;
  dirIntensity: number;
}

export const SKY_PRESETS: Record<TimeOfDay, SkyPreset> = {
  golden: {
    top: '#244b7a',
    mid: '#6c8fb0',
    horizon: '#f1c28a',
    sun: '#ffe4a8',
    sunDir: [-0.62, 0.24, -0.74],
    fogColor: '#e2c09d',
    fogNear: 420,
    fogFar: 3200,
    ambient: 0.62,
    hemiSky: '#ffd9a8',
    hemiGround: '#4e5245',
    hemiIntensity: 0.68,
    dirColor: '#ffd194',
    dirIntensity: 1.55,
  },
  daylight: {
    top: '#2c6fb0',
    mid: '#79add4',
    horizon: '#cfe2f0',
    sun: '#fff9e6',
    sunDir: [0.45, 0.72, 0.52],
    fogColor: '#b7d1e4',
    fogNear: 480,
    fogFar: 3400,
    ambient: 0.74,
    hemiSky: '#dbeafe',
    hemiGround: '#4d5d46',
    hemiIntensity: 0.72,
    dirColor: '#fff7e6',
    dirIntensity: 1.45,
  },
  dusk: {
    top: '#0f172a',
    mid: '#2b335c',
    horizon: '#c96f5d',
    sun: '#ff9d6e',
    sunDir: [-0.75, 0.1, -0.65],
    fogColor: '#3a3c58',
    fogNear: 320,
    fogFar: 2600,
    ambient: 0.42,
    hemiSky: '#6366f1',
    hemiGround: '#1e293b',
    hemiIntensity: 0.48,
    dirColor: '#fca578',
    dirIntensity: 0.9,
  },
};

const VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSun;
  uniform vec3 uSunDir;
  varying vec3 vWorldDir;
  void main() {
    vec3 d = normalize(vWorldDir);
    float h = clamp(d.y, 0.0, 1.0);
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
    col = mix(col, uTop, smoothstep(0.24, 0.85, h));
    float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
    col += uSun * (pow(sunDot, 16.0) * 0.28 + pow(sunDot, 220.0) * 0.9);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function CompactAtmosphere() {
  const playerLevel = useCompactRegionStore((s) => s.playerLevel);
  const journey = useCompactRegionStore((s) => s.journey);
  const timeOfDay = useCompactRegionStore((s) => s.timeOfDay);
  const inUnderground = playerLevel === 'T1' || journey?.serviceId === 'T1';
  const preset = SKY_PRESETS[timeOfDay];

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color(SKY_PRESETS.golden.top) },
          uMid: { value: new THREE.Color(SKY_PRESETS.golden.mid) },
          uHorizon: { value: new THREE.Color(SKY_PRESETS.golden.horizon) },
          uSun: { value: new THREE.Color(SKY_PRESETS.golden.sun) },
          uSunDir: { value: new THREE.Vector3(...SKY_PRESETS.golden.sunDir).normalize() },
        },
      }),
    [],
  );

  useEffect(() => {
    skyMat.uniforms.uTop.value.set(preset.top);
    skyMat.uniforms.uMid.value.set(preset.mid);
    skyMat.uniforms.uHorizon.value.set(preset.horizon);
    skyMat.uniforms.uSun.value.set(preset.sun);
    skyMat.uniforms.uSunDir.value.set(...preset.sunDir).normalize();
  }, [preset, skyMat]);

  useEffect(() => () => skyMat.dispose(), [skyMat]);

  const sunPos: [number, number, number] = [
    preset.sunDir[0] * 1200,
    Math.max(120, preset.sunDir[1] * 1200),
    preset.sunDir[2] * 1200,
  ];

  return (
    <>
      <color attach="background" args={[inUnderground ? '#0f172a' : preset.fogColor]} />
      <fog
        attach="fog"
        args={[
          inUnderground ? '#0f172a' : preset.fogColor,
          inUnderground ? 28 : preset.fogNear,
          inUnderground ? 220 : preset.fogFar,
        ]}
      />
      <ambientLight
        intensity={inUnderground ? 0.58 : preset.ambient}
        color={inUnderground ? '#cbd5e1' : '#f8fafc'}
      />
      <hemisphereLight
        args={[
          inUnderground ? '#475569' : preset.hemiSky,
          inUnderground ? '#1e293b' : preset.hemiGround,
          inUnderground ? 0.5 : preset.hemiIntensity,
        ]}
      />
      {!inUnderground && (
        <>
          <directionalLight position={sunPos} intensity={preset.dirIntensity} color={preset.dirColor} />
          <mesh material={skyMat} renderOrder={-10} name="compact-sky-dome">
            <sphereGeometry args={[4100, 32, 20]} />
          </mesh>
        </>
      )}
    </>
  );
}
