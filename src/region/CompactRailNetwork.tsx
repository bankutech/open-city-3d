import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { frameAt } from '../freecity/expressService';
import { regionHeight, type RegionService, type ServiceId } from './compactRegion';
import {
  COACH_SPECS,
  getCenteredTrainArc,
  getConsistFrames,
  getDoorOpenAmount,
  getPlatformTransform,
  getServiceTelemetry,
  getStationRamp,
  t2SegmentKind,
  yawForHeading,
  type PlatformPlacement,
} from './regionRuntime';
import { useCompactPbrMaps } from './compactPbr';
import { useCompactRegionStore } from './useCompactRegionStore';

const RAIL_GAUGE = 1.435;
const SLEEPER_SPACING = 2.6;

function createSignTexture(title: string, subtitle: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 18, canvas.height);
    ctx.fillRect(0, canvas.height - 8, canvas.width, 8);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(title.slice(0, 28), 32, 48);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '22px monospace';
    ctx.fillText(subtitle.slice(0, 38), 32, 92);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function ProceduralCoachFallback({ serviceId }: { serviceId: ServiceId }) {
  const spec = COACH_SPECS[serviceId];
  return (
    <group>
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[spec.length, 0.22, spec.width]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.55, 0]}>
        <boxGeometry args={[spec.length, 0.78, spec.width * 0.96]} />
        <meshStandardMaterial color={serviceId === 'T1' ? '#0f172a' : '#e2e8f0'} roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.62, spec.width * 0.49]}>
        <boxGeometry args={[spec.length * 0.96, 0.18, 0.04]} />
        <meshStandardMaterial color={spec.accentColor} emissive={spec.accentColor} emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 1.62, -spec.width * 0.49]}>
        <boxGeometry args={[spec.length * 0.96, 0.18, 0.04]} />
        <meshStandardMaterial color={spec.accentColor} emissive={spec.accentColor} emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 3.62, 0]}>
        <boxGeometry args={[spec.length, 0.32, spec.width * 0.94]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
    </group>
  );
}

function StationAssembly({
  service,
  stopIndex,
}: {
  service: RegionService;
  stopIndex: number;
}) {
  const spec = COACH_SPECS[service.id];
  const lowGraphics = useCompactRegionStore((s) => s.lowGraphics);
  const concreteMaps = useCompactPbrMaps('brushed_concrete', 6, 1, !lowGraphics);
  const platform: PlatformPlacement = useMemo(
    () => getPlatformTransform(service, stopIndex, 'right'),
    [service, stopIndex],
  );
  const surfaceY = useMemo(() => regionHeight(platform.trackX, platform.trackZ), [platform]);
  const signTex = useMemo(
    () => createSignTexture(platform.name, `${service.id} · STOP ${stopIndex + 1}/${service.stops.length}`, spec.accentColor),
    [platform.name, service.id, service.stops.length, stopIndex, spec.accentColor],
  );

  useEffect(() => () => signTex.dispose(), [signTex]);

  const isUnderground = service.id === 'T1';
  const shaftHeight = Math.abs(surfaceY - platform.cy);
  const shaftCenterY = (surfaceY + platform.cy) / 2;
  const ramp = useMemo(() => getStationRamp(service, stopIndex), [service, stopIndex]);
  const rampMidX = (ramp.startX + ramp.endX) / 2;
  const rampMidY = (ramp.startY + ramp.endY) / 2;
  const rampMidZ = (ramp.startZ + ramp.endZ) / 2;
  const rampSlopeAngle = Math.atan2(ramp.endY - ramp.startY, ramp.length);
  const rampHypot = Math.hypot(ramp.length, ramp.endY - ramp.startY);

  return (
    <group name={`station-${service.id}-${platform.stopId}`}>
      <group position={[platform.cx, platform.cy, platform.cz]} rotation={[0, platform.yaw, 0]}>
        <mesh position={[0, -0.55, 0]} receiveShadow>
          <boxGeometry args={[platform.length, 1.1, platform.width]} />
          <meshStandardMaterial
            color={concreteMaps ? '#d1d5db' : '#64748b'}
            map={concreteMaps?.map ?? null}
            normalMap={concreteMaps?.normalMap ?? null}
            roughnessMap={concreteMaps?.roughnessMap ?? null}
            roughness={0.84}
          />
        </mesh>
        <mesh position={[0, 0.03, -platform.width / 2 + 0.38]}>
          <boxGeometry args={[platform.length, 0.06, 0.42]} />
          <meshStandardMaterial color="#eab308" emissive="#eab308" emissiveIntensity={0.25} roughness={0.6} />
        </mesh>
        <mesh position={[0, 3.6, 0]}>
          <boxGeometry args={[platform.length * 0.9, 0.24, platform.width + 0.6]} />
          <meshStandardMaterial color="#1e293b" roughness={0.55} />
        </mesh>
        <mesh position={[0, 3.44, 0]}>
          <boxGeometry args={[platform.length * 0.82, 0.08, 0.5]} />
          <meshStandardMaterial color="#f8fafc" emissive="#e0f2fe" emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[0, 3.05, platform.width / 2 - 0.12]}>
          <boxGeometry args={[4.2, 0.88, 0.12]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
        <mesh position={[0, 3.05, -platform.width / 2 + 0.8]} rotation={[0, Math.PI, 0]}>
          <boxGeometry args={[3.6, 0.78, 0.1]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
        <pointLight position={[-platform.length * 0.25, 3.0, 0]} intensity={28} distance={48} decay={1.5} color="#e0f2fe" />
        <pointLight position={[platform.length * 0.25, 3.0, 0]} intensity={28} distance={48} decay={1.5} color="#e0f2fe" />
      </group>

      <mesh
        position={[rampMidX, rampMidY - 0.14, rampMidZ]}
        rotation={[0, ramp.yaw, rampSlopeAngle]}
        name={`ramp-${service.id}-${platform.stopId}`}
      >
        <boxGeometry args={[rampHypot, 0.28, ramp.width]} />
        <meshStandardMaterial color="#475569" roughness={0.85} />
      </mesh>
      <mesh
        position={[rampMidX, rampMidY + 0.55, rampMidZ]}
        rotation={[0, ramp.yaw, rampSlopeAngle]}
      >
        <boxGeometry args={[rampHypot, 0.08, ramp.width + 0.16]} />
        <meshStandardMaterial color={spec.accentColor} emissive={spec.accentColor} emissiveIntensity={0.25} wireframe />
      </mesh>

      {isUnderground ? (
        <>
          <group position={[platform.trackX, platform.cy + 1.8, platform.trackZ]} rotation={[0, platform.yaw, 0]}>
            <mesh position={[0, 0, -spec.width / 2 - 1.2]}>
              <boxGeometry args={[platform.length + 14, 6.2, 0.6]} />
              <meshStandardMaterial color="#334155" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0, spec.width / 2 + platform.width + 0.9]}>
              <boxGeometry args={[platform.length + 14, 6.2, 0.6]} />
              <meshStandardMaterial color="#334155" roughness={0.92} />
            </mesh>
            <mesh position={[0, 3.1, platform.width / 2]}>
              <boxGeometry args={[platform.length + 14, 0.6, spec.width + platform.width + 3.2]} />
              <meshStandardMaterial color="#1e293b" roughness={0.9} />
            </mesh>
            <mesh position={[0, -2.9, platform.width / 2]}>
              <boxGeometry args={[platform.length + 14, 0.5, spec.width + platform.width + 3.2]} />
              <meshStandardMaterial color="#1f2937" roughness={0.95} />
            </mesh>
          </group>
          <mesh position={[platform.cx, shaftCenterY, platform.cz]}>
            <boxGeometry args={[6, shaftHeight, 6]} />
            <meshStandardMaterial color="#1e293b" roughness={0.7} />
          </mesh>
          <group position={[platform.cx, surfaceY, platform.cz]}>
            <mesh position={[0, 2.2, 0]}>
              <boxGeometry args={[10, 4.4, 8]} />
              <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.35} />
            </mesh>
            <mesh position={[0, 4.6, 0]}>
              <boxGeometry args={[10.8, 0.45, 8.8]} />
              <meshStandardMaterial color={spec.accentColor} emissive={spec.accentColor} emissiveIntensity={0.65} />
            </mesh>
          </group>
        </>
      ) : (
        <mesh position={[platform.cx, shaftCenterY, platform.cz]}>
          <boxGeometry args={[5.2, shaftHeight, 5.2]} />
          <meshStandardMaterial color="#475569" roughness={0.75} />
        </mesh>
      )}
    </group>
  );
}

function RailInfrastructure({ service }: { service: RegionService }) {
  const spec = COACH_SPECS[service.id];
  const sleeperRef = useRef<THREE.InstancedMesh>(null);
  const lightRef = useRef<THREE.InstancedMesh>(null);
  const wallLightRef = useRef<THREE.InstancedMesh>(null);
  const ribRef = useRef<THREE.InstancedMesh>(null);
  const pierRef = useRef<THREE.InstancedMesh>(null);

  const railGeos = useMemo(() => {
    return [-RAIL_GAUGE / 2, RAIL_GAUGE / 2].map((off) => {
      const vecs = service.points.map(([x, z], i) => {
        const a = service.points[Math.max(0, i - 1)];
        const b = service.points[Math.min(service.points.length - 1, i + 1)];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const len = Math.hypot(dx, dz) || 1;
        return new THREE.Vector3(x - (dz / len) * off, spec.trackY + 0.08, z + (dx / len) * off);
      });
      const curve = new THREE.CatmullRomCurve3(vecs, false, 'centripetal');
      return new THREE.TubeGeometry(curve, Math.min(700, Math.round(service.length / 8)), 0.08, 6, false);
    });
  }, [service, spec.trackY]);

  const deckGeo = useMemo(() => {
    const positions: number[] = [];
    const indices: number[] = [];
    const halfW = service.id === 'T1' ? 3.2 : 3.4;
    for (let i = 0; i < service.points.length; i++) {
      const prev = service.points[Math.max(0, i - 1)];
      const next = service.points[Math.min(service.points.length - 1, i + 1)];
      const dx = next[0] - prev[0];
      const dz = next[1] - prev[1];
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len;
      const nz = dx / len;
      const [x, z] = service.points[i];
      const y = spec.trackY - 0.14;
      positions.push(x + nx * halfW, y, z + nz * halfW);
      positions.push(x - nx * halfW, y, z - nz * halfW);
      if (i < service.points.length - 1) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, [service, spec.trackY]);

  const tunnelShellGeo = useMemo(() => {
    const positions: number[] = [];
    const indices: number[] = [];
    const halfW = 4.2;
    const floorY = spec.trackY - 0.25;
    const ceilY = spec.trackY + 5.1;

    const addBoxRing = (segPts: readonly (readonly [number, number])[]) => {
      const base = positions.length / 3;
      for (let i = 0; i < segPts.length; i++) {
        const prev = segPts[Math.max(0, i - 1)];
        const next = segPts[Math.min(segPts.length - 1, i + 1)];
        const dx = next[0] - prev[0];
        const dz = next[1] - prev[1];
        const len = Math.hypot(dx, dz) || 1;
        const nx = -dz / len;
        const nz = dx / len;
        const [x, z] = segPts[i];
        positions.push(x + nx * halfW, floorY, z + nz * halfW);
        positions.push(x + nx * halfW, ceilY, z + nz * halfW);
        positions.push(x - nx * halfW, ceilY, z - nz * halfW);
        positions.push(x - nx * halfW, floorY, z - nz * halfW);
      }
      for (let i = 0; i < segPts.length - 1; i++) {
        const a = base + i * 4;
        const b = a + 4;
        for (let k = 0; k < 4; k++) {
          const nk = (k + 1) % 4;
          indices.push(a + k, b + k, a + nk, a + nk, b + k, b + nk);
        }
      }
    };

    if (service.id === 'T1') {
      addBoxRing(service.points);
    } else {
      let current: [number, number][] = [];
      for (let s = 0; s <= service.length; s += 20) {
        const f = frameAt(service.points, s);
        if (t2SegmentKind(f.x, f.z) === 'tunnel') {
          current.push([f.x, f.z]);
        } else if (current.length >= 2) {
          addBoxRing(current);
          current = [];
        } else {
          current = [];
        }
      }
      if (current.length >= 2) addBoxRing(current);
    }

    if (positions.length === 0) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, [service, spec.trackY]);

  const sleepers = useMemo(() => {
    const out: { x: number; z: number; yaw: number }[] = [];
    for (let s = 0; s <= service.length; s += SLEEPER_SPACING) {
      const f = frameAt(service.points, s);
      out.push({ x: f.x, z: f.z, yaw: yawForHeading(f.headingX, f.headingZ) });
    }
    return out;
  }, [service]);

  const tunnelSamples = useMemo(() => {
    const lights: { x: number; z: number; yaw: number }[] = [];
    const wallLights: { x: number; z: number; yaw: number }[] = [];
    const ribs: { x: number; z: number; yaw: number }[] = [];
    for (let s = 0; s <= service.length; s += 18) {
      const f = frameAt(service.points, s);
      if (service.id === 'T1' || t2SegmentKind(f.x, f.z) === 'tunnel') {
        const yaw = yawForHeading(f.headingX, f.headingZ);
        const rx = -f.headingZ;
        const rz = f.headingX;
        wallLights.push({ x: f.x + rx * 3.92, z: f.z + rz * 3.92, yaw });
        wallLights.push({ x: f.x - rx * 3.92, z: f.z - rz * 3.92, yaw });
        if (s % 24 < 18) {
          lights.push({ x: f.x, z: f.z, yaw });
          ribs.push({ x: f.x, z: f.z, yaw });
        }
      }
    }
    return { lights, wallLights, ribs };
  }, [service]);

  const piers = useMemo(() => {
    if (service.id !== 'T2') return [];
    const out: { x: number; y: number; z: number; h: number }[] = [];
    for (let s = 18; s < service.length; s += 42) {
      const f = frameAt(service.points, s);
      if (t2SegmentKind(f.x, f.z) !== 'viaduct') continue;
      const ground = regionHeight(f.x, f.z);
      const h = Math.max(1.2, spec.trackY - 0.2 - (ground - 1.5));
      out.push({ x: f.x, y: spec.trackY - 0.2 - h / 2, z: f.z, h });
    }
    return out;
  }, [service, spec.trackY]);

  useLayoutEffect(() => {
    const m = new THREE.Object3D();
    if (sleeperRef.current) {
      sleepers.forEach((sl, i) => {
        m.position.set(sl.x, spec.trackY - 0.02, sl.z);
        m.rotation.set(0, sl.yaw, 0);
        m.scale.set(1, 1, 1);
        m.updateMatrix();
        sleeperRef.current!.setMatrixAt(i, m.matrix);
      });
      sleeperRef.current.instanceMatrix.needsUpdate = true;
      sleeperRef.current.computeBoundingSphere();
    }
    if (lightRef.current && tunnelSamples.lights.length > 0) {
      tunnelSamples.lights.forEach((l, i) => {
        m.position.set(l.x, spec.trackY + 4.82, l.z);
        m.rotation.set(0, l.yaw, 0);
        m.scale.set(1, 1, 1);
        m.updateMatrix();
        lightRef.current!.setMatrixAt(i, m.matrix);
      });
      lightRef.current.instanceMatrix.needsUpdate = true;
      lightRef.current.computeBoundingSphere();
    }
    if (wallLightRef.current && tunnelSamples.wallLights.length > 0) {
      tunnelSamples.wallLights.forEach((wl, i) => {
        m.position.set(wl.x, spec.trackY + 2.35, wl.z);
        m.rotation.set(0, wl.yaw, 0);
        m.scale.set(1, 1, 1);
        m.updateMatrix();
        wallLightRef.current!.setMatrixAt(i, m.matrix);
      });
      wallLightRef.current.instanceMatrix.needsUpdate = true;
      wallLightRef.current.computeBoundingSphere();
    }
    if (ribRef.current && tunnelSamples.ribs.length > 0) {
      tunnelSamples.ribs.forEach((r, i) => {
        m.position.set(r.x, spec.trackY + 2.4, r.z);
        m.rotation.set(0, r.yaw, 0);
        m.scale.set(1, 1, 1);
        m.updateMatrix();
        ribRef.current!.setMatrixAt(i, m.matrix);
      });
      ribRef.current.instanceMatrix.needsUpdate = true;
      ribRef.current.computeBoundingSphere();
    }
    if (pierRef.current && piers.length > 0) {
      piers.forEach((p, i) => {
        m.position.set(p.x, p.y, p.z);
        m.rotation.set(0, 0, 0);
        m.scale.set(1, p.h, 1);
        m.updateMatrix();
        pierRef.current!.setMatrixAt(i, m.matrix);
      });
      pierRef.current.instanceMatrix.needsUpdate = true;
      pierRef.current.computeBoundingSphere();
    }
  }, [sleepers, tunnelSamples, piers, spec.trackY]);

  useEffect(() => {
    return () => {
      railGeos.forEach((g) => g.dispose());
      deckGeo.dispose();
      tunnelShellGeo?.dispose();
    };
  }, [railGeos, deckGeo, tunnelShellGeo]);

  return (
    <group name={`rail-infra-${service.id}`}>
      {railGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo}>
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.28} />
        </mesh>
      ))}
      <mesh geometry={deckGeo}>
        <meshStandardMaterial color="#475569" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh ref={sleeperRef} args={[undefined, undefined, sleepers.length]} frustumCulled={false}>
        <boxGeometry args={[0.28, 0.14, 2.5]} />
        <meshStandardMaterial color="#5c4d3c" roughness={0.92} />
      </instancedMesh>
      {tunnelShellGeo && (
        <mesh geometry={tunnelShellGeo}>
          <meshStandardMaterial color="#2c3440" roughness={0.94} side={THREE.DoubleSide} />
        </mesh>
      )}
      {tunnelSamples.lights.length > 0 && (
        <instancedMesh ref={lightRef} args={[undefined, undefined, tunnelSamples.lights.length]} frustumCulled={false}>
          <boxGeometry args={[5.5, 0.14, 0.42]} />
          <meshStandardMaterial
            color="#fef9c3"
            emissive={service.id === 'T1' ? '#bae6fd' : '#fde68a'}
            emissiveIntensity={1.9}
          />
        </instancedMesh>
      )}
      {tunnelSamples.wallLights.length > 0 && (
        <instancedMesh ref={wallLightRef} args={[undefined, undefined, tunnelSamples.wallLights.length]} frustumCulled={false}>
          <boxGeometry args={[2.8, 0.24, 0.16]} />
          <meshStandardMaterial
            color="#e0f2fe"
            emissive={service.id === 'T1' ? '#22d3ee' : '#fbbf24'}
            emissiveIntensity={2.2}
          />
        </instancedMesh>
      )}
      {tunnelSamples.ribs.length > 0 && (
        <instancedMesh ref={ribRef} args={[undefined, undefined, tunnelSamples.ribs.length]} frustumCulled={false}>
          <boxGeometry args={[0.45, 5.2, 8.1]} />
          <meshStandardMaterial color="#1f2937" roughness={0.88} wireframe />
        </instancedMesh>
      )}
      {piers.length > 0 && (
        <instancedMesh ref={pierRef} args={[undefined, undefined, piers.length]} frustumCulled={false}>
          <boxGeometry args={[2.2, 1, 2.2]} />
          <meshStandardMaterial color="#64748b" roughness={0.88} />
        </instancedMesh>
      )}
      {service.stops.map((st, idx) => (
        <StationAssembly key={st.id} service={service} stopIndex={idx} />
      ))}
    </group>
  );
}

function TrainConsist({ service }: { service: RegionService }) {
  const spec = COACH_SPECS[service.id];
  const carRefs = useRef<(THREE.Group | null)[]>([]);
  const doorLampRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const doorLeftRefs = useRef<(THREE.Mesh | null)[]>([]);
  const doorRightRefs = useRef<(THREE.Mesh | null)[]>([]);
  const [template, setTemplate] = useState<THREE.Object3D | null>(null);
  const lastTelemetryRef = useRef(0);
  const simTimeRef = useRef(0);

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();
    loader.load(
      spec.glbUrl,
      (gltf) => {
        if (!active) return;
        setTemplate(gltf.scene);
      },
      undefined,
      () => {
        if (active) setTemplate(null);
      },
    );
    return () => {
      active = false;
    };
  }, [spec.glbUrl]);

  const clonedCars = useMemo(() => {
    if (!template) return null;
    return Array.from({ length: spec.carCount }, () => template.clone(true));
  }, [template, spec.carCount]);

  useFrame((_, delta) => {
    const store = useCompactRegionStore.getState();
    simTimeRef.current += Math.min(delta, 0.1) * store.timeScale;
    const t = simTimeRef.current + store.timeOffset;
    const dest = store.journey?.serviceId === service.id ? store.journey.destination : null;
    const telemetry = getServiceTelemetry(service, t, dest);
    const doorRatio = getDoorOpenAmount(service, t);
    const centeredArc = getCenteredTrainArc(service, telemetry.arc);
    const frames = getConsistFrames(service, centeredArc, telemetry.direction);

    for (let i = 0; i < frames.length; i++) {
      const grp = carRefs.current[i];
      if (!grp) continue;
      const cf = frames[i];
      grp.position.set(cf.x, cf.y, cf.z);
      grp.rotation.set(0, cf.yaw, 0);
      const lamp = doorLampRefs.current[i];
      if (lamp) {
        lamp.color.set(doorRatio > 0.85 ? '#10b981' : doorRatio > 0.05 ? '#38bdf8' : '#f59e0b');
        lamp.emissive.set(doorRatio > 0.85 ? '#10b981' : doorRatio > 0.05 ? '#38bdf8' : '#f59e0b');
      }
      const dLeft = doorLeftRefs.current[i];
      const dRight = doorRightRefs.current[i];
      const slide = doorRatio * 0.62;
      if (dLeft) dLeft.position.x = -0.36 - slide;
      if (dRight) dRight.position.x = 0.36 + slide;
    }

    if (performance.now() - lastTelemetryRef.current > 100) {
      lastTelemetryRef.current = performance.now();
      store.setTelemetry(service.id, telemetry);
      store.setDoorOpenRatio(service.id, doorRatio);
    }
  });

  return (
    <group name={`train-${service.id}`}>
      {Array.from({ length: spec.carCount }).map((_, i) => (
        <group
          key={i}
          ref={(el) => {
            carRefs.current[i] = el;
          }}
          name={`train-${service.id}-car-${i}`}
        >
          {clonedCars ? (
            <primitive object={clonedCars[i]} />
          ) : (
            <ProceduralCoachFallback serviceId={service.id} />
          )}
          <mesh
            ref={(el) => {
              doorLeftRefs.current[i] = el;
            }}
            position={[-0.36, 2.22, spec.width / 2 + 0.06]}
          >
            <boxGeometry args={[0.68, 1.9, 0.06]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.35} transparent opacity={0.85} />
          </mesh>
          <mesh
            ref={(el) => {
              doorRightRefs.current[i] = el;
            }}
            position={[0.36, 2.22, spec.width / 2 + 0.06]}
          >
            <boxGeometry args={[0.68, 1.9, 0.06]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.35} transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 3.35, spec.width / 2 + 0.08]}>
            <boxGeometry args={[1.4, 0.16, 0.08]} />
            <meshStandardMaterial
              ref={(el) => {
                doorLampRefs.current[i] = el;
              }}
              color="#10b981"
              emissive="#10b981"
              emissiveIntensity={1.6}
            />
          </mesh>
          <pointLight
            position={[0, 2.9, 0]}
            intensity={service.id === 'T1' ? 14 : 9}
            distance={18}
            decay={1.4}
            color="#fff7ed"
          />
        </group>
      ))}
    </group>
  );
}

export function CompactRailNetwork({
  services,
}: {
  services: readonly [RegionService, RegionService];
}) {
  return (
    <group name="compact-rail-network">
      {services.map((svc) => (
        <group key={svc.id}>
          <RailInfrastructure service={svc} />
          <TrainConsist service={svc} />
        </group>
      ))}
    </group>
  );
}
