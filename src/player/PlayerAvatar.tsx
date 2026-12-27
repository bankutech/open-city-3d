import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useBottomColor, useShoeColor, useTopColor } from '../store/useWardrobeStore';
import { clampDelta } from '../utils/frameDelta';
import { useGameStore } from '../store/useGameStore';
import { CinemaSnackCombo } from '../interiors/furniture';
import { createLadderLimbPose, towerClimbPose, writeLadderLimbPose } from '../vehicles/towerClimb';
import { useGroceryStore } from '../store/useGroceryStore';
import { useServicesStore } from '../store/useServicesStore';
import { CafeCupMesh, ShoppingBagMesh, ShoppingBasketMesh, ShoppingTrolleyMesh } from '../world/CarryProps';
import { ContactBlobShadow } from '../world/ContactBlobShadow';
import { CharacterGltfRig } from '../assets/CharacterGltfRig';
import { getDropInAsset } from '../assets/dropInManifest';
const PLAYER_GLTF_ENTRY = getDropInAsset('char-player-default');
const ladderPose = createLadderLimbPose();
interface PlayerAvatarProps {
    visible: boolean;
    speedRef: React.MutableRefObject<number>;
    groundedRef: React.MutableRefObject<boolean>;
    yawRef: React.MutableRefObject<number>;
    posRef: React.MutableRefObject<THREE.Vector3>;
    crouching?: boolean;
    seated?: boolean;
    seatHeight?: number;
}
export function PlayerAvatar(props: PlayerAvatarProps) {
    if (!PLAYER_GLTF_ENTRY || props.seated || props.crouching) {
        return <ProceduralPlayerAvatar {...props} />;
    }
    return (
        <CharacterGltfRig
            entry={PLAYER_GLTF_ENTRY}
            speedRef={props.speedRef}
            yawRef={props.yawRef}
            posRef={props.posRef}
            groundedRef={props.groundedRef}
            visible={props.visible}
            fallback={<ProceduralPlayerAvatar {...props} />}
        />
    );
}
function ProceduralPlayerAvatar({ visible, speedRef, groundedRef, yawRef, posRef, crouching = false, seated = false, seatHeight = 0.5, }: PlayerAvatarProps) {
    const rootRef = useRef<THREE.Group>(null);
    const torsoRef = useRef<THREE.Group>(null);
    const headRef = useRef<THREE.Group>(null);
    const leftArmRef = useRef<THREE.Group>(null);
    const rightArmRef = useRef<THREE.Group>(null);
    const leftForearmRef = useRef<THREE.Group>(null);
    const rightForearmRef = useRef<THREE.Group>(null);
    const snackInHand = useGameStore((s) => s.cinemaHasSnacks);
    const playerCarrier = useGroceryStore((s) => s.playerCarrier);
    const playerCarryBags = useGroceryStore((s) => s.playerCarryBags);
    const playerRefreshment = useServicesStore((s) => s.playerRefreshment);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const activeCarrier = activeInteriorId ? playerCarrier : 'none';
    const surfing = useGameStore((s) => s.surfingActive && s.swimmingActive && !s.swimTubeId && !s.slidingWaterSlide);
    const leftLegRef = useRef<THREE.Group>(null);
    const rightLegRef = useRef<THREE.Group>(null);
    const topColor = useTopColor();
    const bottomColor = useBottomColor();
    const shoeColor = useShoeColor();
    const leftShinRef = useRef<THREE.Group>(null);
    const rightShinRef = useRef<THREE.Group>(null);
    const barbellGroupRef = useRef<THREE.Group>(null);
    const leftDumbbellRef = useRef<THREE.Group>(null);
    const rightDumbbellRef = useRef<THREE.Group>(null);
    const phaseRef = useRef(0);
    useFrame((state, rawDelta) => {
        const dt = clampDelta(rawDelta);
        if (!rootRef.current)
            return;
        rootRef.current.visible = visible;
        if (!visible)
            return;
        rootRef.current.position.copy(posRef.current);
        rootRef.current.rotation.y = yawRef.current;
        const speed = speedRef.current;
        const grounded = groundedRef.current;
        const isMoving = speed > 0.35;
        const isSprinting = !crouching && speed > 6.2;
        const gameState = useGameStore.getState();
        const workoutKind = !seated && !gameState.swimmingActive && !gameState.helicopterActive ? gameState.activeWorkout?.kind ?? null : null;
        if (barbellGroupRef.current)
            barbellGroupRef.current.visible = workoutKind === 'squat';
        if (leftDumbbellRef.current)
            leftDumbbellRef.current.visible = workoutKind === 'weights';
        if (rightDumbbellRef.current)
            rightDumbbellRef.current.visible = workoutKind === 'weights';
        const swimmingNow = gameState.swimmingActive && !gameState.swimTubeId && !gameState.slidingWaterSlide;
        const ridingTubeOrSlide = Boolean(gameState.swimTubeId || gameState.slidingWaterSlide);
        if (gameState.towerClimbMode === 'climbing') {
            writeLadderLimbPose(ladderPose, towerClimbPose.phase, towerClimbPose.moving);
            if (torsoRef.current)
                torsoRef.current.rotation.x = ladderPose.torso;
            if (leftArmRef.current)
                leftArmRef.current.rotation.x = ladderPose.leftArm;
            if (rightArmRef.current)
                rightArmRef.current.rotation.x = ladderPose.rightArm;
            if (leftForearmRef.current)
                leftForearmRef.current.rotation.x = ladderPose.leftForearm;
            if (rightForearmRef.current)
                rightForearmRef.current.rotation.x = ladderPose.rightForearm;
            if (leftLegRef.current)
                leftLegRef.current.rotation.x = ladderPose.leftThigh;
            if (rightLegRef.current)
                rightLegRef.current.rotation.x = ladderPose.rightThigh;
            if (leftShinRef.current)
                leftShinRef.current.rotation.x = ladderPose.leftShin;
            if (rightShinRef.current)
                rightShinRef.current.rotation.x = ladderPose.rightShin;
            return;
        }
        if (seated || ridingTubeOrSlide) {
            const thighPitch = -Math.PI / 2 + 0.08;
            const kneePitch = seatHeight > 0.65 ? 1.25 : Math.PI / 2 - 0.08;
            const breathe = Math.sin(state.clock.elapsedTime * 1.6) * 0.008;
            const rideLift = ridingTubeOrSlide ? 0.52 : seatHeight;
            if (leftLegRef.current) {
                leftLegRef.current.position.y = rideLift;
                leftLegRef.current.rotation.x = ridingTubeOrSlide ? -1.15 : thighPitch;
            }
            if (rightLegRef.current) {
                rightLegRef.current.position.y = rideLift;
                rightLegRef.current.rotation.x = ridingTubeOrSlide ? -1.15 : thighPitch;
            }
            if (leftShinRef.current)
                leftShinRef.current.rotation.x = ridingTubeOrSlide ? 0.45 + Math.sin(state.clock.elapsedTime * 4) * 0.15 : kneePitch;
            if (rightShinRef.current)
                rightShinRef.current.rotation.x = ridingTubeOrSlide ? 0.45 - Math.sin(state.clock.elapsedTime * 4) * 0.15 : kneePitch;
            if (leftArmRef.current) {
                leftArmRef.current.rotation.x = -0.48;
                leftArmRef.current.rotation.z = ridingTubeOrSlide ? 0.45 : 0.14;
            }
            if (rightArmRef.current) {
                rightArmRef.current.rotation.x = -0.48;
                rightArmRef.current.rotation.z = ridingTubeOrSlide ? -0.45 : -0.14;
            }
            if (leftForearmRef.current)
                leftForearmRef.current.rotation.x = -0.68;
            if (rightForearmRef.current)
                rightForearmRef.current.rotation.x = -0.68;
            if (torsoRef.current) {
                torsoRef.current.position.y = rideLift + 0.06 + breathe;
                torsoRef.current.rotation.x = ridingTubeOrSlide ? -0.22 : -0.08;
                torsoRef.current.rotation.y = 0;
            }
            if (headRef.current) {
                headRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.55) * 0.08;
            }
            return;
        }
        if (swimmingNow && !gameState.surfingActive) {
            const stroke = state.clock.elapsedTime * (isMoving ? 6.2 : 2.6);
            if (torsoRef.current) {
                torsoRef.current.position.y = 0.85 + Math.sin(state.clock.elapsedTime * 2.2) * 0.04;
                torsoRef.current.rotation.x = isMoving ? Math.PI * 0.38 : Math.PI * 0.14;
                torsoRef.current.rotation.y = Math.sin(stroke) * (isMoving ? 0.22 : 0.04);
            }
            if (leftArmRef.current) {
                leftArmRef.current.rotation.x = isMoving ? -Math.PI * 0.65 + Math.sin(stroke) * 1.15 : -0.35 + Math.sin(stroke) * 0.25;
                leftArmRef.current.rotation.z = 0.28;
            }
            if (rightArmRef.current) {
                rightArmRef.current.rotation.x = isMoving ? -Math.PI * 0.65 - Math.sin(stroke) * 1.15 : -0.35 - Math.sin(stroke) * 0.25;
                rightArmRef.current.rotation.z = -0.28;
            }
            if (leftLegRef.current) {
                leftLegRef.current.position.y = 0.72;
                leftLegRef.current.rotation.x = (isMoving ? 0.22 : 0.05) + Math.sin(stroke * 1.8) * 0.35;
            }
            if (rightLegRef.current) {
                rightLegRef.current.position.y = 0.72;
                rightLegRef.current.rotation.x = (isMoving ? 0.22 : 0.05) - Math.sin(stroke * 1.8) * 0.35;
            }
            return;
        }
        if (workoutKind === 'squat') {
            const cycle = state.clock.elapsedTime * 2.2;
            const squatDepth = 0.5 - 0.5 * Math.cos(cycle);
            const liftUp = 1 - squatDepth;
            const hipY = 0.88 - squatDepth * 0.28;
            if (leftLegRef.current) {
                leftLegRef.current.position.y = hipY;
                leftLegRef.current.rotation.x = -squatDepth * 1.02;
            }
            if (rightLegRef.current) {
                rightLegRef.current.position.y = hipY;
                rightLegRef.current.rotation.x = -squatDepth * 1.02;
            }
            if (leftShinRef.current)
                leftShinRef.current.rotation.x = squatDepth * 1.38;
            if (rightShinRef.current)
                rightShinRef.current.rotation.x = squatDepth * 1.38;
            if (torsoRef.current) {
                torsoRef.current.position.y = 0.94 - squatDepth * 0.28;
                torsoRef.current.rotation.x = squatDepth * 0.22;
                torsoRef.current.rotation.y = 0;
            }
            if (leftArmRef.current) {
                leftArmRef.current.rotation.x = -1.65 - liftUp * 1.2;
                leftArmRef.current.rotation.z = 0.14;
            }
            if (rightArmRef.current) {
                rightArmRef.current.rotation.x = -1.65 - liftUp * 1.2;
                rightArmRef.current.rotation.z = -0.14;
            }
            if (leftForearmRef.current)
                leftForearmRef.current.rotation.x = -0.92 + liftUp * 0.78;
            if (rightForearmRef.current)
                rightForearmRef.current.rotation.x = -0.92 + liftUp * 0.78;
            if (barbellGroupRef.current) {
                barbellGroupRef.current.position.set(0, 0.44 + liftUp * 0.46, 0.2 - liftUp * 0.1);
            }
            if (headRef.current)
                headRef.current.rotation.y = 0;
            return;
        }
        if (workoutKind === 'weights') {
            const t = state.clock.elapsedTime * 3.8;
            const curlL = 0.5 + 0.5 * Math.sin(t);
            const curlR = 0.5 - 0.5 * Math.sin(t);
            if (leftLegRef.current) {
                leftLegRef.current.position.y = 0.86;
                leftLegRef.current.rotation.x = -0.08;
            }
            if (rightLegRef.current) {
                rightLegRef.current.position.y = 0.86;
                rightLegRef.current.rotation.x = 0.08;
            }
            if (leftShinRef.current)
                leftShinRef.current.rotation.x = 0.1;
            if (rightShinRef.current)
                rightShinRef.current.rotation.x = 0.1;
            if (torsoRef.current) {
                torsoRef.current.position.y = 0.92;
                torsoRef.current.rotation.x = 0.05;
                torsoRef.current.rotation.y = Math.sin(t) * 0.05;
            }
            if (leftArmRef.current) {
                leftArmRef.current.rotation.x = -0.12 - curlL * 0.18;
                leftArmRef.current.rotation.z = 0.12;
            }
            if (rightArmRef.current) {
                rightArmRef.current.rotation.x = -0.12 - curlR * 0.18;
                rightArmRef.current.rotation.z = -0.12;
            }
            if (leftForearmRef.current)
                leftForearmRef.current.rotation.x = -0.25 - curlL * 1.65;
            if (rightForearmRef.current)
                rightForearmRef.current.rotation.x = -0.25 - curlR * 1.65;
            if (headRef.current)
                headRef.current.rotation.y = 0;
            return;
        }
        if (workoutKind === 'boxing') {
            const t = state.clock.elapsedTime * 7.8;
            const jabL = Math.pow(Math.max(0, Math.sin(t)), 2);
            const jabR = Math.pow(Math.max(0, -Math.sin(t)), 2);
            if (leftLegRef.current) {
                leftLegRef.current.position.y = 0.85;
                leftLegRef.current.rotation.x = -0.22;
            }
            if (rightLegRef.current) {
                rightLegRef.current.position.y = 0.85;
                rightLegRef.current.rotation.x = 0.24;
            }
            if (leftShinRef.current)
                leftShinRef.current.rotation.x = 0.28;
            if (rightShinRef.current)
                rightShinRef.current.rotation.x = 0.22;
            if (torsoRef.current) {
                torsoRef.current.position.y = 0.91 + Math.abs(Math.sin(t)) * 0.025;
                torsoRef.current.rotation.x = 0.14;
                torsoRef.current.rotation.y = (jabL - jabR) * 0.28;
            }
            if (leftArmRef.current) {
                leftArmRef.current.rotation.x = -0.85 - jabL * 0.72;
                leftArmRef.current.rotation.z = 0.16;
            }
            if (rightArmRef.current) {
                rightArmRef.current.rotation.x = -0.85 - jabR * 0.72;
                rightArmRef.current.rotation.z = -0.16;
            }
            if (leftForearmRef.current)
                leftForearmRef.current.rotation.x = -1.45 + jabL * 1.32;
            if (rightForearmRef.current)
                rightForearmRef.current.rotation.x = -1.45 + jabR * 1.32;
            if (headRef.current)
                headRef.current.rotation.y = (jabR - jabL) * 0.08;
            return;
        }
        if (isMoving && grounded) {
            phaseRef.current += dt * (isSprinting ? 13.5 : crouching ? 7.0 : 8.5);
        }
        else {
            phaseRef.current += dt * 1.8;
        }
        const p = phaseRef.current;
        const moveBlend = Math.min(1, speed / 4.2);
        const swingAmp = isSprinting ? 0.88 : crouching ? 0.44 : 0.58;
        if (!grounded) {
            if (leftLegRef.current) {
                leftLegRef.current.position.y = 0.88;
                leftLegRef.current.rotation.x = -0.35;
            }
            if (rightLegRef.current) {
                rightLegRef.current.position.y = 0.88;
                rightLegRef.current.rotation.x = 0.25;
            }
            if (leftShinRef.current)
                leftShinRef.current.rotation.x = 0.45;
            if (rightShinRef.current)
                rightShinRef.current.rotation.x = 0.25;
            if (leftArmRef.current)
                leftArmRef.current.rotation.x = -0.5;
            if (rightArmRef.current)
                rightArmRef.current.rotation.x = -0.3;
            if (torsoRef.current) {
                torsoRef.current.position.y = 0.94;
                torsoRef.current.rotation.x = 0.1;
            }
            return;
        }
        const legSwing = Math.sin(p) * swingAmp * moveBlend;
        const kneeBendL = Math.max(0, -Math.cos(p)) * (isSprinting ? 1.05 : crouching ? 0.35 : 0.6) * moveBlend;
        const kneeBendR = Math.max(0, Math.cos(p)) * (isSprinting ? 1.05 : crouching ? 0.35 : 0.6) * moveBlend;
        const hipY = crouching ? 0.62 : 0.88;
        const baseThigh = crouching ? -0.95 : 0;
        const baseKnee = crouching ? 1.6 : 0;
        if (leftLegRef.current) {
            leftLegRef.current.position.y = hipY;
            leftLegRef.current.rotation.x = baseThigh + legSwing;
        }
        if (rightLegRef.current) {
            rightLegRef.current.position.y = hipY;
            rightLegRef.current.rotation.x = baseThigh - legSwing;
        }
        if (leftShinRef.current)
            leftShinRef.current.rotation.x = baseKnee + kneeBendL;
        if (rightShinRef.current)
            rightShinRef.current.rotation.x = baseKnee + kneeBendR;
        const armSwing = -legSwing * (crouching ? 0.65 : 0.82);
        const grocState = useGroceryStore.getState();
        const pickElapsedMs = Date.now() - grocState.playerPickPulseAt;
        const reachWeight = pickElapsedMs >= 0 && pickElapsedMs < 650 ? Math.sin((pickElapsedMs / 650) * Math.PI) : 0;
        const pushingTrolley = Boolean(gameState.activeInteriorId && grocState.playerCarrier === 'trolley');
        const holdingBasket = Boolean(gameState.activeInteriorId && grocState.playerCarrier === 'basket');
        const bagsRight = grocState.playerCarryBags >= 1;
        const bagsLeft = grocState.playerCarryBags >= 2;
        const holdingDrink = useServicesStore.getState().playerRefreshment === 'coffee';

        if (leftArmRef.current) {
            leftArmRef.current.rotation.x = pushingTrolley
                ? -0.68
                : bagsLeft
                    ? -0.14 + armSwing * 0.25
                    : crouching
                        ? -0.25 + armSwing
                        : armSwing;
            leftArmRef.current.rotation.z = crouching ? 0.14 : bagsLeft ? 0.16 : 0.09;
        }
        if (rightArmRef.current) {
            rightArmRef.current.rotation.x = reachWeight > 0
                ? -1.18 * reachWeight
                : pushingTrolley
                    ? -0.68
                    : holdingBasket || bagsRight || holdingDrink
                        ? -0.24 - Math.abs(armSwing) * 0.18
                        : crouching
                            ? -0.25 - armSwing
                            : -armSwing;
            rightArmRef.current.rotation.z = crouching ? -0.14 : holdingBasket || bagsRight ? -0.16 : -0.09;
        }
        if (leftForearmRef.current) {
            leftForearmRef.current.rotation.x = pushingTrolley
                ? -0.45
                : bagsLeft
                    ? -0.38
                    : isSprinting
                        ? -0.95
                        : crouching
                            ? -0.78
                            : -0.25 - Math.max(0, armSwing) * 0.35;
        }
        if (rightForearmRef.current) {
            rightForearmRef.current.rotation.x = reachWeight > 0
                ? -0.35
                : pushingTrolley
                    ? -0.45
                    : holdingBasket || holdingDrink
                        ? -0.78
                        : bagsRight
                            ? -0.42
                            : isSprinting
                                ? -0.95
                                : crouching
                                    ? -0.78
                                    : -0.25 - Math.max(0, -armSwing) * 0.35;
        }
        if (torsoRef.current) {
            const bob = isMoving
                ? Math.abs(Math.sin(p)) * (isSprinting ? 0.08 : crouching ? 0.025 : 0.04)
                : Math.sin(state.clock.elapsedTime * 2) * 0.012;
            torsoRef.current.position.y = (crouching ? 0.68 : 0.94) + bob;
            torsoRef.current.rotation.x = isSprinting ? 0.16 : crouching ? 0.24 : isMoving ? 0.06 : 0;
            torsoRef.current.rotation.y = Math.sin(p) * 0.06 * moveBlend;
        }
        if (headRef.current && !isMoving) {
            headRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.7) * 0.08;
        }
        else if (headRef.current) {
            headRef.current.rotation.y = 0;
        }
    });
    return (<group ref={rootRef}>
      {activeCarrier === 'trolley' && (<group position={[0, 0, 0.42]}>
        <ShoppingTrolleyMesh/>
      </group>)}
      {surfing && (<group position={[0, -0.03, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.62, 0.05, 2.0]}/>
          <meshStandardMaterial color="#f8fafc" roughness={0.35}/>
        </mesh>
        <mesh position={[0, 0.026, 0]}>
          <boxGeometry args={[0.1, 0.01, 1.9]}/>
          <meshStandardMaterial color="#f97316" roughness={0.4}/>
        </mesh>
      </group>)}

      <group ref={torsoRef} position={[0, 0.94, 0]}>

        <mesh position={[0, -0.02, 0]} scale={[1.15, 0.85, 0.8]} castShadow>
          <cylinderGeometry args={[0.14, 0.135, 0.14, 14]}/>
          <meshStandardMaterial color="#1f2937" roughness={0.75}/>
        </mesh>

        <mesh position={[0, 0.23, 0]} scale={[1.12, 1, 0.78]} castShadow>
          <capsuleGeometry args={[0.165, 0.22, 6, 14]}/>
          <meshStandardMaterial color={topColor} roughness={0.62}/>
        </mesh>
        <mesh position={[0, 0.24, 0.115]} scale={[0.9, 1, 0.5]} castShadow>
          <capsuleGeometry args={[0.075, 0.22, 4, 10]}/>
          <meshStandardMaterial color="#e2e8f0" roughness={0.74}/>
        </mesh>

        <mesh position={[0, 0.45, -0.01]} rotation={[0.12, 0, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.135, 0.08, 14]}/>
          <meshStandardMaterial color="#111827" roughness={0.58}/>
        </mesh>

        <group ref={headRef} position={[0, 0.56, 0]}>
          <mesh position={[0, -0.05, 0]}>
            <cylinderGeometry args={[0.05, 0.06, 0.1, 12]}/>
            <meshStandardMaterial color="#d8a586" roughness={0.62}/>
          </mesh>
          <mesh position={[0, 0.09, 0]} scale={[0.92, 1.08, 0.98]} castShadow>
            <sphereGeometry args={[0.115, 16, 14]}/>
            <meshStandardMaterial color="#d8a586" roughness={0.58}/>
          </mesh>

          <mesh position={[0, 0.135, -0.012]} scale={[0.98, 0.92, 1.04]} castShadow>
            <sphereGeometry args={[0.116, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]}/>
            <meshStandardMaterial color="#1f1a17" roughness={0.82}/>
          </mesh>
          <mesh position={[0, 0.10, -0.078]} scale={[0.94, 0.95, 0.65]}>
            <sphereGeometry args={[0.092, 12, 10]}/>
            <meshStandardMaterial color="#1f1a17" roughness={0.82}/>
          </mesh>

          
          {[-0.046, 0.046].map((ex) => (<group key={`eye-${ex}`}>
              <mesh position={[ex, 0.102, 0.111]}>
                <boxGeometry args={[0.036, 0.028, 0.01]}/>
                <meshStandardMaterial color="#f8fafc" roughness={0.35}/>
              </mesh>
              <mesh position={[ex, 0.102, 0.117]}>
                <boxGeometry args={[0.018, 0.022, 0.008]}/>
                <meshStandardMaterial color="#0f172a" roughness={0.25}/>
              </mesh>
            </group>))}
          
          <mesh position={[0, 0.123, 0.123]} castShadow>
            <boxGeometry args={[0.176, 0.015, 0.016]}/>
            <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.25}/>
          </mesh>
          <mesh position={[0, 0.105, 0.124]}>
            <boxGeometry args={[0.022, 0.009, 0.012]}/>
            <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.25}/>
          </mesh>
          {[-0.046, 0.046].map((gx) => (<group key={`glass-${gx}`}>
              <mesh position={[gx, 0.083, 0.123]}>
                <boxGeometry args={[0.068, 0.008, 0.014]}/>
                <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.3}/>
              </mesh>
              <mesh position={[gx, 0.103, 0.122]}>
                <boxGeometry args={[0.064, 0.034, 0.007]}/>
                <meshStandardMaterial color="#7dd3fc" emissive="#0ea5e9" emissiveIntensity={0.18} transparent opacity={0.42} roughness={0.08} metalness={0.45}/>
              </mesh>
            </group>))}
          {[-0.086, 0.086].map((sx) => (<group key={`temple-${sx}`}>
              <mesh position={[sx, 0.103, 0.123]}>
                <boxGeometry args={[0.01, 0.042, 0.014]}/>
                <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.25}/>
              </mesh>
              <mesh position={[sx + Math.sign(sx) * 0.009, 0.118, 0.058]}>
                <boxGeometry args={[0.009, 0.011, 0.135]}/>
                <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.25}/>
              </mesh>
            </group>))}
          <mesh position={[0, 0.072, 0.116]}>
            <boxGeometry args={[0.02, 0.032, 0.016]}/>
            <meshStandardMaterial color="#c08466" roughness={0.6}/>
          </mesh>
          
          <mesh position={[0, 0.032, 0.113]}>
            <boxGeometry args={[0.046, 0.013, 0.012]}/>
            <meshStandardMaterial color="#9f1239" roughness={0.45}/>
          </mesh>
          <mesh position={[-0.028, 0.038, 0.113]} rotation={[0, 0, -0.46]}>
            <boxGeometry args={[0.024, 0.011, 0.012]}/>
            <meshStandardMaterial color="#9f1239" roughness={0.45}/>
          </mesh>
          <mesh position={[0.028, 0.038, 0.113]} rotation={[0, 0, 0.46]}>
            <boxGeometry args={[0.024, 0.011, 0.012]}/>
            <meshStandardMaterial color="#9f1239" roughness={0.45}/>
          </mesh>
        </group>

        <group ref={leftArmRef} position={[-0.24, 0.38, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.054, 0.18, 4, 10]}/>
            <meshStandardMaterial color={topColor} roughness={0.62}/>
          </mesh>
          <group ref={leftForearmRef} position={[0, -0.28, 0]}>
            {snackInHand && (<mesh position={[0, -0.36, 0.07]}>
              <cylinderGeometry args={[0.045, 0.036, 0.16, 12]}/>
              <meshStandardMaterial color="#0284c7" roughness={0.4}/>
            </mesh>)}
            <mesh position={[0, -0.12, 0]} castShadow>
              <capsuleGeometry args={[0.044, 0.16, 4, 10]}/>
              <meshStandardMaterial color={topColor} roughness={0.62}/>
            </mesh>
            <mesh position={[0, -0.26, 0]} scale={[0.92, 1.08, 0.85]}>
              <sphereGeometry args={[0.042, 10, 8]}/>
              <meshStandardMaterial color="#d8a586" roughness={0.6}/>
            </mesh>
            {playerCarryBags >= 2 && (<group position={[0, -0.28, 0.02]}>
              <ShoppingBagMesh variant={1}/>
            </group>)}
            <group ref={leftDumbbellRef} visible={false} position={[0, -0.26, 0.03]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.022, 0.022, 0.34, 8]}/>
                <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2}/>
              </mesh>
              {[-0.14, 0.14].map((px) => (<mesh key={px} position={[px, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.08, 0.08, 0.055, 10]}/>
                  <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.3}/>
                </mesh>))}
            </group>
          </group>
        </group>

        <group ref={rightArmRef} position={[0.24, 0.38, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.054, 0.18, 4, 10]}/>
            <meshStandardMaterial color={topColor} roughness={0.62}/>
          </mesh>
          <group ref={rightForearmRef} position={[0, -0.28, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow>
              <capsuleGeometry args={[0.044, 0.16, 4, 10]}/>
              <meshStandardMaterial color={topColor} roughness={0.62}/>
            </mesh>
            <mesh position={[0, -0.26, 0]} scale={[0.92, 1.08, 0.85]}>
              <sphereGeometry args={[0.042, 10, 8]}/>
              <meshStandardMaterial color="#d8a586" roughness={0.6}/>
            </mesh>
            {playerCarryBags >= 2 && (<group position={[0, -0.28, 0.02]}>
              <ShoppingBagMesh variant={1}/>
            </group>)}
            {snackInHand && (<group position={[0, -0.26, 0.07]} scale={0.8}>
              <CinemaSnackCombo/>
            </group>)}
            {activeCarrier === 'basket' && (<group position={[0, -0.28, 0.04]}>
              <ShoppingBasketMesh/>
            </group>)}
            {playerCarryBags >= 1 && activeCarrier === 'none' && (<group position={[0, -0.28, 0.02]}>
              <ShoppingBagMesh variant={0}/>
            </group>)}
            {playerRefreshment === 'coffee' && activeCarrier === 'none' && playerCarryBags === 0 && (<group position={[0, -0.26, 0.06]}>
              <CafeCupMesh/>
            </group>)}
            <group ref={rightDumbbellRef} visible={false} position={[0, -0.26, 0.03]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.022, 0.022, 0.34, 8]}/>
                <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2}/>
              </mesh>
              {[-0.14, 0.14].map((px) => (<mesh key={px} position={[px, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.08, 0.08, 0.055, 10]}/>
                  <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.3}/>
                </mesh>))}
            </group>
          </group>
        </group>

        <group ref={barbellGroupRef} visible={false} position={[0, 0.56, 0.16]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.024, 0.024, 1.85, 10]}/>
            <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.18}/>
          </mesh>
          {[-0.84, -0.76, 0.76, 0.84].map((bx, bi) => (<mesh key={bi} position={[bx, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[bi % 2 === 0 ? 0.22 : 0.18, bi % 2 === 0 ? 0.22 : 0.18, 0.05, 14]}/>
              <meshStandardMaterial color={bi % 2 === 0 ? '#0f172a' : '#22d3ee'} roughness={0.45}/>
            </mesh>))}
        </group>
      </group>

      <group ref={leftLegRef} position={[-0.095, 0.88, 0]}>
        <mesh position={[0, -0.21, 0]} castShadow>
          <capsuleGeometry args={[0.07, 0.28, 4, 12]}/>
          <meshStandardMaterial color={bottomColor} roughness={0.76}/>
        </mesh>
        <group ref={leftShinRef} position={[0, -0.42, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.056, 0.29, 4, 12]}/>
            <meshStandardMaterial color={bottomColor} roughness={0.76}/>
          </mesh>

          <mesh position={[0, -0.415, 0.035]} rotation={[Math.PI / 2, 0, 0]} scale={[1.05, 1.0, 0.72]} castShadow>
            <capsuleGeometry args={[0.06, 0.1, 4, 10]}/>
            <meshStandardMaterial color={shoeColor} roughness={0.46}/>
          </mesh>
        </group>
      </group>

      <group ref={rightLegRef} position={[0.095, 0.88, 0]}>
        <mesh position={[0, -0.21, 0]} castShadow>
          <capsuleGeometry args={[0.07, 0.28, 4, 12]}/>
          <meshStandardMaterial color={bottomColor} roughness={0.76}/>
        </mesh>
        <group ref={rightShinRef} position={[0, -0.42, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.056, 0.29, 4, 12]}/>
            <meshStandardMaterial color={bottomColor} roughness={0.76}/>
          </mesh>

          <mesh position={[0, -0.415, 0.035]} rotation={[Math.PI / 2, 0, 0]} scale={[1.05, 1.0, 0.72]} castShadow>
            <capsuleGeometry args={[0.06, 0.1, 4, 10]}/>
            <meshStandardMaterial color={shoeColor} roughness={0.46}/>
          </mesh>
        </group>
      </group>
      <ContactBlobShadow width={0.85} depth={0.85} opacity={groundedRef.current ? 0.56 : 0.24} yOffset={0.025}/>
    </group>);
}
