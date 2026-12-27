import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/AudioEngine';
import { useGameStore } from '../store/useGameStore';
import { distanceToCheckpoint, useMissionStore } from '../store/useMissionStore';
import { clampDelta } from '../utils/frameDelta';

/**
 * In-world 3D checkpoint beacon, rotating ring, vertical light column, and
 * proximity trigger for active FreeCity contracts. Credits real cash + XP.
 */
export function MissionBeaconSystem() {
    const activeContractId = useMissionStore((s) => s.activeContractId);
    const checkpointIndex = useMissionStore((s) => s.checkpointIndex);
    const checkpoint = useMissionStore((s) => {
        const c = s.getActiveContract();
        return c ? c.checkpoints[s.checkpointIndex] ?? null : null;
    });

    const ringRef = useRef<THREE.Mesh>(null);
    const beamRef = useRef<THREE.Mesh>(null);
    const timerAccRef = useRef(0);

    useFrame((state, rawDelta) => {
        if (!activeContractId || !checkpoint) return;
        const dt = clampDelta(rawDelta);
        const game = useGameStore.getState();
        if (game.isPaused || game.introPlaying || game.activeInteriorId) return;

        // Pulse ring & vertical guide column smoothly.
        const t = state.clock.elapsedTime;
        if (ringRef.current) {
            ringRef.current.rotation.z = t * 1.4;
            const s = 1 + Math.sin(t * 3.8) * 0.08;
            ringRef.current.scale.set(s, s, 1);
        }
        if (beamRef.current) {
            beamRef.current.rotation.y = -t * 0.6;
        }

        // Tick mission timer ~5 Hz to avoid unnecessary Zustand churn every frame.
        timerAccRef.current += dt;
        if (timerAccRef.current >= 0.2) {
            const elapsed = timerAccRef.current;
            timerAccRef.current = 0;
            const status = useMissionStore.getState().tickTimer(elapsed);
            if (status === 'expired') {
                game.setRewardToast('CONTRACT EXPIRED · TRY AGAIN');
                return;
            }
        }

        // Check proximity on foot or in vehicle.
        const dist = distanceToCheckpoint(game.playerPos[0], game.playerPos[2], checkpoint);
        const triggerRadius = game.activeVehicleId ? checkpoint.radius + 2.5 : checkpoint.radius;
        if (dist <= triggerRadius) {
            const result = useMissionStore.getState().advanceCheckpoint();
            if (!result) return;
            audioEngine.resume();
            audioEngine.playUiConfirm();
            if (result.completed) {
                useGameStore.setState((s) => ({
                    playerCash: Math.round((s.playerCash + result.rewardCash) * 100) / 100,
                    bankLog: [`CONTRACT +$${result.rewardCash.toLocaleString()}`, ...s.bankLog].slice(0, 4),
                    rewardToast: result.leveledUp
                        ? `CONTRACT COMPLETE +$${result.rewardCash} · LEVEL ${result.newLevel}!`
                        : `CONTRACT COMPLETE · +$${result.rewardCash} & +${result.rewardXp} XP`,
                }));
            }
            else {
                game.setRewardToast(
                    result.nextCheckpoint
                        ? `CHECKPOINT CLEARED · NEXT: ${result.nextCheckpoint.label.toUpperCase()}`
                        : `CHECKPOINT ${checkpointIndex + 1} CLEARED`,
                );
            }
        }
    });

    if (!activeContractId || !checkpoint) return null;

    return (
        <group name="freecity.mission-beacon" position={[checkpoint.x, 0.35, checkpoint.z]}>
            <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
                <torusGeometry args={[4.4, 0.28, 12, 36]} />
                <meshBasicMaterial color="#ffc23a" transparent opacity={0.9} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
                <ringGeometry args={[2.2, 4.1, 32]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.28} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            <mesh ref={beamRef} position={[0, 26, 0]} renderOrder={4}>
                <cylinderGeometry args={[0.9, 2.2, 52, 16, 1, true]} />
                <meshBasicMaterial
                    color="#38bdf8"
                    transparent
                    opacity={0.14}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                    side={THREE.DoubleSide}
                />
            </mesh>
        </group>
    );
}
