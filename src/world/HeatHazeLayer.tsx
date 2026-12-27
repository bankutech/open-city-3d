import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { detectSoftwareGl } from '../utils/glCaps';
import { liveAtmosphere } from './AtmosphereSystem';

/**
 * Subtle daytime asphalt heat-haze shimmer anchored low over sun-baked roads.
 * Only activates on clear, dry, sunny days on HIGH/ULTRA hardware GPUs.
 */
export function HeatHazeLayer() {
    const quality = useGameStore((s) => s.quality);
    const isSoftGl = detectSoftwareGl();
    const meshRef = useRef<THREE.Mesh>(null);

    const material = useMemo(() => {
        return new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            uniforms: {
                uTime: { value: 0 },
                uStrength: { value: 0 },
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform float uTime;
                uniform float uStrength;
                varying vec2 vUv;
                void main() {
                    float edgeX = smoothstep(0.0, 0.2, vUv.x) * (1.0 - smoothstep(0.8, 1.0, vUv.x));
                    float edgeY = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.y));
                    float wave = sin(vUv.x * 24.0 + uTime * 3.8 + sin(vUv.y * 12.0 - uTime * 2.4)) * 0.5 + 0.5;
                    float shimmer = wave * edgeX * edgeY * uStrength;
                    gl_FragColor = vec4(1.0, 0.96, 0.88, shimmer);
                }
            `,
        });
    }, []);

    useEffect(() => () => material.dispose(), [material]);

    useFrame((state) => {
        if (!meshRef.current) return;
        const st = useGameStore.getState();
        const active =
            !st.activeInteriorId &&
            !st.introPlaying &&
            !isSoftGl &&
            (st.quality === 'HIGH' || st.quality === 'ULTRA') &&
            st.weather === 'clear' &&
            st.wetness < 0.25 &&
            liveAtmosphere.nightFactor < 0.22;

        meshRef.current.visible = active;
        if (!active) return;

        material.uniforms.uTime.value = state.clock.elapsedTime;
        material.uniforms.uStrength.value = (1 - liveAtmosphere.nightFactor * 4) * 0.032;
        meshRef.current.position.set(st.playerPos[0], 0.9, st.playerPos[2] - 18);
        meshRef.current.rotation.set(0, state.camera.rotation.y, 0);
    });

    if (isSoftGl || (quality !== 'HIGH' && quality !== 'ULTRA')) return null;

    return (
        <mesh ref={meshRef} name="freecity.heat-haze" visible={false} material={material} renderOrder={3}>
            <planeGeometry args={[36, 2.2]} />
        </mesh>
    );
}
