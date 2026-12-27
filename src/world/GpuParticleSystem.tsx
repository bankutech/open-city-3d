import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import type { GraphicsQuality } from '../store/slices/types';
import { detectSoftwareGl } from '../utils/glCaps';
import { liveAtmosphere } from './AtmosphereSystem';

export function getGpuParticleCount(quality: GraphicsQuality, isSoftGl = false): number {
    if (isSoftGl || quality === 'LOW') return 80;
    switch (quality) {
        case 'MEDIUM':
            return 200;
        case 'ULTRA':
            return 650;
        case 'HIGH':
        default:
            return 400;
    }
}

const MAX_GPU_PARTICLES = 650;

/**
 * Pure GPU-driven vertex-shader ambient particle system.
 * Zero per-frame JavaScript loops over particle arrays: all drift, swirl,
 * wrapping, twinkling, and lifetime fading happen directly in GLSL.
 * Adapts automatically between sunlit dust motes (day), warm fireflies (night),
 * and cool drifting mist droplets (rain/fog/storm).
 */
export function GpuParticleSystem() {
    const quality = useGameStore((s) => s.quality);
    const isSoftGl = detectSoftwareGl();
    const pointsRef = useRef<THREE.Points>(null);

    const { geometry, material } = useMemo(() => {
        const positions = new Float32Array(MAX_GPU_PARTICLES * 3);
        const seeds = new Float32Array(MAX_GPU_PARTICLES * 3);
        for (let i = 0; i < MAX_GPU_PARTICLES; i++) {
            const s1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
            const s2 = Math.sin(i * 39.3468 + 11.135) * 24634.6345;
            const s3 = Math.sin(i * 73.156 + 52.235) * 19283.4821;
            const rx = s1 - Math.floor(s1);
            const ry = s2 - Math.floor(s2);
            const rz = s3 - Math.floor(s3);
            positions[i * 3] = (rx - 0.5) * 76;
            positions[i * 3 + 1] = ry * 18 + 0.6;
            positions[i * 3 + 2] = (rz - 0.5) * 76;
            seeds[i * 3] = rx;
            seeds[i * 3 + 1] = ry;
            seeds[i * 3 + 2] = rz;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
        geo.setDrawRange(0, MAX_GPU_PARTICLES);

        const mat = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
                uTime: { value: 0 },
                uOrigin: { value: new THREE.Vector3() },
                uColor: { value: new THREE.Color('#ffe8b8') },
                uOpacity: { value: 0.35 },
                uSize: { value: 26.0 },
                uWind: { value: 1.0 },
            },
            vertexShader: `
                attribute vec3 aSeed;
                uniform float uTime;
                uniform vec3 uOrigin;
                uniform float uSize;
                uniform float uWind;
                varying float vAlpha;

                void main() {
                    float t = uTime * (0.28 + aSeed.y * 0.42);
                    vec3 offset = position;
                    offset.x = mod(offset.x + t * 2.2 * uWind + sin(t + aSeed.z * 6.283) * 2.4 + 38.0, 76.0) - 38.0;
                    offset.y = mod(offset.y + sin(t * 1.15 + aSeed.x * 6.283) * 1.6 + t * 0.25, 18.0) + 0.5;
                    offset.z = mod(offset.z + cos(t * 0.9 + aSeed.y * 6.283) * 2.0 + 38.0, 76.0) - 38.0;

                    vec3 worldPos = uOrigin + offset;
                    vec4 mvPosition = modelViewMatrix * vec4(worldPos, 1.0);
                    float dist = max(1.0, -mvPosition.z);
                    gl_PointSize = clamp(uSize * (0.65 + aSeed.z * 0.7) / dist * 12.0, 1.5, 14.0);

                    float twinkle = 0.45 + 0.55 * sin(uTime * (1.8 + aSeed.x * 2.4) + aSeed.y * 31.4);
                    float edgeFade = 1.0 - smoothstep(26.0, 38.0, length(offset.xz));
                    vAlpha = twinkle * edgeFade;
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                uniform vec3 uColor;
                uniform float uOpacity;
                varying float vAlpha;

                void main() {
                    vec2 uv = gl_PointCoord - 0.5;
                    float d = length(uv);
                    if (d > 0.5) discard;
                    float soft = smoothstep(0.5, 0.05, d);
                    gl_FragColor = vec4(uColor, soft * vAlpha * uOpacity);
                }
            `,
        });

        return { geometry: geo, material: mat };
    }, []);

    useEffect(() => {
        geometry.setDrawRange(0, getGpuParticleCount(quality, isSoftGl));
    }, [geometry, quality, isSoftGl]);

    useEffect(() => {
        return () => {
            geometry.dispose();
            material.dispose();
        };
    }, [geometry, material]);

    useFrame((state) => {
        if (!pointsRef.current) return;
        const st = useGameStore.getState();
        if (st.activeInteriorId || st.introPlaying) {
            pointsRef.current.visible = false;
            return;
        }
        pointsRef.current.visible = true;
        material.uniforms.uTime.value = state.clock.elapsedTime;
        material.uniforms.uOrigin.value.set(st.playerPos[0], st.playerPos[1], st.playerPos[2]);

        const isWet = st.weather === 'rain' || st.weather === 'heavy-rain' || st.weather === 'storm' || st.weather === 'fog';
        const isNight = liveAtmosphere.nightFactor > 0.55;
        if (isWet) {
            material.uniforms.uColor.value.set('#cfe4ff');
            material.uniforms.uOpacity.value = 0.28;
            material.uniforms.uWind.value = st.weather === 'storm' ? 3.2 : 1.8;
            material.uniforms.uSize.value = 22.0;
        }
        else if (isNight) {
            // Warm subtle fireflies/bokeh motes at night.
            material.uniforms.uColor.value.set('#ffd97d');
            material.uniforms.uOpacity.value = 0.48;
            material.uniforms.uWind.value = 0.45;
            material.uniforms.uSize.value = 28.0;
        }
        else {
            material.uniforms.uColor.value.set('#fff1cc');
            material.uniforms.uOpacity.value = 0.2;
            material.uniforms.uWind.value = 0.7;
            material.uniforms.uSize.value = 18.0;
        }
    });

    return <points ref={pointsRef} name="freecity.gpu-particles" geometry={geometry} material={material} frustumCulled={false} renderOrder={4} />;
}
