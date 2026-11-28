import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';

const YACHT_ROUTES = [
  { cx: 180, cz: 785, rx: 165, rz: 48, speed: 0.14, phase: 0.2, hull: '#f8fafc', sail: '#fef3c7' },
  { cx: 430, cz: 710, rx: 110, rz: 52, speed: -0.17, phase: 2.1, hull: '#0f766e', sail: '#e0f2fe' },
  { cx: -60, cz: 725, rx: 90, rz: 44, speed: 0.18, phase: 4.3, hull: '#1e3a8a', sail: '#ffffff' },
] as const;

interface BirdAgent {
  cx: number;
  cz: number;
  r: number;
  y: number;
  speed: number;
  phase: number;
  flapSpeed: number;
  scale: number;
  color: string;
}

function createBirds(): BirdAgent[] {
  const out: BirdAgent[] = [];
  // 12 Harbor & Waterfront Seagulls
  for (let i = 0; i < 12; i++) {
    out.push({
      cx: -140 + (i % 6) * 115,
      cz: 540 + Math.floor(i / 6) * 85,
      r: 22 + (i % 4) * 11,
      y: 22 + (i % 4) * 6,
      speed: (i % 2 === 0 ? 1 : -1) * (0.4 + (i % 3) * 0.11),
      phase: i * 1.15,
      flapSpeed: 9.2 + (i % 3) * 1.1,
      scale: 1.05 + (i % 3) * 0.12,
      color: i % 3 === 0 ? '#f8fafc' : '#e2e8f0',
    });
  }
  // 10 Downtown Park & Plaza Birds
  const parkHubs = [
    [-120, 120],
    [240, 360],
    [0, 165],
    [-360, 120],
    [180, -60],
  ];
  for (let i = 0; i < 10; i++) {
    const [hx, hz] = parkHubs[i % parkHubs.length];
    out.push({
      cx: hx + ((i % 2 === 0 ? -1 : 1) * 16),
      cz: hz + ((i % 3) - 1) * 14,
      r: 18 + (i % 3) * 9,
      y: 20 + (i % 4) * 5,
      speed: (i % 2 === 0 ? 1 : -1) * (0.52 + (i % 3) * 0.1),
      phase: i * 0.9,
      flapSpeed: 10.8 + (i % 3) * 1.2,
      scale: 0.85 + (i % 2) * 0.15,
      color: i % 2 === 0 ? '#cbd5e1' : '#64748b',
    });
  }
  // 8 Airport Coastline Seabirds (east of runways, clear of approach)
  for (let i = 0; i < 8; i++) {
    out.push({
      cx: -610 + (i % 2) * 95,
      cz: -260 + i * 75,
      r: 28 + (i % 3) * 12,
      y: 34 + (i % 4) * 7,
      speed: (i % 2 === 0 ? 1 : -1) * 0.36,
      phase: i * 1.4,
      flapSpeed: 8.6 + (i % 2) * 1.1,
      scale: 1.15,
      color: '#f1f5f9',
    });
  }
  // 8 High Skyline Soaring Birds (near Downtown & East Drift coast)
  for (let i = 0; i < 8; i++) {
    out.push({
      cx: 120 + (i % 4) * 145,
      cz: -140 + Math.floor(i / 4) * 240,
      r: 45 + (i % 3) * 18,
      y: 66 + (i % 3) * 12,
      speed: 0.32 + (i % 2) * 0.08,
      phase: i * 0.65,
      flapSpeed: 7.4 + (i % 3) * 0.9,
      scale: 1.35,
      color: i % 2 === 0 ? '#e2e8f0' : '#475569',
    });
  }
  return out;
}

function makeAirshipBannerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
    grad.addColorStop(0, '#071426');
    grad.addColorStop(0.18, '#0c2340');
    grad.addColorStop(0.5, '#0f2d52');
    grad.addColorStop(0.82, '#0c2340');
    grad.addColorStop(1, '#071426');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top & bottom aviation accent stripes
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 12, canvas.width, 16);
    ctx.fillRect(0, canvas.height - 28, canvas.width, 16);
    ctx.fillStyle = '#ffc23a';
    ctx.fillRect(0, 32, canvas.width, 6);
    ctx.fillRect(0, canvas.height - 38, canvas.width, 6);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 116px "Segoe UI", Arial, sans-serif';
    ctx.fillText('FreeCity', canvas.width * 0.5, 114);

    ctx.fillStyle = '#ffc23a';
    ctx.font = '700 28px monospace';
    ctx.fillText('WELCOME TO FREECITY · SKYLINE AIRSHIP', canvas.width * 0.5, 192);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function AmbientLifeSystem() {
  const activeInteriorId = useGameStore((s) => s.activeInteriorId);
  const yachtRefs = useRef<(THREE.Group | null)[]>([]);
  const heliRef = useRef<THREE.Group>(null);
  const rotorRef = useRef<THREE.Mesh>(null);
  const tailRotorRef = useRef<THREE.Mesh>(null);
  const jetRef = useRef<THREE.Group>(null);
  const blimpRef = useRef<THREE.Group>(null);
  const blimpPropLRef = useRef<THREE.Mesh>(null);
  const blimpPropRRef = useRef<THREE.Mesh>(null);

  const birdBodyRef = useRef<THREE.InstancedMesh>(null);
  const birdWingLRef = useRef<THREE.InstancedMesh>(null);
  const birdWingRRef = useRef<THREE.InstancedMesh>(null);

  const birds = useMemo(() => createBirds(), []);
  const airshipBannerTex = useMemo(() => makeAirshipBannerTexture(), []);

  const birdGeo = useMemo(
    () => ({
      body: new THREE.BoxGeometry(0.18, 0.14, 0.7),
      wing: new THREE.BoxGeometry(0.88, 0.05, 0.28),
    }),
    [],
  );

  const birdScratch = useMemo(
    () => ({
      base: new THREE.Matrix4(),
      local: new THREE.Matrix4(),
      out: new THREE.Matrix4(),
      pos: new THREE.Vector3(),
      lp: new THREE.Vector3(),
      qYaw: new THREE.Quaternion(),
      qWing: new THREE.Quaternion(),
      up: new THREE.Vector3(0, 1, 0),
      zAxis: new THREE.Vector3(0, 0, 1),
      scl: new THREE.Vector3(1, 1, 1),
      one: new THREE.Vector3(1, 1, 1),
      wingLOff: new THREE.Vector3(-0.46, 0.04, 0),
      wingROff: new THREE.Vector3(0.46, 0.04, 0),
      tmpColor: new THREE.Color(),
    }),
    [],
  );

  useLayoutEffect(() => {
    const applyColors = (mesh: THREE.InstancedMesh | null) => {
      if (!mesh) return;
      birds.forEach((b, i) => {
        birdScratch.tmpColor.set(b.color);
        mesh.setColorAt(i, birdScratch.tmpColor);
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    applyColors(birdBodyRef.current);
    applyColors(birdWingLRef.current);
    applyColors(birdWingRRef.current);
  }, [birds, birdScratch]);

  useEffect(() => {
    return () => {
      airshipBannerTex.dispose();
      birdGeo.body.dispose();
      birdGeo.wing.dispose();
    };
  }, [airshipBannerTex, birdGeo]);

  useFrame((state, rawDelta) => {
    if (activeInteriorId) return;
    const dt = clampDelta(rawDelta);
    const t = state.clock.elapsedTime;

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

    if (jetRef.current) {
      const jetX = ((t * 52 + 900) % 2800) - 1400;
      jetRef.current.position.set(jetX, 340, -340 + jetX * 0.14);
      jetRef.current.rotation.y = Math.PI * 0.44;
    }

    // Giant "FreeCity" Airship sweeping visibly over Mega-Airport, Downtown, Harbor & Coast
    if (blimpRef.current) {
      const bAng = t * 0.048 + 0.4;
      const cx = -90;
      const cz = 20;
      const rx = 500;
      const rz = 320;
      const bx = cx + Math.cos(bAng) * rx;
      const bz = cz + Math.sin(bAng) * rz;
      const vx = -Math.sin(bAng) * rx;
      const vz = Math.cos(bAng) * rz;
      const by = 148 + Math.sin(t * 0.55) * 3.5;
      blimpRef.current.position.set(bx, by, bz);
      // Forward axis along +X rotated smoothly along velocity tangent
      blimpRef.current.rotation.set(0.02 * Math.sin(t * 0.7), Math.atan2(-vz, vx), 0.025 * Math.cos(t * 0.5));
    }
    if (blimpPropLRef.current) blimpPropLRef.current.rotation.x += dt * 24;
    if (blimpPropRRef.current) blimpPropRRef.current.rotation.x += dt * 24;

    const bodyMesh = birdBodyRef.current;
    const wingLMesh = birdWingLRef.current;
    const wingRMesh = birdWingRRef.current;
    if (bodyMesh && wingLMesh && wingRMesh) {
      const { base, local, out, pos, lp, qYaw, qWing, up, zAxis, scl, one, wingLOff, wingROff } = birdScratch;
      for (let i = 0; i < birds.length; i++) {
        const g = birds[i];
        const ang = g.phase + t * g.speed;
        const gx = g.cx + Math.cos(ang) * g.r;
        const gz = g.cz + Math.sin(ang) * g.r;
        const vx = -Math.sin(ang) * g.r * g.speed;
        const vz = Math.cos(ang) * g.r * g.speed;
        const gy = g.y + Math.sin(t * 2.2 + i) * 1.25;

        pos.set(gx, gy, gz);
        qYaw.setFromAxisAngle(up, Math.atan2(vx, vz));
        scl.set(g.scale, g.scale, g.scale);
        base.compose(pos, qYaw, scl);
        bodyMesh.setMatrixAt(i, base);

        const flap = Math.sin(t * g.flapSpeed + i * 1.7) * 0.52;
        qWing.setFromAxisAngle(zAxis, flap);
        lp.copy(wingLOff);
        local.compose(lp, qWing, one);
        out.multiplyMatrices(base, local);
        wingLMesh.setMatrixAt(i, out);

        qWing.setFromAxisAngle(zAxis, -flap);
        lp.copy(wingROff);
        local.compose(lp, qWing, one);
        out.multiplyMatrices(base, local);
        wingRMesh.setMatrixAt(i, out);
      }
      bodyMesh.instanceMatrix.needsUpdate = true;
      wingLMesh.instanceMatrix.needsUpdate = true;
      wingRMesh.instanceMatrix.needsUpdate = true;
    }
  });

  if (activeInteriorId) return null;

  return (
    <group>
      {/* Sailboats */}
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

      {/* Patrol Helicopter */}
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

      {/* High-Altitude Cruising Airliner */}
      <group ref={jetRef} position={[0, 340, -340]} scale={1.65}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.35, 1.45, 22, 10]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.3} metalness={0.3} />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[4.6, 0.28, 24]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[-9.5, 2.5, 0]}>
          <boxGeometry args={[3.2, 4.4, 0.35]} />
          <meshStandardMaterial color="#0284c7" roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.2, -12]}>
          <sphereGeometry args={[0.36, 6, 6]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <mesh position={[0, -0.2, 12]}>
          <sphereGeometry args={[0.36, 6, 6]} />
          <meshBasicMaterial color="#22c55e" />
        </mesh>
      </group>

      {/* Giant Flying "FreeCity" Sky Airship / Blimp */}
      <group ref={blimpRef} position={[350, 148, 20]}>
        {/* Sculpted Dirigible Envelope (~64m long x 23m beam/height) */}
        <mesh scale={[2.75, 1.0, 1.0]} castShadow>
          <sphereGeometry args={[11.6, 28, 20]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.34} metalness={0.18} />
        </mesh>
        {/* Nose Cone Cap & Aviation Tip */}
        <mesh position={[30.5, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[3.6, 4.2, 16]} />
          <meshStandardMaterial color="#dc2626" roughness={0.38} metalness={0.25} />
        </mesh>
        {/* Gold & Navy Waist Trim Ring */}
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[11.68, 11.68, 4.4, 24, 1, true]} />
          <meshStandardMaterial color="#ffc23a" roughness={0.32} metalness={0.35} side={THREE.DoubleSide} />
        </mesh>

        {/* Bold Illuminated "FreeCity" Banners on BOTH Flanks */}
        {[-1, 1].map((side) => (
          <mesh
            key={`blimp-sign-${side}`}
            position={[0, 0.2, side * 11.65]}
            rotation={[0, side > 0 ? 0 : Math.PI, 0]}
          >
            <planeGeometry args={[36, 9.2]} />
            <meshStandardMaterial
              map={airshipBannerTex}
              emissiveMap={airshipBannerTex}
              emissive="#ffffff"
              emissiveIntensity={0.65}
              roughness={0.28}
            />
          </mesh>
        ))}

        {/* 4 Tail Fins (Vertical Upper/Lower + Horizontal Port/Starboard) */}
        <mesh position={[-25.5, 9.2, 0]} rotation={[0, 0, 0.28]} castShadow>
          <boxGeometry args={[11.0, 8.2, 0.65]} />
          <meshStandardMaterial color="#0f2d52" roughness={0.42} />
        </mesh>
        <mesh position={[-25.5, -8.5, 0]} rotation={[0, 0, -0.28]} castShadow>
          <boxGeometry args={[10.5, 7.0, 0.65]} />
          <meshStandardMaterial color="#0f2d52" roughness={0.42} />
        </mesh>
        <mesh position={[-25.5, 0, 0]} castShadow>
          <boxGeometry args={[10.5, 0.65, 22.0]} />
          <meshStandardMaterial color="#dc2626" roughness={0.4} />
        </mesh>

        {/* Illuminated Passenger Gondola Pod Underneath */}
        <group position={[2, -12.6, 0]}>
          <mesh castShadow>
            <boxGeometry args={[17.5, 3.2, 4.4]} />
            <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.3} />
          </mesh>
          <mesh position={[2.2, 0.35, 0]}>
            <boxGeometry args={[11.5, 1.15, 4.55]} />
            <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.85} roughness={0.15} />
          </mesh>
          {/* Twin Aft Propeller Outriggers */}
          {[-2.9, 2.9].map((pz, pi) => (
            <group key={`prop-${pi}`} position={[-6.8, 0.2, pz]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.48, 0.48, 2.4, 10]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.7} />
              </mesh>
              <mesh
                ref={pi === 0 ? blimpPropLRef : blimpPropRRef}
                position={[-1.4, 0, 0]}
              >
                <boxGeometry args={[0.14, 3.4, 0.35]} />
                <meshStandardMaterial color="#ffc23a" metalness={0.5} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Navigation Strobe Beacons */}
        <mesh position={[0, 12.2, 0]}>
          <sphereGeometry args={[0.6, 8, 8]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 0, -12.0]}>
          <sphereGeometry args={[0.55, 8, 8]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <mesh position={[0, 0, 12.0]}>
          <sphereGeometry args={[0.55, 8, 8]} />
          <meshBasicMaterial color="#22c55e" />
        </mesh>
      </group>

      {/* 38 Instanced Flapping Birds across Harbor, Parks, Airport & Skyline (only 3 draw calls total) */}
      <instancedMesh ref={birdBodyRef} args={[birdGeo.body, undefined, birds.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={birdWingLRef} args={[birdGeo.wing, undefined, birds.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={birdWingRRef} args={[birdGeo.wing, undefined, birds.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
    </group>
  );
}
