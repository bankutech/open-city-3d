import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CityPlace } from '../config/cityPlaces';
import { SignBoard } from '../world/SignBoard';
import { RoomShell, Blocker, type Opening, type WallSpec } from './architecture';
import { CeilingPanel, Pendant, Plant, TerminalKiosk, ReceptionDesk } from './furniture';
import { screenTexture } from './surfaces';

const H = 14;
const DOOR: Opening = { from: H - 2.4, to: H + 2.4, bottom: 0, top: 3.7, kind: 'door' };
const SOUTH: WallSpec = {
    openings: [
        DOOR,
        { from: 2.0, to: H - 2.4 - 0.6, bottom: 0.7, top: 4.5, kind: 'window' },
        { from: H + 2.4 + 0.6, to: H * 2 - 2.0, bottom: 0.7, top: 4.5, kind: 'window' },
    ],
};

const STEEL = '#8a93a0';
const BRASS = '#c9a227';
const TACTILE = '#facc15';

function CeilingGrid({ color = '#dbeafe', intensity = 1.5, height = 6.4 }: { color?: string; intensity?: number; height?: number }) {
    return (<>
        {[-9, -3, 3, 9].flatMap((x) => [-9, -3, 3, 9].map((z) => <CeilingPanel key={`${x}-${z}`} x={x} z={z} y={height} w={2.0} d={0.7} color={color} intensity={intensity} />))}
    </>);
}

function DirectionSign({ text, position, rotation = [0, 0, 0], color = '#22d3ee' }: { text: string; position: [number, number, number]; rotation?: [number, number, number]; color?: string }) {
    return (
        <group position={position} rotation={rotation}>
            <mesh castShadow>
                <boxGeometry args={[text.length * 0.34 + 1.4, 0.7, 0.12]} />
                <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.07]}>
                <planeGeometry args={[text.length * 0.34 + 1.2, 0.55]} />
                <meshBasicMaterial color={color} />
            </mesh>
            <mesh position={[0, 0, 0.075]}>
                <planeGeometry args={[text.length * 0.34 + 1.0, 0.4]} />
                <meshBasicMaterial color="#0f172a" />
            </mesh>
        </group>
    );
}

function TrackSegment({ x, z, length, axis = 'z' }: { x: number; z: number; length: number; axis?: 'x' | 'z' }) {
    const rot: [number, number, number] = axis === 'x' ? [0, Math.PI / 2, 0] : [0, 0, 0];
    return (
        <group position={[x, 0, z]} rotation={rot}>
            {Array.from({ length: Math.floor(length / 0.9) }).map((_, i) => (
                <mesh key={`s${i}`} position={[0, 0.06, -length / 2 + i * 0.9 + 0.45]} castShadow receiveShadow>
                    <boxGeometry args={[2.6, 0.12, 0.22]} />
                    <meshStandardMaterial color="#3a2a1a" roughness={0.9} />
                </mesh>
            ))}
            <mesh position={[0, 0.01, 0]} receiveShadow>
                <boxGeometry args={[2.8, 0.02, length]} />
                <meshStandardMaterial color="#6b7280" roughness={0.95} />
            </mesh>
            {[-0.72, 0.72].map((rx) => (
                <mesh key={rx} position={[rx, 0.14, 0]} castShadow>
                    <boxGeometry args={[0.06, 0.06, length]} />
                    <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.18} />
                </mesh>
            ))}
        </group>
    );
}

function Platform({ x, z, length, side }: { x: number; z: number; length: number; side: 'east' | 'west' }) {
    const rotY = side === 'east' ? Math.PI / 2 : -Math.PI / 2;
    return (
        <group position={[x, 0, z]}>
            <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
                <boxGeometry args={[4.0, 0.44, length]} />
                <meshStandardMaterial color="#d6d3d1" roughness={0.7} />
            </mesh>
            <mesh position={[side === 'east' ? -1.85 : 1.85, 0.46, 0]} receiveShadow>
                <boxGeometry args={[0.3, 0.04, length]} />
                <meshStandardMaterial color={TACTILE} roughness={0.6} emissive="#ca8a04" emissiveIntensity={0.3} />
            </mesh>
            {Array.from({ length: Math.floor(length / 4) + 1 }).map((_, i) => (
                <mesh key={`p${i}`} position={[side === 'east' ? 0.6 : -0.6, 2.0, -length / 2 + i * 4]} castShadow>
                    <boxGeometry args={[0.22, 4.0, 0.22]} />
                    <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.3} />
                </mesh>
            ))}
            <mesh position={[0, 4.1, 0]} receiveShadow>
                <boxGeometry args={[3.6, 0.12, length]} />
                <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
            </mesh>
            <group position={[0, 4.6, 0]} rotation={[0, rotY, 0]}>
                <mesh>
                    <boxGeometry args={[1.6, 0.9, 0.12]} />
                    <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0, 0.07]}>
                    <planeGeometry args={[1.4, 0.75]} />
                    <meshBasicMaterial color="#22d3ee" />
                </mesh>
            </group>
            <mesh position={[side === 'east' ? 1.0 : -1.0, 0.45, 0]} castShadow>
                <boxGeometry args={[0.9, 0.12, 2.4]} />
                <meshStandardMaterial color="#475569" roughness={0.7} />
            </mesh>
        </group>
    );
}

function TrainCar({ offset, doorOpen }: { offset: number; doorOpen: boolean }) {
    return (
        <group position={[0, 0.62, offset]}>
            <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
                <boxGeometry args={[2.6, 2.2, 11.0]} />
                <meshStandardMaterial color="#1e3a5f" metalness={0.5} roughness={0.4} />
            </mesh>
            <mesh position={[0, 2.25, 0]}>
                <boxGeometry args={[2.7, 0.18, 11.2]} />
                <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.3} />
            </mesh>
            {[-4, -2, 0, 2, 4].map((wz) => (
                <mesh key={wz} position={[1.31, 1.4, wz]}>
                    <planeGeometry args={[0.02, 0.7]} />
                    <meshStandardMaterial color="#93c5fd" transparent opacity={0.7} metalness={0.3} roughness={0.1} />
                </mesh>
            ))}
            {[-4, -2, 0, 2, 4].map((wz) => (
                <mesh key={`w2-${wz}`} position={[-1.31, 1.4, wz]}>
                    <planeGeometry args={[0.02, 0.7]} />
                    <meshStandardMaterial color="#93c5fd" transparent opacity={0.7} metalness={0.3} roughness={0.1} />
                </mesh>
            ))}
            {[-1, 1].map((side) => (
                <group key={side} position={[side * 1.31, 0.9, 0]}>
                    <mesh position={[doorOpen ? side * 0.55 : 0, 0.6, 0]} castShadow>
                        <boxGeometry args={[0.06, 1.8, 1.2]} />
                        <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.25} />
                    </mesh>
                </group>
            ))}
            {[-4.2, 4.2].map((bz) => (
                <mesh key={`b${bz}`} position={[0, 0.05, bz]}>
                    <boxGeometry args={[2.4, 0.3, 1.6]} />
                    <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
                </mesh>
            ))}
        </group>
    );
}

function AnimatedTrain() {
    const groupRef = useRef<THREE.Group>(null);
    const doorRef = useRef(0);
    const stateRef = useRef<'approach' | 'dwell' | 'depart'>('approach');
    const tRef = useRef(0);
    const zRef = useRef(-28);
    const speedRef = useRef(6);
    const [doorOpen, setDoorOpen] = useState(false);
    useFrame((_, dt) => {
        const g = groupRef.current;
        if (!g) return;
        const dtc = Math.min(dt, 0.05);
        const state = stateRef.current;
        if (state === 'approach') {
            speedRef.current = Math.max(1.2, speedRef.current - dtc * 2.2);
            zRef.current += speedRef.current * dtc;
            if (zRef.current >= -6) {
                zRef.current = -6;
                stateRef.current = 'dwell';
                tRef.current = 0;
                speedRef.current = 0;
            }
        } else if (state === 'dwell') {
            tRef.current += dtc;
            doorRef.current = Math.min(1, doorRef.current + dtc * 1.4);
            if (doorRef.current > 0.85 && !doorOpen) setDoorOpen(true);
            if (tRef.current > 6) {
                stateRef.current = 'depart';
                tRef.current = 0;
            }
        } else {
            doorRef.current = Math.max(0, doorRef.current - dtc * 1.4);
            if (doorRef.current < 0.85 && doorOpen) setDoorOpen(false);
            speedRef.current = Math.min(7, speedRef.current + dtc * 2.6);
            zRef.current += speedRef.current * dtc;
            if (zRef.current > 30) {
                zRef.current = -28;
                stateRef.current = 'approach';
                speedRef.current = 6;
                doorRef.current = 0;
                if (doorOpen) setDoorOpen(false);
            }
        }
        g.position.z = zRef.current;
    });
    return (
        <group ref={groupRef} position={[0, 0, -28]}>
            <TrainCar offset={-12} doorOpen={doorOpen} />
            <TrainCar offset={0} doorOpen={doorOpen} />
            <TrainCar offset={12} doorOpen={doorOpen} />
        </group>
    );
}

function ArrivalBoard({ x, z }: { x: number; z: number }) {
    const trains = [
        { no: 'B-14', dest: 'MERIDIAN JUNCTION', platform: '1', eta: 2 },
        { no: 'C-07', dest: 'OCEANFRONT', platform: '2', eta: 5 },
        { no: 'A-22', dest: 'AIRPORT T2', platform: '3', eta: 8 },
        { no: 'B-03', dest: 'DOWNTOWN CORE', platform: '1', eta: 12 },
    ];
    return (
        <group position={[x, 3.2, z]}>
            <mesh castShadow>
                <boxGeometry args={[6.4, 2.6, 0.2]} />
                <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.11]}>
                <planeGeometry args={[6.0, 2.3]} />
                <meshBasicMaterial color="#0b1220" />
            </mesh>
            <mesh position={[0, 0.95, 0.12]}>
                <planeGeometry args={[6.0, 0.4]} />
                <meshBasicMaterial color="#22d3ee" />
            </mesh>
            {trains.map((_t, i) => (
                <group key={i} position={[-2.8, 0.55 - i * 0.45, 0.13]}>
                    <mesh>
                        <planeGeometry args={[5.6, 0.38]} />
                        <meshBasicMaterial color={i % 2 === 0 ? '#111827' : '#0f172a'} />
                    </mesh>
                </group>
            ))}
        </group>
    );
}

export function TransitTrainInterior({ place }: { place: CityPlace }) {
    const accent = place.accentColor || '#22d3ee';
    const screen = useMemo(() => screenTexture('dashboard', accent, 91), [accent]);
    return (
        <RoomShell height={6.4} floor="concrete" floorTile={2.0} wallColor="#cbd5e1" ceilingColor="#e2e8f0" walls={{ south: SOUTH }}>
            <CeilingGrid color="#dbeafe" intensity={1.5} height={6.4} />
            <SignBoard text={place.name} subtext="Downtown Core · Blue, Cyan & Circle Lines" width={8.6} height={1.3} color={accent} position={[0, 5.0, -13.65]} />

            <mesh position={[0, 0.015, 1.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[26, 24]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
            </mesh>
            {[-8, -4, 0, 4, 8].map((x) => (
                <mesh key={`line${x}`} position={[x, 0.018, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.06, 24]} />
                    <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.35} />
                </mesh>
            ))}

            {[-10, -5, 0, 5, 10].map((x) => [-8, -2, 4, 10].map((z) => (
                <mesh key={`col${x}${z}`} position={[x, 3.2, z]} castShadow>
                    <cylinderGeometry args={[0.28, 0.32, 6.4, 12]} />
                    <meshStandardMaterial color={STEEL} metalness={0.6} roughness={0.35} />
                </mesh>
            )))}

            <ReceptionDesk position={[0, 0, -9.0]} w={12.0} d={1.6} wood="#1e293b" brass={accent} />
            <Blocker x={0} z={-9.0} w={12.2} d={1.8} />
            {[-4.5, -1.5, 1.5, 4.5].map((kx) => (
                <group key={`k${kx}`} position={[kx, 0, -7.4]}>
                    <TerminalKiosk position={[0, 0, 0]} screen={screen} accent={accent} />
                    <Blocker x={kx} z={-7.4} w={1.1} d={0.8} />
                </group>
            ))}

            {[-6, -2, 2, 6].map((tx) => (
                <group key={`t${tx}`} position={[tx, 0, -4.6]}>
                    <mesh position={[0, 0.55, 0]} castShadow>
                        <boxGeometry args={[0.9, 1.1, 0.25]} />
                        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
                    </mesh>
                    <mesh position={[0, 1.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.04, 0.04, 0.8, 8]} />
                        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.2} />
                    </mesh>
                    <Blocker x={tx} z={-4.6} w={1.0} d={0.4} />
                </group>
            ))}

            <mesh position={[-9.5, 0.45, 2.5]} castShadow>
                <boxGeometry args={[0.9, 0.12, 2.6]} />
                <meshStandardMaterial color="#475569" roughness={0.7} />
            </mesh>
            <mesh position={[9.5, 0.45, 2.5]} castShadow>
                <boxGeometry args={[0.9, 0.12, 2.6]} />
                <meshStandardMaterial color="#475569" roughness={0.7} />
            </mesh>

            <DirectionSign text="TICKETS" position={[-12.6, 4.6, -9.0]} rotation={[0, Math.PI / 2, 0]} color="#facc15" />
            <DirectionSign text="PLATFORMS" position={[0, 4.6, -4.6]} color="#22d3ee" />
            <DirectionSign text="EXIT" position={[0, 4.6, 11.5]} color="#f87171" />
            <DirectionSign text="ARRIVALS / DEPARTURES" position={[12.6, 4.6, -9.0]} rotation={[0, -Math.PI / 2, 0]} color="#34d399" />

            <ArrivalBoard x={-12.8} z={-2.0} />
            <ArrivalBoard x={12.8} z={-2.0} />

            <Platform x={-8.5} z={8.0} length={22} side="east" />
            <Platform x={0} z={8.0} length={22} side="west" />
            <Platform x={8.5} z={8.0} length={22} side="west" />

            <TrackSegment x={-4.25} z={8.0} length={22} axis="z" />
            <TrackSegment x={4.25} z={8.0} length={22} axis="z" />

            <AnimatedTrain />

            <mesh position={[0, 2.9, -13.72]}>
                <planeGeometry args={[12, 3.4]} />
                <meshBasicMaterial color="#0b1220" />
            </mesh>

            <Pendant x={0} z={0} y={4.6} ceiling={6.4} color="#fde68a" />
            <Plant position={[-13.4, 0, 12.0]} />
            <Plant position={[13.4, 0, 12.0]} />
            <mesh position={[0, 0.012, -10.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[6, 4]} />
                <meshStandardMaterial color={accent} transparent opacity={0.25} />
            </mesh>
        </RoomShell>
    );
}
