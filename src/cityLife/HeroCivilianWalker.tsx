import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { CharacterGltfRig } from '../assets/CharacterGltfRig';
import { getDropInAsset } from '../assets/dropInManifest';
import { ContactBlobShadow } from '../world/ContactBlobShadow';
import { useGameStore } from '../store/useGameStore';

interface HeroWalkerSpec {
    id: string;
    speed: number;
    waypoints: readonly [number, number][];
    startPos: [number, number];
    fallbackColor: string;
}

const HERO_WALKERS: readonly HeroWalkerSpec[] = [
    {
        id: 'char-npc-civilian-a',
        speed: 1.65,
        waypoints: [[-12, 46.2], [12, 46.2], [12, 39.5], [-12, 39.5]],
        startPos: [-8, 46.2],
        fallbackColor: '#64748b',
    },
    {
        id: 'char-npc-dog-walker',
        speed: 1.45,
        waypoints: [[-8, 69.9], [26, 69.9], [26, 73.2], [-8, 73.2]],
        startPos: [2, 69.9],
        fallbackColor: '#0284c7',
    },
    {
        id: 'char-npc-road-worker',
        speed: 1.25,
        waypoints: [[35, 50.3], [43, 50.3], [43, 45.2], [35, 45.2]],
        startPos: [36, 50.3],
        fallbackColor: '#ea580c',
    },
    {
        id: 'char-npc-cyclist',
        speed: 2.15,
        waypoints: [[-39, 69.9], [-14, 69.9], [-14, 73.2], [-39, 73.2]],
        startPos: [-28, 69.9],
        fallbackColor: '#059669',
    },
];

function SingleHeroWalker({ spec }: { spec: HeroWalkerSpec }) {
    const entry = useMemo(() => getDropInAsset(spec.id), [spec.id]);
    const posRef = useRef(new THREE.Vector3(spec.startPos[0], SIDEWALK_HEIGHT, spec.startPos[1]));
    const yawRef = useRef(Math.PI / 2);
    const speedRef = useRef(spec.speed);
    const wpIndexRef = useRef(1);
    const pauseRef = useRef(0);

    useFrame((_, delta) => {
        const dt = Math.min(0.05, Math.max(0.001, delta));
        if (useGameStore.getState().isPaused) return;
        if (pauseRef.current > 0) {
            pauseRef.current = Math.max(0, pauseRef.current - dt);
            speedRef.current = 0;
            return;
        }
        const [tx, tz] = spec.waypoints[wpIndexRef.current];
        const dx = tx - posRef.current.x;
        const dz = tz - posRef.current.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
            wpIndexRef.current = (wpIndexRef.current + 1) % spec.waypoints.length;
            pauseRef.current = 2.0;
            speedRef.current = 0;
            return;
        }
        const step = Math.min(dist, spec.speed * dt);
        posRef.current.x += (dx / dist) * step;
        posRef.current.z += (dz / dist) * step;
        yawRef.current = Math.atan2(dx, dz);
        speedRef.current = spec.speed;
    });

    if (!entry) return null;

    return (
        <CharacterGltfRig
            entry={entry}
            speedRef={speedRef}
            yawRef={yawRef}
            posRef={posRef}
            visible
            fallback={
                <group position={[posRef.current.x, SIDEWALK_HEIGHT, posRef.current.z]}>
                    <ContactBlobShadow width={0.75} depth={0.75} opacity={0.45} yOffset={0.03} />
                    <mesh position={[0, 0.9, 0]} castShadow>
                        <capsuleGeometry args={[0.18, 0.85, 4, 10]} />
                        <meshStandardMaterial color={spec.fallbackColor} roughness={0.78} />
                    </mesh>
                </group>
            }
        />
    );
}

/**
 * Mounts 4 distinct rigged CC0 1.0 pedestrians walking natural sidewalk loops
 * around Plaza Grand Blvd (Casual Walker, Dog Walker, Road Worker, Cyclist).
 */
export function HeroCivilianWalker() {
    const quality = useGameStore((s) => s.quality);
    const list = quality === 'LOW' ? HERO_WALKERS.slice(0, 1) : quality === 'MEDIUM' ? HERO_WALKERS.slice(0, 2) : HERO_WALKERS;
    return (
        <group name="freecity.hero-civilian-walkers">
            {list.map((spec) => (
                <SingleHeroWalker key={spec.id} spec={spec} />
            ))}
        </group>
    );
}
