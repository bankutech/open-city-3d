import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ALL_CITY_PLACES, type CityPlace } from '../config/cityPlaces';
import { getCarWashBay, startCarWashCycle, stepCarWashBay, type CarWashStage } from '../cityLife/worldSimulation';
import { useGameStore } from '../store/useGameStore';
import { useServicesStore } from '../store/useServicesStore';
import { audioEngine } from '../audio/AudioEngine';
import { clampDelta } from '../utils/frameDelta';
import { VehicleBodyMesh } from '../vehicles/VehicleModels';

function facingYaw(facing: string | undefined): number {
    switch (facing) {
        case 'south':
            return 0;
        case 'north':
            return Math.PI;
        case 'east':
            return Math.PI * 0.5;
        case 'west':
            return -Math.PI * 0.5;
        default:
            return 0;
    }
}

const NPC_WASH_COLORS = ['#dc2626', '#2563eb', '#f59e0b', '#10b981', '#6366f1'];
const NPC_WASH_CLASSES = ['sedan', 'suv', 'sports', 'drift'] as const;

function CarWashTunnelUnit({ place }: { place: CityPlace }) {
    const [stageRender, setStageRender] = useState<CarWashStage>('idle');
    const [npcVisible, setNpcVisible] = useState(false);
    const [npcColor, setNpcColor] = useState('#2563eb');
    const [npcDirt, setNpcDirt] = useState(65);
    const [npcVariant, setNpcVariant] = useState(0);

    const gantryRef = useRef<THREE.Group>(null);
    const leftBrushRef = useRef<THREE.Mesh>(null);
    const rightBrushRef = useRef<THREE.Mesh>(null);
    const topBrushRef = useRef<THREE.Mesh>(null);
    const foamGroupRef = useRef<THREE.Group>(null);
    const sprayGroupRef = useRef<THREE.Group>(null);
    const dryerBarRef = useRef<THREE.Mesh>(null);
    const statusLedRef = useRef<THREE.MeshStandardMaterial>(null);
    const attendantArmRef = useRef<THREE.Mesh>(null);
    const npcCarRef = useRef<THREE.Group>(null);

    const dirtSyncTimerRef = useRef(0);
    const lastStageRef = useRef<CarWashStage>('idle');

    useEffect(() => {
        const bay = getCarWashBay(place.id);
        bay.npcSpawnTimer = 3.5;
    }, [place.id]);

    useFrame((state, rawDelta) => {
        const dt = clampDelta(rawDelta);
        const bay = getCarWashBay(place.id);
        const activeWash = useServicesStore.getState().activeWash;

        if (activeWash && activeWash.placeId === place.id) {
            if (bay.activeVehicleId !== activeWash.vehicleId) {
                startCarWashCycle(bay, activeWash.vehicleId, Math.max(40, activeWash.startDirt), false, '#38bdf8');
                bay.carZOffset = 0;
                bay.stage = 'pre-rinse';
                bay.stageTimer = 1.5;
            }
        }

        const stepRes = stepCarWashBay(bay, dt);

        if (bay.stage === 'idle' && !activeWash) {
            if (bay.npcSpawnTimer <= 0) {
                const col = NPC_WASH_COLORS[Math.floor(Math.random() * NPC_WASH_COLORS.length)];
                setNpcColor(col);
                setNpcDirt(68);
                setNpcVariant((v) => v + 1);
                startCarWashCycle(bay, `npc-wash-${Math.floor(state.clock.elapsedTime)}`, 68, true, col);
                bay.npcSpawnTimer = 18 + Math.random() * 10;
            }
        }

        if (stepRes.finished && stepRes.vehicleId) {
            if (stepRes.isNpc) {
                setNpcVisible(false);
            } else {
                useServicesStore.getState().completeCarWashSession(stepRes.vehicleId);
                audioEngine.playUiConfirm();
                useGameStore.getState().setRewardToast('CAR WASH COMPLETE · SHOWROOM SHINE RESTORED (0% DIRT)');
            }
        }

        if (bay.activeVehicleId && !bay.isNpcCustomer) {
            dirtSyncTimerRef.current += dt;
            if (dirtSyncTimerRef.current >= 0.14) {
                dirtSyncTimerRef.current = 0;
                const rounded = Math.round(bay.currentDirt);
                const vehId = bay.activeVehicleId;
                const prev = useServicesStore.getState().dirt[vehId] ?? 0;
                if (prev !== rounded) {
                    useServicesStore.setState((s) => ({
                        dirt: { ...s.dirt, [vehId]: rounded },
                    }));
                }
            }
        }

        if (bay.isNpcCustomer && bay.stage !== 'idle') {
            if (!npcVisible) setNpcVisible(true);
            dirtSyncTimerRef.current += dt;
            if (dirtSyncTimerRef.current >= 0.25) {
                dirtSyncTimerRef.current = 0;
                setNpcDirt(Math.round(bay.currentDirt));
            }
        } else if (npcVisible && (bay.stage === 'idle' || !bay.isNpcCustomer)) {
            setNpcVisible(false);
        }

        if (bay.stage !== lastStageRef.current) {
            lastStageRef.current = bay.stage;
            setStageRender(bay.stage);
        }

        if (gantryRef.current) {
            gantryRef.current.position.z = bay.gantryZOffset;
        }
        const brushOffset = bay.stage === 'brushes' ? 1.15 : 1.95;
        if (leftBrushRef.current) {
            leftBrushRef.current.position.x = -brushOffset;
            leftBrushRef.current.rotation.y = bay.brushSpin;
        }
        if (rightBrushRef.current) {
            rightBrushRef.current.position.x = brushOffset;
            rightBrushRef.current.rotation.y = -bay.brushSpin;
        }
        if (topBrushRef.current) {
            topBrushRef.current.position.y = bay.stage === 'brushes' ? 1.72 : 2.65;
            topBrushRef.current.rotation.x = bay.brushSpin;
        }
        if (foamGroupRef.current) {
            foamGroupRef.current.visible = bay.foamIntensity > 0.06;
            const sc = 0.7 + bay.foamIntensity * 0.55;
            foamGroupRef.current.scale.set(sc, 0.7 + bay.foamIntensity * 0.4, sc);
        }
        if (sprayGroupRef.current) {
            sprayGroupRef.current.visible = bay.sprayIntensity > 0.08;
            sprayGroupRef.current.position.z = bay.gantryZOffset;
        }
        if (dryerBarRef.current) {
            const mat = dryerBarRef.current.material as THREE.MeshStandardMaterial;
            mat.emissiveIntensity = bay.blowerIntensity > 0.05 ? 2.1 : 0.2;
        }
        if (statusLedRef.current) {
            if (bay.stage === 'idle') {
                statusLedRef.current.color.set('#22c55e');
                statusLedRef.current.emissive.set('#22c55e');
            } else if (bay.stage === 'dry') {
                statusLedRef.current.color.set('#f59e0b');
                statusLedRef.current.emissive.set('#f59e0b');
            } else {
                statusLedRef.current.color.set('#06b6d4');
                statusLedRef.current.emissive.set('#22d3ee');
            }
        }
        if (attendantArmRef.current) {
            attendantArmRef.current.rotation.z = bay.stage === 'idle' || bay.stage === 'directing'
                ? -0.35 + Math.sin(state.clock.elapsedTime * 3.8) * 0.35
                : -0.25;
        }
        if (npcCarRef.current) {
            npcCarRef.current.position.z = bay.carZOffset;
        }
    });

    const yaw = useMemo(() => facingYaw(place.facilitySpec?.facing), [place.facilitySpec?.facing]);

    return (
        <group position={[place.position[0], 0, place.position[2]]} rotation={[0, yaw, 0]}>
            <group ref={gantryRef} position={[0, 0, -3.8]}>
                <mesh position={[-2.85, 2.05, 0]} castShadow>
                    <boxGeometry args={[0.28, 4.1, 0.42]} />
                    <meshStandardMaterial color="#0e7490" metalness={0.6} roughness={0.3} />
                </mesh>
                <mesh position={[2.85, 2.05, 0]} castShadow>
                    <boxGeometry args={[0.28, 4.1, 0.42]} />
                    <meshStandardMaterial color="#0e7490" metalness={0.6} roughness={0.3} />
                </mesh>
                <mesh position={[0, 4.02, 0]} castShadow>
                    <boxGeometry args={[6.1, 0.38, 0.54]} />
                    <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.35} />
                </mesh>
                <mesh position={[0, 4.02, 0.29]}>
                    <boxGeometry args={[5.2, 0.14, 0.05]} />
                    <meshStandardMaterial ref={statusLedRef} color="#22c55e" emissive="#22c55e" emissiveIntensity={1.6} />
                </mesh>

                <mesh ref={leftBrushRef} position={[-1.95, 1.45, 0]}>
                    <cylinderGeometry args={[0.42, 0.42, 2.35, 14]} />
                    <meshStandardMaterial color="#0284c7" roughness={0.65} />
                </mesh>
                <mesh ref={rightBrushRef} position={[1.95, 1.45, 0]}>
                    <cylinderGeometry args={[0.42, 0.42, 2.35, 14]} />
                    <meshStandardMaterial color="#0284c7" roughness={0.65} />
                </mesh>
                <mesh ref={topBrushRef} position={[0, 2.65, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.38, 0.38, 2.8, 14]} />
                    <meshStandardMaterial color="#38bdf8" roughness={0.62} />
                </mesh>

                <mesh ref={dryerBarRef} position={[0, 3.38, -0.35]}>
                    <boxGeometry args={[4.4, 0.24, 0.34]} />
                    <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.2} roughness={0.3} />
                </mesh>
            </group>

            <group ref={sprayGroupRef} position={[0, 0, 0]} visible={false}>
                {[-2.2, 2.2].map((sx, idx) => (
                    <mesh key={`spray-${idx}`} position={[sx * 0.68, 1.45, 0]} rotation={[0, 0, idx === 0 ? -0.45 : 0.45]}>
                        <coneGeometry args={[0.68, 2.2, 10, 1, true]} />
                        <meshBasicMaterial color="#bae6fd" transparent opacity={0.34} side={THREE.DoubleSide} />
                    </mesh>
                ))}
                <mesh position={[0, 2.35, 0]}>
                    <coneGeometry args={[1.45, 1.4, 12, 1, true]} />
                    <meshBasicMaterial color="#e0f2fe" transparent opacity={0.28} side={THREE.DoubleSide} />
                </mesh>
            </group>

            <group ref={foamGroupRef} position={[0, 1.25, 0]} visible={false}>
                {[
                    [-0.65, 0.1, 0.7],
                    [0.65, 0.15, -0.55],
                    [0, 0.35, 0.1],
                    [-0.45, 0.25, -1.0],
                    [0.5, 0.2, 1.15],
                ].map(([fx, fy, fz], idx) => (
                    <mesh key={`foam-${idx}`} position={[fx, fy, fz]}>
                        <sphereGeometry args={[0.52, 10, 8]} />
                        <meshStandardMaterial color="#ffffff" roughness={0.85} transparent opacity={0.72} />
                    </mesh>
                ))}
            </group>

            <group position={[-3.9, 0, 2.2]} rotation={[0, Math.PI / 2, 0]}>
                <mesh position={[0, 1.1, 0]} castShadow>
                    <boxGeometry args={[0.42, 0.62, 0.24]} />
                    <meshStandardMaterial color="#0284c7" roughness={0.75} />
                </mesh>
                <mesh position={[0, 1.56, 0]} castShadow>
                    <sphereGeometry args={[0.16, 12, 10]} />
                    <meshStandardMaterial color="#d9a06c" roughness={0.7} />
                </mesh>
                <mesh position={[-0.1, 0.44, 0]} castShadow>
                    <boxGeometry args={[0.16, 0.72, 0.18]} />
                    <meshStandardMaterial color="#0f172a" roughness={0.85} />
                </mesh>
                <mesh position={[0.1, 0.44, 0]} castShadow>
                    <boxGeometry args={[0.16, 0.72, 0.18]} />
                    <meshStandardMaterial color="#0f172a" roughness={0.85} />
                </mesh>
                <mesh ref={attendantArmRef} position={[0.26, 1.28, 0]} rotation={[0, 0, -0.35]} castShadow>
                    <boxGeometry args={[0.12, 0.56, 0.12]} />
                    <meshStandardMaterial color="#0284c7" roughness={0.75} />
                </mesh>
            </group>

            {npcVisible && stageRender !== 'idle' && (
                <group ref={npcCarRef} position={[0, 0, 0]} rotation={[0, Math.PI, 0]}>
                    <VehicleBodyMesh
                        vehicleClass={NPC_WASH_CLASSES[npcVariant % NPC_WASH_CLASSES.length]}
                        color={npcColor}
                        variantIndex={npcVariant}
                        dirt={npcDirt}
                        headlightsOn={false}
                        simplified={false}
                    />
                </group>
            )}
        </group>
    );
}

export function CarWashSystem() {
    const washPlaces = useMemo(
        () => ALL_CITY_PLACES.filter((p) => p.subType === 'car-wash'),
        [],
    );
    return (
        <group>
            {washPlaces.map((place) => (
                <CarWashTunnelUnit key={place.id} place={place} />
            ))}
        </group>
    );
}
