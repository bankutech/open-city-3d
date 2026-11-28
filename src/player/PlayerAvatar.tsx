import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clampDelta } from '../utils/frameDelta';
import { useGameStore } from '../store/useGameStore';
import { createLadderLimbPose, towerClimbPose, writeLadderLimbPose } from '../vehicles/towerClimb';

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

export function PlayerAvatar({
  visible,
  speedRef,
  groundedRef,
  yawRef,
  posRef,
  crouching = false,
  seated = false,
  seatHeight = 0.5,
}: PlayerAvatarProps) {
  const rootRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftShinRef = useRef<THREE.Group>(null);
  const rightShinRef = useRef<THREE.Group>(null);

  const phaseRef = useRef(0);

  useFrame((state, rawDelta) => {
    const dt = clampDelta(rawDelta);
    if (!rootRef.current) return;

    rootRef.current.visible = visible;
    if (!visible) return;

    rootRef.current.position.copy(posRef.current);
    rootRef.current.rotation.y = yawRef.current;

    const speed = speedRef.current;
    const grounded = groundedRef.current;
    const isMoving = speed > 0.35;
    const isSprinting = !crouching && speed > 6.2;

    if (useGameStore.getState().towerClimbMode === 'climbing') {
      writeLadderLimbPose(ladderPose, towerClimbPose.phase, towerClimbPose.moving);
      if (torsoRef.current) torsoRef.current.rotation.x = ladderPose.torso;
      if (leftArmRef.current) leftArmRef.current.rotation.x = ladderPose.leftArm;
      if (rightArmRef.current) rightArmRef.current.rotation.x = ladderPose.rightArm;
      if (leftForearmRef.current) leftForearmRef.current.rotation.x = ladderPose.leftForearm;
      if (rightForearmRef.current) rightForearmRef.current.rotation.x = ladderPose.rightForearm;
      if (leftLegRef.current) leftLegRef.current.rotation.x = ladderPose.leftThigh;
      if (rightLegRef.current) rightLegRef.current.rotation.x = ladderPose.rightThigh;
      if (leftShinRef.current) leftShinRef.current.rotation.x = ladderPose.leftShin;
      if (rightShinRef.current) rightShinRef.current.rotation.x = ladderPose.rightShin;
      return;
    }

    if (seated) {
      const thighPitch = -Math.PI / 2 + 0.08;
      const kneePitch = seatHeight > 0.65 ? 1.25 : Math.PI / 2 - 0.08;
      const breathe = Math.sin(state.clock.elapsedTime * 1.6) * 0.008;
      if (leftLegRef.current) {
        leftLegRef.current.position.y = seatHeight;
        leftLegRef.current.rotation.x = thighPitch;
      }
      if (rightLegRef.current) {
        rightLegRef.current.position.y = seatHeight;
        rightLegRef.current.rotation.x = thighPitch;
      }
      if (leftShinRef.current) leftShinRef.current.rotation.x = kneePitch;
      if (rightShinRef.current) rightShinRef.current.rotation.x = kneePitch;
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -0.48;
        leftArmRef.current.rotation.z = 0.14;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -0.48;
        rightArmRef.current.rotation.z = -0.14;
      }
      if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.68;
      if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.68;
      if (torsoRef.current) {
        torsoRef.current.position.y = seatHeight + 0.06 + breathe;
        torsoRef.current.rotation.x = -0.08;
        torsoRef.current.rotation.y = 0;
      }
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.55) * 0.08;
      }
      return;
    }

    if (isMoving && grounded) {
      phaseRef.current += dt * (isSprinting ? 13.5 : crouching ? 7.0 : 8.5);
    } else {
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
      if (leftShinRef.current) leftShinRef.current.rotation.x = 0.45;
      if (rightShinRef.current) rightShinRef.current.rotation.x = 0.25;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.5;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.3;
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
    if (leftShinRef.current) leftShinRef.current.rotation.x = baseKnee + kneeBendL;
    if (rightShinRef.current) rightShinRef.current.rotation.x = baseKnee + kneeBendR;

    const armSwing = -legSwing * (crouching ? 0.65 : 0.82);
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = crouching ? -0.25 + armSwing : armSwing;
      leftArmRef.current.rotation.z = crouching ? 0.14 : 0.09;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = crouching ? -0.25 - armSwing : -armSwing;
      rightArmRef.current.rotation.z = crouching ? -0.14 : -0.09;
    }
    if (leftForearmRef.current) {
      leftForearmRef.current.rotation.x = isSprinting
        ? -0.95
        : crouching
          ? -0.78
          : -0.25 - Math.max(0, armSwing) * 0.35;
    }
    if (rightForearmRef.current) {
      rightForearmRef.current.rotation.x = isSprinting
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
    } else if (headRef.current) {
      headRef.current.rotation.y = 0;
    }
  });

  return (
    <group ref={rootRef}>

      <group ref={torsoRef} position={[0, 0.94, 0]}>

        <mesh position={[0, -0.02, 0]} castShadow>
          <boxGeometry args={[0.31, 0.14, 0.2]} />
          <meshStandardMaterial color="#1f2937" roughness={0.75} />
        </mesh>

        <mesh position={[0, 0.23, 0]} castShadow>
          <boxGeometry args={[0.36, 0.44, 0.21]} />
          <meshStandardMaterial color="#1e293b" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.24, 0.095]} castShadow>
          <boxGeometry args={[0.14, 0.38, 0.04]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
        </mesh>

        <mesh position={[0, 0.45, -0.02]} castShadow>
          <boxGeometry args={[0.24, 0.08, 0.18]} />
          <meshStandardMaterial color="#111827" roughness={0.6} />
        </mesh>

        <group ref={headRef} position={[0, 0.56, 0]}>
          <mesh position={[0, -0.05, 0]}>
            <cylinderGeometry args={[0.055, 0.065, 0.1, 8]} />
            <meshStandardMaterial color="#d8a586" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.08, 0]} castShadow>
            <boxGeometry args={[0.19, 0.22, 0.21]} />
            <meshStandardMaterial color="#d8a586" roughness={0.62} />
          </mesh>

          <mesh position={[0, 0.17, -0.01]} castShadow>
            <boxGeometry args={[0.205, 0.09, 0.225]} />
            <meshStandardMaterial color="#1f1a17" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.11, -0.095]}>
            <boxGeometry args={[0.195, 0.12, 0.04]} />
            <meshStandardMaterial color="#1f1a17" roughness={0.85} />
          </mesh>

          {/* Face: eyes, brows, nose and mouth on the front of the head (+Z). */}
          {[-0.047, 0.047].map((ex) => (
            <group key={`eye-${ex}`}>
              <mesh position={[ex, 0.1, 0.113]}>
                <boxGeometry args={[0.036, 0.03, 0.012]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.4} />
              </mesh>
              <mesh position={[ex, 0.1, 0.12]}>
                <boxGeometry args={[0.018, 0.024, 0.01]} />
                <meshStandardMaterial color="#111827" roughness={0.3} />
              </mesh>
              <mesh position={[ex, 0.137, 0.114]}>
                <boxGeometry args={[0.05, 0.012, 0.012]} />
                <meshStandardMaterial color="#1f1a17" roughness={0.85} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.075, 0.117]} castShadow>
            <boxGeometry args={[0.022, 0.04, 0.02]} />
            <meshStandardMaterial color="#c08466" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.035, 0.112]}>
            <boxGeometry args={[0.06, 0.012, 0.012]} />
            <meshStandardMaterial color="#7f1d1d" roughness={0.6} />
          </mesh>
        </group>

        <group ref={leftArmRef} position={[-0.24, 0.38, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <boxGeometry args={[0.1, 0.28, 0.11]} />
            <meshStandardMaterial color="#1e293b" roughness={0.65} />
          </mesh>
          <group ref={leftForearmRef} position={[0, -0.28, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow>
              <boxGeometry args={[0.085, 0.24, 0.09]} />
              <meshStandardMaterial color="#1e293b" roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.26, 0]}>
              <boxGeometry args={[0.075, 0.08, 0.08]} />
              <meshStandardMaterial color="#d8a586" roughness={0.65} />
            </mesh>
          </group>
        </group>

        <group ref={rightArmRef} position={[0.24, 0.38, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <boxGeometry args={[0.1, 0.28, 0.11]} />
            <meshStandardMaterial color="#1e293b" roughness={0.65} />
          </mesh>
          <group ref={rightForearmRef} position={[0, -0.28, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow>
              <boxGeometry args={[0.085, 0.24, 0.09]} />
              <meshStandardMaterial color="#1e293b" roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.26, 0]}>
              <boxGeometry args={[0.075, 0.08, 0.08]} />
              <meshStandardMaterial color="#d8a586" roughness={0.65} />
            </mesh>
          </group>
        </group>
      </group>

      <group ref={leftLegRef} position={[-0.095, 0.88, 0]}>
        <mesh position={[0, -0.21, 0]} castShadow>
          <boxGeometry args={[0.13, 0.42, 0.14]} />
          <meshStandardMaterial color="#334155" roughness={0.78} />
        </mesh>
        <group ref={leftShinRef} position={[0, -0.42, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <boxGeometry args={[0.11, 0.4, 0.12]} />
            <meshStandardMaterial color="#334155" roughness={0.78} />
          </mesh>

          <mesh position={[0, -0.42, 0.035]} castShadow>
            <boxGeometry args={[0.12, 0.09, 0.22]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
          </mesh>
        </group>
      </group>

      <group ref={rightLegRef} position={[0.095, 0.88, 0]}>
        <mesh position={[0, -0.21, 0]} castShadow>
          <boxGeometry args={[0.13, 0.42, 0.14]} />
          <meshStandardMaterial color="#334155" roughness={0.78} />
        </mesh>
        <group ref={rightShinRef} position={[0, -0.42, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <boxGeometry args={[0.11, 0.4, 0.12]} />
            <meshStandardMaterial color="#334155" roughness={0.78} />
          </mesh>

          <mesh position={[0, -0.42, 0.035]} castShadow>
            <boxGeometry args={[0.12, 0.09, 0.22]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
