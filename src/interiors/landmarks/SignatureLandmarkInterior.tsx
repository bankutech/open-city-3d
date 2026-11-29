import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { BuildingDestination } from '../../config/destinations';
import { Blocker, DOOR_WIDTH, ROOM_HALF, RoomShell, type Opening, type WallSpec } from '../architecture';
import {
  BarCounter,
  BarStool,
  CeilingPanel,
  CoffeeTable,
  Desk,
  ElevatorBank,
  LedWall,
  Monitor,
  OfficeChair,
  Pedestal,
  Pendant,
  Plant,
  ReceptionDesk,
  ServerRack,
  Softbox,
  Sofa,
  TerminalKiosk,
  Whiteboard,
} from '../furniture';
import { screenTexture } from '../surfaces';
import { SignBoard } from '../../world/SignBoard';
import {
  LANDMARK_FLOOR_INFO,
  LANDMARK_PROGRAMS,
  POD_HALF_Z,
  ROOM_SLOTS,
  podWallSpan,
  roomsOnFloor,
  type LandmarkFloor,
  type SignatureRoomArchetype,
} from './landmarkPrograms';

const ROOM_HEIGHT = 5.8;
const WALL_H = 3.5;

const DOOR_GAP = 2.3;
const DOOR: Opening = {
  from: ROOM_HALF - DOOR_WIDTH / 2,
  to: ROOM_HALF + DOOR_WIDTH / 2,
  bottom: 0,
  top: 3.9,
  kind: 'door',
};
const SOUTH: WallSpec = { openings: [DOOR] };

function RoomPerson({
  position,
  yaw,
  shirt,
  skin,
  phase,
}: {
  position: [number, number, number];
  yaw: number;
  shirt: string;
  skin: string;
  phase: number;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime + phase;
    g.position.y = position[1] + Math.sin(t * 1.2) * 0.012;
    g.rotation.y = yaw + Math.sin(t * 0.32) * 0.22;
  });
  return (
    <group ref={ref} position={position} rotation={[0, yaw, 0]}>
      {[-0.11, 0.11].map((x) => (
        <mesh key={x} position={[x, 0.38, 0]} castShadow>
          <boxGeometry args={[0.16, 0.76, 0.18]} />
          <meshStandardMaterial color="#1e293b" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 1.06, 0]} castShadow>
        <boxGeometry args={[0.44, 0.62, 0.26]} />
        <meshStandardMaterial color={shirt} roughness={0.8} />
      </mesh>
      {[-0.28, 0.28].map((x) => (
        <mesh key={x} position={[x, 1.04, 0]} castShadow>
          <boxGeometry args={[0.11, 0.58, 0.15]} />
          <meshStandardMaterial color={shirt} roughness={0.82} />
        </mesh>
      ))}
      <mesh position={[0, 1.48, 0]} castShadow>
        <sphereGeometry args={[0.135, 14, 12]} />
        <meshStandardMaterial color={skin} roughness={0.72} />
      </mesh>
    </group>
  );
}

const SHIRTS = ['#1d4ed8', '#b91c1c', '#0f766e', '#7c3aed', '#b45309', '#0e7490', '#334155', '#be185d'];
const SKINS = ['#c68642', '#8d5524', '#e0ac69', '#f1c27d', '#a1665e'];

function CameraRig({ position, yaw }: { position: [number, number, number]; yaw: number }) {
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.05, 1.1, 8]} />
        <meshStandardMaterial color="#1f2937" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[0.42, 0.36, 0.6]} />
        <meshStandardMaterial color="#111827" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.2, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.11, 0.22, 16]} />
        <meshStandardMaterial color="#0b0f19" metalness={0.8} roughness={0.2} />
      </mesh>
    </group>
  );
}

function ArcadeCabinet({
  position,
  yaw,
  screen,
  neon,
}: {
  position: [number, number, number];
  yaw: number;
  screen: THREE.Texture;
  neon: string;
}) {
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.95, 0]} castShadow>
        <boxGeometry args={[0.8, 1.9, 0.7]} />
        <meshStandardMaterial color="#121218" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.25, 0.36]}>
        <planeGeometry args={[0.6, 0.45]} />
        <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={screen} emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0, 1.75, 0.355]}>
        <boxGeometry args={[0.7, 0.16, 0.02]} />
        <meshStandardMaterial color={neon} emissive={neon} emissiveIntensity={2} />
      </mesh>
    </group>
  );
}

function AcousticBooth({ x, z, accent }: { x: number; z: number; accent: string }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.9, 2.6, 2.6]} />
        <meshStandardMaterial color="#151a22" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.35, 1.31]}>
        <planeGeometry args={[2.0, 1.6]} />
        <meshPhysicalMaterial color="#9fb6cc" transparent opacity={0.28} roughness={0.08} depthWrite={false} />
      </mesh>
      <mesh position={[0, 2.7, 0]}>
        <boxGeometry args={[3.0, 0.1, 2.7]} />
        <meshStandardMaterial color="#0f151d" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.82, 0]}>
        <boxGeometry args={[2.2, 0.05, 2.0]} />
        <meshStandardMaterial color="#000000" emissive={accent} emissiveIntensity={1.4} />
      </mesh>
      <Blocker x={x} z={z} w={3.1} d={2.8} />
    </group>
  );
}

function RoomProps({
  archetype,
  cx,
  cz,
  dir,
  accent,
  seed,
}: {
  archetype: SignatureRoomArchetype;
  cx: number;
  cz: number;
  dir: 1 | -1;
  accent: string;
  seed: number;
}) {
  const screen = useMemo(() => screenTexture('dashboard', accent, seed), [accent, seed]);
  const screenB = useMemo(() => screenTexture('chart', accent, seed + 1), [accent, seed]);
  const screenCode = useMemo(() => screenTexture('code', accent, seed + 2), [accent, seed]);
  const arcade = useMemo(() => screenTexture('map', accent, seed + 3), [accent, seed]);

  // px(lx) walks from the pod's back wall (0) toward the corridor (9.4); pz(lz) is local depth.
  const px = (lx: number) => cx + dir * (lx - 3.6);
  const pz = (lz: number) => cz + lz;
  const faceCorridor = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  const faceBack = dir > 0 ? -Math.PI / 2 : Math.PI / 2;

  const parts: ReactNode[] = [];

  switch (archetype) {
    case 'reception':
      parts.push(
        <ReceptionDesk key="desk" position={[px(1.4), 0, pz(0)]} w={4.2} d={1.2} wood="#2a2018" brass={accent} />,
        <Blocker key="desk-b" x={px(1.4)} z={pz(0)} w={1.5} d={4.4} />,
        <TerminalKiosk key="kiosk" position={[px(3.7), 0, pz(1.9)]} screen={screen} accent={accent} />,
        <Blocker key="kiosk-b" x={px(3.7)} z={pz(1.9)} w={1.2} d={0.9} />,
        <Plant key="plant" position={[px(3.9), 0, pz(-2.3)]} />,
        <Blocker key="plant-b" x={px(3.9)} z={pz(-2.3)} w={0.8} d={0.8} />,
        <SignBoard key="sign" text="WELCOME" width={2.6} height={0.5} color={accent} position={[px(0.35), 2.5, pz(0)]} rotation={[0, faceCorridor, 0]} />,
      );
      break;

    case 'studio':
      parts.push(
        <mesh key="backdrop" position={[px(0.5), 1.6, pz(0)]}>
          <boxGeometry args={[0.16, 3.0, 5.0]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.22} roughness={0.9} />
        </mesh>,
        <CameraRig key="cam" position={[px(4.4), 0, pz(0)]} yaw={faceBack} />,
        <Softbox key="light-a" position={[px(2.4), 0, pz(-2.5)]} rotation={[0, faceCorridor, 0]} />,
        <Softbox key="light-b" position={[px(2.4), 0, pz(2.5)]} rotation={[0, faceCorridor, 0]} />,
        <Desk key="desk" position={[px(6.4), 0, pz(-2.1)]} w={2.2} d={0.9} top="#1f2937" legs="#111827" />,
        <Blocker key="desk-b" x={px(6.4)} z={pz(-2.1)} w={2.3} d={1.0} />,
        <Monitor key="mon" screen={screenCode} position={[px(6.4), 0.75, pz(-2.1)]} rotation={[0, faceCorridor, 0]} />,
        <OfficeChair key="chair" position={[px(7.2), 0, pz(-2.1)]} rotation={[0, faceBack, 0]} color="#262626" />,
        <mesh key="onair" position={[px(0.3), 3.05, pz(0)]} rotation={[0, faceCorridor, 0]}>
          <planeGeometry args={[1.1, 0.3]} />
          <meshStandardMaterial color="#000000" emissive="#ef4444" emissiveIntensity={2.4} />
        </mesh>,
      );
      break;

    case 'lab':
      parts.push(
        <Desk key="bench-a" position={[px(1.3), 0, pz(-1.7)]} w={3.2} d={0.95} top="#cbd5e1" legs="#334155" />,
        <Blocker key="bench-a-b" x={px(1.3)} z={pz(-1.7)} w={3.3} d={1.05} />,
        <Monitor key="mon-a" screen={screen} position={[px(1.1), 0.75, pz(-1.7)]} rotation={[0, faceCorridor, 0]} />,
        <Monitor key="mon-b" screen={screenB} position={[px(2.1), 0.75, pz(-1.7)]} rotation={[0, faceCorridor, 0]} />,
        <Desk key="bench-b" position={[px(1.3), 0, pz(1.7)]} w={3.2} d={0.95} top="#cbd5e1" legs="#334155" />,
        <Blocker key="bench-b-b" x={px(1.3)} z={pz(1.7)} w={3.3} d={1.05} />,
        <group key="robot" position={[px(5.4), 0, pz(-1.4)]}>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.34, 0.42, 1.0, 14]} />
            <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.22, 0]} rotation={[0, 0, 0.4]} castShadow>
            <boxGeometry args={[0.16, 0.9, 0.16]} />
            <meshStandardMaterial color={accent} metalness={0.4} roughness={0.4} />
          </mesh>
          <mesh position={[0.34, 1.58, 0]} castShadow>
            <boxGeometry args={[0.44, 0.12, 0.12]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.3} />
          </mesh>
          <pointLight position={[0, 1.7, 0]} color={accent} intensity={1.2} distance={3} />
        </group>,
        <Blocker key="robot-b" x={px(5.4)} z={pz(-1.4)} w={0.9} d={0.9} />,
        <Pedestal key="ped" position={[px(5.6), 0, pz(1.9)]} w={0.9} d={0.9} h={0.9} color="#1f2937" />,
        <Blocker key="ped-b" x={px(5.6)} z={pz(1.9)} w={1.0} d={1.0} />,
      );
      break;

    case 'server':
      parts.push(
        ...[-2.2, 0, 2.2].map((lz, i) => (
          <group key={`rack-${i}`}>
            <ServerRack position={[px(0.7), 0, pz(lz)]} rotation={[0, faceCorridor, 0]} led={accent} />
            <Blocker x={px(0.7)} z={pz(lz)} w={1.1} d={0.8} />
          </group>
        )),
        <TerminalKiosk key="kiosk" position={[px(4.6), 0, pz(1.9)]} screen={screen} accent={accent} />,
        <Blocker key="kiosk-b" x={px(4.6)} z={pz(1.9)} w={1.2} d={0.9} />,
        <mesh key="cold" position={[px(0.35), 2.95, pz(0)]} rotation={[0, faceCorridor, 0]}>
          <planeGeometry args={[4.6, 0.18]} />
          <meshStandardMaterial color="#000000" emissive="#22d3ee" emissiveIntensity={1.8} />
        </mesh>,
      );
      break;

    case 'arena':
      parts.push(
        <LedWall key="led" w={5.0} h={2.2} texture={arcade} position={[px(0.45), 2.0, pz(0)]} rotation={[0, faceCorridor, 0]} intensity={1.1} />,
        ...[-1.9, 1.9].map((lz, i) => (
          <group key={`cab-${i}`}>
            <ArcadeCabinet position={[px(3.2), 0, pz(lz)]} yaw={faceCorridor} screen={arcade} neon={accent} />
            <Blocker x={px(3.2)} z={pz(lz)} w={0.9} d={0.9} />
          </group>
        )),
        ...[-1.7, 0, 1.7].map((lz, i) => (
          <OfficeChair key={`seat-${i}`} position={[px(5.6), 0, pz(lz)]} rotation={[0, faceBack, 0]} color="#1e1b4b" />
        )),
        <pointLight key="wash" position={[px(3.0), 3.1, pz(0)]} color={accent} intensity={4.5} distance={9} />,
      );
      break;

    case 'gallery':
      parts.push(
        <LedWall key="artwall" w={4.4} h={2.0} texture={screenB} position={[px(0.4), 2.2, pz(0)]} rotation={[0, faceCorridor, 0]} intensity={0.85} />,
        ...[-1.8, 1.8].map((lz, i) => (
          <group key={`ped-${i}`}>
            <Pedestal position={[px(2.6), 0, pz(lz)]} w={0.9} d={0.9} h={1.0} color={i === 0 ? accent : '#334155'} />
            <Blocker x={px(2.6)} z={pz(lz)} w={1.0} d={1.0} />
          </group>
        )),
        <Sofa key="bench" position={[px(5.4), 0, pz(0)]} rotation={[0, faceBack, 0]} w={2.8} color="#334155" />,
        <Blocker key="bench-b" x={px(5.4)} z={pz(0)} w={1.1} d={2.9} />,
      );
      break;

    case 'lounge':
      parts.push(
        <Sofa key="sofa-a" position={[px(1.5), 0, pz(-1.9)]} rotation={[0, faceCorridor, 0]} w={2.6} color="#3f2a4a" />,
        <Blocker key="sofa-a-b" x={px(1.5)} z={pz(-1.9)} w={1.0} d={2.7} />,
        <Sofa key="sofa-b" position={[px(1.5), 0, pz(1.9)]} rotation={[0, faceCorridor, 0]} w={2.6} color="#3f2a4a" />,
        <Blocker key="sofa-b-b" x={px(1.5)} z={pz(1.9)} w={1.0} d={2.7} />,
        <CoffeeTable key="table" position={[px(3.6), 0, pz(0)]} w={1.4} d={0.8} top="#2b1d14" base={accent} />,
        <Blocker key="table-b" x={px(3.6)} z={pz(0)} w={1.5} d={0.9} />,
        <Plant key="plant" position={[px(5.8), 0, pz(2.4)]} />,
        <Blocker key="plant-b" x={px(5.8)} z={pz(2.4)} w={0.8} d={0.8} />,
        <Pendant key="pendant" x={px(3.4)} z={pz(0)} y={2.9} ceiling={ROOM_HEIGHT} color="#fde68a" />,
      );
      break;

    case 'office':
      parts.push(
        ...[-1.7, 1.7].map((lz, i) => (
          <group key={`desk-${i}`}>
            <Desk position={[px(1.5), 0, pz(lz)]} w={2.6} d={0.9} top="#d6d3d1" legs="#374151" />
            <Blocker x={px(1.5)} z={pz(lz)} w={2.7} d={1.0} />
            <Monitor screen={i === 0 ? screen : screenB} position={[px(1.3), 0.75, pz(lz)]} rotation={[0, faceCorridor, 0]} />
            <OfficeChair position={[px(2.6), 0, pz(lz)]} rotation={[0, faceBack, 0]} color="#1f2937" />
          </group>
        )),
        <Whiteboard key="wb" w={3.4} h={1.4} position={[px(0.4), 2.0, pz(0)]} rotation={[0, faceCorridor, 0]} />,
      );
      break;

    case 'cafe':
      parts.push(
        <BarCounter key="bar" position={[px(1.2), 0, pz(0)]} rotation={[0, Math.PI / 2, 0]} w={4.6} d={1.1} h={1.08} color="#241a14" top="#c9a24a" />,
        <Blocker key="bar-b" x={px(1.2)} z={pz(0)} w={1.3} d={4.8} />,
        ...[-1.5, 0, 1.5].map((lz, i) => (
          <group key={`stool-${i}`}>
            <BarStool position={[px(2.8), 0, pz(lz)]} />
            <Blocker x={px(2.8)} z={pz(lz)} w={0.55} d={0.55} />
          </group>
        )),
        <SignBoard key="menu" text="MENU" width={2.2} height={0.7} color={accent} position={[px(0.35), 2.4, pz(-2.1)]} rotation={[0, faceCorridor, 0]} />,
        <Pendant key="pendant" x={px(2.4)} z={pz(0)} y={2.9} ceiling={ROOM_HEIGHT} color="#ffd9a0" />,
      );
      break;

    case 'control':
      parts.push(
        <LedWall key="wall" w={5.2} h={2.2} texture={screenB} position={[px(0.4), 2.2, pz(0)]} rotation={[0, faceCorridor, 0]} intensity={1.0} />,
        <Desk key="desk" position={[px(2.0), 0, pz(0)]} w={4.0} d={1.0} top="#1f2937" legs="#111827" />,
        <Blocker key="desk-b" x={px(2.0)} z={pz(0)} w={4.1} d={1.1} />,
        ...[-1.2, 0, 1.2].map((ox, i) => (
          <Monitor key={`mon-${i}`} screen={i === 1 ? screen : screenCode} position={[px(2.0) + ox * dir, 0.78, pz(0)]} rotation={[0, faceCorridor, 0]} w={0.5} h={0.32} />
        )),
        <OfficeChair key="chair" position={[px(3.9), 0, pz(0)]} rotation={[0, faceBack, 0]} color="#0f172a" />,
      );
      break;

    case 'booth':
      parts.push(
        <AcousticBooth key="booth" x={px(2.6)} z={pz(-1.1)} accent={accent} />,
        <group key="mic" position={[px(5.4), 0, pz(0.4)]}>
          <mesh position={[0, 0.78, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 1.56, 8]} />
            <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.2, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
          </mesh>
          <Blocker x={px(5.4)} z={pz(0.4)} w={0.5} d={0.5} />
        </group>,
        <Desk key="eng" position={[px(1.4), 0, pz(2.3)]} w={2.4} d={0.8} top="#1f2937" legs="#111827" />,
        <Blocker key="eng-b" x={px(1.4)} z={pz(2.3)} w={2.5} d={0.9} />,
        <Monitor key="mon" screen={screen} position={[px(1.4), 0.75, pz(2.3)]} rotation={[0, faceCorridor, 0]} />,
      );
      break;
  }

  return <group>{parts}</group>;
}

function Pod({
  slotIndex,
  title,
  archetype,
  accent,
  seed,
}: {
  slotIndex: number;
  title: string;
  archetype: SignatureRoomArchetype;
  accent: string;
  seed: number;
}) {
  const slot = ROOM_SLOTS[slotIndex];
  const dir: 1 | -1 = slot.side === 'left' ? 1 : -1;
  const cx = slot.x;
  const cz = slot.z;
  // Both pod walls stay on the slot's own side of the spine (see podWallSpan).
  const { innerX, backX } = podWallSpan(slot.side);

  const sideSeg = (POD_HALF_Z * 2 - DOOR_GAP) / 2;
  const sideOffset = DOOR_GAP / 2 + sideSeg / 2;

  return (
    <group>
      {/* Back wall (outer facade side) */}
      <mesh position={[backX, WALL_H / 2, cz]} castShadow receiveShadow>
        <boxGeometry args={[0.3, WALL_H, POD_HALF_Z * 2]} />
        <meshStandardMaterial color="#1b1f27" roughness={0.85} />
      </mesh>
      <Blocker x={backX} z={cz} w={0.4} d={POD_HALF_Z * 2} />

      {/* Side walls */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[(innerX + backX) / 2, WALL_H / 2, cz + s * POD_HALF_Z]} castShadow receiveShadow>
            <boxGeometry args={[Math.abs(backX - innerX), WALL_H, 0.28]} />
            <meshStandardMaterial color="#1b1f27" roughness={0.85} />
          </mesh>
          <Blocker x={(innerX + backX) / 2} z={cz + s * POD_HALF_Z} w={Math.abs(backX - innerX)} d={0.38} />
        </group>
      ))}

      {/* Front wall with a doorway onto the spine */}
      {[-1, 1].map((s) => (
        <group key={`front-${s}`}>
          <mesh position={[innerX, WALL_H / 2, cz + s * sideOffset]} castShadow receiveShadow>
            <boxGeometry args={[0.28, WALL_H, sideSeg]} />
            <meshStandardMaterial color="#232833" roughness={0.8} />
          </mesh>
          <Blocker x={innerX} z={cz + s * sideOffset} w={0.38} d={sideSeg} />
        </group>
      ))}

      {/* Room accent light + doorway header */}
      <pointLight position={[cx, 3.1, cz]} color={accent} intensity={4.2} distance={9} decay={2} />
      <mesh position={[innerX, WALL_H + 0.24, cz]}>
        <boxGeometry args={[0.4, 0.48, DOOR_GAP + 0.5]} />
        <meshStandardMaterial color="#0c1016" roughness={0.7} />
      </mesh>
      <SignBoard
        text={title}
        width={4.3}
        height={0.46}
        color={accent}
        position={[dir * -4.12, 3.15, cz]}
        rotation={[0, dir * (Math.PI / 2), 0]}
      />

      <RoomProps archetype={archetype} cx={cx} cz={cz} dir={dir} accent={accent} seed={seed} />
      <RoomPerson
        position={[cx + dir * 0.9, 0, cz - 2.0]}
        yaw={dir > 0 ? -Math.PI / 2 : Math.PI / 2}
        shirt={SHIRTS[seed % SHIRTS.length]}
        skin={SKINS[seed % SKINS.length]}
        phase={seed * 0.7}
      />
      <RoomPerson
        position={[cx - dir * 0.6, 0, cz + 2.2]}
        yaw={dir > 0 ? Math.PI : 0}
        shirt={SHIRTS[(seed + 3) % SHIRTS.length]}
        skin={SKINS[(seed + 2) % SKINS.length]}
        phase={seed * 0.7 + 1.9}
      />
    </group>
  );
}

function LiftCore({ accent, floor }: { accent: string; floor: LandmarkFloor }) {
  const indicator = useMemo(() => screenTexture('brand', accent, 21), [accent]);
  return (
    <group position={[0, 0, -13.05]}>
      {/* Lift bank recessed into the north wall of the core */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8.6, 2.4]} />
        <meshStandardMaterial color="#0d1117" roughness={0.85} />
      </mesh>
      <ElevatorBank position={[0, 0, 0]} w={7.4} h={4.7} accent={accent} indicator={indicator} />
      <Blocker x={0} z={-13.05} w={7.6} d={0.7} />
      <SignBoard
        text={`LIFT CORE · FLOOR ${floor}`}
        subtext="L1 LOBBY · L2 OPS · L3 PROD · L4 EXEC"
        width={7.2}
        height={0.95}
        color={accent}
        position={[0, 4.85, 0.12]}
      />
      {/* Emergency stairs: solid stepped block against the west wall */}
      {[0, 1, 2, 3, 4, 5].map((step) => (
        <mesh key={step} position={[-11.6, 0.18 + step * 0.34, 5.0 + step * 0.62]} castShadow receiveShadow>
          <boxGeometry args={[3.0, 0.34, 0.62]} />
          <meshStandardMaterial color="#2a3038" roughness={0.9} />
        </mesh>
      ))}
      <Blocker x={-11.6} z={6.6} w={3.2} d={4.4} />
      <mesh position={[-11.6, 1.35, 8.7]} rotation={[0, 0, 0]}>
        <boxGeometry args={[3.2, 0.12, 0.12]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

export function SignatureLandmarkInterior({ dest, floor }: { dest: BuildingDestination; floor: LandmarkFloor }) {
  const program = LANDMARK_PROGRAMS[dest.id];
  const accent = program?.palette.accent ?? dest.accentColor;
  const lobbyScreen = useMemo(() => screenTexture('brand', accent, 11), [accent]);

  const floorRooms = useMemo(() => (program ? roomsOnFloor(program, floor) : []), [program, floor]);
  const floorInfo = LANDMARK_FLOOR_INFO[floor];
  const thisFloorList = floorRooms.map((r) => r.room.name).join(' · ') || 'Reception · Security · Directory · Lift core';
  const otherFloors = ([1, 2, 3, 4] as LandmarkFloor[])
    .filter((f) => f !== floor)
    .map((f) => `L${f} ${LANDMARK_FLOOR_INFO[f].short}`)
    .join(' · ');

  if (!program) return null;

  return (
    <RoomShell
      height={ROOM_HEIGHT}
      floor={program.palette.floor}
      floorTile={3.4}
      wallColor={program.palette.wall}
      ceilingColor={program.palette.ceiling}
      walls={{ south: SOUTH }}
    >
      {[-7.5, 0, 7.5].flatMap((x) =>
        [-11, -4, 3, 10].map((z) => (
          <CeilingPanel key={`${x}-${z}`} x={x} z={z} y={ROOM_HEIGHT} w={1.8} d={0.55} color="#f3f4f6" intensity={1.25} />
        )),
      )}

      {floorRooms.map(({ slotIndex, room }) => (
        <Pod
          key={room.id}
          slotIndex={slotIndex}
          title={room.name}
          archetype={room.archetype}
          accent={accent}
          seed={slotIndex + 1}
        />
      ))}

      <LiftCore accent={accent} floor={floor} />

      {/* Per-floor directory, always beside the lift core */}
      <SignBoard
        text={`FLOOR ${floor} · ${floorInfo.name.toUpperCase()}`}
        subtext={thisFloorList}
        width={8.0}
        height={1.0}
        color="#e2e8f0"
        position={[-8.6, 3.5, -13.55]}
      />
      <SignBoard
        text="BUILDING DIRECTORY"
        subtext={otherFloors}
        width={8.0}
        height={1.0}
        color="#cbd5e1"
        position={[8.6, 3.5, -13.55]}
      />

      {floor === 1 && (
        <>
          {/* Arrival atrium: reception, security, seating and the main entrance */}
          <ReceptionDesk position={[0, 0, 10.4]} w={5.2} d={1.3} wood="#221a12" brass={accent} />
          <Blocker x={0} z={10.4} w={5.4} d={1.5} />
          <TerminalKiosk position={[0, 0, 8.4]} screen={lobbyScreen} accent={accent} />
          <Blocker x={0} z={8.4} w={1.2} d={0.9} />
          <RoomPerson position={[-1.6, 0, 11.4]} yaw={0} shirt="#111827" skin={SKINS[1]} phase={0.4} />
          <RoomPerson position={[2.6, 0, 11.2]} yaw={Math.PI} shirt="#0f172a" skin={SKINS[3]} phase={2.2} />
          <RoomPerson position={[7.4, 0, 6.2]} yaw={-Math.PI / 2} shirt="#1e3a8a" skin={SKINS[0]} phase={1.1} />
          {[-3.6, 3.6].map((x) => (
            <group key={x}>
              <Plant position={[x, 0, 11.4]} />
              <Blocker x={x} z={11.4} w={0.8} d={0.8} />
            </group>
          ))}
          {[-1, 1].map((s) => (
            <group key={s}>
              <Sofa position={[s * 9.4, 0, 2.4]} rotation={[0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0]} color="#334155" w={3.2} />
              <Blocker x={s * 9.4} z={2.4} w={1.0} d={3.3} />
              <CoffeeTable position={[s * 7.6, 0, 2.4]} />
              <Blocker x={s * 7.6} z={2.4} w={1.4} d={0.9} />
            </group>
          ))}
          <SignBoard
            text={program.title}
            subtext={program.tagline}
            width={9.2}
            height={1.45}
            color={accent}
            position={[0, 4.95, 13.45]}
            rotation={[0, Math.PI, 0]}
          />
          <SignBoard
            text="MAIN EXIT"
            subtext="Open City plaza"
            width={3.2}
            height={0.7}
            color="#34d399"
            position={[0, 2.55, 13.4]}
            rotation={[0, Math.PI, 0]}
          />
        </>
      )}

      {floor !== 1 && (
        <>
          <Plant position={[-8.0, 0, 2.2]} />
          <Blocker x={-8.0} z={2.2} w={0.9} d={0.9} />
          <Plant position={[8.0, 0, 2.2]} />
          <Blocker x={8.0} z={2.2} w={0.9} d={0.9} />
          <Sofa position={[0, 0, 3.0]} rotation={[0, 0, 0]} color="#334155" w={3.4} />
          <Blocker x={0} z={3.0} w={3.5} d={1.2} />
        </>
      )}

      <pointLight position={[0, 4.6, 8.0]} color={accent} intensity={6} distance={16} decay={2} />
      <pointLight position={[0, 4.6, -8.0]} color="#cbd5e1" intensity={4} distance={16} decay={2} />
      <pointLight position={[0, 3.2, 0]} color="#e2e8f0" intensity={3} distance={12} decay={2} />
    </RoomShell>
  );
}
