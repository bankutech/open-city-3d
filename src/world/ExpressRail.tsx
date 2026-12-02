import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { buildExpressFromCore, frameAt, trainStateAt, arcPositionOf } from '../freecity/expressService';
import { platformPlacements, PLATFORM_LENGTH_M, PLATFORM_WIDTH_M } from '../freecity/expressGeometry';
import type { Pt } from '../freecity/geom';

const TRACK_Y = 0.6;
const CAR_LENGTH = 22;
const CAR_COUNT = 4;
const CAR_HEIGHT = 3.4;
const CAR_WIDTH = 3;
const SLEEPER_SPACING = 2.2;
const RAIL_GAUGE = 1.435;

const { track, stations, schedule } = buildExpressFromCore(17);
const trackLength = schedule.length;
const arcs = stations.map((st) => arcPositionOf(track.pts, st.x, st.z));
const platforms = platformPlacements(track.pts, stations, arcs);

function yawFor(hx: number, hz: number) {
  return Math.atan2(-hz, hx);
}

export function ExpressRail() {
  const carRefs = useRef<(THREE.Group | null)[]>([]);
  const doorRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  const sleepers = useMemo(() => {
    const items: { x: number; z: number; yaw: number }[] = [];
    const len = trackLength;
    for (let s = 0; s < len; s += SLEEPER_SPACING) {
      const f = frameAt(track.pts, s);
      items.push({ x: f.x, z: f.z, yaw: yawFor(f.headingX, f.headingZ) });
    }
    return items;
  }, []);

  const railGeometries = useMemo(() => [-RAIL_GAUGE / 2, RAIL_GAUGE / 2].map((off) => {
    const curve = new THREE.CatmullRomCurve3(track.pts.map(([x, z]) => new THREE.Vector3(x, TRACK_Y + 0.08, z + off)));
    return new THREE.TubeGeometry(curve, 400, 0.07, 6, false);
  }), []);


  useFrame((state) => {
    const st = trainStateAt(schedule, state.clock.elapsedTime);
    for (let c = 0; c < CAR_COUNT; c++) {
      const g = carRefs.current[c];
      if (!g) continue;
      const s = Math.max(0, Math.min(trackLength, st.s - c * (CAR_LENGTH + 1)));
      const f = frameAt(track.pts as Pt[], s);
      g.position.set(f.x, TRACK_Y + CAR_HEIGHT / 2 + 0.25, f.z);
      g.rotation.set(0, yawFor(f.headingX, f.headingZ), 0);
    }
    const mat = doorRefs.current[0];
    if (mat) mat.emissiveIntensity = st.doorsOpen ? 1.4 : 0.05;
  });

  return (
    <group>
      {railGeometries.map((geo, r) => (
        <mesh key={`rail-${r}`} geometry={geo}>
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {sleepers.map((sl, i) => (
        <mesh key={`sleeper-${i}`} position={[sl.x, TRACK_Y + 0.02, sl.z]} rotation={[0, sl.yaw, 0]}>
          <boxGeometry args={[2.6, 0.14, 0.3]} />
          <meshStandardMaterial color="#6b5a45" roughness={0.9} />
        </mesh>
      ))}
      {platforms.map((p) => (
        <group key={`platform-${p.stationIndex}-${p.side}`} position={[p.cx, 0, p.cz]} rotation={[0, -p.rot, 0]}>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[PLATFORM_LENGTH_M, 1.1, PLATFORM_WIDTH_M]} />
            <meshStandardMaterial color="#9ca3af" roughness={0.8} />
          </mesh>
          <mesh position={[0, 3.2, 0]}>
            <boxGeometry args={[PLATFORM_LENGTH_M, 0.25, PLATFORM_WIDTH_M + 2]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.6} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: CAR_COUNT }).map((_, c) => (
        <group key={`car-${c}`} ref={(el) => { carRefs.current[c] = el; }}>
          <mesh>
            <boxGeometry args={[CAR_LENGTH, CAR_HEIGHT, CAR_WIDTH]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, CAR_WIDTH / 2 + 0.01]}>
            <boxGeometry args={[CAR_LENGTH - 2, 0.5, 0.05]} />
            <meshStandardMaterial color="#e76f51" />
          </mesh>
          <mesh position={[CAR_LENGTH / 2 - 1.5, 0.2, CAR_WIDTH / 2 + 0.03]}>
            <boxGeometry args={[1.2, 0.8, 0.05]} />
            <meshStandardMaterial ref={(m) => { if (c === 0) doorRefs.current[0] = m; }} color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.05} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
