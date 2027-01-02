import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { buildExpressFromCore, frameAt, arcPositionOf } from '../freecity/expressService';
import { platformPlacements, PLATFORM_LENGTH_M, PLATFORM_WIDTH_M } from '../freecity/expressGeometry';
import { ExpressCoach } from './ExpressCoach';
import { expressStateAt } from '../freecity/expressRuntime';
import type { Pt } from '../freecity/geom';

const TRACK_Y = 0.6;
const CAR_LENGTH = 22;
const CAR_COUNT = 4;
const CAR_HEIGHT = 3.4;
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
  const sleeperMesh = useRef<THREE.InstancedMesh>(null);
  const carRefs = useRef<(THREE.Group | null)[]>([]);

  const sleepers = useMemo(() => {
    const items: { x: number; z: number; yaw: number }[] = [];
    const len = trackLength;
    for (let s = 0; s < len; s += SLEEPER_SPACING) {
      const f = frameAt(track.pts, s);
      items.push({ x: f.x, z: f.z, yaw: yawFor(f.headingX, f.headingZ) });
    }
    return items;
  }, []);

  useLayoutEffect(() => { const mesh=sleeperMesh.current; if(!mesh)return; const m=new THREE.Object3D(); sleepers.forEach((sl,i)=>{m.position.set(sl.x,TRACK_Y+.02,sl.z);m.rotation.set(0,sl.yaw,0);m.updateMatrix();mesh.setMatrixAt(i,m.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere(); },[sleepers]);
  const railGeometries = useMemo(() => [-RAIL_GAUGE / 2, RAIL_GAUGE / 2].map((off) => {
    const pointList = track.pts.map(([x,z], i) => { const a=track.pts[Math.max(0,i-1)], b=track.pts[Math.min(track.pts.length-1,i+1)], dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz)||1; return new THREE.Vector3(x-dz/len*off,TRACK_Y+.08,z+dx/len*off); });
    const curve = new THREE.CatmullRomCurve3(pointList, false, 'centripetal');
    return new THREE.TubeGeometry(curve, 400, 0.07, 6, false);
  }), []);


  useFrame((state) => {
    const st = expressStateAt(state.clock.elapsedTime);
    for (let c = 0; c < CAR_COUNT; c++) {
      const g = carRefs.current[c];
      if (!g) continue;
      const s = Math.max(0, Math.min(trackLength, st.s - c * (CAR_LENGTH + 1)));
      const f = frameAt(track.pts as Pt[], s);
      g.position.set(f.x, TRACK_Y + CAR_HEIGHT / 2 + 0.25, f.z);
      g.rotation.set(0, yawFor(f.headingX, f.headingZ), 0);
    }
  });

  return (
    <group>
      {railGeometries.map((geo, r) => (
        <mesh key={`rail-${r}`} geometry={geo}>
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <instancedMesh ref={sleeperMesh} args={[undefined,undefined,sleepers.length]}><boxGeometry args={[.3,.14,2.6]}/><meshStandardMaterial color="#6b5a45" roughness={.9}/></instancedMesh>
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
          <ExpressCoach cabin={c===0} />
        </group>
      ))}
    </group>
  );
}
