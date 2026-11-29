import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BEACH_SWIM_TUBES,
  BEACH_WATER_PARK_POS,
  liveSwimState,
  SLIDE_ENTRY_POS,
  SWIM_COVE_BOUNDS,
  TUBE_RACK_POS,
  WATER_SLIDE_WAYPOINTS,
} from './beachWaterLogic';

const SPLASH_SPOTS: readonly [number, number][] = [
  [-61.5, 564.5],
  [-42.5, 564.5],
];

/**
 * Bayview Beach Water Slides, Swim Tube Stand, Lifeguard Tower, and Floating Ocean Tubes.
 * Sits on the open sandy shore & bay cove just west of Bayview Ferris Wheel (x = -86..-8, z = 532..586).
 */
export function BeachWaterPark() {
  const parkRootRef = useRef<THREE.Group>(null);
  const tubeRefs = useRef<Record<string, THREE.Group | null>>({});
  const splashRefs = useRef<(THREE.Mesh | null)[]>([]);

  const slideGeos = useMemo(() => {
    return WATER_SLIDE_WAYPOINTS.map((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, p.y, p.z)));
      const outer = new THREE.TubeGeometry(curve, 36, 0.72, 14, false);
      const inner = new THREE.TubeGeometry(curve, 36, 0.52, 12, false);
      return { outer, inner };
    });
  }, []);

  useEffect(() => {
    return () => {
      for (const s of slideGeos) {
        s.outer.dispose();
        s.inner.dispose();
      }
    };
  }, [slideGeos]);

  useFrame((state) => {
    const cam = state.camera.position;
    const dx = cam.x - BEACH_WATER_PARK_POS[0];
    const dz = cam.z - BEACH_WATER_PARK_POS[1];
    const nearPark = dx * dx + dz * dz <= 290 * 290;
    if (parkRootRef.current) {
      parkRootRef.current.visible = nearPark;
    }
    if (!nearPark) return;

    const t = state.clock.elapsedTime;
    for (let i = 0; i < BEACH_SWIM_TUBES.length; i++) {
      const spec = BEACH_SWIM_TUBES[i];
      const grp = tubeRefs.current[spec.id];
      const live = liveSwimState.tubes[spec.id];
      if (!grp || !live) continue;
      const bob = Math.sin(t * 2.2 + i * 1.15) * 0.055;
      const tiltX = Math.sin(t * 1.7 + i * 0.9) * 0.045;
      const tiltZ = Math.cos(t * 1.5 + i * 1.3) * 0.045;
      grp.position.set(live.x, SWIM_COVE_BOUNDS.waterSurfaceY + 0.1 + bob, live.z);
      grp.rotation.set(tiltX, live.yaw + Math.sin(t * 0.45 + i) * 0.08, tiltZ);
    }
    for (let i = 0; i < splashRefs.current.length; i++) {
      const m = splashRefs.current[i];
      if (!m) continue;
      const pulse = 0.85 + 0.25 * Math.sin(t * 4.0 + i * 2.1);
      m.scale.set(pulse, pulse, 1);
    }
  });

  return (
    <group ref={parkRootRef}>
      {/* Water-slide access platform & staircase off the boardwalk */}
      <group position={[SLIDE_ENTRY_POS[0], 0.24, BEACH_WATER_PARK_POS[1]]}>
        {/* Support columns into sand/footings */}
        {[
          [-3.2, -1.6],
          [3.2, -1.6],
          [-3.2, 1.8],
          [3.2, 1.8],
        ].map(([cx, cz], idx) => (
          <mesh key={`slide-post-${idx}`} position={[cx, 3.0, cz]} castShadow receiveShadow>
            <cylinderGeometry args={[0.24, 0.28, 6.2, 10]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.55} roughness={0.35} />
          </mesh>
        ))}

        {/* Concrete footing pad */}
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[8.2, 0.3, 5.2]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.88} />
        </mesh>

        {/* Top launch deck at y=5.8 */}
        <mesh position={[0, 5.85, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.8, 0.28, 4.4]} />
          <meshStandardMaterial color="#0284c7" roughness={0.55} />
        </mesh>

        {/* Deck safety railing */}
        <mesh position={[0, 6.55, -2.05]} castShadow>
          <boxGeometry args={[7.6, 0.1, 0.1]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.45} roughness={0.35} />
        </mesh>
        <mesh position={[-3.75, 6.55, 0]} castShadow>
          <boxGeometry args={[0.1, 0.1, 4.1]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.45} roughness={0.35} />
        </mesh>
        <mesh position={[3.75, 6.55, 0]} castShadow>
          <boxGeometry args={[0.1, 0.1, 4.1]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.45} roughness={0.35} />
        </mesh>

        {/* Sun canopy shade */}
        <mesh position={[0, 8.2, 0]} castShadow>
          <coneGeometry args={[4.4, 1.3, 4]} />
          <meshStandardMaterial color="#f97316" roughness={0.65} />
        </mesh>

        {/* Bright header signboard on slide tower */}
        <mesh position={[0, 7.35, -2.15]}>
          <boxGeometry args={[5.4, 0.72, 0.16]} />
          <meshStandardMaterial color="#0f172a" roughness={0.45} />
        </mesh>
        <mesh position={[0, 7.35, -2.24]}>
          <boxGeometry args={[5.1, 0.48, 0.04]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.75} />
        </mesh>

        {/* Walk-up staircase ramp from North boardwalk side (-z) */}
        {Array.from({ length: 12 }, (_, stepIdx) => {
          const frac = (stepIdx + 1) / 12;
          return (
            <mesh
              key={`stair-${stepIdx}`}
              position={[0, frac * 5.65, -7.2 + frac * 5.0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[2.3, 0.18, 0.56]} />
              <meshStandardMaterial color={stepIdx % 2 === 0 ? '#f59e0b' : '#fbbf24'} roughness={0.65} />
            </mesh>
          );
        })}
        {/* Mid-slide steel support piers */}
        {[
          [-6.2, 3.6, 8.4],
          [-7.6, 2.2, 14.4],
          [4.2, 3.3, 8.4],
          [6.8, 1.9, 14.4],
        ].map(([px, h, pz], idx) => (
          <mesh key={`mid-pier-${idx}`} position={[px, h / 2, pz]} castShadow>
            <cylinderGeometry args={[0.18, 0.24, h, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.32} />
          </mesh>
        ))}
      </group>

      {/* Twin curved fiberglass water slides (world coordinates) */}
      <mesh geometry={slideGeos[0].outer} castShadow receiveShadow>
        <meshStandardMaterial color="#fb7185" roughness={0.22} metalness={0.12} />
      </mesh>
      <mesh geometry={slideGeos[0].inner}>
        <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={0.25} roughness={0.12} />
      </mesh>

      <mesh geometry={slideGeos[1].outer} castShadow receiveShadow>
        <meshStandardMaterial color="#06b6d4" roughness={0.22} metalness={0.12} />
      </mesh>
      <mesh geometry={slideGeos[1].inner}>
        <meshStandardMaterial color="#e0f2fe" emissive="#22d3ee" emissiveIntensity={0.25} roughness={0.12} />
      </mesh>

      {/* Sea water splash rings at the end of both slides */}
      {SPLASH_SPOTS.map(([sx, sz], idx) => (
        <mesh
          key={`splash-${idx}`}
          ref={(el) => {
            splashRefs.current[idx] = el;
          }}
          position={[sx, SWIM_COVE_BOUNDS.waterSurfaceY + 0.04, sz]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[1.1, 2.2, 24]} />
          <meshBasicMaterial color="#e0f2fe" transparent opacity={0.72} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* Swim Tube Rental Hut & Stacked Beach Floats at x=-67, z=540 */}
      <group position={[TUBE_RACK_POS[0], 0.2, TUBE_RACK_POS[1]]}>
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[5.6, 0.2, 3.8]} />
          <meshStandardMaterial color="#d97706" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.25, -0.8]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 2.2, 1.7]} />
          <meshStandardMaterial color="#0ea5e9" roughness={0.65} />
        </mesh>
        {/* Striped tiki roof awning */}
        <mesh position={[0, 2.65, -0.4]} rotation={[0.14, 0, 0]} castShadow>
          <boxGeometry args={[4.4, 0.25, 2.6]} />
          <meshStandardMaterial color="#facc15" roughness={0.55} />
        </mesh>
        {/* Stacked display swim tubes beside hut */}
        {[
          { y: 0.4, color: '#fb7185', rot: 0 },
          { y: 0.72, color: '#facc15', rot: 0.4 },
          { y: 1.04, color: '#06b6d4', rot: -0.3 },
          { y: 1.36, color: '#f472b6', rot: 0.8 },
        ].map((ring, idx) => (
          <mesh
            key={`rack-ring-${idx}`}
            position={[-2.1, ring.y, 0.8]}
            rotation={[Math.PI / 2, 0, ring.rot]}
            castShadow
          >
            <torusGeometry args={[0.56, 0.18, 12, 24]} />
            <meshStandardMaterial color={ring.color} roughness={0.28} />
          </mesh>
        ))}
        {/* Standing colorful surfboards */}
        {[
          { x: 2.1, color: '#ef4444', tilt: -0.15 },
          { x: 2.55, color: '#10b981', tilt: -0.1 },
          { x: 3.0, color: '#38bdf8', tilt: -0.18 },
        ].map((sb, idx) => (
          <mesh
            key={`surfboard-${idx}`}
            position={[sb.x, 1.2, 0.4]}
            rotation={[sb.tilt, 0.15, 0.08]}
            castShadow
          >
            <capsuleGeometry args={[0.24, 1.65, 6, 12]} />
            <meshStandardMaterial color={sb.color} roughness={0.3} metalness={0.08} />
          </mesh>
        ))}
      </group>

      {/* Beach Umbrellas, Loungers, and Cooler Chests along Sandy Coast */}
      {[
        { x: -78, z: 545, color: '#ef4444' },
        { x: -64, z: 548, color: '#06b6d4' },
        { x: -38, z: 546, color: '#f59e0b' },
        { x: -22, z: 549, color: '#10b981' },
      ].map((umb, idx) => (
        <group key={`beach-umb-${idx}`} position={[umb.x, 0.12, umb.z]}>
          {/* Pole */}
          <mesh position={[0, 1.25, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 2.5, 8]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.4} roughness={0.4} />
          </mesh>
          {/* Canopy */}
          <mesh position={[0, 2.42, 0]} castShadow>
            <coneGeometry args={[1.65, 0.65, 12]} />
            <meshStandardMaterial color={umb.color} roughness={0.62} />
          </mesh>
          {/* Two beach loungers */}
          {[-0.75, 0.75].map((lx) => (
            <group key={`lounger-${idx}-${lx}`} position={[lx, 0.15, 0.6]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.68, 0.14, 1.8]} />
                <meshStandardMaterial color="#fef3c7" roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.2, -0.62]} rotation={[0.45, 0, 0]} castShadow>
                <boxGeometry args={[0.64, 0.12, 0.55]} />
                <meshStandardMaterial color={umb.color} roughness={0.7} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Red & White Coastal Lifeguard Watchtower at x=-27, z=540 */}
      <group position={[-27, 0.15, 540]}>
        {[
          [-0.95, -0.95],
          [0.95, -0.95],
          [-0.95, 0.95],
          [0.95, 0.95],
        ].map(([lx, lz], idx) => (
          <mesh key={`lg-leg-${idx}`} position={[lx, 1.35, lz]} castShadow>
            <boxGeometry args={[0.18, 2.7, 0.18]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.75} />
          </mesh>
        ))}
        <mesh position={[0, 2.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.2, 2.5]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.72} />
        </mesh>
        <mesh position={[0, 3.6, -0.1]} castShadow>
          <boxGeometry args={[2.1, 1.7, 1.9]} />
          <meshStandardMaterial color="#ef4444" roughness={0.55} />
        </mesh>
        <mesh position={[0, 4.68, -0.1]} castShadow>
          <coneGeometry args={[1.65, 0.65, 4]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.6} />
        </mesh>
        {/* Orange life preserver ring on front rail */}
        <mesh position={[0, 3.25, 1.15]} castShadow>
          <torusGeometry args={[0.32, 0.09, 10, 20]} />
          <meshStandardMaterial color="#f97316" roughness={0.4} />
        </mesh>
      </group>

      {/* Beach Volleyball Net at x=-85, z=543 */}
      <group position={[-85, 0.12, 543]}>
        {[-3.6, 3.6].map((px) => (
          <mesh key={`vball-post-${px}`} position={[px, 1.15, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.08, 2.3, 8]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 1.65, 0]}>
          <boxGeometry args={[7.1, 0.85, 0.04]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.65} wireframe />
        </mesh>
        <mesh position={[0.4, 0.25, 0.4]} castShadow>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshStandardMaterial color="#facc15" roughness={0.5} />
        </mesh>
      </group>

      {/* 7 Interactive Bobbing & Paddleable Ocean Swim Tubes in the Sea */}
      {BEACH_SWIM_TUBES.map((tube) => (
        <group
          key={tube.id}
          ref={(el) => {
            tubeRefs.current[tube.id] = el;
          }}
          position={[tube.x, SWIM_COVE_BOUNDS.waterSurfaceY + 0.1, tube.z]}
          rotation={[0, tube.yaw, 0]}
        >
          {/* Inflatable main donut ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <torusGeometry args={[tube.radius, tube.tubeRadius, 16, 32]} />
            <meshStandardMaterial color={tube.primaryColor} roughness={0.22} metalness={0.08} />
          </mesh>
          {/* High-contrast inner stripe ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[tube.radius, tube.tubeRadius * 0.56, 10, 28]} />
            <meshStandardMaterial color={tube.stripeColor} roughness={0.28} />
          </mesh>
          {/* Grab handles left/right */}
          {[-1, 1].map((side) => (
            <mesh key={`handle-${side}`} position={[side * (tube.radius + 0.08), 0.18, 0]}>
              <boxGeometry args={[0.08, 0.08, 0.26]} />
              <meshStandardMaterial color="#0f172a" roughness={0.5} />
            </mesh>
          ))}
          {/* Optional Flamingo head/neck & tail on the flamingo ring */}
          {tube.hasFlamingo && (
            <>
              <mesh position={[0, 0.52, tube.radius * 0.86]} rotation={[-0.25, 0, 0]} castShadow>
                <cylinderGeometry args={[0.09, 0.14, 0.78, 10]} />
                <meshStandardMaterial color="#f472b6" roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.9, tube.radius * 0.98]} castShadow>
                <sphereGeometry args={[0.14, 10, 10]} />
                <meshStandardMaterial color="#f472b6" roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.88, tube.radius * 1.15]} rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.07, 0.18, 8]} />
                <meshStandardMaterial color="#0f172a" roughness={0.3} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}
