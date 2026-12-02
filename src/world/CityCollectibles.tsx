import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/AudioEngine';
import { useGameStore } from '../store/useGameStore';
import { liveActiveVehicle, liveBoatPose, liveHelicopterPose, livePlayer } from '../vehicles/liveMotion';
export interface CityTokenSpec {
    id: string;
    label: string;
    district: string;
    position: [
        number,
        number,
        number
    ];
}
export const CITY_TOKENS: readonly CityTokenSpec[] = [
    { id: 'tok-downtown', label: 'PLAZA CORE TOKEN', district: 'Downtown', position: [0, 1.4, 49] },
    { id: 'tok-park', label: 'CENTRAL PARK TOKEN', district: 'Midtown Park', position: [-120, 1.4, 144] },
    { id: 'tok-ai-lab', label: 'NEURAL LAB TOKEN', district: 'Tech Corridor', position: [318, 1.4, 0] },
    { id: 'tok-cinema', label: 'NEON MILE TOKEN', district: 'Neon Mile', position: [0, 1.4, 200] },
    { id: 'tok-university', label: 'CAMPUS QUAD TOKEN', district: 'Open University', position: [360, 1.4, 318] },
    { id: 'tok-marina', label: 'PIER HORIZON TOKEN', district: 'Bayview Marina', position: [180, 1.7, 648] },
    { id: 'tok-harbor', label: 'HARBOR DOCK TOKEN', district: 'Harbor Sector', position: [120, 1.4, -318] },
    { id: 'tok-suburbs', label: 'SUBURBAN ARCH TOKEN', district: 'West Suburbs', position: [-420, 1.4, -240] },
] as const;
export function CityCollectibles() {
    const collectedTokens = useGameStore((s) => s.collectedTokens);
    const introPlaying = useGameStore((s) => s.introPlaying);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const meshRefs = useRef<(THREE.Group | null)[]>([]);
    const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
    const reducedMotion = useMemo(() => typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
    useFrame((state) => {
        const store = useGameStore.getState();
        if (store.introPlaying || store.activeInteriorId)
            return;
        const px = store.helicopterActive
            ? liveHelicopterPose.x
            : store.boatingActive
                ? liveBoatPose.x
                : store.activeVehicleId && liveActiveVehicle.activeId === store.activeVehicleId
                    ? liveActiveVehicle.position.x
                    : livePlayer.position.x;
        const pz = store.helicopterActive
            ? liveHelicopterPose.z
            : store.boatingActive
                ? liveBoatPose.z
                : store.activeVehicleId && liveActiveVehicle.activeId === store.activeVehicleId
                    ? liveActiveVehicle.position.z
                    : livePlayer.position.z;
        const t = state.clock.elapsedTime;
        const pickupDist = store.helicopterActive || store.activeVehicleId || store.boatingActive ? 4.4 : 2.9;
        for (let i = 0; i < CITY_TOKENS.length; i++) {
            const token = CITY_TOKENS[i];
            if (store.collectedTokens.includes(token.id))
                continue;
            const d = Math.hypot(px - token.position[0], pz - token.position[2]);
            const altOk = !store.helicopterActive || Math.abs(liveHelicopterPose.y - token.position[1]) < 4.5;
            if (altOk && d < pickupDist) {
                audioEngine.playTokenCollect();
                store.collectToken(token.id, token.label);
                continue;
            }
            const grp = meshRefs.current[i];
            if (grp && !reducedMotion) {
                grp.rotation.y = t * 1.85 + i * 0.6;
                grp.position.y = token.position[1] + Math.sin(t * 2.6 + i) * 0.22;
            }
            const r = ringRefs.current[i];
            if (r && !reducedMotion) {
                r.rotation.z = -t * 1.4;
            }
        }
    });
    if (introPlaying || activeInteriorId)
        return null;
    return (<group>
      {CITY_TOKENS.map((tok, i) => {
            if (collectedTokens.includes(tok.id))
                return null;
            return (<group key={tok.id}>
            <group ref={(el) => {
                    meshRefs.current[i] = el;
                }} position={tok.position}>
              <mesh>
                <octahedronGeometry args={[0.62, 0]}/>
                <meshStandardMaterial color="#ffc23a" emissive="#ffc23a" emissiveIntensity={1.25} metalness={0.55} roughness={0.2}/>
              </mesh>
              <mesh scale={[1.28, 1.28, 1.28]}>
                <octahedronGeometry args={[0.62, 0]}/>
                <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.65}/>
              </mesh>
              <mesh ref={(el) => {
                    ringRefs.current[i] = el;
                }} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.92, 0.04, 8, 28]}/>
                <meshBasicMaterial color="#22d3ee" transparent opacity={0.8}/>
              </mesh>
            </group>
            <mesh position={[tok.position[0], tok.position[1] - 1.12, tok.position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.85, 1.15, 24]}/>
              <meshBasicMaterial color="#ffc23a" transparent opacity={0.55} side={THREE.DoubleSide}/>
            </mesh>
          </group>);
        })}
    </group>);
}
