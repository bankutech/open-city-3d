import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SKY_PRESETS } from './CompactAtmosphere';
import { useCompactRegionStore } from './useCompactRegionStore';

const WATER_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uSkyTint;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uOpacity;
  varying vec3 vWorldPos;

  void main() {
    vec2 p = vWorldPos.xz;
    float w1 = sin(p.x * 0.045 + uTime * 0.75 + p.y * 0.018);
    float w2 = cos(p.y * 0.052 - uTime * 0.62 + p.x * 0.022);
    float w3 = sin((p.x + p.y) * 0.09 + uTime * 1.15);
    vec3 N = normalize(vec3((w1 + w3 * 0.4) * 0.045, 1.0, (w2 - w3 * 0.4) * 0.045));

    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
    vec3 baseCol = mix(uDeep, uShallow, 0.25 + 0.2 * (w1 * 0.5 + 0.5));
    vec3 col = mix(baseCol, uSkyTint, clamp(fresnel * 0.85, 0.08, 0.82));

    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 96.0);
    col += uSunColor * spec * 0.9;

    gl_FragColor = vec4(col, uOpacity);
  }
`;

function useWaterMaterial(deepHex: string, shallowHex: string, opacity: number) {
  const timeOfDay = useCompactRegionStore((s) => s.timeOfDay);
  const reducedMotion = useCompactRegionStore((s) => s.reducedMotion);
  const lowGraphics = useCompactRegionStore((s) => s.lowGraphics);
  const preset = SKY_PRESETS[timeOfDay];

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: WATER_VERT,
        fragmentShader: WATER_FRAG,
        transparent: opacity < 1,
        depthWrite: opacity >= 1,
        uniforms: {
          uTime: { value: 0 },
          uDeep: { value: new THREE.Color(deepHex) },
          uShallow: { value: new THREE.Color(shallowHex) },
          uSkyTint: { value: new THREE.Color(preset.horizon) },
          uSunColor: { value: new THREE.Color(preset.sun) },
          uSunDir: { value: new THREE.Vector3(...preset.sunDir).normalize() },
          uOpacity: { value: opacity },
        },
      }),
    [deepHex, shallowHex, opacity],
  );

  useEffect(() => {
    mat.uniforms.uSkyTint.value.set(preset.horizon);
    mat.uniforms.uSunColor.value.set(preset.sun);
    mat.uniforms.uSunDir.value.set(...preset.sunDir).normalize();
  }, [preset, mat]);

  useFrame((_, delta) => {
    if (reducedMotion || lowGraphics) return;
    mat.uniforms.uTime.value += Math.min(delta, 0.08);
  });

  useEffect(() => () => mat.dispose(), [mat]);
  return mat;
}

export function CompactOcean() {
  const mat = useWaterMaterial('#123d57', '#236e8f', 1.0);
  return (
    <mesh position={[0, -0.35, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat} name="coastal-ocean-fresnel">
      <planeGeometry args={[9000, 7000]} />
    </mesh>
  );
}

export function CompactRiver({ geometry }: { geometry: THREE.BufferGeometry }) {
  const mat = useWaterMaterial('#1b5875', '#328eb3', 0.96);
  return <mesh geometry={geometry} material={mat} name="region-river-fresnel" />;
}
