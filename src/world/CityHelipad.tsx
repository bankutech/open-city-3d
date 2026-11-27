import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSurfaceHeight } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import {
  HARBOR_HELIPAD_POS,
  clampHelicopterAirspace,
  liveHelicopterPose,
  livePlayer,
} from '../vehicles/liveMotion';

const BEACON_ANGLES = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2);
const STRUT_OFFSETS: readonly [number, number][] = [
  [-0.78, 0.95],
  [0.78, 0.95],
  [-0.78, -0.85],
  [0.78, -0.85],
];
const CHEVRON_ROTATIONS = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5] as const;

/** Raised illuminated octagonal helipad deck usable outdoors and on rooftop sky-decks. */
export function HelipadPlatform({
  position = [0, 0, 0],
  radius = 8.4,
  height = 0.36,
  accentColor = '#22d3ee',
  elevatedPylons = false,
}: {
  position?: [number, number, number];
  radius?: number;
  height?: number;
  accentColor?: string;
  elevatedPylons?: boolean;
}) {
  const beaconMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    if (beaconMatRef.current) {
      const pulse = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 3.6));
      beaconMatRef.current.color.setRGB(pulse, 0.72 * pulse, 0.14 * pulse);
    }
  });

  const surfaceY = height * 0.5;
  const hBarLen = radius * 0.52;
  const hBarThick = radius * 0.088;
  const hHalfSpan = radius * 0.18;

  return (
    <group position={position}>
      {elevatedPylons && (
        <group position={[0, -0.85, 0]}>
          {[0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((ang, i) => (
            <mesh
              key={`pylon-${i}`}
              position={[Math.cos(ang) * radius * 0.56, 0, Math.sin(ang) * radius * 0.56]}
              castShadow
            >
              <cylinderGeometry args={[0.38, 0.62, 1.75, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.28} />
            </mesh>
          ))}
          <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[radius * 0.62, 0.22, 8, 24]} />
            <meshStandardMaterial color="#0f172a" emissive={accentColor} emissiveIntensity={0.45} metalness={0.7} />
          </mesh>
        </group>
      )}

      {/* Structural outer base apron */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 1.06, height, 8]} />
        <meshStandardMaterial color="#1f2937" metalness={0.55} roughness={0.45} />
      </mesh>

      {/* Recessed asphalt-steel landing surface */}
      <mesh position={[0, surfaceY + 0.015, 0]} receiveShadow>
        <cylinderGeometry args={[radius * 0.91, radius * 0.92, 0.04, 32]} />
        <meshStandardMaterial color="#111827" roughness={0.76} metalness={0.18} />
      </mesh>

      {/* Outer amber touchdown ring */}
      <mesh position={[0, surfaceY + 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.82, radius * 0.88, 40]} />
        <meshBasicMaterial color="#ffc23a" />
      </mesh>

      {/* Inner cyan telemetry ring */}
      <mesh position={[0, surfaceY + 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.64, radius * 0.675, 40]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.82} />
      </mesh>

      {/* Crisp geometric 'H' landing emblem */}
      <group position={[0, surfaceY + 0.046, 0]}>
        <mesh position={[-hHalfSpan, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[hBarThick, hBarLen]} />
          <meshBasicMaterial color="#ffc23a" />
        </mesh>
        <mesh position={[hHalfSpan, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[hBarThick, hBarLen]} />
          <meshBasicMaterial color="#ffc23a" />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[hHalfSpan * 2, hBarThick]} />
          <meshBasicMaterial color="#ffc23a" />
        </mesh>
      </group>

      {/* Approach alignment markers */}
      {CHEVRON_ROTATIONS.map((ang, i) => (
        <mesh
          key={`chevron-${i}`}
          position={[Math.sin(ang) * radius * 0.74, surfaceY + 0.045, Math.cos(ang) * radius * 0.74]}
          rotation={[-Math.PI / 2, 0, -ang]}
        >
          <planeGeometry args={[radius * 0.12, radius * 0.05]} />
          <meshBasicMaterial color="#e0f2fe" />
        </mesh>
      ))}

      {/* Perimeter landing approach strobes */}
      {BEACON_ANGLES.map((ang, i) => (
        <group
          key={`beacon-${i}`}
          position={[Math.cos(ang) * radius * 0.94, surfaceY + 0.09, Math.sin(ang) * radius * 0.94]}
        >
          <mesh>
            <cylinderGeometry args={[0.13, 0.18, 0.16, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshBasicMaterial ref={i === 0 ? beaconMatRef : undefined} color="#ffc23a" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Multi-part futuristic Air-1 Developer Skycraft with articulated cabin, turbine nacelles, skids, and spinning rotors. */
export function DeveloperHelicopterMesh({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  active = false,
  idleSpin = true,
  accentColor = '#22d3ee',
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  active?: boolean;
  idleSpin?: boolean;
  accentColor?: string;
}) {
  const mainRotorRef = useRef<THREE.Group>(null);
  const tailRotorRef = useRef<THREE.Group>(null);
  const blurDiscRef = useRef<THREE.Mesh>(null);
  const strobeMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rpmRef = useRef(active ? 1.0 : idleSpin ? 0.07 : 0);

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  useFrame((state, rawDelta) => {
    const dt = clampDelta(rawDelta);
    const targetRpm = active ? 1.0 : idleSpin ? 0.07 : 0;
    rpmRef.current += (targetRpm - rpmRef.current) * Math.min(1, dt * 2.8);

    const effectiveSpin = reducedMotion ? 0 : rpmRef.current;
    if (mainRotorRef.current) {
      mainRotorRef.current.rotation.y += dt * effectiveSpin * 26;
    }
    if (tailRotorRef.current) {
      tailRotorRef.current.rotation.x += dt * effectiveSpin * 34;
    }
    if (blurDiscRef.current) {
      const mat = blurDiscRef.current.material as THREE.MeshBasicMaterial;
      const alpha = Math.max(0, (effectiveSpin - 0.18) * 0.24);
      blurDiscRef.current.visible = alpha > 0.01;
      mat.opacity = alpha;
    }
    if (strobeMatRef.current) {
      const blink = Math.sin(state.clock.elapsedTime * 5.2) > 0.25 ? 1 : 0.2;
      strobeMatRef.current.color.setRGB(blink, 0.14 * blink, 0.14 * blink);
    }
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Twin titanium landing skids */}
      {[-1.08, 1.08].map((sx) => (
        <group key={`skid-${sx}`}>
          <mesh position={[sx, 0.08, 0.15]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.075, 4.7, 10]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[sx, 0.19, 2.68]} rotation={[Math.PI / 3.4, 0, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.075, 0.55, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>
      ))}
      {STRUT_OFFSETS.map(([sx, sz], i) => (
        <mesh
          key={`strut-${i}`}
          position={[sx * 0.88, 0.42, sz]}
          rotation={[0, 0, sx < 0 ? -0.34 : 0.34]}
          castShadow
        >
          <cylinderGeometry args={[0.055, 0.065, 0.78, 8]} />
          <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.25} />
        </mesh>
      ))}

      {/* Lower composite chassis belly */}
      <mesh position={[0, 0.92, 0.15]} castShadow>
        <boxGeometry args={[1.95, 0.52, 4.25]} />
        <meshStandardMaterial color="#0f172a" metalness={0.55} roughness={0.35} />
      </mesh>

      {/* Main pearl-titanium aerodynamic fuselage */}
      <mesh position={[0, 1.48, -0.05]} castShadow>
        <boxGeometry args={[2.06, 0.96, 3.65]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.35} roughness={0.28} />
      </mesh>

      {/* Illuminated cyan fuselage accent belt */}
      <mesh position={[0, 1.18, 0.25]}>
        <boxGeometry args={[2.12, 0.12, 3.9]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.8} roughness={0.25} />
      </mesh>

      {/* Rounded forward nose radome */}
      <mesh position={[0, 1.15, 2.55]} rotation={[Math.PI * 0.46, 0, 0]} scale={[1, 0.95, 0.65]} castShadow>
        <coneGeometry args={[0.98, 1.5, 8]} />
        <meshStandardMaterial color="#0f172a" metalness={0.58} roughness={0.32} />
      </mesh>

      {/* Panoramic tinted cockpit canopy */}
      <mesh position={[0, 1.68, 1.72]} rotation={[0.42, 0, 0]} castShadow>
        <boxGeometry args={[1.82, 0.92, 1.65]} />
        <meshPhysicalMaterial
          color="#0c4a6e"
          roughness={0.08}
          metalness={0.25}
          clearcoat={0.9}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Visible glowing interior flight deck console */}
      <mesh position={[0, 1.56, 1.85]} rotation={[-0.35, 0, 0]}>
        <boxGeometry args={[1.1, 0.22, 0.26]} />
        <meshStandardMaterial color="#020617" emissive="#38bdf8" emissiveIntensity={0.95} />
      </mesh>

      {/* Twin side turbine sponsons + winglet nav lights */}
      {[-1.24, 1.24].map((ex, idx) => (
        <group key={`engine-${ex}`} position={[ex, 1.62, -0.35]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.34, 0.3, 2.2, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0, 1.12]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.08, 12]} />
            <meshStandardMaterial color="#090d16" emissive={accentColor} emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[idx === 0 ? -0.45 : 0.45, -0.32, 0.15]}>
            <boxGeometry args={[0.92, 0.08, 0.56]} />
            <meshStandardMaterial color="#1e293b" metalness={0.68} roughness={0.32} />
          </mesh>
          <mesh position={[idx === 0 ? -0.92 : 0.92, -0.3, 0.15]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshBasicMaterial color={idx === 0 ? '#ef4444' : '#22c55e'} />
          </mesh>
        </group>
      ))}

      {/* Upper rotor turbine housing & mast */}
      <mesh position={[0, 2.18, -0.25]} castShadow>
        <boxGeometry args={[1.28, 0.48, 2.35]} />
        <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.58, -0.05]} castShadow>
        <cylinderGeometry args={[0.14, 0.18, 0.56, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.18} />
      </mesh>

      {/* Main 4-blade articulated rotor assembly */}
      <group ref={mainRotorRef} position={[0, 2.86, -0.05]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.26, 0.28, 0.18, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0]} castShadow>
          <boxGeometry args={[7.8, 0.045, 0.26]} />
          <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <boxGeometry args={[7.8, 0.045, 0.26]} />
          <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.28} />
        </mesh>
        {[-3.72, 3.72].map((tip) => (
          <mesh key={`tip-x-${tip}`} position={[tip, 0.01, 0]}>
            <boxGeometry args={[0.36, 0.05, 0.27]} />
            <meshBasicMaterial color="#ffc23a" />
          </mesh>
        ))}
        {[-3.72, 3.72].map((tip) => (
          <mesh key={`tip-z-${tip}`} position={[0, 0.01, tip]}>
            <boxGeometry args={[0.27, 0.05, 0.36]} />
            <meshBasicMaterial color="#ffc23a" />
          </mesh>
        ))}
      </group>

      {/* High-RPM translucent rotor motion disc */}
      <mesh ref={blurDiscRef} position={[0, 2.86, -0.05]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <circleGeometry args={[3.95, 36]} />
        <meshBasicMaterial color="#cbd5e1" transparent opacity={0.18} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Tapered tail boom & vertical fin */}
      <mesh position={[0, 1.56, -3.55]} rotation={[Math.PI / 2 - 0.04, 0, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.42, 3.75, 10]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.35} roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.02, -5.18]} rotation={[-0.36, 0, 0]} castShadow>
        <boxGeometry args={[0.14, 1.25, 0.72]} />
        <meshStandardMaterial color="#0f172a" metalness={0.55} roughness={0.32} />
      </mesh>
      <mesh position={[0, 1.55, -4.65]} castShadow>
        <boxGeometry args={[1.65, 0.08, 0.42]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Dorsal anti-collision tail beacon */}
      <mesh position={[0, 2.66, -5.36]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshBasicMaterial ref={strobeMatRef} color="#ef4444" />
      </mesh>

      {/* Spinning vertical tail rotor */}
      <group ref={tailRotorRef} position={[0.22, 1.88, -5.28]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 0.16, 10]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.04, 1.38, 0.14]} />
          <meshStandardMaterial color="#1e293b" metalness={0.65} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.04, 0.14, 1.38]} />
          <meshStandardMaterial color="#ffc23a" metalness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

/** Waterfront Bayview Heliport deck + interactive flyable Air-1 Helicopter across Open City. */
export function CityHelipadSystem() {
  const helicopterActive = useGameStore((s) => s.helicopterActive);
  const introPlaying = useGameStore((s) => s.introPlaying);
  const heliRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const keysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => keysRef.current.add(e.code);
    const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    const onBlur = () => keysRef.current.clear();
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = clampDelta(rawDelta);
    const store = useGameStore.getState();

    if (store.helicopterActive && !store.isPaused && !store.isMapOpen) {
      const keys = keysRef.current;
      let throttle = 0;
      let steer = 0;
      let climb = store.touchClimb;

      if (keys.has('KeyW') || keys.has('ArrowUp')) throttle += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) throttle -= 0.7;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) steer += 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) steer -= 1;
      if (keys.has('Space') || keys.has('KeyQ')) climb += 1;
      if (keys.has('KeyC')) climb -= 1;

      throttle -= store.touchMove[1];
      steer -= store.touchMove[0];

      const turbo = keys.has('ShiftLeft') || keys.has('ShiftRight') || store.touchSprint;
      const topSpeed = turbo ? 52 : 34;
      const targetSpd = THREE.MathUtils.clamp(throttle, -1, 1) * topSpeed;
      liveHelicopterPose.speed += (targetSpd - liveHelicopterPose.speed) * Math.min(1, dt * 3.0);

      liveHelicopterPose.yaw += THREE.MathUtils.clamp(steer, -1, 1) * 1.65 * dt;

      const fx = Math.sin(liveHelicopterPose.yaw);
      const fz = Math.cos(liveHelicopterPose.yaw);
      const nextX = liveHelicopterPose.x + fx * liveHelicopterPose.speed * dt;
      const nextZ = liveHelicopterPose.z + fz * liveHelicopterPose.speed * dt;
      const climbVel = THREE.MathUtils.clamp(climb, -1, 1) * (climb > 0 ? 18 : 15);
      const nextY = liveHelicopterPose.y + climbVel * dt;

      const surfaceY = getSurfaceHeight(nextX, nextZ, liveHelicopterPose.y);
      const [cx, cy, cz] = clampHelicopterAirspace(nextX, nextY, nextZ, surfaceY);
      liveHelicopterPose.x = cx;
      liveHelicopterPose.y = cy;
      liveHelicopterPose.z = cz;

      liveHelicopterPose.pitch +=
        (-THREE.MathUtils.clamp(liveHelicopterPose.speed / 34, -1, 1) * 0.16 - liveHelicopterPose.pitch) *
        Math.min(1, dt * 6);
      liveHelicopterPose.roll +=
        (THREE.MathUtils.clamp(steer, -1, 1) * 0.22 - liveHelicopterPose.roll) * Math.min(1, dt * 6);

      livePlayer.position.set(cx, cy, cz);
      const altMeters = Math.max(0, Math.round(cy));
      const kmh = Math.round(Math.abs(liveHelicopterPose.speed) * 3.6);
      if (altMeters !== store.helicopterAltitude || kmh !== store.helicopterSpeedKmh) {
        store.setHelicopterTelemetry(altMeters, kmh);
      }
    } else {
      liveHelicopterPose.speed *= Math.max(0, 1 - dt * 3.5);
      liveHelicopterPose.pitch *= Math.max(0, 1 - dt * 5);
      liveHelicopterPose.roll *= Math.max(0, 1 - dt * 5);
    }

    if (heliRef.current) {
      heliRef.current.position.set(liveHelicopterPose.x, liveHelicopterPose.y, liveHelicopterPose.z);
      heliRef.current.rotation.set(liveHelicopterPose.pitch, liveHelicopterPose.yaw, liveHelicopterPose.roll, 'YXZ');
    }

    if (ringRef.current) {
      const parkedOnHarbor =
        !store.helicopterActive &&
        !store.introPlaying &&
        Math.hypot(liveHelicopterPose.x - HARBOR_HELIPAD_POS[0], liveHelicopterPose.z - HARBOR_HELIPAD_POS[2]) < 14;
      ringRef.current.visible = parkedOnHarbor;
    }
  });

  return (
    <group>
      <HelipadPlatform position={[HARBOR_HELIPAD_POS[0], 0.34, HARBOR_HELIPAD_POS[2]]} radius={8.6} height={0.42} />

      {/* Harbor Windsock & Heliport Mast */}
      <group position={[HARBOR_HELIPAD_POS[0] + 10.2, 0.16, HARBOR_HELIPAD_POS[2] - 7.5]}>
        <mesh position={[0, 2.4, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.12, 4.8, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[0.55, 4.55, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.26, 1.15, 8]} />
          <meshStandardMaterial color="#fb923c" roughness={0.7} />
        </mesh>
      </group>

      {!introPlaying && (
        <mesh ref={ringRef} position={[HARBOR_HELIPAD_POS[0], 0.62, HARBOR_HELIPAD_POS[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.8, 4.35, 36]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}

      <group ref={heliRef} position={[liveHelicopterPose.x, liveHelicopterPose.y, liveHelicopterPose.z]}>
        <DeveloperHelicopterMesh active={helicopterActive} idleSpin />
      </group>
    </group>
  );
}
