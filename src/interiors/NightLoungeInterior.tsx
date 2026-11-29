import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CityPlace } from '../config/cityPlaces';
import { SignBoard } from '../world/SignBoard';
import { KitchenChef } from '../world/PlazaFoodCourtScene';
import {
  Blocker,
  DOOR_WIDTH,
  ROOM_HALF,
  RoomShell,
  type Opening,
  type WallSpec,
} from './architecture';
import {
  BarCounter,
  BarStool,
  CoffeeTable,
  LedWall,
  Pendant,
  ReceptionDesk,
  Sofa,
  TerminalKiosk,
} from './furniture';
import { rugTexture, screenTexture } from './surfaces';

const H = ROOM_HALF;
const ROOM_HEIGHT = 7.2;

const DOOR: Opening = {
  from: H - DOOR_WIDTH / 2,
  to: H + DOOR_WIDTH / 2,
  bottom: 0,
  top: 4.0,
  kind: 'door',
};
const SOUTH: WallSpec = {
  openings: [
    DOOR,
    { from: 2.2, to: 4.4, bottom: 1.1, top: 3.2, kind: 'window' },
    { from: H * 2 - 4.4, to: H * 2 - 2.2, bottom: 1.1, top: 3.2, kind: 'window' },
  ],
};

const PINK = '#ff2d95';
const CYAN = '#38bdf8';
const PURPLE = '#8b5cf6';
const GOLD = '#f5c86b';

const DANCE = { x: -4.1, z: -1.1, tiles: 5, size: 1.8, gap: 0.12 };
const BEAM_COLORS = [PINK, CYAN, PURPLE, '#f472b6'] as const;

function neonMaterial(color: string, intensity = 2.4) {
  return new THREE.MeshStandardMaterial({
    color: '#050308',
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.4,
    metalness: 0.1,
  });
}

function NeonTube({
  position,
  length,
  color,
  axis = 'y',
  thickness = 0.07,
  intensity = 2.4,
}: {
  position: [number, number, number];
  length: number;
  color: string;
  axis?: 'x' | 'y' | 'z';
  thickness?: number;
  intensity?: number;
}) {
  const material = useMemo(() => neonMaterial(color, intensity), [color, intensity]);
  const size: [number, number, number] =
    axis === 'y'
      ? [thickness, length, thickness]
      : axis === 'x'
        ? [length, thickness, thickness]
        : [thickness, thickness, length];
  return (
    <mesh position={position} material={material}>
      <boxGeometry args={size} />
    </mesh>
  );
}

function DanceFloor() {
  const mats = useMemo(
    () => [
      new THREE.MeshStandardMaterial({
        color: '#0b0714',
        emissive: PINK,
        emissiveIntensity: 0.55,
        roughness: 0.24,
        metalness: 0.32,
      }),
      new THREE.MeshStandardMaterial({
        color: '#0b0714',
        emissive: CYAN,
        emissiveIntensity: 0.4,
        roughness: 0.24,
        metalness: 0.32,
      }),
      new THREE.MeshStandardMaterial({
        color: '#0b0714',
        emissive: PURPLE,
        emissiveIntensity: 0.5,
        roughness: 0.24,
        metalness: 0.32,
      }),
    ],
    [],
  );

  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    mats[0].emissiveIntensity = 0.5 + Math.sin(t * 2.1) * 0.3;
    mats[1].emissiveIntensity = 0.42 + Math.sin(t * 1.6 + 2.1) * 0.26;
    mats[2].emissiveIntensity = 0.46 + Math.sin(t * 2.6 + 4.2) * 0.28;
  });

  const tiles: { x: number; z: number; mat: number }[] = [];
  const pitch = DANCE.size + DANCE.gap;
  for (let row = 0; row < DANCE.tiles; row++) {
    for (let col = 0; col < DANCE.tiles; col++) {
      tiles.push({
        x: DANCE.x - ((DANCE.tiles - 1) * pitch) / 2 + col * pitch,
        z: DANCE.z - ((DANCE.tiles - 1) * pitch) / 2 + row * pitch,
        mat: (row * 2 + col * 3) % 3,
      });
    }
  }

  const halfSpan = (DANCE.tiles * pitch) / 2;

  return (
    <group>
      <mesh position={[DANCE.x, 0.015, DANCE.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[halfSpan * 2 + 0.55, halfSpan * 2 + 0.55]} />
        <meshStandardMaterial color="#08060d" roughness={0.35} metalness={0.4} />
      </mesh>
      {tiles.map((tile, i) => (
        <mesh
          key={i}
          position={[tile.x, 0.03, tile.z]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats[tile.mat]}
          receiveShadow={false}
        >
          <planeGeometry args={[DANCE.size, DANCE.size]} />
        </mesh>
      ))}
      <NeonTube position={[DANCE.x, 0.05, DANCE.z - halfSpan - 0.06]} length={halfSpan * 2} color={PINK} axis="x" intensity={2} />
      <NeonTube position={[DANCE.x, 0.05, DANCE.z + halfSpan + 0.06]} length={halfSpan * 2} color={PINK} axis="x" intensity={2} />
      <NeonTube position={[DANCE.x - halfSpan - 0.06, 0.05, DANCE.z]} length={halfSpan * 2} color={CYAN} axis="z" intensity={2} />
      <NeonTube position={[DANCE.x + halfSpan + 0.06, 0.05, DANCE.z]} length={halfSpan * 2} color={CYAN} axis="z" intensity={2} />
    </group>
  );
}

function LightRig() {
  const groupRef = useRef<THREE.Group>(null);
  const ballRef = useRef<THREE.Mesh>(null);

  const beamMaterials = useMemo(
    () =>
      BEAM_COLORS.map(
        (color) =>
          new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.075,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            fog: false,
                      }),
      ),
    [],
  );

  useEffect(() => () => beamMaterials.forEach((m) => m.dispose()), [beamMaterials]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const rig = groupRef.current;
    if (rig) {
      rig.children.forEach((child, i) => {
        child.rotation.z = Math.sin(t * 0.55 + i * 1.7) * 0.32;
        child.rotation.x = Math.cos(t * 0.42 + i * 1.1) * 0.26;
      });
    }
    if (ballRef.current) ballRef.current.rotation.y = t * 0.35;
  });

  return (
    <group>
      <group ref={groupRef} position={[DANCE.x, ROOM_HEIGHT - 0.4, DANCE.z]}>
        {BEAM_COLORS.map((color, i) => {
          const a = (i / BEAM_COLORS.length) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 2.1, 0, Math.sin(a) * 2.1]}>
              <mesh position={[0, -3.1, 0]} rotation={[Math.PI, 0, 0]} material={beamMaterials[i]}>
                <coneGeometry args={[2.0, 6.2, 14, 1, true]} />
              </mesh>
              <mesh position={[0, 0.02, 0]}>
                <cylinderGeometry args={[0.16, 0.2, 0.24, 12]} />
                <meshStandardMaterial color="#111118" metalness={0.8} roughness={0.3} emissive={color} emissiveIntensity={0.9} />
              </mesh>
            </group>
          );
        })}
      </group>

      <mesh ref={ballRef} position={[DANCE.x, ROOM_HEIGHT - 0.55, DANCE.z]}>
        <sphereGeometry args={[0.5, 22, 16]} />
        <meshStandardMaterial color="#d7e0ea" metalness={1} roughness={0.08} envMapIntensity={1.6} />
      </mesh>
      <pointLight position={[DANCE.x, ROOM_HEIGHT - 0.9, DANCE.z]} color={PINK} intensity={16} distance={20} decay={2} />
    </group>
  );
}

function DjStage() {
  const led = useMemo(() => screenTexture('brand', PINK, 21), []);

  return (
    <group>
      <mesh position={[DANCE.x, 0.24, -11.5]} castShadow receiveShadow>
        <boxGeometry args={[10.6, 0.48, 3.2]} />
        <meshStandardMaterial color="#120d1c" roughness={0.5} metalness={0.35} />
      </mesh>
      <mesh position={[DANCE.x, 0.32, -9.91]}>
        <boxGeometry args={[10.6, 0.1, 0.06]} />
        <meshStandardMaterial color="#050308" emissive={PINK} emissiveIntensity={2.2} />
      </mesh>

      <mesh position={[DANCE.x, 0.98, -12.3]} castShadow>
        <boxGeometry args={[4.6, 1.0, 0.95]} />
        <meshStandardMaterial color="#1a1220" roughness={0.42} metalness={0.3} />
      </mesh>
      <mesh position={[DANCE.x, 1.49, -11.84]}>
        <boxGeometry args={[4.64, 0.05, 0.06]} />
        <meshStandardMaterial color="#050308" emissive={GOLD} emissiveIntensity={1.8} />
      </mesh>

      {[-5.2, -3.0].map((x) => (
        <group key={x} position={[x, 1.49, -12.3]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.42, 0.42, 0.1, 26]} />
            <meshStandardMaterial color="#0a0a0d" metalness={0.85} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.02, 24]} />
            <meshStandardMaterial color="#000000" emissive={CYAN} emissiveIntensity={1.5} />
          </mesh>
          <mesh position={[0.52, -0.16, 0]}>
            <boxGeometry args={[0.16, 0.32, 0.5]} />
            <meshStandardMaterial color="#14141a" metalness={0.6} roughness={0.4} />
          </mesh>
        </group>
      ))}

      <mesh position={[DANCE.x, 1.52, -12.3]} castShadow>
        <boxGeometry args={[0.95, 0.14, 0.72]} />
        <meshStandardMaterial color="#101017" metalness={0.7} roughness={0.32} />
      </mesh>
      {[-0.24, -0.08, 0.08, 0.24].map((offset, i) => (
        <mesh key={offset} position={[DANCE.x + offset, 1.62, -12.42]}>
          <boxGeometry args={[0.05, 0.02, 0.28]} />
          <meshStandardMaterial color="#000000" emissive={i % 2 === 0 ? PINK : CYAN} emissiveIntensity={2} />
        </mesh>
      ))}

      <LedWall
        w={10.8}
        h={4.5}
        texture={led}
        position={[DANCE.x, 3.6, -13.5]}
        intensity={1.05}
      />

      {[-10.7, 2.5].map((x) => (
        <group key={x} position={[x, 0, -11.9]}>
          {[0.55, 1.5, 2.45].map((y, i) => (
            <mesh key={y} position={[0, y, 0]} castShadow>
              <boxGeometry args={[1.5 - i * 0.14, 0.86, 1.02]} />
              <meshStandardMaterial color="#0c0c12" roughness={0.55} metalness={0.3} />
            </mesh>
          ))}
          {[0.55, 1.5, 2.45].map((y) => (
            <mesh key={`c-${y}`} position={[-0.78, y, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.2, 0.28, 0.06, 16]} />
              <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
          <mesh position={[0, 3.0, 0]}>
            <boxGeometry args={[1.3, 0.05, 0.9]} />
            <meshStandardMaterial color="#000000" emissive={PURPLE} emissiveIntensity={1.6} />
          </mesh>
          <Blocker x={x} z={-11.9} w={1.7} d={1.2} />
        </group>
      ))}

      <Blocker x={DANCE.x} z={-11.5} w={10.8} d={3.4} />
      <SignBoard
        text="LIVE DJ · EVERY NIGHT"
        position={[DANCE.x, 0.62, -9.85]}
        width={6.4}
        height={0.5}
        color={CYAN}
        bgColor="#07050c"
      />
    </group>
  );
}

function BottleShelf() {
  const bottles = useMemo(() => {
    const palette = [PINK, CYAN, GOLD, PURPLE, '#f9a8d4', '#67e8f9'];
    const out: { z: number; y: number; h: number; color: string }[] = [];
    const shelves = [1.95, 2.62, 3.29];
    shelves.forEach((y, si) => {
      const count = 6;
      for (let i = 0; i < count; i++) {
        const z = -2.9 + i * 1.16 + (si % 2) * 0.24;
        out.push({ z, y, h: 0.3 + ((i + si) % 3) * 0.05, color: palette[(i + si * 2) % palette.length] });
      }
    });
    return out;
  }, []);

  return (
    <group>
      <mesh position={[13.62, 2.62, 1.0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[9.9, 3.9]} />
        <meshStandardMaterial color="#0a0612" emissive="#2a0f3a" emissiveIntensity={0.55} roughness={0.2} metalness={0.6} />
      </mesh>
      {[1.62, 2.29, 2.96].map((y) => (
        <mesh key={y} position={[13.35, y, 1.0]} castShadow>
          <boxGeometry args={[0.5, 0.07, 9.9]} />
          <meshStandardMaterial color="#2a1c14" roughness={0.5} metalness={0.2} />
        </mesh>
      ))}
      {[-3.0, -1.0, 1.0, 3.0, 5.0].map((z) => (
        <mesh key={z} position={[13.36, 2.5, z]}>
          <boxGeometry args={[0.44, 3.6, 0.06]} />
          <meshStandardMaterial color="#c9a24a" metalness={0.75} roughness={0.3} />
        </mesh>
      ))}
      {bottles.map((b, i) => (
        <group key={i} position={[13.34, b.y + 0.04 + b.h / 2, b.z]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.052, 0.058, b.h, 10]} />
            <meshStandardMaterial
              color={b.color}
              transparent
              opacity={0.62}
              roughness={0.12}
              metalness={0.35}
            />
          </mesh>
          <mesh position={[0, b.h * 0.5 + 0.05, 0]}>
            <cylinderGeometry args={[0.018, 0.024, 0.09, 8]} />
            <meshStandardMaterial color="#111" roughness={0.5} />
          </mesh>
          <mesh position={[0, -b.h * 0.225, 0]}>
            <cylinderGeometry args={[0.045, 0.05, b.h * 0.55, 10]} />
            <meshStandardMaterial color="#1a0d12" emissive={b.color} emissiveIntensity={0.85} transparent opacity={0.55} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function BarZone() {
  return (
    <group>
      <BarCounter
        position={[10.3, 0, 1.0]}
        rotation={[0, Math.PI / 2, 0]}
        w={10.5}
        d={1.15}
        h={1.12}
        color="#1a1020"
        top="#e8c88a"
      />
      <mesh position={[9.55, 0.22, 1.0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 9.8, 10]} />
        <meshStandardMaterial color="#c9a24a" metalness={0.9} roughness={0.22} />
      </mesh>
      <mesh position={[9.72, 0.06, 1.0]}>
        <boxGeometry args={[0.9, 0.04, 10.6]} />
        <meshStandardMaterial color="#0a0610" roughness={0.6} />
      </mesh>
      <Blocker x={10.3} z={1.0} w={1.5} d={10.9} />

      <BottleShelf />

      <SignBoard
        text="MIDNIGHT LOUNGE"
        subtext="SIGNATURE COCKTAILS · BOTTLE SERVICE"
        position={[13.5, 4.72, 1.0]}
        rotation={[0, -Math.PI / 2, 0]}
        width={7.6}
        height={1.15}
        color={GOLD}
        bgColor="#0a0612"
      />

      {[-2.6, -0.6, 1.4, 3.4].map((z) => (
        <group key={z} position={[9.0, 0, z]}>
          <BarStool position={[0, 0, 0]} />
          <Blocker x={9.0} z={z} w={0.6} d={0.6} />
        </group>
      ))}

      {[-2.4, 0.0, 2.4].map((z) => (
        <Pendant key={z} x={10.0} z={z} y={3.5} ceiling={ROOM_HEIGHT} color="#ffd9a0" shade="#120b18" />
      ))}

      <pointLight position={[11.0, 3.9, 1.0]} color="#ffcf8a" intensity={9} distance={14} decay={2} />

      <KitchenChef position={[12.0, 0.02, -1.4]} shirtColor="#111827" apronColor="#c9a24a" mode="grill" phaseOffset={0.6} />
      <Blocker x={12.0} z={-1.4} w={0.8} d={0.8} />

      <SignBoard
        text="HAPPY HOUR · 8 – 10 PM"
        position={[10.1, 5.55, 1.0]}
        rotation={[0, -Math.PI / 2, 0]}
        width={4.0}
        height={0.62}
        color={PINK}
        bgColor="#0a0612"
      />
    </group>
  );
}

function ChampagneBottle({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.09, 0.3, 12]} />
        <meshStandardMaterial color="#0d3b2e" metalness={0.45} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.03, 0.05, 0.12, 10]} />
        <meshStandardMaterial color="#c9a24a" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}

function VipBooth({ x, z, accent }: { x: number; z: number; accent: string }) {
  return (
    <group>
      <Sofa position={[x, 0, z]} rotation={[0, Math.PI / 2, 0]} w={3.0} color="#2a1430" />
      <Blocker x={x} z={z} w={1.1} d={3.2} />
      <mesh position={[x + 2.2, 0.03, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.4, 3.4]} />
        <meshStandardMaterial color="#170c20" roughness={0.9} />
      </mesh>
      <CoffeeTable position={[x + 1.9, 0, z]} w={1.3} d={0.8} top="#241226" base={GOLD} />
      <Blocker x={x + 1.9} z={z} w={1.4} d={0.9} />
      <ChampagneBottle position={[x + 1.75, 0.44, z - 0.18]} />
      <ChampagneBottle position={[x + 2.05, 0.44, z + 0.12]} />
      <mesh position={[x + 1.9, 0.52, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.26, 0.16, 18]} />
        <meshStandardMaterial color="#c9a24a" metalness={0.92} roughness={0.18} />
      </mesh>
      <mesh position={[x + 1.9, 0.5, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.1, 18]} />
        <meshStandardMaterial color="#dbeafe" emissive="#93c5fd" emissiveIntensity={0.25} roughness={0.3} />
      </mesh>
      <mesh position={[x + 1.9, 2.3, z]}>
        <boxGeometry args={[0.7, 0.7, 0.08]} />
        <meshStandardMaterial color="#0a0610" emissive={accent} emissiveIntensity={1.5} />
      </mesh>
      <pointLight position={[x + 1.9, 2.6, z]} color={accent} intensity={3.4} distance={6} decay={2} />
    </group>
  );
}

function VipZone() {
  const rug = useMemo(() => rugTexture('#1a0b22', '#8b5cf6', 14), []);
  const rugMat = useMemo(() => new THREE.MeshStandardMaterial({ map: rug, roughness: 0.95 }), [rug]);
  useEffect(() => () => rugMat.dispose(), [rugMat]);
  return (
    <group>
      <mesh position={[-10.6, 0.012, 7.6]} rotation={[-Math.PI / 2, 0, 0]} material={rugMat}>
        <planeGeometry args={[6.2, 9.2]} />
      </mesh>

      <VipBooth x={-11.0} z={5.4} accent={PURPLE} />
      <VipBooth x={-11.0} z={9.6} accent={PINK} />

      {[4.0, 7.5, 11.0].map((z, i) => (
        <group key={z} position={[-7.7, 0, z]}>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.09, 1.0, 12]} />
            <meshStandardMaterial color="#c9a24a" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0, 1.05, 0]}>
            <sphereGeometry args={[0.11, 14, 10]} />
            <meshStandardMaterial color="#c9a24a" metalness={0.95} roughness={0.15} />
          </mesh>
          {i < 2 && (
            <mesh position={[0, 0.82, 1.75]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.035, 0.035, 3.5, 10]} />
              <meshStandardMaterial color="#3b0b2a" roughness={0.85} />
            </mesh>
          )}
        </group>
      ))}

      <SignBoard
        text="VIP"
        subtext="BOTTLE SERVICE"
        position={[-13.55, 4.3, 7.5]}
        rotation={[0, Math.PI / 2, 0]}
        width={3.6}
        height={1.0}
        color={GOLD}
        bgColor="#0b0510"
      />
      <NeonTube position={[-13.6, 2.0, 7.5]} length={9.0} color={PURPLE} axis="z" intensity={1.8} />
    </group>
  );
}

function LoungeCorner() {
  return (
    <group>
      <Sofa position={[4.8, 0, 10.3]} rotation={[0, Math.PI, 0]} w={3.2} color="#20122c" />
      <Blocker x={4.8} z={10.3} w={3.3} d={1.1} />
      <CoffeeTable position={[4.8, 0, 8.3]} w={1.4} d={0.9} top="#2a1620" base={GOLD} />
      <Blocker x={4.8} z={8.3} w={1.5} d={1.0} />
      <ChampagneBottle position={[4.6, 0.44, 8.2]} />
      <mesh position={[5.0, 0.52, 8.45]} rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.24, 0.22, 0.14, 16]} />
        <meshStandardMaterial color="#c9a24a" metalness={0.9} roughness={0.2} />
      </mesh>
      <pointLight position={[4.8, 2.4, 9.2]} color="#f9a8d4" intensity={3.2} distance={7} decay={2} />
      <mesh position={[4.8, 2.6, 10.9]}>
        <boxGeometry args={[0.9, 0.5, 0.06]} />
        <meshStandardMaterial color="#0a0610" emissive={PINK} emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

function HostPodium() {
  const screen = useMemo(() => screenTexture('dashboard', GOLD, 33), []);
  return (
    <group>
      <ReceptionDesk position={[-4.1, 0, 7.35]} w={3.6} d={1.2} wood="#1a1020" brass={GOLD} />
      <Blocker x={-4.1} z={7.35} w={3.8} d={1.4} />
      <TerminalKiosk position={[-4.1, 0, 8.65]} screen={screen} accent={GOLD} />
      <Blocker x={-4.1} z={8.65} w={1.2} d={0.9} />
      <SignBoard
        text="RESERVATIONS & BOTTLE SERVICE"
        position={[-4.1, 3.15, 9.55]}
        width={5.2}
        height={0.72}
        color={GOLD}
        bgColor="#0a0612"
      />
      <pointLight position={[-4.1, 3.6, 8.2]} color={GOLD} intensity={3.6} distance={9} decay={2} />
    </group>
  );
}

export function NightLoungeInterior({ place }: { place: CityPlace }) {
  const accent = place.accentColor || PINK;

  return (
    <group>
      <RoomShell
        height={ROOM_HEIGHT}
        floor="dark-tile"
        floorTile={3.2}
        wallColor="#0b0a12"
        ceilingColor="#06050b"
        walls={{ south: SOUTH }}
      >
        <DanceFloor />
        <LightRig />
        <DjStage />
        <BarZone />
        <VipZone />
        <LoungeCorner />
        <HostPodium />

        <SignBoard
          text="WELCOME TO THE NIGHT"
          position={[0, 5.7, 13.42]}
          rotation={[0, Math.PI, 0]}
          width={7.2}
          height={1.0}
          color={GOLD}
          bgColor="#08050e"
        />

        {[-3.4, 3.4].map((x) => (
          <group key={x} position={[x, 0, 11.6]}>
            <mesh position={[0, 0.5, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.1, 1.0, 12]} />
              <meshStandardMaterial color="#c9a24a" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[0, 1.06, 0]}>
              <sphereGeometry args={[0.12, 14, 10]} />
              <meshStandardMaterial color="#c9a24a" metalness={0.95} roughness={0.14} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.84, 11.6]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 6.8, 10]} />
          <meshStandardMaterial color="#3b0b2a" roughness={0.85} />
        </mesh>

        <NeonTube position={[0, 0.1, 13.55]} length={24} color={accent} axis="x" intensity={1.8} />
        <NeonTube position={[-13.6, 0.1, 0]} length={26} color={PURPLE} axis="z" intensity={1.4} />
        <NeonTube position={[13.6, 0.1, 0]} length={26} color={PINK} axis="z" intensity={1.2} />

        <pointLight position={[0, 5.6, 6.0]} color="#8b5cf6" intensity={5} distance={16} decay={2} />
      </RoomShell>
    </group>
  );
}
