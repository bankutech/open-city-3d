import { TOWER_RUNG_FIRST_Y, TOWER_RUNG_STEP } from '../vehicles/towerClimb';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { SKYWATCH_DECK_RADIUS, SKYWATCH_DECK_Y, SKYWATCH_TOWER_POS } from '../vehicles/liveMotion';
import { SignBoard } from './SignBoard';

const LOCAL_DECK_Y = SKYWATCH_DECK_Y - SKYWATCH_TOWER_POS[1];
const RUNG_STEP = TOWER_RUNG_STEP;
const RUNG_COUNT = Math.floor((LOCAL_DECK_Y + 0.15) / RUNG_STEP);
const COLLAR_HEIGHTS = Array.from({ length: 9 }, (_, i) => (i + 1) * 14);
const BRACKET_HEIGHTS = Array.from({ length: 13 }, (_, i) => (i + 1) * 10);
const TRUSS_CORNERS: readonly [number, number][] = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];

// 24 curved glass balustrade chords leaving a 1.9m open North Ladder Gate around angle -PI/2 (-Z)
const RAIL_SEGMENTS = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2).filter((ang) => {
  const sinA = Math.sin(ang);
  const cosA = Math.cos(ang);
  return !(sinA < -0.96 && Math.abs(cosA) < 0.28);
});

const VIEW_POSTS = [
  { pos: [-4.5, 0, -4.5] as const, yaw: Math.PI * 0.75 },
  { pos: [4.5, 0, -4.5] as const, yaw: -Math.PI * 0.75 },
  { pos: [4.5, 0, 4.5] as const, yaw: -Math.PI * 0.25 },
  { pos: [-4.5, 0, 4.5] as const, yaw: Math.PI * 0.25 },
];

/** 140m Giant Skywatch Observation Tower with instanced climbable steel ladder and 360-degree glass sky-deck. */
export function SkywatchTower() {
  const introPlaying = useGameStore((s) => s.introPlaying);
  const towerClimbMode = useGameStore((s) => s.towerClimbMode);

  const rungMeshRef = useRef<THREE.InstancedMesh>(null);
  const collarMeshRef = useRef<THREE.InstancedMesh>(null);
  const bracketMeshRef = useRef<THREE.InstancedMesh>(null);
  const entryRingRef = useRef<THREE.Mesh>(null);
  const peakBeaconRef = useRef<THREE.MeshBasicMaterial>(null);

  const legSpecs = useMemo(() => {
    const startR = 3.95;
    const topR = 2.35;
    const h = LOCAL_DECK_Y - 0.6;
    const dx = startR - topR;
    const length = Math.hypot(dx, h);
    return TRUSS_CORNERS.map(([sx, sz]) => {
      const mx = (sx * startR + sx * topR) * 0.5;
      const mz = (sz * startR + sz * topR) * 0.5;
      const v = new THREE.Vector3(-sx * dx, h, -sz * dx).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      return { mx, my: h * 0.5, mz, length, quat };
    });
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (rungMeshRef.current) {
      for (let i = 0; i < RUNG_COUNT; i++) {
        dummy.position.set(0, TOWER_RUNG_FIRST_Y + i * RUNG_STEP, -8.72);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rungMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      rungMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (collarMeshRef.current) {
      COLLAR_HEIGHTS.forEach((y, i) => {
        const t = y / LOCAL_DECK_Y;
        const span = 2 * (3.95 * (1 - t) + 2.35 * t) + 0.55;
        dummy.position.set(0, y, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(span, 1, span);
        dummy.updateMatrix();
        collarMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      collarMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (bracketMeshRef.current) {
      BRACKET_HEIGHTS.forEach((y, i) => {
        dummy.position.set(0, y, -5.1);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bracketMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bracketMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (entryRingRef.current) {
      const s = 1 + Math.sin(t * 2.8) * 0.06;
      entryRingRef.current.scale.set(s, s, 1);
    }
    if (peakBeaconRef.current) {
      const p = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 4.2));
      peakBeaconRef.current.color.setRGB(p, 0.25 * p, 0.2 * p);
    }
  });

  return (
    <group position={[SKYWATCH_TOWER_POS[0], SKYWATCH_TOWER_POS[1], SKYWATCH_TOWER_POS[2]]}>
      {/* Ground Plaza Foundation Podium */}
      <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[7.2, 7.6, 0.28, 8]} />
        <meshStandardMaterial color="#1f2937" metalness={0.5} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.3, 0]} receiveShadow>
        <cylinderGeometry args={[6.1, 6.3, 0.08, 8]} />
        <meshStandardMaterial color="#0f172a" emissive="#0ea5e9" emissiveIntensity={0.22} roughness={0.35} />
      </mesh>

      {/* North Ladder Approach Deck & Beacon */}
      <mesh position={[0, 0.04, -9.8]} receiveShadow>
        <boxGeometry args={[4.4, 0.14, 4.4]} />
        <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
      </mesh>
      {!introPlaying && towerClimbMode === 'none' && (
        <mesh ref={entryRingRef} position={[0, 0.13, -9.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.35, 1.68, 28]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      )}
      <SignBoard
        text="SKYWATCH TOWER"
        subtext="Press E Anywhere at Base to Climb 140m Ladder"
        position={[2.45, 2.25, -9.4]}
        rotation={[0, Math.PI, 0]}
        width={4.2}
        height={1.15}
        color="#22d3ee"
        emissiveIntensity={0.85}
      />

      {/* Central Structural Core Shaft */}
      <mesh position={[0, LOCAL_DECK_Y * 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.58, 1.65, LOCAL_DECK_Y - 0.3, 14]} />
        <meshStandardMaterial color="#1e293b" metalness={0.68} roughness={0.34} />
      </mesh>

      {/* 4 Inclined Structural Truss Pylons */}
      {legSpecs.map((leg, idx) => (
        <mesh
          key={`tower-leg-${idx}`}
          position={[leg.mx, leg.my, leg.mz]}
          quaternion={leg.quat}
          castShadow
        >
          <cylinderGeometry args={[0.38, 0.62, leg.length, 8]} />
          <meshStandardMaterial color="#0f172a" metalness={0.76} roughness={0.28} />
        </mesh>
      ))}

      {/* Instanced Structural Collar Braces up the Shaft */}
      <instancedMesh ref={collarMeshRef} args={[undefined, undefined, COLLAR_HEIGHTS.length]} frustumCulled={false}>
        <boxGeometry args={[1, 0.48, 1]} />
        <meshStandardMaterial color="#334155" emissive="#0284c7" emissiveIntensity={0.35} metalness={0.7} roughness={0.3} />
      </instancedMesh>

      {/* Instanced Ladder Spine Brackets connecting Shaft to North Ladder */}
      <instancedMesh ref={bracketMeshRef} args={[undefined, undefined, BRACKET_HEIGHTS.length]} frustumCulled={false}>
        <boxGeometry args={[0.92, 0.24, 6.9]} />
        <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.3} />
      </instancedMesh>

      {/* Vertical Steel Ladder Rails (rising cleanly from ground to 1.45m above Deck rim) */}
      {[-0.42, 0.42].map((lx) => (
        <group key={`rail-${lx}`}>
          <mesh position={[lx, (LOCAL_DECK_Y + 1.45) * 0.5, -8.72]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, LOCAL_DECK_Y + 1.45, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
          </mesh>
          {/* Illuminated cyan locator stripe on outer face */}
          <mesh position={[lx, LOCAL_DECK_Y * 0.5, -8.62]}>
            <boxGeometry args={[0.03, LOCAL_DECK_Y - 0.6, 0.03]} />
            <meshBasicMaterial color="#22d3ee" />
          </mesh>
        </group>
      ))}

      {/* Instanced 310+ Steel Ladder Rungs */}
      <instancedMesh ref={rungMeshRef} args={[undefined, undefined, RUNG_COUNT]} frustumCulled={false}>
        <cylinderGeometry args={[0.036, 0.036, 0.84, 6]} />
        <meshStandardMaterial color="#ffc23a" metalness={0.6} roughness={0.3} />
      </instancedMesh>

      {/* Cantilevered Sky Observation Deck (top exact at y = SKYWATCH_DECK_Y = 140m) */}
      <group position={[0, LOCAL_DECK_Y, 0]}>
        {/* Structural Under-Bowl Collar */}
        <mesh position={[0, -2.2, 0]} castShadow>
          <cylinderGeometry args={[SKYWATCH_DECK_RADIUS - 0.4, 2.75, 4.1, 24]} />
          <meshStandardMaterial color="#0f172a" metalness={0.76} roughness={0.3} />
        </mesh>

        {/* Main Deck Slab (top face = 0 relative to LOCAL_DECK_Y) */}
        <mesh position={[0, -0.25, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[SKYWATCH_DECK_RADIUS, SKYWATCH_DECK_RADIUS + 0.15, 0.5, 32]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.42} />
        </mesh>

        {/* Illuminated Cyan Rim Ring & Brass Inner Compass Ring */}
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[8.1, 8.45, 48]} />
          <meshBasicMaterial color="#22d3ee" />
        </mesh>
        <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.4, 3.65, 48]} />
          <meshBasicMaterial color="#ffc23a" transparent opacity={0.78} />
        </mesh>

        {/* North Ladder Gate Stanchions */}
        {[-0.95, 0.95].map((gx) => (
          <mesh key={`gate-post-${gx}`} position={[gx, 0.72, -8.55]} castShadow>
            <cylinderGeometry args={[0.08, 0.09, 1.44, 10]} />
            <meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.6} metalness={0.8} />
          </mesh>
        ))}

        {/* 360-Degree Panoramic Glass Balustrade leaving open North Gate */}
        {RAIL_SEGMENTS.map((ang, i) => {
          const r = 8.65;
          const x = Math.cos(ang) * r;
          const z = Math.sin(ang) * r;
          return (
            <group key={`rail-seg-${i}`} position={[x, 0.64, z]} rotation={[0, -ang + Math.PI / 2, 0]}>
              <mesh>
                <boxGeometry args={[2.22, 1.16, 0.08]} />
                <meshStandardMaterial color="#7dd3fc" transparent opacity={0.32} roughness={0.08} metalness={0.25} />
              </mesh>
              <mesh position={[0, 0.62, 0]}>
                <boxGeometry args={[2.28, 0.08, 0.14]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.82} roughness={0.22} />
              </mesh>
            </group>
          );
        })}

        {/* Panoramic Sky-Viewing Binocular Posts & Sky-Benches */}
        {VIEW_POSTS.map((vp, i) => (
          <group key={`bino-${i}`} position={[vp.pos[0], 0, vp.pos[2]]} rotation={[0, vp.yaw, 0]}>
            <mesh position={[0, 0.68, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.11, 1.36, 10]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh position={[0, 1.38, -0.05]} rotation={[-0.15, 0, 0]} castShadow>
              <boxGeometry args={[0.26, 0.14, 0.42]} />
              <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.25} />
            </mesh>
            <mesh position={[0, 1.41, -0.26]}>
              <sphereGeometry args={[0.07, 8, 8]} />
              <meshBasicMaterial color="#38bdf8" />
            </mesh>
          </group>
        ))}

        {/* East & West Observation Sky Benches */}
        {[-4.8, 4.8].map((bx) => (
          <mesh key={`deck-bench-${bx}`} position={[bx, 0.34, 0]} castShadow>
            <boxGeometry args={[1.1, 0.42, 3.2]} />
            <meshStandardMaterial color="#9c7248" roughness={0.7} />
          </mesh>
        ))}

        {/* Center Illuminated Spire Crown (rising +28m above deck to y = 168m) */}
        <mesh position={[0, 1.8, 0]} castShadow>
          <cylinderGeometry args={[1.18, 1.48, 3.6, 16]} />
          <meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.28} metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 15.8, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.72, 24.5, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, 28.1, 0]}>
          <sphereGeometry args={[0.45, 10, 10]} />
          <meshBasicMaterial ref={peakBeaconRef} color="#ef4444" />
        </mesh>
      </group>
    </group>
  );
}
