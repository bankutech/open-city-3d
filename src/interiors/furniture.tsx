import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { ContactShadow } from './architecture';
import { rng } from './surfaces';

type Vec3 = [number, number, number];

interface PlaceProps {
  position?: Vec3;
  rotation?: Vec3;
  scale?: number;
}

const matCache = new Map<string, THREE.Material>();
function std(color: string, roughness = 0.6, metalness = 0): THREE.MeshStandardMaterial {
  const key = `std-${color}-${roughness}-${metalness}`;
  let m = matCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    matCache.set(key, m);
  }
  return m;
}
function emissive(color: string, intensity: number): THREE.MeshStandardMaterial {
  const key = `em-${color}-${intensity}`;
  let m = matCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: '#000000', emissive: color, emissiveIntensity: intensity, roughness: 0.4 });
    matCache.set(key, m);
  }
  return m;
}

export function RoomLighting({
  shadowMapSize,
  warm = '#ffe3bd',
  ambient = 0.35,
  accent,
  ceilingHeight,
  halfSpan = 15,
  dirIntensity = 1.1,
  pointIntensity,
}: {
  shadowMapSize: number;
  warm?: string;
  ambient?: number;
  accent?: string;
  ceilingHeight: number;
  halfSpan?: number;
  dirIntensity?: number;
  pointIntensity?: number;
}) {
  const half = halfSpan;
  const lightX = half > 18 ? 14 : 9;
  const lightZ = half > 18 ? 11 : 9;
  const resolvedPointIntensity = pointIntensity ?? (half > 18 ? 13 : 9);
  return (
    <group>
      <hemisphereLight args={['#dfe9ff', '#3a3328', ambient]} />
      <directionalLight
        position={[9, 18, 12]}
        intensity={dirIntensity}
        color="#fff4e2"
        castShadow
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-left={-half}
        shadow-camera-right={half}
        shadow-camera-top={half}
        shadow-camera-bottom={-half}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
        shadow-radius={3}
      />
      {[
        [-lightX, -lightZ],
        [lightX, -lightZ],
        [-lightX, lightZ],
        [lightX, lightZ],
        ...(half > 18 ? [[0, 0]] : []),
      ].map(([x, z], i) => (
        <pointLight
          key={i}
          position={[x, ceilingHeight - 0.6, z]}
          intensity={resolvedPointIntensity}
          distance={half > 18 ? 32 : 24}
          decay={2}
          color={warm}
        />
      ))}
      {accent && <pointLight position={[0, 3.2, -9]} intensity={pointIntensity !== undefined ? Math.min(4, pointIntensity * 0.45) : 4} distance={16} color={accent} />}
    </group>
  );
}

export function CeilingPanel({ x, z, y, w = 1.6, d = 0.6, color = '#fff1d9', intensity = 2.4 }: {
  x: number;
  z: number;
  y: number;
  w?: number;
  d?: number;
  color?: string;
  intensity?: number;
}) {
  return (
    <mesh position={[x, y - 0.03, z]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color="#000000" emissive={color} emissiveIntensity={intensity} />
    </mesh>
  );
}

export function Pendant({ x, z, y, ceiling, color = '#f5e6c8', shade = '#1f2937' }: {
  x: number;
  z: number;
  y: number;
  ceiling: number;
  color?: string;
  shade?: string;
}) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, (ceiling + y) / 2 + 0.2, 0]}>
        <cylinderGeometry args={[0.012, 0.012, ceiling - y, 6]} />
        <primitive object={std('#111111', 0.5, 0.4)} attach="material" />
      </mesh>
      <mesh position={[0, y, 0]}>
        <cylinderGeometry args={[0.26, 0.42, 0.34, 24, 1, true]} />
        <meshStandardMaterial color={shade} side={THREE.DoubleSide} roughness={0.5} />
      </mesh>
      <mesh position={[0, y - 0.12, 0]}>
        <sphereGeometry args={[0.13, 16, 12]} />
        <meshStandardMaterial color="#000000" emissive={color} emissiveIntensity={3} />
      </mesh>
    </group>
  );
}

export function OfficeChair({ color = '#1f2937', position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps & { color?: string }) {
  // Real-world chair: 0.45m seat height, 0.50m width
  return (
    <group position={position} rotation={rotation}>
      <ContactShadow x={0} z={0} w={0.62} d={0.62} opacity={0.4} />
      <RoundedBox args={[0.5, 0.08, 0.48]} radius={0.025} smoothness={3} position={[0, 0.41, 0]} castShadow>
        <meshStandardMaterial color={color} roughness={0.7} />
      </RoundedBox>
      <RoundedBox args={[0.48, 0.56, 0.07]} radius={0.025} smoothness={3} position={[0, 0.78, -0.22]} castShadow>
        <meshStandardMaterial color={color} roughness={0.7} />
      </RoundedBox>
      <mesh position={[0, 0.21, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.028, 0.36, 8]} />
        <primitive object={std('#222222', 0.4, 0.6)} attach="material" />
      </mesh>
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.23, 0.25, 0.04, 16]} />
        <primitive object={std('#222222', 0.4, 0.6)} attach="material" />
      </mesh>
    </group>
  );
}

export function Sofa({ w = 2.6, d = 0.95, color = '#4b5563', position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps & { w?: number; d?: number; color?: string }) {
  const seatW = (w - 0.5) / 2;
  return (
    <group position={position} rotation={rotation}>
      <ContactShadow x={0} z={0} w={w} d={d} opacity={0.5} />
      <RoundedBox args={[w, 0.34, d]} radius={0.06} smoothness={4} position={[0, 0.25, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.85} />
      </RoundedBox>
      <RoundedBox args={[w, 0.5, 0.24]} radius={0.08} smoothness={4} position={[0, 0.6, -d / 2 + 0.12]} castShadow>
        <meshStandardMaterial color={color} roughness={0.85} />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.24, 0.42, d]} radius={0.07} smoothness={4} position={[s * (w / 2 - 0.12), 0.46, 0]} castShadow>
          <meshStandardMaterial color={color} roughness={0.85} />
        </RoundedBox>
      ))}
      {[-1, 0, 1].map((i) => (
        <RoundedBox
          key={i}
          args={[seatW * 0.96, 0.14, d - 0.3]}
          radius={0.06}
          smoothness={4}
          position={[(i * (w - 0.5)) / 2.6, 0.45, 0.1]}
          castShadow
        >
          <meshStandardMaterial color={color} roughness={0.9} />
        </RoundedBox>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`leg${s}`} position={[s * (w / 2 - 0.2), 0.04, d / 2 - 0.15]}>
          <cylinderGeometry args={[0.03, 0.02, 0.08, 8]} />
          <primitive object={std('#1a1a1a', 0.4, 0.5)} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

export function Armchair({ color = '#7c5c3e', position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps & { color?: string }) {
  return <Sofa w={1.0} d={0.95} color={color} position={position} rotation={rotation} />;
}

export function Desk({ w = 1.4, d = 0.75, h = 0.75, top = '#8b6b4a', legs = '#2a2a2e', position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps & { w?: number; d?: number; h?: number; top?: string; legs?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <ContactShadow x={0} z={0} w={w} d={d} opacity={0.35} />
      <RoundedBox args={[w, 0.05, d]} radius={0.015} smoothness={3} position={[0, h, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={top} roughness={0.42} />
      </RoundedBox>
      {[
        [-w / 2 + 0.06, -d / 2 + 0.06],
        [w / 2 - 0.06, -d / 2 + 0.06],
        [-w / 2 + 0.06, d / 2 - 0.06],
        [w / 2 - 0.06, d / 2 - 0.06],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, h / 2, z]} castShadow>
          <boxGeometry args={[0.05, h - 0.03, 0.05]} />
          <primitive object={std(legs, 0.4, 0.6)} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

export function CoffeeTable({ w = 1.2, d = 0.6, top = '#2b1d14', base = '#c9a24a', position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps & { w?: number; d?: number; top?: string; base?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <ContactShadow x={0} z={0} w={w} d={d} opacity={0.4} />
      <RoundedBox args={[w, 0.04, d]} radius={0.015} smoothness={3} position={[0, 0.42, 0]} castShadow>
        <meshStandardMaterial color={top} roughness={0.25} />
      </RoundedBox>
      <RoundedBox args={[w * 0.6, 0.36, d * 0.6]} radius={0.04} smoothness={3} position={[0, 0.2, 0]} castShadow>
        <meshStandardMaterial color={base} metalness={0.7} roughness={0.3} />
      </RoundedBox>
    </group>
  );
}

export function ReceptionDesk({ w = 6.4, d = 1.8, h = 1.12, wood = '#3b281c', brass = '#d6a94a', position = [0, 0, 0] }: PlaceProps & { w?: number; d?: number; h?: number; wood?: string; brass?: string }) {
  return (
    <group position={position}>
      <ContactShadow x={0} z={0} w={w} d={d} opacity={0.5} />
      <RoundedBox args={[w, h - 0.06, d]} radius={0.05} smoothness={4} position={[0, (h - 0.06) / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={wood} roughness={0.38} metalness={0.12} />
      </RoundedBox>
      <mesh position={[0, h - 0.02, 0]} castShadow>
        <boxGeometry args={[w + 0.2, 0.05, d + 0.2]} />
        <meshStandardMaterial color={brass} metalness={0.85} roughness={0.22} />
      </mesh>

      <mesh position={[0, 0.07, d / 2 + 0.005]}>
        <boxGeometry args={[w - 0.2, 0.1, 0.01]} />
        <meshStandardMaterial color={brass} metalness={0.85} roughness={0.25} />
      </mesh>
      {Array.from({ length: 12 }).map((_, i) => (
        <mesh key={i} position={[-w / 2 + 0.3 + i * ((w - 0.6) / 11), (h - 0.06) / 2, d / 2 + 0.01]}>
          <boxGeometry args={[0.02, h - 0.2, 0.01]} />
          <meshStandardMaterial color="#2a1b11" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

export function Plant({ scale = 1, position = [0, 0, 0], pot = '#e7e2d6' }: PlaceProps & { pot?: string }) {
  const leaves = useMemo(() => {
    const r = rng(41 + Math.round(scale * 100));
    return Array.from({ length: 9 }).map(() => ({
      x: (r() - 0.5) * 0.45,
      y: 0.95 + r() * 0.65,
      z: (r() - 0.5) * 0.45,
      s: 0.22 + r() * 0.18,
      c: ['#2f6b3a', '#3c7d45', '#27552f', '#4b8a4f'][Math.floor(r() * 4)],
    }));
  }, [scale]);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.26, 0.44, 20]} />
        <meshStandardMaterial color={pot} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.44, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.02, 20]} />
        <meshStandardMaterial color="#3b2a1d" roughness={1} />
      </mesh>
      <mesh position={[0, 0.66, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.04, 0.6, 6]} />
        <meshStandardMaterial color="#4a3a2a" roughness={0.9} />
      </mesh>
      {leaves.map((l, i) => (
        <mesh key={i} position={[l.x, l.y, l.z]} castShadow>
          <icosahedronGeometry args={[l.s, 1]} />
          <meshStandardMaterial color={l.c} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

export function Rug({ w = 5, d = 3.5, texture, position = [0, 0.01, 0] }: PlaceProps & { w?: number; d?: number; texture: THREE.Texture }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial map={texture} roughness={0.95} />
    </mesh>
  );
}

export function Art({ w = 1.8, h = 1.2, texture, position = [0, 2, 0], rotation = [0, 0, 0] }: PlaceProps & { w?: number; h?: number; texture: THREE.Texture }) {
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[w + 0.12, h + 0.12, 0.05]} radius={0.01} smoothness={2} castShadow>
        <meshStandardMaterial color="#1c1c20" roughness={0.4} metalness={0.4} />
      </RoundedBox>
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={texture} roughness={0.7} />
      </mesh>
    </group>
  );
}

export function Bookshelf({ w = 2, h = 2.0, d = 0.36, wood = '#4a3323', seed = 1, position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps & { w?: number; h?: number; d?: number; wood?: string; seed?: number }) {
  const shelves = 5;
  const books = useMemo(() => {
    const r = rng(seed * 13 + 3);
    const palette = ['#7f1d1d', '#1e3a8a', '#14532d', '#78350f', '#3f3f46', '#be9b52', '#0f766e'];
    const out: { x: number; y: number; bw: number; bh: number; c: string }[] = [];
    for (let s = 0; s < shelves; s++) {
      let x = -w / 2 + 0.08;
      const y = 0.08 + (s * (h - 0.16)) / shelves;
      while (x < w / 2 - 0.12) {
        const bw = 0.03 + r() * 0.05;
        const bh = 0.22 + r() * 0.12;
        if (r() > 0.12) out.push({ x: x + bw / 2, y: y + bh / 2 + 0.01, bw, bh, c: palette[Math.floor(r() * palette.length)] });
        x += bw + 0.005;
      }
    }
    return out;
  }, [w, h, seed]);
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <primitive object={std(wood, 0.6, 0.02)} attach="material" />
      </mesh>
      {Array.from({ length: shelves + 1 }).map((_, s) => (
        <mesh key={s} position={[0, (s * h) / shelves + 0.01, d / 2 - 0.02]}>
          <boxGeometry args={[w - 0.04, 0.03, 0.02]} />
          <primitive object={std('#2d2118', 0.6)} attach="material" />
        </mesh>
      ))}
      {books.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, d / 2 - 0.08]}>
          <boxGeometry args={[b.bw, b.bh, 0.2]} />
          <primitive object={std(b.c, 0.7)} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

export function Monitor({ w = 0.62, h = 0.36, screen, position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps & { w?: number; h?: number; screen: THREE.Texture }) {
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[w + 0.04, h + 0.04, 0.03]} radius={0.01} smoothness={2} position={[0, h / 2 + 0.3, 0]} castShadow>
        <meshStandardMaterial color="#151518" roughness={0.4} metalness={0.3} />
      </RoundedBox>
      <mesh position={[0, h / 2 + 0.3, 0.017]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={screen} emissiveIntensity={1.25} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.3, -0.01]} castShadow>
        <boxGeometry args={[0.05, 0.4, 0.05]} />
        <primitive object={std('#1b1b1f', 0.5, 0.5)} attach="material" />
      </mesh>
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[0.28, 0.02, 0.2]} />
        <primitive object={std('#1b1b1f', 0.5, 0.5)} attach="material" />
      </mesh>
    </group>
  );
}

export function ServerRack({ h = 2.2, w = 0.7, d = 1.0, led = '#22d3ee', position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps & { h?: number; w?: number; d?: number; led?: string }) {
  const rows = Math.floor(h / 0.12);
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[w, h, d]} radius={0.02} smoothness={2} position={[0, h / 2, 0]} castShadow>
        <meshStandardMaterial color="#0f1116" roughness={0.45} metalness={0.5} />
      </RoundedBox>
      {Array.from({ length: rows }).map((_, r) => (
        <group key={r}>
          <mesh position={[-w * 0.2, 0.1 + r * 0.12, d / 2 + 0.005]}>
            <boxGeometry args={[0.05, 0.02, 0.01]} />
            <primitive object={emissive(led, r % 3 === 0 ? 2.5 : 1.2)} attach="material" />
          </mesh>
          <mesh position={[w * 0.2, 0.1 + r * 0.12, d / 2 + 0.005]}>
            <boxGeometry args={[0.05, 0.02, 0.01]} />
            <primitive object={emissive('#f97316', r % 4 === 0 ? 2 : 0.4)} attach="material" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function LedWall({ w, h, texture, position = [0, 2, 0], rotation = [0, 0, 0], intensity = 1.1 }: PlaceProps & { w: number; h: number; texture: THREE.Texture; intensity?: number }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.04]}>
        <boxGeometry args={[w + 0.2, h + 0.2, 0.08]} />
        <meshStandardMaterial color="#0b0c10" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={texture} emissiveIntensity={intensity} roughness={0.25} />
      </mesh>
    </group>
  );
}

export function Softbox({ position = [0, 0, 0], rotation = [0, 0, 0], color = '#fff7ea' }: PlaceProps & { color?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 2.2, 8]} />
        <primitive object={std('#1b1b1f', 0.5, 0.5)} attach="material" />
      </mesh>
      <mesh position={[0, 2.25, 0]}>
        <boxGeometry args={[0.8, 1.0, 0.1]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.25, 0.06]}>
        <planeGeometry args={[0.7, 0.9]} />
        <meshStandardMaterial color="#000000" emissive={color} emissiveIntensity={2.4} />
      </mesh>
    </group>
  );
}

export function Whiteboard({ w = 4, h = 1.6, position = [0, 1.8, 0], rotation = [0, 0, 0] }: PlaceProps & { w?: number; h?: number }) {
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[w + 0.12, h + 0.12, 0.06]} radius={0.01} smoothness={2}>
        <meshStandardMaterial color="#9ca3af" metalness={0.7} roughness={0.3} />
      </RoundedBox>
      <mesh position={[0, 0, 0.032]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </mesh>
    </group>
  );
}

export function CinemaSnackCombo({ position = [0, 0, 0] }: { position?: Vec3 }) {
  return (
    <group position={position}>
      
      <mesh position={[0, 0.11, 0]} castShadow>
        <cylinderGeometry args={[0.095, 0.068, 0.22, 12]} />
        <meshStandardMaterial color="#dc2626" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.097, 0.07, 0.08, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.55} />
      </mesh>
      
      <mesh position={[0, 0.22, 0]}>
        <dodecahedronGeometry args={[0.082, 1]} />
        <meshStandardMaterial color="#fde047" roughness={0.85} />
      </mesh>
      <mesh position={[0.03, 0.24, 0.02]}>
        <dodecahedronGeometry args={[0.045, 0]} />
        <meshStandardMaterial color="#fef08a" roughness={0.85} />
      </mesh>
    </group>
  );
}

export function CinemaSeat({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color = '#881337',
  aisleGlow,
  hasPopcorn = false,
}: PlaceProps & { color?: string; aisleGlow?: 'left' | 'right'; hasPopcorn?: boolean }) {
  return (
    <group position={position} rotation={rotation}>
      
      <mesh position={[0, 0.015, 0]}>
        <boxGeometry args={[0.64, 0.03, 0.34]} />
        <primitive object={std('#141418', 0.45, 0.65)} attach="material" />
      </mesh>
      {[-0.29, 0.29].map((lx) => (
        <mesh key={lx} position={[lx, 0.26, 0.02]} castShadow>
          <boxGeometry args={[0.06, 0.48, 0.32]} />
          <primitive object={std('#18181f', 0.4, 0.6)} attach="material" />
        </mesh>
      ))}
      
      <RoundedBox args={[0.56, 0.13, 0.56]} radius={0.045} smoothness={3} position={[0, 0.45, 0.03]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.82} />
      </RoundedBox>
      
      <RoundedBox args={[0.58, 0.82, 0.06]} radius={0.03} smoothness={2} position={[0, 0.92, -0.29]} rotation={[-0.1, 0, 0]} castShadow>
        <meshStandardMaterial color="#12131a" roughness={0.45} metalness={0.25} />
      </RoundedBox>
      
      <RoundedBox args={[0.54, 0.78, 0.12]} radius={0.05} smoothness={3} position={[0, 0.92, -0.23]} rotation={[-0.1, 0, 0]} castShadow>
        <meshStandardMaterial color={color} roughness={0.84} />
      </RoundedBox>
      <RoundedBox args={[0.46, 0.18, 0.14]} radius={0.05} smoothness={3} position={[0, 1.24, -0.24]} rotation={[-0.1, 0, 0]} castShadow>
        <meshStandardMaterial color={color} roughness={0.8} />
      </RoundedBox>
      
      {[-0.31, 0.31].map((ax) => (
        <RoundedBox key={ax} args={[0.08, 0.065, 0.44]} radius={0.025} smoothness={2} position={[ax, 0.62, 0.02]} castShadow>
          <meshStandardMaterial color="#1e1b24" roughness={0.45} metalness={0.2} />
        </RoundedBox>
      ))}
      <mesh position={[0.31, 0.61, 0.25]} castShadow>
        <cylinderGeometry args={[0.055, 0.048, 0.08, 12]} />
        <primitive object={std('#0f1117', 0.35, 0.6)} attach="material" />
      </mesh>
      
      {hasPopcorn && (
        <>
          <CinemaSnackCombo position={[-0.31, 0.65, 0.12]} />
          <mesh position={[0.31, 0.72, 0.25]}>
            <cylinderGeometry args={[0.045, 0.036, 0.16, 12]} />
            <meshStandardMaterial color="#0284c7" roughness={0.4} />
          </mesh>
        </>
      )}
      
      {aisleGlow && (
        <mesh position={[aisleGlow === 'left' ? -0.34 : 0.34, 0.34, 0.18]}>
          <boxGeometry args={[0.02, 0.12, 0.08]} />
          <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={1.6} />
        </mesh>
      )}
    </group>
  );
}

export function CinemaVipRecliner({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color = '#6b1426',
  hasPopcorn = false,
}: PlaceProps & { color?: string; hasPopcorn?: boolean }) {
  return (
    <group position={position} rotation={rotation}>
      
      <RoundedBox args={[0.92, 0.26, 0.76]} radius={0.04} smoothness={2} position={[0, 0.13, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#141118" roughness={0.5} metalness={0.25} />
      </RoundedBox>
      
      <RoundedBox args={[0.72, 0.18, 0.64]} radius={0.06} smoothness={3} position={[0, 0.38, 0.05]} castShadow>
        <meshStandardMaterial color={color} roughness={0.68} />
      </RoundedBox>
      
      <RoundedBox args={[0.66, 0.1, 0.36]} radius={0.04} smoothness={3} position={[0, 0.24, 0.44]} rotation={[0.55, 0, 0]} castShadow>
        <meshStandardMaterial color={color} roughness={0.68} />
      </RoundedBox>
      
      <RoundedBox args={[0.74, 0.92, 0.18]} radius={0.06} smoothness={3} position={[0, 0.88, -0.27]} rotation={[-0.16, 0, 0]} castShadow>
        <meshStandardMaterial color={color} roughness={0.7} />
      </RoundedBox>
      <RoundedBox args={[0.58, 0.24, 0.16]} radius={0.06} smoothness={3} position={[0, 1.24, -0.29]} rotation={[-0.16, 0, 0]} castShadow>
        <meshStandardMaterial color="#9f1239" roughness={0.6} />
      </RoundedBox>
      
      {[-0.44, 0.44].map((ax) => (
        <group key={ax}>
          <RoundedBox args={[0.16, 0.36, 0.68]} radius={0.04} smoothness={3} position={[ax, 0.46, 0.02]} castShadow>
            <meshStandardMaterial color="#271b20" roughness={0.42} />
          </RoundedBox>
          <mesh position={[ax, 0.65, 0.24]}>
            <torusGeometry args={[0.052, 0.009, 8, 16]} />
            <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}
      {hasPopcorn && (
        <>
          <CinemaSnackCombo position={[-0.44, 0.65, 0.02]} />
          <mesh position={[0.44, 0.72, 0.24]}>
            <cylinderGeometry args={[0.046, 0.038, 0.16, 12]} />
            <meshStandardMaterial color="#0284c7" roughness={0.4} />
          </mesh>
        </>
      )}
    </group>
  );
}

export function BarCounter({ w = 6, d = 1, h = 1.08, color = '#2a1d16', top = '#c2a071', position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps & { w?: number; d?: number; h?: number; color?: string; top?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[w, h - 0.05, d]} radius={0.03} smoothness={3} position={[0, (h - 0.05) / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.5} />
      </RoundedBox>
      <RoundedBox args={[w + 0.12, 0.05, d + 0.12]} radius={0.02} smoothness={3} position={[0, h - 0.02, 0]} castShadow>
        <meshStandardMaterial color={top} roughness={0.3} />
      </RoundedBox>
    </group>
  );
}

export function BarStool({ position = [0, 0, 0] }: PlaceProps) {
  return (
    <group position={position}>
      <mesh position={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.8, 8]} />
        <primitive object={std('#1b1b1f', 0.4, 0.7)} attach="material" />
      </mesh>
      <mesh position={[0, 0.82, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.09, 20]} />
        <meshStandardMaterial color="#7c2d12" roughness={0.6} />
      </mesh>
    </group>
  );
}

export function ElevatorBank({ w = 4.4, h = 4.8, accent = '#ffc23a', indicator, position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps & { w?: number; h?: number; accent?: string; indicator: THREE.Texture }) {
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[w, h, 0.4]} radius={0.03} smoothness={3} position={[0, h / 2, 0]} castShadow>
        <meshStandardMaterial color="#c9a24a" metalness={0.85} roughness={0.25} />
      </RoundedBox>
      <mesh position={[0, h / 2, 0.21]}>
        <planeGeometry args={[w * 0.92, h * 0.92]} />
        <meshStandardMaterial color="#050505" roughness={0.9} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w * 0.23), h * 0.42, 0.24]} castShadow>
          <boxGeometry args={[w * 0.44, h * 0.82, 0.07]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
        </mesh>
      ))}
      <mesh position={[0, h + 0.4, 0.22]}>
        <planeGeometry args={[1.0, 0.5]} />
        <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={indicator} emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0, 0.07, 0.25]}>
        <boxGeometry args={[w * 0.9, 0.04, 0.02]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
}

export function Pedestal({ w = 0.9, d = 0.9, h = 1, color = '#e2e8f0', position = [0, 0, 0] }: PlaceProps & { w?: number; d?: number; h?: number; color?: string }) {
  return (
    <group position={position}>
      <ContactShadow x={0} z={0} w={w} d={d} opacity={0.4} />
      <RoundedBox args={[w, h, d]} radius={0.02} smoothness={2} position={[0, h / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.35} />
      </RoundedBox>
    </group>
  );
}

export function TerminalKiosk({ position = [0, 0, 0], rotation = [0, 0, 0], screen, accent = '#ffc23a' }: PlaceProps & { screen: THREE.Texture; accent?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <ContactShadow x={0} z={0} w={1.2} d={0.8} opacity={0.45} />
      <RoundedBox args={[1.1, 1.2, 0.6]} radius={0.03} smoothness={3} position={[0, 0.6, 0]} castShadow>
        <meshStandardMaterial color="#111318" roughness={0.45} metalness={0.4} />
      </RoundedBox>
      <mesh position={[0, 1.42, 0.2]} rotation={[-0.35, 0, 0]}>
        <planeGeometry args={[0.9, 0.56]} />
        <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={screen} emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0, 1.2, 0.31]}>
        <boxGeometry args={[0.8, 0.02, 0.005]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1} />
      </mesh>
    </group>
  );
}

export function Column({ x, z, r = 0.5, h = 3, color = '#c9bfb0' }: { x: number; z: number; r?: number; h?: number; color?: string }) {
  return (
    <mesh position={[x, h / 2, z]} castShadow receiveShadow>
      <cylinderGeometry args={[r, r * 1.08, h, 20]} />
      <meshStandardMaterial color={color} roughness={0.35} metalness={0.1} />
    </mesh>
  );
}

/** Real-world 0.8m x 0.8m x 0.75m dining table for four. */
export function DiningTable({
  w = 0.8,
  d = 0.8,
  h = 0.75,
  top = '#5c4028',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: PlaceProps & { w?: number; d?: number; h?: number; top?: string }) {
  return <Desk w={w} d={d} h={h} top={top} position={position} rotation={rotation} />;
}

/** Real-world 1.55m x 1.95m double bed with upholstered headboard and duvet. */
export function DoubleBed({
  w = 1.55,
  length = 1.95,
  duvetColor = '#cbd5e1',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: PlaceProps & { w?: number; length?: number; duvetColor?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <ContactShadow x={0} z={0} w={w} d={length} opacity={0.42} />
      <RoundedBox args={[w, 0.28, length]} radius={0.03} smoothness={2} position={[0, 0.16, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#3f2e21" roughness={0.65} />
      </RoundedBox>
      <RoundedBox args={[w + 0.04, 1.02, 0.1]} radius={0.03} smoothness={2} position={[0, 0.54, -length / 2 + 0.05]} castShadow>
        <meshStandardMaterial color="#334155" roughness={0.75} />
      </RoundedBox>
      <RoundedBox args={[w - 0.06, 0.22, length - 0.12]} radius={0.05} smoothness={2} position={[0, 0.39, 0.02]} castShadow>
        <meshStandardMaterial color={duvetColor} roughness={0.85} />
      </RoundedBox>
      {[-0.36, 0.36].map((px) => (
        <RoundedBox key={px} args={[0.56, 0.12, 0.36]} radius={0.04} smoothness={2} position={[px, 0.54, -length / 2 + 0.32]} castShadow>
          <meshStandardMaterial color="#f8fafc" roughness={0.8} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** Real-world 1.0m high, 0.6m deep retail/reception service counter. */
export function ServiceCounter({
  w = 2.4,
  d = 0.6,
  h = 1.0,
  color = '#3b281c',
  accent = '#d6a94a',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: PlaceProps & { w?: number; d?: number; h?: number; color?: string; accent?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <ContactShadow x={0} z={0} w={w} d={d} opacity={0.4} />
      <RoundedBox args={[w, h - 0.04, d]} radius={0.025} smoothness={3} position={[0, (h - 0.04) / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.45} />
      </RoundedBox>
      <mesh position={[0, h - 0.02, 0]} castShadow>
        <boxGeometry args={[w + 0.08, 0.04, d + 0.08]} />
        <meshStandardMaterial color={accent} roughness={0.3} metalness={0.3} />
      </mesh>
    </group>
  );
}

/** Real-world ~0.7m wide, 1.4m high ATM booth unit. */
export function AtmMachine({
  accent = '#22d3ee',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: PlaceProps & { accent?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <ContactShadow x={0} z={0} w={0.7} d={0.6} opacity={0.4} />
      <RoundedBox args={[0.7, 1.4, 0.56]} radius={0.02} smoothness={2} position={[0, 0.7, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.4} />
      </RoundedBox>
      <mesh position={[0, 1.05, 0.285]}>
        <planeGeometry args={[0.46, 0.34]} />
        <meshStandardMaterial color="#0b1120" emissive={accent} emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0, 0.72, 0.29]}>
        <boxGeometry args={[0.48, 0.04, 0.08]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Real-world 1.5m x 1.0m standard or 1.5m x 1.7m accessible toilet cubicle with grab rails & 0.85m door. */
export function ToiletCubicle({
  accessible = true,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: PlaceProps & { accessible?: boolean }) {
  const depth = 1.5;
  const width = accessible ? 1.7 : 1.0;
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[-width / 2 + 0.03, 1.05, 0]} castShadow>
        <boxGeometry args={[0.06, 2.1, depth]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
      </mesh>
      <mesh position={[width / 2 - 0.03, 1.05, 0]} castShadow>
        <boxGeometry args={[0.06, 2.1, depth]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.05, -depth / 2 + 0.03]} castShadow>
        <boxGeometry args={[width, 2.1, 0.06]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
      </mesh>
      {/* Door leaf 0.85m wide, 2.08m high */}
      <mesh position={[-width * 0.22, 1.04, depth / 2 - 0.03]} rotation={[0, 0.18, 0]} castShadow>
        <boxGeometry args={[0.85, 2.08, 0.05]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.45} />
      </mesh>
      {/* Ceramic basin / seat (0.45m height) */}
      <mesh position={[0, 0.22, -0.35]} castShadow>
        <cylinderGeometry args={[0.2, 0.16, 0.44, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.25} />
      </mesh>
      {accessible && (
        <mesh position={[-width / 2 + 0.1, 0.82, -0.15]}>
          <boxGeometry args={[0.04, 0.04, 0.85]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.7} roughness={0.25} />
        </mesh>
      )}
    </group>
  );
}

/** Real-world protected stairwell unit: 0.17m rise, 0.27m tread, 0.9m handrail. */
export function ProtectedStairwell({
  steps = 8,
  width = 1.5,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: PlaceProps & { steps?: number; width?: number }) {
  const rise = 0.17;
  const tread = 0.27;
  const totalLen = steps * tread;
  const totalH = steps * rise;
  return (
    <group position={position} rotation={rotation}>
      {Array.from({ length: steps }, (_, i) => (
        <mesh key={i} position={[0, (i + 0.5) * rise, (i - steps * 0.5 + 0.5) * tread]} castShadow receiveShadow>
          <boxGeometry args={[width, rise, tread]} />
          <meshStandardMaterial color="#475569" roughness={0.75} />
        </mesh>
      ))}
      {[-width * 0.48, width * 0.48].map((rx) => (
        <mesh
          key={rx}
          position={[rx, totalH * 0.5 + 0.9, 0]}
          rotation={[Math.atan2(totalH, totalLen), 0, 0]}
          castShadow
        >
          <boxGeometry args={[0.05, 0.05, Math.hypot(totalLen, totalH)]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.75} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
}

/** Fire alarm manual call point + cylinder extinguisher for public/large buildings. */
export function FireSafetyStation({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: PlaceProps) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 1.35, 0]}>
        <boxGeometry args={[0.18, 0.18, 0.08]} />
        <meshStandardMaterial color="#dc2626" emissive="#dc2626" emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[0.25, 0.34, 0.06]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.68, 12]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.4} metalness={0.25} />
      </mesh>
    </group>
  );
}
