import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { regionHeight } from './compactRegion';
import {
  LIFT_BUILDINGS,
  LIFT_BUILDING_IDS,
  LIFT_CAR_DEPTH,
  LIFT_CAR_HEIGHT,
  LIFT_CAR_WIDTH,
  LIFT_LOCAL_X,
  floorLocalY,
  getLiftCarLocalY,
  getLiftDoorRatio,
  getLiftWorldPose,
  tickElevator,
  type LiftBuildingId,
  type LiftId,
} from './elevatorBank';
import { useCompactRegionStore } from './useCompactRegionStore';

function createFloorBadgeTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 120);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 64px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 64, 68);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function LiftShaft({
  buildingId,
  liftId,
  groundY,
  showLight,
}: {
  buildingId: LiftBuildingId;
  liftId: LiftId;
  groundY: number;
  showLight: boolean;
}) {
  const spec = LIFT_BUILDINGS[buildingId];
  const carRef = useRef<THREE.Group>(null);
  const doorLRef = useRef<THREE.Mesh>(null);
  const doorRRef = useRef<THREE.Mesh>(null);
  const lampRef = useRef<THREE.MeshStandardMaterial>(null);

  const shaftHeight = spec.floors * spec.floorHeight + 1.2;
  const floors = useMemo(() => Array.from({ length: spec.floors }, (_, i) => i + 1), [spec.floors]);
  const floorTextures = useMemo(
    () => (showLight ? floors.map((f) => createFloorBadgeTexture(f === 1 ? 'G' : String(f))) : []),
    [floors, showLight],
  );
  useEffect(() => () => floorTextures.forEach((t) => t.dispose()), [floorTextures]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    const store = useCompactRegionStore.getState();
    const prev = store.liftBanks[buildingId][liftId];
    const next = tickElevator(prev, dt);
    if (next !== prev) {
      store.setLiftState(liftId, next, buildingId);
    }

    const carY = getLiftCarLocalY(next, buildingId);
    const doorRatio = getLiftDoorRatio(next);

    if (carRef.current) carRef.current.position.y = carY;
    const slide = doorRatio * 0.56;
    if (doorLRef.current) doorLRef.current.position.x = -0.34 - slide;
    if (doorRRef.current) doorRRef.current.position.x = 0.34 + slide;
    if (lampRef.current) {
      const hex = next.phase === 'idle' ? '#10b981' : next.phase === 'moving' ? '#f59e0b' : '#38bdf8';
      lampRef.current.color.set(hex);
      lampRef.current.emissive.set(hex);
    }

    if (store.insideLift === liftId && store.activeLiftBuilding === buildingId && !store.journey) {
      const world = getLiftWorldPose(liftId, groundY, carY, 0, buildingId);
      store.setPlayerPose([world.x, world.y, world.z], store.playerYaw, store.playerPitch);
      if (store.activeBuildingFloor !== next.floor && next.phase === 'idle') {
        store.setActiveBuildingFloor(next.floor);
      }
    }
  });

  return (
    <group
      position={[LIFT_LOCAL_X[liftId], 0, spec.shaftLocalZ]}
      name={`${buildingId}-lift-shaft-${liftId}`}
    >
      <mesh position={[0, shaftHeight / 2, 0]}>
        <boxGeometry args={[LIFT_CAR_WIDTH + 0.55, shaftHeight, LIFT_CAR_DEPTH + 0.55]} />
        <meshStandardMaterial color="#334155" transparent opacity={0.18} roughness={0.25} metalness={0.5} />
      </mesh>
      <mesh position={[0, shaftHeight / 2, 0]}>
        <boxGeometry args={[LIFT_CAR_WIDTH + 0.6, shaftHeight, LIFT_CAR_DEPTH + 0.6]} />
        <meshStandardMaterial color="#0f172a" wireframe />
      </mesh>

      {floors.map((f) => {
        const y = floorLocalY(f, buildingId);
        return (
          <group key={f} position={[0, y, LIFT_CAR_DEPTH / 2 + 1.55]}>
            <mesh position={[0, -0.1, 0]}>
              <boxGeometry args={[LIFT_CAR_WIDTH + 3.8, 0.2, 3.0]} />
              <meshStandardMaterial color="#475569" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.02, -1.25]}>
              <boxGeometry args={[LIFT_CAR_WIDTH + 0.4, 0.04, 0.26]} />
              <meshStandardMaterial color="#eab308" emissive="#eab308" emissiveIntensity={0.25} />
            </mesh>
            {showLight && floorTextures[f - 1] && (
              <mesh position={[LIFT_CAR_WIDTH / 2 + 0.35, 2.35, -1.32]}>
                <planeGeometry args={[0.58, 0.58]} />
                <meshBasicMaterial map={floorTextures[f - 1]} side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>
        );
      })}

      <group ref={carRef} position={[0, floorLocalY(spec.startFloorA, buildingId), 0]} name={`${buildingId}-lift-car-${liftId}`}>
        <mesh position={[0, -0.08, 0]}>
          <boxGeometry args={[LIFT_CAR_WIDTH, 0.16, LIFT_CAR_DEPTH]} />
          <meshStandardMaterial color="#1e293b" roughness={0.55} />
        </mesh>
        <mesh position={[0, LIFT_CAR_HEIGHT, 0]}>
          <boxGeometry args={[LIFT_CAR_WIDTH, 0.14, LIFT_CAR_DEPTH]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </mesh>
        <mesh position={[-LIFT_CAR_WIDTH / 2, LIFT_CAR_HEIGHT / 2, 0]}>
          <boxGeometry args={[0.1, LIFT_CAR_HEIGHT, LIFT_CAR_DEPTH]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.45} roughness={0.35} transparent opacity={0.45} />
        </mesh>
        <mesh position={[LIFT_CAR_WIDTH / 2, LIFT_CAR_HEIGHT / 2, 0]}>
          <boxGeometry args={[0.1, LIFT_CAR_HEIGHT, LIFT_CAR_DEPTH]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.45} roughness={0.35} transparent opacity={0.45} />
        </mesh>
        <mesh position={[0, LIFT_CAR_HEIGHT / 2, -LIFT_CAR_DEPTH / 2]}>
          <boxGeometry args={[LIFT_CAR_WIDTH, LIFT_CAR_HEIGHT, 0.1]} />
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh ref={doorLRef} position={[-0.34, 1.15, LIFT_CAR_DEPTH / 2 - 0.04]}>
          <boxGeometry args={[0.68, 2.2, 0.08]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.3} transparent opacity={0.82} />
        </mesh>
        <mesh ref={doorRRef} position={[0.34, 1.15, LIFT_CAR_DEPTH / 2 - 0.04]}>
          <boxGeometry args={[0.68, 2.2, 0.08]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.3} transparent opacity={0.82} />
        </mesh>
        <mesh position={[0, 2.55, LIFT_CAR_DEPTH / 2 + 0.06]}>
          <boxGeometry args={[0.9, 0.18, 0.08]} />
          <meshStandardMaterial ref={lampRef} color="#10b981" emissive="#10b981" emissiveIntensity={1.6} />
        </mesh>
        {showLight && (
          <pointLight position={[0, 2.35, 0]} intensity={10} distance={14} decay={1.5} color="#fff7ed" />
        )}
      </group>
    </group>
  );
}

export function CompactElevatorBank() {
  const activeBuilding = useCompactRegionStore((s) => s.activeLiftBuilding);
  const banks = useMemo(
    () =>
      LIFT_BUILDING_IDS.map((id) => ({
        spec: LIFT_BUILDINGS[id],
        groundY: regionHeight(LIFT_BUILDINGS[id].position[0], LIFT_BUILDINGS[id].position[1]),
      })),
    [],
  );

  return (
    <group name="compact-multi-landmark-lift-banks">
      {banks.map(({ spec, groundY }) => (
        <group
          key={spec.id}
          position={[spec.position[0], groundY, spec.position[1]]}
          rotation={[0, spec.yaw, 0]}
          name={`${spec.id}-dual-elevator-bank`}
        >
          <LiftShaft buildingId={spec.id} liftId="A" groundY={groundY} showLight={activeBuilding === spec.id} />
          <LiftShaft buildingId={spec.id} liftId="B" groundY={groundY} showLight={activeBuilding === spec.id} />
        </group>
      ))}
    </group>
  );
}
