import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomShell, Blocker, ROOM_HALF, DOOR_WIDTH, type Opening } from './architecture';
import {
  Armchair,
  CeilingPanel,
  CoffeeTable,
  Desk,
  ElevatorBank,
  LedWall,
  OfficeChair,
  Pendant,
  Plant,
  Pedestal,
  ReceptionDesk,
  Rug,
  Sofa,
  TerminalKiosk,
  Monitor,
  Bookshelf,
  Art,
  Column,
} from './furniture';
import { artTexture, rugTexture, screenTexture } from './surfaces';
import { SignBoard } from '../world/SignBoard';
import { SagnikHologram } from './SagnikHologram';
import type { HologramMode, PersonalHqFloor } from '../store/useGameStore';

export interface InteriorStation {
  id: string;
  position: [number, number, number];
  key: string;
  label: string;
  sublabel?: string;
  onActivate: () => void;
}

const H = ROOM_HALF;

const SOUTH_DOOR: Opening = { from: H - DOOR_WIDTH / 2, to: H + DOOR_WIDTH / 2, bottom: 0, top: 3.9, kind: 'door' };

function LobbyFloor({ hologramMode }: { hologramMode: HologramMode }) {
  const rug = useMemo(() => rugTexture('#2a211d', '#b08d57', 5), []);
  const art = useMemo(() => artTexture('#1e3a5f', '#c2410c', 8), []);
  const indicator = useMemo(() => screenTexture('brand', '#ffc23a', 2), []);
  const H1 = 7.2;
  return (
    <>
      <RoomShell
        height={H1}
        floor="marble"
        floorTile={3.5}
        wallColor="#2b3445"
        ceilingColor="#1c2330"
        walls={{
          north: {},
          east: {},
          west: {},
          south: {
            openings: [
              SOUTH_DOOR,
              { from: 0.6, to: H - DOOR_WIDTH / 2 - 0.2, bottom: 0.9, top: 6.2, kind: 'window' },
              { from: H + DOOR_WIDTH / 2 + 0.2, to: 2 * H - 0.6, bottom: 0.9, top: 6.2, kind: 'window' },
            ],
          },
        }}
      >

        {[-6, 0, 6].flatMap((x) =>
          [-6.5, 0, 6.5].map((z) => <CeilingPanel key={`${x}-${z}`} x={x} z={z} y={H1} w={2.6} d={0.7} />),
        )}
        {[-9, 9].map((x) => (
          <Pendant key={x} x={x} z={-1} y={4.3} ceiling={H1} />
        ))}

        <Rug texture={rug} w={8} d={5} position={[0, 0.01, -1]} />

        {[-10.5, 10.5].flatMap((x) =>
          [-6, 6].map((z) => (
            <group key={`${x}${z}`}>
              <Column x={x} z={z} r={0.52} h={H1} />
              <Blocker x={x} z={z} w={1.1} d={1.1} />
            </group>
          )),
        )}

        <ReceptionDesk position={[0, 0, 2.8]} />
        <Blocker x={0} z={2.8} w={6.6} d={2.0} />
        <group position={[0, 3.95, 3.78]}>
          <mesh position={[-2.4, 2.0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 2.6, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[2.4, 2.0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 2.6, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          <SignBoard text="PERSONAL HQ · LOBBY" subtext="Executive Reception · Ride Elevator to Floor 25" width={6.2} height={1.35} color="#ffc23a" />
        </group>

        <SagnikHologram position={[-5.2, 0, -6.2]} rotation={[0, 0.36, 0]} scale={0.94} variant="lobby" mode={hologramMode} />
        <Blocker x={-5.2} z={-6.2} w={2.0} d={2.0} />

        <Sofa w={2.8} position={[-8.8, 0, 2]} rotation={[0, Math.PI / 2, 0]} color="#3f4a5c" />
        <Blocker x={-8.8} z={2} w={1.0} d={2.8} />
        <CoffeeTable position={[-6.9, 0, 2]} />
        <Blocker x={-6.9} z={2} w={1.3} d={0.7} />
        <Armchair position={[-6.2, 0, -1.4]} rotation={[0, Math.PI / 4, 0]} color="#5b4636" />
        <Blocker x={-6.2} z={-1.4} w={1.1} d={1.1} />

        <Sofa w={2.8} position={[8.8, 0, 2]} rotation={[0, -Math.PI / 2, 0]} color="#3f4a5c" />
        <Blocker x={8.8} z={2} w={1.0} d={2.8} />
        <CoffeeTable position={[6.9, 0, 2]} />
        <Blocker x={6.9} z={2} w={1.3} d={0.7} />
        <Armchair position={[6.2, 0, -1.4]} rotation={[0, -Math.PI / 4, 0]} color="#5b4636" />
        <Blocker x={6.2} z={-1.4} w={1.1} d={1.1} />

        <ElevatorBank position={[0, 0, -13.7]} w={4.6} h={4.9} indicator={indicator} />
        <Blocker x={0} z={-13.1} w={5} d={0.8} />

        {[
          [-12.6, -12.6],
          [12.6, -12.6],
          [-12.6, 12.4],
          [12.6, 12.4],
        ].map(([x, z]) => (
          <group key={`${x}${z}`}>
            <Plant position={[x, 0, z]} scale={1.35} />
            <Blocker x={x} z={z} w={0.8} d={0.8} />
          </group>
        ))}
        <Art texture={art} w={2.2} h={1.5} position={[13.78, 3.6, -4]} rotation={[0, -Math.PI / 2, 0]} />
      </RoomShell>
    </>
  );
}

function ExecutiveFloor({ hologramMode }: { hologramMode: HologramMode }) {
  const H25 = 4.6;
  const rug = useMemo(() => rugTexture('#1f2a24', '#8a6f3e', 9), []);
  const gallery = useMemo(() => screenTexture('map', '#60a5fa', 4), []);
  const kiosk = useMemo(() => screenTexture('dashboard', '#ffc23a', 6), []);
  const screenA = useMemo(() => screenTexture('code', '#22d3ee', 1), []);
  const screenB = useMemo(() => screenTexture('chart', '#34d399', 2), []);
  const indicator = useMemo(() => screenTexture('brand', '#ffc23a', 3), []);
  const art = useMemo(() => artTexture('#0f766e', '#1e293b', 12), []);
  const glass = { from: 0.5, to: 2 * H - 0.5, bottom: 0.5, top: H25 - 0.4, kind: 'window' as const };

  return (
    <RoomShell
      height={H25}
      floor="walnut"
      floorTile={4}
      wallColor="#273142"
      ceilingColor="#171d29"
      walls={{
        north: { openings: [glass] },
        east: { openings: [{ ...glass, from: 0.5, to: 2 * H - 0.5 }] },
        west: { openings: [{ ...glass, from: 0.5, to: 2 * H - 0.5 }] },
        south: {
          openings: [{ from: H - 1.7, to: H + 1.7, bottom: 0, top: 3.4, kind: 'door' }],
        },
      }}
    >
      {[-6, 0, 6].flatMap((x) =>
        [-5, 3].map((z) => <CeilingPanel key={`${x}-${z}`} x={x} z={z} y={H25} w={1.8} d={0.5} color="#fff2dc" intensity={2} />),
      )}
      <Pendant x={0} z={-8.6} y={3.75} ceiling={H25} />

      <Desk position={[0, 0, -8.6]} w={2.6} d={1.1} top="#3d2a1d" />
      <Blocker x={0} z={-8.6} w={2.7} d={1.2} />
      <Monitor screen={screenA} position={[-0.6, 0.75, -8.9]} rotation={[0, Math.PI, 0]} />
      <Monitor screen={screenB} position={[0.6, 0.75, -8.9]} rotation={[0, Math.PI, 0]} />
      <OfficeChair position={[0, 0, -9.9]} rotation={[0, 0, 0]} color="#111827" />
      <Blocker x={0} z={-9.9} w={0.6} d={0.6} />

      <SagnikHologram position={[0, 0, -1.6]} scale={1.06} variant="executive" mode={hologramMode} />
      <Blocker x={0} z={-1.6} w={2.2} d={2.2} />

      <LedWall texture={gallery} w={5.4} h={2.5} position={[-13.55, 2.1, -1.5]} rotation={[0, Math.PI / 2, 0]} intensity={0.9} />
      <Pedestal position={[-8.5, 0, -1.5]} w={1.15} d={1.15} h={1.0} color="#182234" />
      <group position={[-8.5, 1.02, -1.5]}>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.92, 0.04, 0.92]} />
          <meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.7} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[-0.2, 0.24, -0.1]}>
          <boxGeometry args={[0.16, 0.44, 0.16]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.65} wireframe />
        </mesh>
        <mesh position={[0.02, 0.34, 0.04]}>
          <boxGeometry args={[0.2, 0.64, 0.2]} />
          <meshBasicMaterial color="#ffc23a" transparent opacity={0.7} wireframe />
        </mesh>
        <mesh position={[0.24, 0.2, -0.06]}>
          <boxGeometry args={[0.15, 0.36, 0.15]} />
          <meshBasicMaterial color="#67e8f9" transparent opacity={0.65} wireframe />
        </mesh>
      </group>
      <Blocker x={-8.5} z={-1.5} w={1.2} d={1.2} />

      <TerminalKiosk position={[8.5, 0, -1.5]} rotation={[0, -Math.PI / 2, 0]} screen={kiosk} accent="#ffc23a" />
      <Blocker x={8.5} z={-1.5} w={1.2} d={0.9} />

      <Rug texture={rug} w={6} d={4} position={[3.6, 0.01, 5]} />
      <Sofa position={[3.6, 0, 7.2]} rotation={[0, Math.PI, 0]} color="#334155" w={3} />
      <Blocker x={3.6} z={7.2} w={3.2} d={1.2} />
      <CoffeeTable position={[3.6, 0, 4.6]} w={1.6} d={0.8} />
      <Blocker x={3.6} z={4.6} w={1.7} d={0.9} />
      <Armchair position={[6.8, 0, 4.8]} rotation={[0, -Math.PI / 2, 0]} color="#7c2d12" />
      <Blocker x={6.8} z={4.8} w={1.1} d={1.1} />

      <Bookshelf position={[-12.7, 0, 8.6]} rotation={[0, Math.PI / 2, 0]} w={2.6} h={2.6} seed={4} />
      <Blocker x={-12.7} z={8.6} w={0.6} d={2.8} />

      <ElevatorBank position={[-4.8, 0, 13.6]} rotation={[0, Math.PI, 0]} w={2.9} h={3.6} indicator={indicator} />
      <SignBoard text="TO LOBBY FL 1" position={[-4.8, 4.0, 13.45]} rotation={[0, Math.PI, 0]} width={2.8} height={0.58} color="#94a3b8" />
      <Blocker x={-4.8} z={12.9} w={3.1} d={1} />

      <ElevatorBank position={[4.8, 0, 13.6]} rotation={[0, Math.PI, 0]} w={2.9} h={3.6} indicator={indicator} />
      <SignBoard text="TO FL 30 SKYDECK" position={[4.8, 4.0, 13.45]} rotation={[0, Math.PI, 0]} width={3.0} height={0.58} color="#22d3ee" />
      <Blocker x={4.8} z={12.9} w={3.1} d={1} />

      <Plant position={[12.6, 0, 12.6]} scale={1.2} />
      <Blocker x={12.6} z={12.6} w={0.8} d={0.8} />
      <Art texture={art} w={1.8} h={1.2} position={[0, 2.2, -13.7]} />
    </RoomShell>
  );
}

const HELIPAD_BEACON_ANGLES = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2);

function SkydeckFloor() {
  const indicator = useMemo(() => screenTexture('brand', '#22d3ee', 21), []);
  const rug = useMemo(() => rugTexture('#1e293b', '#38bdf8', 22), []);
  const beaconMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    if (beaconMatRef.current) {
      const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 3.8));
      beaconMatRef.current.color.setRGB(pulse, 0.68 * pulse, 0.12 * pulse);
    }
  });

  const H30 = 1.35;
  const rail: Opening = { from: 0.4, to: 2 * H - 0.4, bottom: 0.14, top: H30 - 0.06, kind: 'window' };

  return (
    <RoomShell
      height={H30}
      floor="concrete"
      floorTile={3.5}
      wallColor="#1e293b"
      openSky
      walls={{
        north: { openings: [rail] },
        east: { openings: [rail] },
        west: { openings: [rail] },
        south: {
          openings: [
            { from: 0.4, to: H - 2.3, bottom: 0.14, top: H30 - 0.06, kind: 'window' },
            { from: H - 1.7, to: H + 1.7, bottom: 0, top: H30, kind: 'door' },
            { from: H + 2.3, to: 2 * H - 0.4, bottom: 0.14, top: H30 - 0.06, kind: 'window' },
          ],
        },
      }}
    >
      {/* Illuminated Observation Helipad */}
      <group position={[0, 0.02, -2.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[5.4, 40]} />
          <meshStandardMaterial color="#182234" roughness={0.7} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.85, 5.2, 40]} />
          <meshBasicMaterial color="#ffc23a" />
        </mesh>
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.9, 4.08, 40]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.75} />
        </mesh>
        {/* Crisp Helicopter H markings */}
        <mesh position={[-1.05, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.52, 3.2]} />
          <meshBasicMaterial color="#ffc23a" />
        </mesh>
        <mesh position={[1.05, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.52, 3.2]} />
          <meshBasicMaterial color="#ffc23a" />
        </mesh>
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.1, 0.52]} />
          <meshBasicMaterial color="#ffc23a" />
        </mesh>
        {HELIPAD_BEACON_ANGLES.map((ang, i) => (
          <mesh key={i} position={[Math.cos(ang) * 5.25, 0.09, Math.sin(ang) * 5.25]}>
            <cylinderGeometry args={[0.1, 0.14, 0.16, 8]} />
            <meshBasicMaterial ref={i === 0 ? beaconMatRef : undefined} color="#ffc23a" />
          </mesh>
        ))}
      </group>

      {/* North Skyline Binocular / Telescope Observation Post */}
      <group position={[0, 0, -12.3]}>
        <mesh position={[0, 0.68, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.12, 1.36, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.38, -0.08]} rotation={[-0.25, 0, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.12, 0.62, 12]} />
          <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.44, -0.34]} rotation={[Math.PI / 2 - 0.25, 0, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 0.04, 12]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
      </group>
      <Blocker x={0} z={-12.3} w={0.9} d={0.9} />

      {/* East Rooftop Lounge & Firepit */}
      <Rug texture={rug} w={5.6} d={5.4} position={[8.6, 0.01, 2.2]} />
      <Sofa position={[10.5, 0, 2.2]} rotation={[0, -Math.PI / 2, 0]} color="#1e293b" w={3.6} />
      <Blocker x={10.5} z={2.2} w={1.2} d={3.8} />
      <group position={[8.0, 0, 2.2]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.75, 0.85, 0.56, 16]} />
          <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.58, 0]}>
          <cylinderGeometry args={[0.52, 0.52, 0.08, 16]} />
          <meshStandardMaterial color="#1e1b18" emissive="#fb923c" emissiveIntensity={1.6} />
        </mesh>
        <pointLight position={[0, 1.2, 0]} color="#fb923c" intensity={2.2} distance={8} />
      </group>
      <Blocker x={8.0} z={2.2} w={1.7} d={1.7} />

      {/* West Rooftop Deck Seating */}
      <Armchair position={[-9.2, 0, 1.5]} rotation={[0, Math.PI / 2, 0]} color="#0f766e" />
      <Blocker x={-9.2} z={1.5} w={1.1} d={1.1} />
      <Armchair position={[-9.2, 0, 4.2]} rotation={[0, Math.PI / 2, 0]} color="#0f766e" />
      <Blocker x={-9.2} z={4.2} w={1.1} d={1.1} />

      {/* Rooftop Elevator Bulkhead Wall & Dual Return Lifts */}
      <group position={[0, 0, 13.7]}>
        <mesh position={[-4.8, 2.2, 0.15]} castShadow>
          <boxGeometry args={[4.2, 4.4, 0.55]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
        </mesh>
        <mesh position={[4.8, 2.2, 0.15]} castShadow>
          <boxGeometry args={[4.2, 4.4, 0.55]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
        </mesh>
        <ElevatorBank position={[-4.8, 0, -0.15]} rotation={[0, Math.PI, 0]} w={2.9} h={3.6} indicator={indicator} />
        <SignBoard text="TO FLOOR 25 SUITE" position={[-4.8, 3.9, -0.25]} rotation={[0, Math.PI, 0]} width={3.0} height={0.58} color="#ffc23a" />
        <ElevatorBank position={[4.8, 0, -0.15]} rotation={[0, Math.PI, 0]} w={2.9} h={3.6} indicator={indicator} />
        <SignBoard text="TO LOBBY FL 1" position={[4.8, 3.9, -0.25]} rotation={[0, Math.PI, 0]} width={2.8} height={0.58} color="#94a3b8" />
      </group>
      <Blocker x={-4.8} z={12.9} w={3.1} d={1} />
      <Blocker x={4.8} z={12.9} w={3.1} d={1} />

      {/* Corner Planters */}
      {[
        [-12.4, -12.4],
        [12.4, -12.4],
        [-12.4, 12.2],
        [12.4, 12.2],
      ].map(([x, z]) => (
        <group key={`${x}${z}`}>
          <Plant position={[x, 0, z]} scale={1.25} />
          <Blocker x={x} z={z} w={0.8} d={0.8} />
        </group>
      ))}
    </RoomShell>
  );
}

export function PersonalHQInterior({
  floor,
  hologramMode = 'overview',
}: {
  floor: PersonalHqFloor;
  hologramMode?: HologramMode;
}) {
  if (floor === 1) return <LobbyFloor hologramMode={hologramMode} />;
  if (floor === 30) return <SkydeckFloor />;
  return <ExecutiveFloor hologramMode={hologramMode} />;
}
