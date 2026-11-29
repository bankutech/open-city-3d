import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { Blocker, DOOR_WIDTH, ROOM_HALF, RoomShell, type Opening, type WallSpec } from '../architecture';
import {
  BarCounter,
  BarStool,
  CoffeeTable,
  Desk,
  ElevatorBank,
  LedWall,
  Monitor,
  OfficeChair,
  Pendant,
  Plant,
  ReceptionDesk,
  Rug,
  Sofa,
  TerminalKiosk,
  Whiteboard,
} from '../furniture';
import { rugTexture, screenTexture } from '../surfaces';
import { SignBoard } from '../../world/SignBoard';
import {
  SOCIAL_HUB_ACCENT,
  SOCIAL_HUB_DEPARTMENTS,
  SOCIAL_HUB_FLOOR_INFO,
  type SocialHubFloor,
} from './socialHubConfig';

const H = ROOM_HALF;
const ROOM_H = 3.6;
const WALL_TINT = '#232830';
const SOUTH_DOOR: Opening = {
  from: H - DOOR_WIDTH / 2 - 0.6,
  to: H + DOOR_WIDTH / 2 - 0.6,
  bottom: 0,
  top: 4.3,
  kind: 'door',
};
const SOUTH: WallSpec = { openings: [SOUTH_DOOR] };

/* ------------------------------------------------------------------ textures */

function directoryTexture(current: SocialHubFloor) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0a0d13';
  ctx.fillRect(0, 0, 768, 1024);
  ctx.fillStyle = SOCIAL_HUB_ACCENT;
  ctx.fillRect(0, 0, 768, 10);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.fillText('SOCIAL MEDIA HUB', 44, 92);
  ctx.fillStyle = SOCIAL_HUB_ACCENT;
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('BUILDING DIRECTORY · NEON MILE', 44, 132);

  let y = 196;
  for (const floor of [1, 2, 3, 4] as SocialHubFloor[]) {
    const info = SOCIAL_HUB_FLOOR_INFO[floor];
    const active = floor === current;
    ctx.fillStyle = active ? 'rgba(224,130,169,0.22)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(36, y - 30, 696, 56);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText(`L${floor}`, 56, y + 6);
    ctx.fillStyle = active ? '#f9a8d4' : '#cbd5e1';
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(info.name.toUpperCase().slice(0, 26), 134, y + 6);
    y += 62;
    const departments = SOCIAL_HUB_DEPARTMENTS.filter((d) => d.floor === floor);
    for (const dept of departments) {
      ctx.fillStyle = dept.accent;
      ctx.beginPath();
      ctx.arc(80, y - 6, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '500 23px system-ui, sans-serif';
      ctx.fillText(dept.name.slice(0, 30), 96, y);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 19px system-ui, sans-serif';
      ctx.fillText(dept.code, 600, y);
      y += 40;
    }
    y += 18;
  }

  ctx.fillStyle = SOCIAL_HUB_ACCENT;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('LIFTS & STAIRS AT THE EAST END OF EVERY FLOOR', 44, 992);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/* ------------------------------------------------------------------ people */

function HubPerson({
  position,
  yaw = 0,
  shirt,
  phase = 0,
  seated = false,
}: {
  position: [number, number, number];
  yaw?: number;
  shirt: string;
  phase?: number;
  seated?: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime + phase;
    g.position.y = position[1] + Math.sin(t * 1.4) * 0.012;
    g.rotation.y = yaw + Math.sin(t * 0.5) * 0.18;
  });
  return (
    <group ref={ref} position={position} rotation={[0, yaw, 0]}>
      <mesh position={[0, seated ? 0.72 : 0.45, 0]} castShadow>
        <capsuleGeometry args={[0.17, seated ? 0.22 : 0.52, 4, 8]} />
        <meshStandardMaterial color="#1f2937" roughness={0.8} />
      </mesh>
      <mesh position={[0, seated ? 1.08 : 1.14, 0]} castShadow>
        <capsuleGeometry args={[0.24, 0.5, 4, 10]} />
        <meshStandardMaterial color={shirt} roughness={0.65} />
      </mesh>
      <mesh position={[0, seated ? 1.52 : 1.52, 0]} castShadow>
        <sphereGeometry args={[0.17, 14, 12]} />
        <meshStandardMaterial color="#c68642" roughness={0.7} />
      </mesh>
      {!seated && (
        <>
          <mesh position={[-0.28, 1.12, 0]} rotation={[0, 0, 0.14]} castShadow>
            <capsuleGeometry args={[0.075, 0.44, 4, 8]} />
            <meshStandardMaterial color={shirt} roughness={0.7} />
          </mesh>
          <mesh position={[0.28, 1.12, 0]} rotation={[0, 0, -0.14]} castShadow>
            <capsuleGeometry args={[0.075, 0.44, 4, 8]} />
            <meshStandardMaterial color={shirt} roughness={0.7} />
          </mesh>
        </>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ shell parts */

function WallRun({
  z,
  x1,
  x2,
  gaps,
  height = ROOM_H,
  color = WALL_TINT,
  thickness = 0.24,
}: {
  z: number;
  x1: number;
  x2: number;
  gaps: number[];
  height?: number;
  color?: string;
  thickness?: number;
}) {
  const segments = useMemo(() => {
    const half = 1.3;
    const sorted = [...gaps].sort((a, b) => a - b);
    const out: [number, number][] = [];
    let cursor = x1;
    for (const gap of sorted) {
      if (gap - half > cursor + 0.05) out.push([cursor, gap - half]);
      cursor = Math.max(cursor, gap + half);
    }
    if (x2 > cursor + 0.05) out.push([cursor, x2]);
    return out;
  }, [x1, x2, gaps]);

  return (
    <group>
      {segments.map(([s, e]) => (
        <group key={`${z}-${s}-${e}`}>
          <mesh position={[(s + e) / 2, height / 2, z]} castShadow receiveShadow>
            <boxGeometry args={[e - s, height, thickness]} />
            <meshStandardMaterial color={color} roughness={0.86} />
          </mesh>
          <Blocker x={(s + e) / 2} z={z} w={e - s} d={thickness + 0.1} />
        </group>
      ))}
    </group>
  );
}

function Divider({ x, z1, z2, color = WALL_TINT }: { x: number; z1: number; z2: number; color?: string }) {
  return (
    <group>
      <mesh position={[x, ROOM_H / 2, (z1 + z2) / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.24, ROOM_H, z2 - z1]} />
        <meshStandardMaterial color={color} roughness={0.86} />
      </mesh>
      <Blocker x={x} z={(z1 + z2) / 2} w={0.3} d={z2 - z1} />
    </group>
  );
}

/** Bright threshold strip and door frame around an open corridor doorway. */
function Doorway({
  x,
  z,
  facing,
  accent,
  name,
  code,
}: {
  x: number;
  z: number;
  facing: 1 | -1;
  accent: string;
  name: string;
  code: string;
}) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.85, facing * 0.02]} rotation={[0, 0, 0]}>
        <boxGeometry args={[2.9, 3.7, 0.06]} />
        <meshStandardMaterial color="#0d1117" roughness={0.7} />
      </mesh>
      {[-1.5, 1.5].map((fx) => (
        <mesh key={fx} position={[fx, 1.85, facing * 0.04]}>
          <boxGeometry args={[0.12, 3.7, 0.1]} />
          <meshStandardMaterial color="#c9a24a" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, 3.55, facing * 0.05]}>
        <boxGeometry args={[3.1, 0.14, 0.1]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[0, 0.035, facing * 0.7]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 1.5]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.5} transparent opacity={0.55} />
      </mesh>
      <SignBoard
        text={name.toUpperCase()}
        subtext={`${code} · DEPT OPEN · STEP IN`}
        width={3.1}
        height={0.78}
        color={accent}
        position={[0, 3.05, facing * 0.16]}
        rotation={[0, facing === 1 ? 0 : Math.PI, 0]}
      />
    </group>
  );
}

/* ------------------------------------------------------------------ lobby */

function LobbyFloor({ accent }: { accent: string }) {
  const dashboard = useMemo(() => screenTexture('dashboard', accent, 11), [accent]);
  const social = useMemo(() => screenTexture('brand', accent, 23), [accent]);
  const directory = useMemo(() => directoryTexture(1), []);
  const indicator = useMemo(() => screenTexture('chart', accent, 5), [accent]);
  const rug = useMemo(() => rugTexture('#3b2a3a', accent, 4), [accent]);

  return (
    <group>
      {/* Feature wall + reception */}
      <mesh position={[0, 2.3, -13.55]} receiveShadow>
        <boxGeometry args={[13.4, 4.6, 0.2]} />
        <meshStandardMaterial color="#141922" roughness={0.55} metalness={0.25} />
      </mesh>
      <LedWall w={5.6} h={2.1} texture={dashboard} position={[-0.6, 2.75, -13.42]} intensity={0.95} />
      <SignBoard
        text="SOCIAL MEDIA HUB"
        subtext="RECEPTION · CHECK-IN · VISITOR BADGES"
        width={8.6}
        height={1.5}
        color={accent}
        position={[0, 4.85, -13.6]}
      />

      <ReceptionDesk position={[-0.4, 0, -8.6]} w={7.0} d={1.5} wood="#1b2330" brass={accent} />
      <Blocker x={-0.4} z={-8.6} w={7.1} d={1.6} />
      <SignBoard
        text="RECEPTION"
        subtext="WELCOME · BADGE COLLECTION"
        width={3.2}
        height={0.62}
        color={accent}
        position={[-0.4, 1.35, -7.78]}
      />
      <HubPerson position={[-2.3, 0, -10.0]} shirt="#e2e8f0" phase={1.1} />
      <HubPerson position={[1.9, 0, -10.0]} shirt="#cbd5e1" phase={2.4} />

      <TerminalKiosk position={[3.1, 0, -6.9]} screen={social} accent={accent} />
      <Blocker x={3.1} z={-6.9} w={1.2} d={0.9} />
      <SignBoard
        text="VISITOR REGISTRATION"
        subtext="SELF CHECK-IN TERMINAL"
        width={2.6}
        height={0.44}
        color={accent}
        position={[3.1, 2.35, -7.1]}
      />

      {/* Security checkpoint */}
      <group position={[6.6, 0, -3.6]}>
        {[-1.0, 1.0].map((sx) => (
          <mesh key={sx} position={[sx, 1.25, 0]} castShadow>
            <boxGeometry args={[0.28, 2.5, 0.5]} />
            <meshStandardMaterial color="#374151" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, 2.5, 0]} castShadow>
          <boxGeometry args={[2.3, 0.3, 0.5]} />
          <meshStandardMaterial color="#111827" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 2.28, 0]}>
          <boxGeometry args={[1.5, 0.06, 0.1]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.6} />
        </mesh>
        <Blocker x={-1.0} z={0} w={0.4} d={0.6} />
        <Blocker x={1.0} z={0} w={0.4} d={0.6} />
      </group>
      <Desk position={[9.4, 0, -4.4]} w={1.9} d={1.0} top="#1f2937" legs="#111827" />
      <Blocker x={9.4} z={-4.4} w={2.0} d={1.1} />
      <Monitor screen={dashboard} position={[9.4, 0.78, -4.4]} rotation={[0, -1.2, 0]} />
      <HubPerson position={[9.4, 0, -5.9]} yaw={0.3} shirt="#0f172a" phase={0.4} />
      <SignBoard
        text="SECURITY"
        subtext="SCAN BADGE · VISITOR PASS"
        width={2.2}
        height={0.5}
        color="#22d3ee"
        position={[6.6, 3.05, -3.6]}
      />

      {/* Waiting lounge */}
      <Rug w={6.2} d={4.4} position={[-8.8, 0.01, -1.6]} texture={rug} />
      <Sofa position={[-10.6, 0, -5.4]} rotation={[0, Math.PI / 2, 0]} w={2.7} color="#3a2f3f" />
      <Blocker x={-10.6} z={-5.4} w={1.05} d={2.8} />
      <Sofa position={[-10.6, 0, 2.2]} rotation={[0, Math.PI / 2, 0]} w={2.7} color="#3a2f3f" />
      <Blocker x={-10.6} z={2.2} w={1.05} d={2.8} />
      <CoffeeTable position={[-7.9, 0, -1.6]} w={1.9} d={1.1} top="#2b1d14" base={accent} />
      <Blocker x={-7.9} z={-1.6} w={2.0} d={1.2} />
      <Pendant x={-8.8} z={-1.6} y={3.3} ceiling={5.6} color="#ffd9a0" />
      <Plant position={[-12.3, 0, -11.6]} />
      <Plant position={[-12.3, 0, 11.4]} />
      <Plant position={[12.3, 0, 11.4]} />

      {/* Directory totems facing the doors */}
      {[-4.9, 4.9].map((dx) => (
        <group key={dx} position={[dx, 0, 6.2]}>
          <mesh position={[0, 1.5, 0]} castShadow>
            <boxGeometry args={[3.3, 3.0, 0.16]} />
            <meshStandardMaterial color="#0a0d13" metalness={0.4} roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.55, 0.09]}>
            <planeGeometry args={[3.1, 2.8]} />
            <meshBasicMaterial map={directory} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[3.5, 0.28, 0.7]} />
            <meshStandardMaterial color="#111827" metalness={0.5} roughness={0.4} />
          </mesh>
          <Blocker x={dx} z={6.2} w={3.45} d={0.6} />
        </group>
      ))}
      <SignBoard
        text="FLOOR DIRECTORY"
        subtext="STUDIOS L2 · BRAND L3 · EXEC & ROOFTOP L4"
        width={5.4}
        height={0.6}
        color={accent}
        position={[0, 3.55, 6.2]}
      />

      {/* Wayfinding toward the lifts */}
      <SignBoard
        text="LIFTS & STAIRS"
        subtext="ALL FLOORS · EAST WING"
        width={3.0}
        height={0.55}
        color={accent}
        position={[9.4, 3.2, 3.4]}
        rotation={[0, -Math.PI / 2, 0]}
      />

      {/* Staircase, south-east corner */}
      <group position={[9.0, 0, 9.4]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[0, 0.16 + i * 0.28, 1.4 - i * 0.5]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 0.28, 0.5]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
          </mesh>
        ))}
        {[-1.3, 1.3].map((rx) => (
          <mesh key={rx} position={[rx, 0.95, 0.3]} rotation={[0.5, 0, 0]} castShadow>
            <boxGeometry args={[0.08, 0.08, 3.3]} />
            <meshStandardMaterial color="#c9a24a" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        <Blocker x={0} z={0.2} w={2.6} d={2.9} />
      </group>
      <SignBoard
        text="STAIRS · L2–L4"
        subtext="ACCESSIBLE STEP-FREE LIFT ALTERNATIVE"
        width={2.6}
        height={0.5}
        color={accent}
        position={[10.9, 2.9, 9.2]}
        rotation={[0, -Math.PI / 2, 0]}
      />

      {/* Lift bank on the north wall */}
      <ElevatorBank position={[6.9, 0, -13.35]} w={4.6} h={4.3} accent={accent} indicator={indicator} />
      <Blocker x={6.9} z={-13.35} w={4.8} d={0.5} />
      <mesh position={[6.9, 0.04, -12.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.4, 1.4]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.35} transparent opacity={0.4} />
      </mesh>
      <SignBoard
        text="LIFT LOBBY"
        subtext="L2 CONTENT · L3 BRAND · L4 EXEC & ROOFTOP"
        width={4.0}
        height={0.5}
        color={accent}
        position={[6.9, 5.05, -13.3]}
      />

      {/* Lobby lounge seating signage */}
      <SignBoard
        text="WAITING AREA"
        subtext="SHORT STAY · CREATOR COFFEE"
        width={2.4}
        height={0.46}
        color={accent}
        position={[-9.4, 2.55, -8.4]}
      />
    </group>
  );
}

/* ------------------------------------------------------------------ upper floors */

type RoomKind = 'creator' | 'video' | 'photo' | 'podcast' | 'ops' | 'marketing' | 'analytics' | 'conference' | 'executive' | 'rooftop';

interface HubRoom {
  name: string;
  code: string;
  accent: string;
  side: 'north' | 'south';
  span: [number, number];
  doorX: number;
  kind: RoomKind;
}

const FLOOR_ROOMS: Record<2 | 3 | 4, HubRoom[]> = {
  2: [
    { name: 'Creator Studios', code: 'L2-01', accent: '#e879f9', side: 'north', span: [-13, -1.2], doorX: -7.4, kind: 'creator' },
    { name: 'Video Production', code: 'L2-02', accent: '#38bdf8', side: 'north', span: [1.2, 13], doorX: 7.0, kind: 'video' },
    { name: 'Photography Studios', code: 'L2-03', accent: '#fbbf24', side: 'south', span: [-13, -1.2], doorX: -7.4, kind: 'photo' },
    { name: 'Podcast Studios', code: 'L2-04', accent: '#f472b6', side: 'south', span: [1.2, 13], doorX: 7.0, kind: 'podcast' },
  ],
  3: [
    { name: 'Social Media Operations', code: 'L3-01', accent: '#22d3ee', side: 'north', span: [-13, -1.2], doorX: -7.4, kind: 'ops' },
    { name: 'Marketing Department', code: 'L3-02', accent: '#fb7185', side: 'north', span: [1.2, 13], doorX: 7.0, kind: 'marketing' },
    { name: 'Analytics Department', code: 'L3-03', accent: '#a3e635', side: 'south', span: [-13, -1.2], doorX: -7.4, kind: 'analytics' },
    { name: 'Conference Rooms', code: 'L3-04', accent: '#c4b5fd', side: 'south', span: [1.2, 13], doorX: 7.0, kind: 'conference' },
  ],
  4: [
    { name: 'Executive Offices', code: 'L4-01', accent: '#f59e0b', side: 'north', span: [-13, 13], doorX: -6.4, kind: 'executive' },
    { name: 'Rooftop Creator Lounge', code: 'L4-02', accent: '#34d399', side: 'south', span: [-13, 13], doorX: 6.4, kind: 'rooftop' },
  ],
};

function RoomContents({ kind, accent }: { kind: RoomKind; accent: string }) {
  const screens = useMemo(
    () => [screenTexture('dashboard', accent, 3), screenTexture('brand', accent, 9), screenTexture('code', accent, 17)],
    [accent],
  );

  switch (kind) {
    case 'creator':
      return (
        <group>
          <mesh position={[-3.6, 1.5, -3.9]} receiveShadow>
            <boxGeometry args={[5.0, 3.0, 0.16]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.75} />
          </mesh>
          <mesh position={[3.4, 1.4, -3.6]} receiveShadow>
            <boxGeometry args={[4.2, 2.8, 0.16]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.25} roughness={0.8} />
          </mesh>
          {[-3.4, 2.4].map((lx) => (
            <group key={lx} position={[lx, 0, -1.0]}>
              <mesh position={[0, 1.6, 0]} rotation={[0, 0.4, 0.2]}>
                <boxGeometry args={[0.9, 0.9, 0.22]} />
                <meshStandardMaterial color="#111827" emissive="#fff7ed" emissiveIntensity={1.1} />
              </mesh>
              <mesh position={[0, 0.8, 0]}>
                <cylinderGeometry args={[0.03, 0.04, 1.6, 8]} />
                <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.3} />
              </mesh>
            </group>
          ))}
          <mesh position={[0.4, 1.15, 1.9]}>
            <cylinderGeometry args={[0.9, 0.9, 0.06, 28]} />
            <meshStandardMaterial color="#fde68a" emissive="#fde68a" emissiveIntensity={1.4} />
          </mesh>
          <mesh position={[0.4, 0.55, 1.9]}>
            <cylinderGeometry args={[0.04, 0.04, 1.1, 8]} />
            <meshStandardMaterial color="#374151" metalness={0.6} roughness={0.3} />
          </mesh>
          <Blocker x={0.4} z={1.9} w={1.9} d={1.9} />
          <Desk position={[3.2, 0, 1.6]} w={2.4} d={0.9} top="#1f2937" legs="#111827" />
          <Blocker x={3.2} z={1.6} w={2.5} d={1.0} />
          <Monitor screen={screens[1]} position={[3.2, 0.76, 1.6]} />
          <OfficeChair position={[3.2, 0, 2.7]} rotation={[0, Math.PI, 0]} color="#312e81" />
          <PointWash color={accent} position={[0, 3.2, -1.6]} />
        </group>
      );
    case 'video':
      return (
        <group>
          <LedWall w={5.6} h={2.3} texture={screens[0]} position={[0, 2.1, -4.0]} intensity={1.05} />
          <Desk position={[-2.2, 0, -1.6]} w={3.0} d={1.0} top="#111827" legs="#0f172a" />
          <Blocker x={-2.2} z={-1.6} w={3.1} d={1.1} />
          {[-3.0, -2.2, -1.4].map((mx) => (
            <Monitor key={mx} screen={screens[1]} position={[mx, 0.76, -1.6]} w={0.5} h={0.34} />
          ))}
          <OfficeChair position={[-2.2, 0, -0.4]} color="#1e293b" />
          <Desk position={[2.6, 0, -1.2]} w={2.4} d={0.9} top="#1f2937" legs="#111827" />
          <Blocker x={2.6} z={-1.2} w={2.5} d={1.0} />
          <Monitor screen={screens[2]} position={[2.6, 0.76, -1.2]} />
          <OfficeChair position={[2.6, 0, 0]} color="#1e293b" />
          <mesh position={[2.6, 1.05, 1.5]} castShadow>
            <boxGeometry args={[2.6, 0.5, 0.9]} />
            <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[2.6, 1.32, 1.5]}>
            <boxGeometry args={[2.4, 0.03, 0.7]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.9} />
          </mesh>
          <Blocker x={2.6} z={1.5} w={2.7} d={1.0} />
          <PointWash color={accent} position={[0, 3.2, -2.4]} />
        </group>
      );
    case 'photo':
      return (
        <group>
          <mesh position={[0.4, 1.6, -4.1]} receiveShadow>
            <boxGeometry args={[6.6, 3.2, 0.16]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
          </mesh>
          <mesh position={[0.4, 0.55, -1.2]} castShadow>
            <boxGeometry args={[3.4, 0.12, 1.8]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.4} />
          </mesh>
          <mesh position={[0.4, 0.27, -1.2]}>
            <boxGeometry args={[0.4, 0.55, 0.4]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
          </mesh>
          <Blocker x={0.4} z={-1.2} w={3.5} d={1.9} />
          {[-3.2, 3.4].map((lx) => (
            <group key={lx} position={[lx, 0, -2.4]}>
              <mesh position={[0, 1.9, 0]} rotation={[0, lx > 0 ? -0.6 : 0.6, 0]}>
                <boxGeometry args={[1.0, 1.0, 0.26]} />
                <meshStandardMaterial color="#0f172a" emissive="#fff7ed" emissiveIntensity={1.3} />
              </mesh>
              <mesh position={[0, 0.95, 0]}>
                <cylinderGeometry args={[0.035, 0.05, 1.9, 8]} />
                <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.3} />
              </mesh>
            </group>
          ))}
          <group position={[3.6, 0, 1.4]}>
            <mesh position={[0, 0.75, 0]}>
              <cylinderGeometry args={[0.03, 0.035, 1.5, 8]} />
              <meshStandardMaterial color="#111827" metalness={0.5} roughness={0.4} />
            </mesh>
            <mesh position={[0, 1.55, 0]} castShadow>
              <boxGeometry args={[0.42, 0.3, 0.3]} />
              <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.3} />
            </mesh>
            <Blocker x={3.6} z={1.4} w={0.6} d={0.6} />
          </group>
          <Desk position={[-3.8, 0, 1.5]} w={2.2} d={0.9} top="#1f2937" legs="#111827" />
          <Blocker x={-3.8} z={1.5} w={2.3} d={1.0} />
          <Monitor screen={screens[2]} position={[-3.8, 0.76, 1.5]} />
          <PointWash color={accent} position={[0, 3.2, -1.4]} />
        </group>
      );
    case 'podcast':
      return (
        <group>
          {[-2.6, 2.2].map((bx, i) => (
            <group key={bx} position={[bx, 0, -3.2]}>
              <mesh position={[0, 1.2, 0]} castShadow>
                <boxGeometry args={[3.4, 2.4, 2.2]} />
                <meshStandardMaterial color="#1a1e26" roughness={0.85} />
              </mesh>
              <mesh position={[0, 1.25, 1.1]}>
                <boxGeometry args={[2.2, 1.9, 0.05]} />
                <meshStandardMaterial color="#3b2a3a" roughness={0.9} />
              </mesh>
              <mesh position={[0, 2.45, 0]}>
                <boxGeometry args={[3.5, 0.12, 2.3]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={i === 0 ? 1.2 : 0.5} />
              </mesh>
              <Blocker x={bx} z={-3.2} w={3.5} d={2.3} />
            </group>
          ))}
          <Desk position={[0, 0, 0.4]} w={5.4} d={1.1} top="#111827" legs="#0f172a" />
          <Blocker x={0} z={0.4} w={5.5} d={1.2} />
          {[-1.6, 0, 1.6].map((mx) => (
            <Monitor key={mx} screen={screens[1]} position={[mx, 0.76, 0.4]} w={0.55} h={0.36} />
          ))}
          <mesh position={[-3.4, 1.55, 2.1]}>
            <cylinderGeometry args={[0.02, 0.03, 1.7, 8]} />
            <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[-3.4, 2.4, 2.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.24, 10]} />
            <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.25} />
          </mesh>
          <OfficeChair position={[-1.4, 0, 1.7]} rotation={[0, Math.PI, 0]} color="#111827" />
          <OfficeChair position={[1.4, 0, 1.7]} rotation={[0, Math.PI, 0]} color="#111827" />
          <PointWash color={accent} position={[0, 3.2, -1.6]} />
        </group>
      );
    case 'ops':
      return (
        <group>
          <LedWall w={6.4} h={2.2} texture={screens[0]} position={[0, 2.2, -4.0]} intensity={1.1} />
          {[
            [-3.4, -1.4],
            [0.2, -1.4],
            [3.6, -1.4],
            [-3.4, 1.6],
            [0.2, 1.6],
            [3.6, 1.6],
          ].map(([dx, dz]) => (
            <group key={`${dx}-${dz}`}>
              <Desk position={[dx, 0, dz]} w={2.4} d={0.9} top="#1f2937" legs="#111827" />
              <Blocker x={dx} z={dz} w={2.5} d={1.0} />
              <Monitor screen={screens[1]} position={[dx, 0.76, dz]} w={0.55} h={0.34} />
              <OfficeChair position={[dx, 0, dz + (dz < 0 ? 1.15 : -1.15)]} rotation={[0, dz < 0 ? Math.PI : 0, 0]} color="#0f172a" />
            </group>
          ))}
          <PointWash color={accent} position={[0, 3.3, -1.2]} />
        </group>
      );
    case 'marketing':
      return (
        <group>
          <Whiteboard w={4.4} h={1.8} position={[-3.4, 2.0, -4.0]} />
          <mesh position={[3.4, 2.0, -4.0]}>
            <boxGeometry args={[4.4, 2.2, 0.1]} />
            <meshStandardMaterial color="#27272a" roughness={0.8} />
          </mesh>
          {[-1.2, 0, 1.2].map((ox) => (
            <mesh key={ox} position={[3.4 + ox, 2.1, -3.9]}>
              <planeGeometry args={[1.0, 1.4]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.35} roughness={0.9} />
            </mesh>
          ))}
          <Desk position={[0, 0, -1.2]} w={7.4} d={1.2} top="#e2e8f0" legs="#334155" />
          <Blocker x={0} z={-1.2} w={7.5} d={1.3} />
          {[-2.4, 0, 2.4].map((ox) => (
            <group key={ox}>
              <Monitor screen={screens[2]} position={[ox, 0.82, -1.2]} w={0.5} h={0.32} />
              <OfficeChair position={[ox, 0, -2.3]} rotation={[0, 0, 0]} color="#1f2937" />
            </group>
          ))}
          <Sofa position={[0, 0, 2.6]} w={3.0} color="#3f3f46" />
          <Blocker x={0} z={2.6} w={3.1} d={1.0} />
          <PointWash color={accent} position={[0, 3.2, 0]} />
        </group>
      );
    case 'analytics':
      return (
        <group>
          <LedWall w={7.2} h={2.4} texture={screens[0]} position={[0, 2.15, -4.0]} intensity={1.2} />
          <Desk position={[0, 0, -0.9]} w={5.6} d={1.1} top="#111827" legs="#0f172a" />
          <Blocker x={0} z={-0.9} w={5.7} d={1.2} />
          {[-1.9, 0, 1.9].map((ox) => (
            <Monitor key={ox} screen={screens[1]} position={[ox, 0.78, -0.9]} w={0.6} h={0.38} />
          ))}
          {[-1.9, 0, 1.9].map((ox) => (
            <OfficeChair key={`c${ox}`} position={[ox, 0, 0.4]} rotation={[0, Math.PI, 0]} color="#0f172a" />
          ))}
          <mesh position={[1.8, 1.0, 2.4]} castShadow>
            <boxGeometry args={[3.0, 1.0, 1.0]} />
            <meshStandardMaterial color="#1e293b" metalness={0.4} roughness={0.5} />
          </mesh>
          <Blocker x={1.8} z={2.4} w={3.1} d={1.1} />
          <PointWash color={accent} position={[0, 3.3, -1.4]} />
        </group>
      );
    case 'conference':
      return (
        <group>
          <LedWall w={6.0} h={2.2} texture={screens[0]} position={[0, 2.2, -4.05]} intensity={1.0} />
          <mesh position={[0, 0.78, -0.4]} castShadow receiveShadow>
            <boxGeometry args={[7.4, 0.16, 2.4]} />
            <meshStandardMaterial color="#1c2430" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.36, -0.4]}>
            <boxGeometry args={[1.2, 0.72, 0.6]} />
            <meshStandardMaterial color="#111827" roughness={0.5} />
          </mesh>
          <Blocker x={0} z={-0.4} w={7.5} d={2.5} />
          {[-3.2, -1.9, 0.6, 1.9, 3.2].map((ox) => (
            <group key={ox}>
              <OfficeChair position={[ox, 0, -2.0]} rotation={[0, 0, 0]} color="#1f2937" />
              <OfficeChair position={[ox, 0, 1.3]} rotation={[0, Math.PI, 0]} color="#1f2937" />
            </group>
          ))}
          <PointWash color={accent} position={[0, 3.3, 0]} />
        </group>
      );
    case 'executive':
      return (
        <group>
          <mesh position={[0, 2.4, -4.0]} receiveShadow>
            <boxGeometry args={[12.0, 3.8, 0.2]} />
            <meshStandardMaterial color="#1a1f28" roughness={0.6} metalness={0.2} />
          </mesh>
          <SignBoard text="EXECUTIVE SUITES" subtext="LEADERSHIP · PRIVATE MEETING" width={5.2} height={0.8} color={accent} position={[0, 3.0, -3.9]} />
          <Desk position={[-4.6, 0, -1.6]} w={3.2} d={1.2} top="#2b1d14" legs="#1f2937" />
          <Blocker x={-4.6} z={-1.6} w={3.3} d={1.3} />
          <Monitor screen={screens[0]} position={[-4.6, 0.8, -1.6]} />
          <OfficeChair position={[-4.6, 0, -0.4]} rotation={[0, Math.PI, 0]} color="#3f2d1d" />
          <Desk position={[4.6, 0, -1.6]} w={3.2} d={1.2} top="#2b1d14" legs="#1f2937" />
          <Blocker x={4.6} z={-1.6} w={3.3} d={1.3} />
          <Monitor screen={screens[2]} position={[4.6, 0.8, -1.6]} />
          <OfficeChair position={[4.6, 0, -0.4]} rotation={[0, Math.PI, 0]} color="#3f2d1d" />
          <Sofa position={[-3.4, 0, 2.4]} w={3.0} color="#2f2a24" />
          <Blocker x={-3.4} z={2.4} w={3.1} d={1.0} />
          <Sofa position={[3.4, 0, 2.4]} w={3.0} color="#2f2a24" />
          <Blocker x={3.4} z={2.4} w={3.1} d={1.0} />
          <CoffeeTable position={[0, 0, 2.4]} w={1.8} d={1.0} top="#2b1d14" base={accent} />
          <Blocker x={0} z={2.4} w={1.9} d={1.1} />
          <Plant position={[0, 0, -3.4]} />
          <PointWash color={accent} position={[0, 3.4, 0]} />
        </group>
      );
    case 'rooftop':
      return (
        <group>
          {/* Open-air terrace: glass balustrade, planters, string lights and a bar. */}
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[13.6, 11.4]} />
            <meshStandardMaterial color="#2b2f36" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.62, 5.4]} castShadow>
            <boxGeometry args={[13.4, 1.2, 0.08]} />
            <meshPhysicalMaterial color="#bcd8e8" transparent opacity={0.28} roughness={0.08} metalness={0.2} />
          </mesh>
          {[-6.5, 6.5].map((sx) => (
            <mesh key={sx} position={[sx, 0.62, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
              <boxGeometry args={[11.0, 1.2, 0.08]} />
              <meshPhysicalMaterial color="#bcd8e8" transparent opacity={0.28} roughness={0.08} metalness={0.2} />
            </mesh>
          ))}
          {[-4.2, 0, 4.2].map((px) => (
            <group key={px}>
              <Sofa position={[px, 0, 1.6]} w={2.6} color="#1f2a26" />
              <Blocker x={px} z={1.6} w={2.7} d={1.0} />
              <CoffeeTable position={[px, 0, 3.0]} w={1.5} d={0.9} top="#2b1d14" base={accent} />
              <Blocker x={px} z={3.0} w={1.6} d={1.0} />
            </group>
          ))}
          <BarCounter position={[-4.4, 0, -3.4]} w={4.6} d={1.1} h={1.05} color="#241a14" top="#c9a24a" />
          <Blocker x={-4.4} z={-3.4} w={4.7} d={1.2} />
          {[-5.8, -4.4, -3.0].map((sx) => (
            <group key={sx}>
              <BarStool position={[sx, 0, -2.3]} />
              <Blocker x={sx} z={-2.3} w={0.55} d={0.55} />
            </group>
          ))}
          <SignBoard text="ROOFTOP CREATOR LOUNGE" subtext="OPEN AIR · SKYLINE VIEWS · MEMBERS & VISITORS" width={6.4} height={0.9} color={accent} position={[2.6, 2.9, -4.35]} />
          {Array.from({ length: 9 }).map((_, i) => (
            <mesh key={`bulb-${i}`} position={[-6.2 + i * 1.55, 3.15, 4.6]}>
              <sphereGeometry args={[0.09, 8, 8]} />
              <meshBasicMaterial color="#ffd9a0" />
            </mesh>
          ))}
          {[-6.0, 6.0].map((px) => (
            <Plant key={px} position={[px, 0, -4.4]} />
          ))}
          <HubPerson position={[0.4, 0, -2.6]} yaw={0.6} shirt="#0f172a" phase={0.8} />
          <HubPerson position={[3.4, 0, 3.6]} yaw={-2.2} shirt="#34d399" phase={1.9} />
          <pointLight position={[0, 3.6, 0]} color="#ffd9a0" intensity={5.5} distance={18} />
        </group>
      );
  }
}

function PointWash({ color, position }: { color: string; position: [number, number, number] }) {
  return <pointLight position={position} color={color} intensity={4.2} distance={11} />;
}

function UpperFloor({ floor, accent }: { floor: 2 | 3 | 4; accent: string }) {
  const rooms = FLOOR_ROOMS[floor];
  const northRooms = rooms.filter((r) => r.side === 'north');
  const southRooms = rooms.filter((r) => r.side === 'south');
  const northGaps = northRooms.map((r) => r.doorX);
  const southGaps = southRooms.map((r) => r.doorX);
  const indicator = useMemo(() => screenTexture('chart', accent, floor * 7), [accent, floor]);

  return (
    <group>
      {/* corridor partitions with open doorways */}
      <WallRun z={-1.8} x1={-13.2} x2={13.2} gaps={northGaps} />
      <WallRun z={1.8} x1={-13.2} x2={13.2} gaps={southGaps} />
      {/* outer side walls */}
      <Divider x={-13.3} z1={-13.2} z2={1.8} />
      <Divider x={13.3} z1={-13.2} z2={1.8} />

      {northRooms.map((room) => (
        <group key={room.code}>
          <Divider x={room.span[0]} z1={-13.2} z2={-1.8} />
          <RoomShellPlate accent={room.accent} z={-1.8} x1={room.span[0]} x2={room.span[1]} />
          <Doorway x={room.doorX} z={-1.8} facing={1} accent={room.accent} name={room.name} code={room.code} />
          <group position={[(room.span[0] + room.span[1]) / 2, 0, -7.4]}>
            <RoomContents kind={room.kind} accent={room.accent} />
            <HubPerson
              position={[room.kind === 'conference' ? 2.6 : -2.2, 0, 1.2]}
              yaw={Math.PI}
              shirt={room.accent}
              phase={room.doorX * 0.2}
            />
          </group>
        </group>
      ))}
      {southRooms.map((room) => (
        <group key={room.code}>
          <Divider x={room.span[0]} z1={1.8} z2={13.2} />
          <RoomShellPlate accent={room.accent} z={1.8} x1={room.span[0]} x2={room.span[1]} />
          <Doorway x={room.doorX} z={1.8} facing={-1} accent={room.accent} name={room.name} code={room.code} />
          <group position={[(room.span[0] + room.span[1]) / 2, 0, 7.4]} rotation={[0, Math.PI, 0]}>
            <RoomContents kind={room.kind} accent={room.accent} />
            <HubPerson position={[2.0, 0, -1.0]} yaw={0} shirt={room.accent} phase={room.doorX * 0.3} />
          </group>
        </group>
      ))}

      {/* upper floors keep the shell's south opening glazed, not open to the void */}
      <mesh position={[0, 2.1, 13.7]} castShadow>
        <boxGeometry args={[7.0, 4.2, 0.14]} />
        <meshPhysicalMaterial color="#bcd8e8" transparent opacity={0.3} roughness={0.08} metalness={0.2} />
      </mesh>
      {[-3.4, 0, 3.4].map((mx) => (
        <mesh key={mx} position={[mx, 2.1, 13.62]}>
          <boxGeometry args={[0.12, 4.2, 0.18]} />
          <meshStandardMaterial color="#c9a24a" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <Blocker x={0} z={13.66} w={7.2} d={0.4} />

      {/* floor identity + wayfinding */}
      <SignBoard
        text={`FLOOR ${floor}`}
        subtext={SOCIAL_HUB_FLOOR_INFO[floor as SocialHubFloor].tagline.toUpperCase()}
        width={3.4}
        height={0.7}
        color={accent}
        position={[8.2, 3.1, 0]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <SignBoard
        text={SOCIAL_HUB_FLOOR_INFO[floor as SocialHubFloor].name.toUpperCase()}
        subtext={`LIFTS & STAIRS · WEST END`}
        width={4.2}
        height={0.62}
        color={accent}
        position={[-9.6, 3.1, 0]}
        rotation={[0, -Math.PI / 2, 0]}
      />

      {/* lift bank at the east end of the corridor */}
      <ElevatorBank position={[13.55, 0, 0]} rotation={[0, -Math.PI / 2, 0]} w={4.2} h={4.0} accent={accent} indicator={indicator} />
      <Blocker x={13.4} z={0} w={0.5} d={4.4} />

      {/* staircase flight at the west end */}
      <group position={[-12.6, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[0, 0.16 + i * 0.28, 1.4 - i * 0.5]} castShadow receiveShadow>
            <boxGeometry args={[2.2, 0.28, 0.5]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
          </mesh>
        ))}
        <Blocker x={0} z={0.2} w={2.4} d={2.9} />
      </group>

      <CeilingGlow floor={floor} />
    </group>
  );
}

function RoomShellPlate({ accent, z, x1, x2 }: { accent: string; z: number; x1: number; x2: number }) {
  return (
    <mesh position={[(x1 + x2) / 2, 0.015, z + (z < 0 ? -0.28 : 0.28)]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[Math.min(7, x2 - x1 - 1.2), 0.42]} />
      <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7} transparent opacity={0.85} />
    </mesh>
  );
}

function CeilingGlow({ floor }: { floor: number }) {
  return (
    <>
      {[-9.5, -4.5, 0.5, 5.5, 10.5].map((gz) => (
        <mesh key={gz} position={[0, 5.55, gz]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[22, 0.42]} />
          <meshStandardMaterial
            color={floor === 4 ? '#cbd5e1' : '#f8fafc'}
            emissive="#ffffff"
            emissiveIntensity={1.3}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ main */

export function SocialHubInterior() {
  const floor = useGameStore((s) => s.socialHubFloor);
  const accent = SOCIAL_HUB_ACCENT;

  return (
    <RoomShell height={5.6} floor="dark-tile" floorTile={3.2} wallColor="#2a2f38" ceilingColor="#141a22" walls={{ south: SOUTH }}>
      <ambientLight intensity={0.34} color="#cfe0f5" />
      <directionalLight position={[8, 14, 10]} intensity={0.55} color="#ffe9c9" />

      {floor === 1 ? <LobbyFloor accent={accent} /> : <UpperFloor floor={floor} accent={accent} />}

      {/* entrance mat and lobby lighting always visible from the doors */}
      <mesh position={[0.2, 0.02, 11.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.6, 3.2]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.25} transparent opacity={0.5} />
      </mesh>
      <pointLight position={[0, 4.6, 6]} color="#ffe6c4" intensity={7} distance={16} />
      <pointLight position={[0, 4.6, -6]} color="#dbeafe" intensity={6} distance={16} />
    </RoomShell>
  );
}
