import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';

const YACHT_ROUTES = [
  { cx: 180, cz: 785, rx: 165, rz: 48, speed: 0.14, phase: 0.2, hull: '#f8fafc', sail: '#fef3c7' },
  { cx: 430, cz: 710, rx: 110, rz: 52, speed: -0.17, phase: 2.1, hull: '#0f766e', sail: '#e0f2fe' },
  { cx: -60, cz: 725, rx: 90, rz: 44, speed: 0.18, phase: 4.3, hull: '#1e3a8a', sail: '#ffffff' },
] as const;

/** Renders ambient coastal & sky life: sailing bay yachts, skyline news helicopter, distant jetliner, and coastal gulls. */
export function AmbientLifeSystem() {
  const activeInteriorId = useGameStore((s) => s.activeInteriorId);
  const yachtRefs = useRef<(THREE.Group | null)[]>([]);
  const heliRef = useRef<THREE.Group>(null);
  const rotorRef = useRef<THREE.Mesh>(null);
  const tailRotorRef = useRef<THREE.Mesh>(null);
  const jetRef = useRef<THREE.Group>(null);
  const gullRefs = useRef<(THREE.Group | null)[]>([]);
  const gullLeftRefs = useRef<(THREE.Mesh | null)[]>([]);
  const gullRightRefs = useRef<(THREE.Mesh | null)[]>([]);

  const gulls = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        cx: -60 + (i % 5) * 85,
        cz: 560 + Math.floor(i / 5) * 65,
        r: 22 + (i % 3) * 11,
        y: 24 + (i % 4) * 5.5,
        speed: (i % 2 === 0 ? 1 : -1) * (0.42 + (i % 3) * 0.12),
        phase: i * 1.15,
      })),
    [],
  );

  useFrame((state, rawDelta) => {
    if (activeInteriorId) return;
    const dt = clampDelta(rawDelta);
    const t = state.clock.elapsedTime;

    // 1. Sailing yachts gliding cleanly across Pacific Bay
    YACHT_ROUTES.forEach((yr, i) => {
      const grp = yachtRefs.current[i];
      if (!grp) return;
      const ang = yr.phase + t * yr.speed;
      const x = yr.cx + Math.cos(ang) * yr.rx;
      const z = yr.cz + Math.sin(ang) * yr.rz;
      const vx = -Math.sin(ang) * yr.rx * yr.speed;
      const vz = Math.cos(ang) * yr.rz * yr.speed;
      grp.position.set(x, 0.08 + Math.sin(t * 2.1 + i) * 0.14, z);
      grp.rotation.set(Math.sin(t * 1.6 + i) * 0.03, Math.atan2(vx, vz), Math.cos(t * 1.8 + i) * 0.04);
    });

    // 2. Skyline news helicopter orbiting high over Downtown (y = 222 m, well above 184 m spire)
    if (heliRef.current) {
      const hAng = t * 0.19;
      const hx = Math.cos(hAng) * 260;
      const hz = Math.sin(hAng) * 210;
      const vx = -Math.sin(hAng) * 260;
      const vz = Math.cos(hAng) * 210;
      heliRef.current.position.set(hx, 224 + Math.sin(t * 1.1) * 2.4, hz);
      heliRef.current.rotation.set(0.06, Math.atan2(vx, vz), -0.09);
    }
    if (rotorRef.current) rotorRef.current.rotation.y += dt * 28;
    if (tailRotorRef.current) tailRotorRef.current.rotation.x += dt * 34;

    // 3. High-altitude jetliner crossing the coastal sky
    if (jetRef.current) {
      const jetX = ((t * 48 + 900) % 2600) - 1300;
      jetRef.current.position.set(jetX, 365, -420 + jetX * 0.18);
      jetRef.current.rotation.y = Math.PI * 0.44;
    }

    // 4. Coastal seagulls circling over beach & marina
    gulls.forEach((g, i) => {
      const grp = gullRefs.current[i];
      if (!grp) return;
      const ang = g.phase + t * g.speed;
      const gx = g.cx + Math.cos(ang) * g.r;
      const gz = g.cz + Math.sin(ang) * g.r;
      const vx = -Math.sin(ang) * g.r * g.speed;
      const vz = Math.cos(ang) * g.r * g.speed;
      grp.position.set(gx, g.y + Math.sin(t * 2.2 + i) * 1.2, gz);
      grp.rotation.y = Math.atan2(vx, vz);
      const flap = Math.sin(t * 9.5 + i * 1.7) * 0.48;
      if (gullLeftRefs.current[i]) gullLeftRefs.current[i]!.rotation.z = flap;
      if (gullRightRefs.current[i]) gullRightRefs.current[i]!.rotation.z = -flap;
    });
  });

  if (activeInteriorId) return null;

  return (
    <group>
      {/* Offshore Cruising Sailboats */}
      {YACHT_ROUTES.map((yr, idx) => (
        <group
          key={`sail-${idx}`}
          ref={(el) => {
            yachtRefs.current[idx] = el;
          }}
        >
          <mesh position={[0, 0.65, 0]} castShadow>
            <boxGeometry args={[3.4, 1.3, 11.5]} />
            <meshStandardMaterial color={yr.hull} roughness={0.3} metalness={0.15} />
          </mesh>
          <mesh position={[0, 0.65, -6.8]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} scale={[1, 0.42, 1]}>
            <coneGeometry args={[2.4, 3.6, 4]} />
            <meshStandardMaterial color={yr.hull} roughness={0.3} metalness={0.15} />
          </mesh>
          <mesh position={[0, 1.6, 1.2]}>
            <boxGeometry args={[2.5, 0.9, 4.2]} />
            <meshStandardMaterial color="#1e293b" roughness={0.25} />
          </mesh>
          <mesh position={[0, 6.2, -0.5]}>
            <cylinderGeometry args={[0.09, 0.14, 10.2, 6]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.6} />
          </mesh>
          <mesh position={[0.15, 6.4, 1.2]} rotation={[0, Math.PI / 2, 0]}>
            <coneGeometry args={[2.9, 8.2, 3]} />
            <meshStandardMaterial color={yr.sail} roughness={0.75} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {/* Skyline News Helicopter */}
      <group ref={heliRef} position={[260, 224, 0]}>
        <mesh>
          <boxGeometry args={[1.8, 1.6, 4.4]} />
          <meshStandardMaterial color="#1e3a8a" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.1, 1.9]}>
          <boxGeometry args={[1.6, 1.1, 1.2]} />
          <meshStandardMaterial color="#93c5fd" roughness={0.15} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.25, -4.1]}>
          <boxGeometry args={[0.35, 0.4, 4.2]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
        <mesh ref={rotorRef} position={[0, 1.05, 0]}>
          <boxGeometry args={[9.4, 0.08, 0.35]} />
          <meshStandardMaterial color="#334155" metalness={0.6} />
        </mesh>
        <mesh ref={tailRotorRef} position={[0.35, 0.55, -6.1]}>
          <boxGeometry args={[0.08, 1.5, 0.22]} />
          <meshStandardMaterial color="#334155" metalness={0.6} />
        </mesh>
        <mesh position={[0, -0.85, -0.2]}>
          <sphereGeometry args={[0.25, 8, 8]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
      </group>

      {/* High-Altitude Airliner */}
      <group ref={jetRef} position={[0, 365, -420]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.1, 1.3, 20, 8]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.3} metalness={0.3} />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[4.2, 0.25, 22]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[-8.8, 2.1, 0]}>
          <boxGeometry args={[2.8, 3.8, 0.35]} />
          <meshStandardMaterial color="#0284c7" roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.2, -11]}>
          <sphereGeometry args={[0.32, 6, 6]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <mesh position={[0, -0.2, 11]}>
          <sphereGeometry args={[0.32, 6, 6]} />
          <meshBasicMaterial color="#22c55e" />
        </mesh>
      </group>

      {/* Coastal Seagulls */}
      {gulls.map((g, idx) => (
        <group
          key={`gull-${idx}`}
          ref={(el) => {
            gullRefs.current[idx] = el;
          }}
          position={[g.cx, g.y, g.cz]}
        >
          <mesh>
            <boxGeometry args={[0.18, 0.14, 0.65]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.7} />
          </mesh>
          <mesh
            ref={(el) => {
              gullLeftRefs.current[idx] = el;
            }}
            position={[-0.45, 0.04, 0]}
          >
            <boxGeometry args={[0.85, 0.05, 0.28]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.7} />
          </mesh>
          <mesh
            ref={(el) => {
              gullRightRefs.current[idx] = el;
            }}
            position={[0.45, 0.04, 0]}
          >
            <boxGeometry args={[0.85, 0.05, 0.28]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
