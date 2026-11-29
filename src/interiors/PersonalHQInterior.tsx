import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  DREAM_HOUSE_AWARDS,
  DREAM_HOUSE_CERTIFICATIONS,
  DREAM_HOUSE_FOOTPRINT,
  DREAM_HOUSE_PROJECTS,
  SKILL_TROPHIES,
} from '../config/dreamHouseData';
import { clampDreamHouseFloor, getDreamHouseFloorMeta } from '../config/buildingFloors';
import { useGameStore, type HologramMode, type PersonalHqFloor } from '../store/useGameStore';
import { DeveloperHelicopterMesh } from '../world/CityHelipad';
import { SignBoard } from '../world/SignBoard';
import { Blocker, DOOR_WIDTH, RoomShell, Wall, type Opening } from './architecture';
import {
  CertificateWallStand,
  CompetitionTrophyPedestal,
  ProjectDioramaPedestal,
  SkillTrophyPedestal,
} from './DreamHouseExhibits';
import {
  Armchair,
  Bookshelf,
  CeilingPanel,
  CoffeeTable,
  Column,
  Desk,
  DiningTable,
  DoubleBed,
  ElevatorBank,
  FireSafetyStation,
  LedWall,
  Monitor,
  OfficeChair,
  Pendant,
  Plant,
  ProtectedStairwell,
  Rug,
  ServerRack,
  Sofa,
  TerminalKiosk,
  ToiletCubicle,
  Whiteboard,
} from './furniture';
import { SagnikHologram } from './SagnikHologram';
import { rugTexture, screenTexture } from './surfaces';

export interface InteriorStation {
  id: string;
  position: [number, number, number];
  key: string;
  label: string;
  sublabel?: string;
  hideFloorRing?: boolean;
  interactRadius?: number;
  onActivate: () => void;
}

const W = DREAM_HOUSE_FOOTPRINT.width;
const D = DREAM_HOUSE_FOOTPRINT.depth;
const HW = DREAM_HOUSE_FOOTPRINT.halfW;
const HD = DREAM_HOUSE_FOOTPRINT.halfD;

const SOUTH_DOOR: Opening = {
  from: HW - DOOR_WIDTH / 2,
  to: HW + DOOR_WIDTH / 2,
  bottom: 0,
  top: 3.9,
  kind: 'door',
};

function NeuralLabCore({ position }: { position: [number, number, number] }) {
  const orbRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (orbRef.current) {
      orbRef.current.rotation.y = t * 0.65;
      orbRef.current.rotation.z = Math.sin(t * 0.45) * 0.2;
    }
  });
  return (
    <group position={position}>
      <Blocker x={position[0]} z={position[2]} w={2.1} d={2.1} />
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.92, 1.02, 0.9, 28]} />
        <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.88, 0.02, 8, 36]} />
        <meshBasicMaterial color="#22d3ee" />
      </mesh>
      <group ref={orbRef} position={[0, 1.82, 0]}>
        <mesh>
          <icosahedronGeometry args={[0.42, 1]} />
          <meshBasicMaterial color="#22d3ee" wireframe transparent opacity={0.85} />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.2, 0]} />
          <meshBasicMaterial color="#a78bfa" transparent opacity={0.85} />
        </mesh>
        {[0, 1, 2, 3, 4].map((idx) => {
          const ang = (idx / 5) * Math.PI * 2;
          return (
            <mesh key={idx} position={[Math.cos(ang) * 0.68, idx % 2 === 0 ? 0.16 : -0.16, Math.sin(ang) * 0.68]}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshBasicMaterial color={idx % 2 === 0 ? '#ffc23a' : '#38bdf8'} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function GroundShowcaseFloor({ hologramMode }: { hologramMode: HologramMode }) {
  const H1 = 5.8;
  const rugCenter = useMemo(() => rugTexture('#182234', '#22d3ee', 5), []);
  const rugWest = useMemo(() => rugTexture('#1c1936', '#8b5cf6', 7), []);
  const rugEast = useMemo(() => rugTexture('#241c14', '#ffc23a', 9), []);
  const indicator = useMemo(() => screenTexture('brand', '#22d3ee', 2), []);
  const kioskTex = useMemo(() => screenTexture('dashboard', '#ffc23a', 6), []);
  const projectWall = useMemo(() => screenTexture('code', '#8b5cf6', 11), []);

  return (
    <RoomShell
      width={W}
      depth={D}
      height={H1}
      floor="marble"
      floorTile={3.5}
      wallColor="#232d3f"
      ceilingColor="#151d2b"
      walls={{
        north: {
          openings: [
            { from: 1.5, to: 13.5, bottom: 0.7, top: 4.8, kind: 'window' },
            { from: 30.5, to: 42.5, bottom: 0.7, top: 4.8, kind: 'window' },
          ],
        },
        east: {
          openings: [{ from: 2.0, to: 34.0, bottom: 0.7, top: 4.8, kind: 'window' }],
        },
        west: {
          openings: [{ from: 2.0, to: 34.0, bottom: 0.7, top: 4.8, kind: 'window' }],
        },
        south: {
          openings: [
            SOUTH_DOOR,
            { from: 1.5, to: HW - DOOR_WIDTH / 2 - 0.5, bottom: 0.7, top: 4.8, kind: 'window' },
            { from: HW + DOOR_WIDTH / 2 + 0.5, to: W - 1.5, bottom: 0.7, top: 4.8, kind: 'window' },
          ],
        },
      }}
    >
      
      {[-15, 0, 15].flatMap((x) =>
        [-11, 0, 11].map((z) => <CeilingPanel key={`${x}-${z}`} x={x} z={z} y={H1} w={2.4} d={0.65} color="#e0f2fe" intensity={2.1} />),
      )}
      {[-4.2, 4.2].map((x) => (
        <Pendant key={x} x={x} z={7.5} y={3.9} ceiling={H1} color="#fde68a" />
      ))}

      
      <Wall
        start={[-7.5, -HD]}
        end={[-7.5, HD]}
        height={H1}
        color="#1d2738"
        openings={[{ from: 13.5, to: 19.5, bottom: 0, top: 3.9, kind: 'door' }]}
      />
      <Blocker x={-7.5} z={-11.25} w={0.48} d={13.5} />
      <Blocker x={-7.5} z={9.75} w={0.48} d={16.5} />
      <SignBoard
        text="PROJECT SHOWCASE ROOM"
        subtext="5 Interactive 3D Engineering Exhibits"
        position={[-7.18, 4.5, -1.5]}
        rotation={[0, Math.PI / 2, 0]}
        width={5.4}
        height={0.95}
        color="#8b5cf6"
      />

      
      <Wall
        start={[7.5, -HD]}
        end={[7.5, HD]}
        height={H1}
        color="#1d2738"
        openings={[
          { from: 6.5, to: 12.5, bottom: 0, top: 3.9, kind: 'door' },
          { from: 23.5, to: 29.5, bottom: 0, top: 3.9, kind: 'door' },
        ]}
      />
      <Blocker x={7.5} z={-14.75} w={0.48} d={6.5} />
      <Blocker x={7.5} z={0} w={0.48} d={11.0} />
      <Blocker x={7.5} z={14.75} w={0.48} d={6.5} />
      <SignBoard
        text="CERTIFICATION GALLERY"
        subtext="Verified Credentials"
        position={[7.18, 4.5, -8.5]}
        rotation={[0, -Math.PI / 2, 0]}
        width={5.0}
        height={0.9}
        color="#38bdf8"
      />
      <SignBoard
        text="ACHIEVEMENT HALL"
        subtext="Hackathon Championship Trophies"
        position={[7.18, 4.5, 8.5]}
        rotation={[0, -Math.PI / 2, 0]}
        width={5.0}
        height={0.9}
        color="#ffc23a"
      />

      
      <Wall
        start={[7.5, 0]}
        end={[HW, 0]}
        height={H1}
        color="#1d2738"
        openings={[{ from: 4.5, to: 10.0, bottom: 0, top: 3.8, kind: 'door' }]}
      />
      <Blocker x={9.75} z={0} w={4.5} d={0.48} />
      <Blocker x={19.75} z={0} w={4.5} d={0.48} />

      
      <Rug texture={rugCenter} w={10} d={18} position={[0, 0.01, 2]} />
      <Column x={-5.8} z={-11.5} r={0.42} h={H1} />
      <Blocker x={-5.8} z={-11.5} w={0.9} d={0.9} />
      <Column x={5.8} z={-11.5} r={0.42} h={H1} />
      <Blocker x={5.8} z={-11.5} w={0.9} d={0.9} />

      <SagnikHologram position={[0, 0, -2.5]} rotation={[0, 0, 0]} scale={1.0} variant="lobby" mode={hologramMode} />
      <Blocker x={0} z={-2.5} w={2.2} d={2.2} />

      <TerminalKiosk position={[0, 0, -9.8]} screen={kioskTex} accent="#22d3ee" />
      <Blocker x={0} z={-9.8} w={1.2} d={0.8} />

      
      <Sofa w={2.6} position={[-5.2, 0, 7.5]} rotation={[0, Math.PI / 2, 0]} color="#334155" />
      <Blocker x={-5.2} z={7.5} w={1.0} d={2.6} />
      <CoffeeTable position={[-3.3, 0, 7.5]} />
      <Blocker x={-3.3} z={7.5} w={1.3} d={0.7} />

      <Sofa w={2.6} position={[5.2, 0, 7.5]} rotation={[0, -Math.PI / 2, 0]} color="#334155" />
      <Blocker x={5.2} z={7.5} w={1.0} d={2.6} />
      <CoffeeTable position={[3.3, 0, 7.5]} />
      <Blocker x={3.3} z={7.5} w={1.3} d={0.7} />

      <Armchair position={[-4.4, 0, -8.5]} rotation={[0, Math.PI / 4, 0]} color="#0f766e" />
      <Blocker x={-4.4} z={-8.5} w={1.1} d={1.1} />
      <Armchair position={[4.4, 0, -8.5]} rotation={[0, -Math.PI / 4, 0]} color="#0f766e" />
      <Blocker x={4.4} z={-8.5} w={1.1} d={1.1} />

      
      <ElevatorBank position={[-2.8, 0, -17.7]} w={3.6} h={4.2} accent="#22d3ee" indicator={indicator} />
      <SignBoard text="TO LEVEL 2 · SKILL LABS" position={[-2.8, 4.75, -17.4]} width={3.6} height={0.68} color="#22d3ee" />
      <Blocker x={-2.8} z={-17.1} w={3.8} d={0.8} />

      <ElevatorBank position={[2.8, 0, -17.7]} w={3.6} h={4.2} accent="#ffc23a" indicator={indicator} />
      <SignBoard text="TO ROOFTOP SKY TERRACE" position={[2.8, 4.75, -17.4]} width={3.6} height={0.68} color="#ffc23a" />
      <Blocker x={2.8} z={-17.1} w={3.8} d={0.8} />

      
      {[
        [-5.8, 15.2],
        [5.8, 15.2],
        [-20.6, -16.6],
        [-20.6, 16.4],
        [20.6, -16.6],
        [20.6, 16.4],
      ].map(([px, pz]) => (
        <group key={`p1-${px}-${pz}`}>
          <Plant position={[px, 0, pz]} scale={1.25} />
          <Blocker x={px} z={pz} w={0.8} d={0.8} />
        </group>
      ))}

      
      <Rug texture={rugWest} w={11.5} d={27} position={[-14.8, 0.01, 0]} />
      <Sofa w={2.8} position={[-8.8, 0, 2.0]} rotation={[0, -Math.PI / 2, 0]} color="#312e81" />
      <Blocker x={-8.8} z={2.0} w={1.0} d={2.8} />
      <LedWall texture={projectWall} w={9.0} h={3.0} position={[-21.72, 2.7, 0]} rotation={[0, Math.PI / 2, 0]} intensity={0.95} />
      <SignBoard
        text="PROJECT SHOWCASE"
        subtext="Walk Up & Press [E] to Inspect Each Build"
        position={[-14.8, 4.8, -17.6]}
        width={7.6}
        height={1.0}
        color="#8b5cf6"
      />
      {DREAM_HOUSE_PROJECTS.map((proj) => (
        <ProjectDioramaPedestal key={proj.id} project={proj} />
      ))}

      
      <Rug texture={rugEast} w={11} d={13} position={[14.8, 0.01, 9.2]} />
      <SignBoard
        text="ACHIEVEMENT HALL"
        subtext="Hackathon Podiums & Competition Cups"
        position={[14.8, 4.8, 17.6]}
        rotation={[0, Math.PI, 0]}
        width={7.4}
        height={1.0}
        color="#ffc23a"
      />
      {DREAM_HOUSE_AWARDS.map((award) => (
        <CompetitionTrophyPedestal key={award.id} award={award} />
      ))}

      
      <Rug texture={rugCenter} w={11} d={13} position={[14.8, 0.01, -9.2]} />
      <SignBoard
        text="CERTIFICATION GALLERY"
        subtext="Oracle Cloud AI · Python · Full-Stack Web"
        position={[14.8, 4.8, -17.6]}
        width={7.6}
        height={1.0}
        color="#38bdf8"
      />
      {DREAM_HOUSE_CERTIFICATIONS.map((cert) => (
        <CertificateWallStand key={cert.id} cert={cert} />
      ))}
    </RoomShell>
  );
}

function UpperSkillLabsFloor({
  hologramMode,
  skillLevelOverrides,
}: {
  hologramMode: HologramMode;
  skillLevelOverrides: Record<string, 1 | 2 | 3 | 4>;
}) {
  const H25 = 5.0;
  const rugCenter = useMemo(() => rugTexture('#182433', '#22d3ee', 9), []);
  const screenCode = useMemo(() => screenTexture('code', '#f59e0b', 1), []);
  const screenWeb = useMemo(() => screenTexture('dashboard', '#38bdf8', 2), []);
  const screenAi = useMemo(() => screenTexture('chart', '#22d3ee', 3), []);
  const screenSys = useMemo(() => screenTexture('map', '#10b981', 4), []);
  const indicator = useMemo(() => screenTexture('brand', '#ffc23a', 3), []);

  const glass = { from: 0.6, to: W - 0.6, bottom: 0.6, top: H25 - 0.5, kind: 'window' as const };
  const sideGlass = { from: 0.6, to: D - 0.6, bottom: 0.6, top: H25 - 0.5, kind: 'window' as const };

  return (
    <RoomShell
      width={W}
      depth={D}
      height={H25}
      floor="walnut"
      floorTile={4}
      wallColor="#1e293b"
      ceilingColor="#111827"
      walls={{
        north: { openings: [glass] },
        east: { openings: [sideGlass] },
        west: { openings: [sideGlass] },
        south: {
          openings: [
            { from: 0.6, to: HW - 5.2, bottom: 0.6, top: H25 - 0.5, kind: 'window' },
            { from: HW + 5.2, to: W - 0.6, bottom: 0.6, top: H25 - 0.5, kind: 'window' },
          ],
        },
      }}
    >
      
      {[-13.5, 0, 13.5].flatMap((x) =>
        [-9, 9].map((z) => <CeilingPanel key={`${x}-${z}`} x={x} z={z} y={H25} w={2.2} d={0.6} color="#f0f9ff" intensity={2.0} />),
      )}

      
      <Wall
        start={[-5, -HD]}
        end={[-5, HD]}
        height={H25}
        color="#1a2434"
        openings={[
          { from: 6.5, to: 12.0, bottom: 0, top: 3.7, kind: 'door' },
          { from: 24.0, to: 29.5, bottom: 0, top: 3.7, kind: 'door' },
        ]}
      />
      <Blocker x={-5} z={-14.75} w={0.48} d={6.5} />
      <Blocker x={-5} z={0} w={0.48} d={12.0} />
      <Blocker x={-5} z={14.75} w={0.48} d={6.5} />

      
      <Wall
        start={[5, -HD]}
        end={[5, HD]}
        height={H25}
        color="#1a2434"
        openings={[
          { from: 6.5, to: 12.0, bottom: 0, top: 3.7, kind: 'door' },
          { from: 24.0, to: 29.5, bottom: 0, top: 3.7, kind: 'door' },
        ]}
      />
      <Blocker x={5} z={-14.75} w={0.48} d={6.5} />
      <Blocker x={5} z={0} w={0.48} d={12.0} />
      <Blocker x={5} z={14.75} w={0.48} d={6.5} />

      
      <Wall start={[-HW, 0]} end={[-5, 0]} height={H25} color="#1a2434" />
      <Blocker x={-13.5} z={0} w={17} d={0.48} />
      <Wall start={[5, 0]} end={[HW, 0]} height={H25} color="#1a2434" />
      <Blocker x={13.5} z={0} w={17} d={0.48} />

      
      <SignBoard
        text="PROGRAMMING ROOM"
        subtext="Python · C · C++ · JS · TS · SQL · HTML · CSS"
        position={[-4.68, 4.2, -8.75]}
        rotation={[0, Math.PI / 2, 0]}
        width={4.8}
        height={0.85}
        color="#f59e0b"
      />
      <SignBoard
        text="WEB DEVELOPMENT ROOM"
        subtext="React · Next.js · Node · Express · Tailwind · Vite"
        position={[4.68, 4.2, -8.75]}
        rotation={[0, -Math.PI / 2, 0]}
        width={4.8}
        height={0.85}
        color="#38bdf8"
      />
      <SignBoard
        text="AI & ML LABORATORY"
        subtext="Gemini API · LLMs · Pandas · NumPy · ML"
        position={[-4.68, 4.2, 8.75]}
        rotation={[0, Math.PI / 2, 0]}
        width={4.8}
        height={0.85}
        color="#22d3ee"
      />
      <SignBoard
        text="BACKEND & SYSTEMS"
        subtext="MySQL · SQLite · REST · JWT · Git · CI/CD · Deploy"
        position={[4.68, 4.2, 8.75]}
        rotation={[0, -Math.PI / 2, 0]}
        width={4.8}
        height={0.85}
        color="#10b981"
      />

      
      <Rug texture={rugCenter} w={8.4} d={16} position={[0, 0.01, -4]} />
      <Pendant x={0} z={-13.2} y={3.8} ceiling={H25} color="#fde68a" />

      <Desk position={[0, 0, -13.2]} w={2.6} d={1.1} top="#3d2a1d" />
      <Blocker x={0} z={-13.2} w={2.7} d={1.2} />
      <Monitor screen={screenCode} position={[-0.6, 0.75, -13.1]} rotation={[0, Math.PI, 0]} />
      <Monitor screen={screenAi} position={[0.6, 0.75, -13.1]} rotation={[0, Math.PI, 0]} />
      <OfficeChair position={[0, 0, -14.5]} rotation={[0, 0, 0]} color="#111827" />
      <Blocker x={0} z={-14.5} w={0.6} d={0.6} />

      <SagnikHologram position={[0, 0, -5.5]} scale={0.98} variant="executive" mode={hologramMode} />
      <Blocker x={0} z={-5.5} w={2.0} d={2.0} />

      <Sofa position={[0, 0, 3.0]} rotation={[0, Math.PI, 0]} color="#334155" w={3.0} />
      <Blocker x={0} z={3.0} w={3.2} d={1.1} />
      <CoffeeTable position={[0, 0, 0.5]} w={1.6} d={0.8} />
      <Blocker x={0} z={0.5} w={1.7} d={0.9} />

      
      <ElevatorBank position={[-2.6, 0, 17.6]} rotation={[0, Math.PI, 0]} w={2.8} h={3.7} accent="#ffc23a" indicator={indicator} />
      <SignBoard text="TO FL 1 · MAIN FOYER" position={[-2.6, 4.15, 17.4]} rotation={[0, Math.PI, 0]} width={2.8} height={0.58} color="#ffc23a" />
      <Blocker x={-2.6} z={17.0} w={3.0} d={0.9} />

      <ElevatorBank position={[2.6, 0, 17.6]} rotation={[0, Math.PI, 0]} w={2.8} h={3.7} accent="#22d3ee" indicator={indicator} />
      <SignBoard text="TO ROOFTOP TERRACE" position={[2.6, 4.15, 17.4]} rotation={[0, Math.PI, 0]} width={2.8} height={0.58} color="#22d3ee" />
      <Blocker x={2.6} z={17.0} w={3.0} d={0.9} />

      
      <Desk position={[-19.8, 0, -9.0]} rotation={[0, Math.PI / 2, 0]} w={2.0} d={0.8} top="#cbd5e1" legs="#1f2937" />
      <Blocker x={-19.8} z={-9.0} w={0.9} d={2.1} />
      <Monitor screen={screenCode} position={[-20.0, 0.75, -9.0]} rotation={[0, Math.PI / 2, 0]} />
      <OfficeChair position={[-18.4, 0, -9.0]} rotation={[0, -Math.PI / 2, 0]} color="#1e3a8a" />
      <Blocker x={-18.4} z={-9.0} w={0.6} d={0.6} />
      <Whiteboard w={3.6} h={1.5} position={[-13.5, 2.3, -0.3]} rotation={[0, Math.PI, 0]} />

      
      <Desk position={[19.8, 0, -9.0]} rotation={[0, Math.PI / 2, 0]} w={2.0} d={0.8} top="#cbd5e1" legs="#1f2937" />
      <Blocker x={19.8} z={-9.0} w={0.9} d={2.1} />
      <Monitor screen={screenWeb} position={[20.0, 0.75, -9.0]} rotation={[0, -Math.PI / 2, 0]} />
      <OfficeChair position={[18.4, 0, -9.0]} rotation={[0, Math.PI / 2, 0]} color="#0f766e" />
      <Blocker x={18.4} z={-9.0} w={0.6} d={0.6} />
      <LedWall texture={screenWeb} w={4.4} h={1.8} position={[13.5, 2.3, -0.3]} rotation={[0, Math.PI, 0]} intensity={0.85} />

      
      <NeuralLabCore position={[-13.5, 0, 9.0]} />
      <LedWall texture={screenAi} w={4.4} h={1.8} position={[-13.5, 2.3, 0.3]} intensity={0.9} />

      
      {[6.2, 9.0, 11.8].map((rz) => (
        <group key={`rack-${rz}`}>
          <ServerRack position={[21.1, 0, rz]} rotation={[0, -Math.PI / 2, 0]} led="#10b981" />
          <Blocker x={21.1} z={rz} w={1.1} d={0.8} />
        </group>
      ))}
      <LedWall texture={screenSys} w={4.4} h={1.8} position={[13.5, 2.3, 0.3]} intensity={0.85} />
      <Bookshelf position={[11.2, 0, 0.6]} w={2.2} h={2.2} seed={9} />
      <Blocker x={11.2} z={0.6} w={2.3} d={0.6} />

      
      {SKILL_TROPHIES.map((skill) => (
        <SkillTrophyPedestal
          key={skill.id}
          skill={skill}
          effectiveLevel={skillLevelOverrides[skill.id] ?? skill.level}
        />
      ))}
    </RoomShell>
  );
}

const HELIPAD_BEACON_ANGLES = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2);

function DreamHouseTowerFloor({
  floor,
  hologramMode,
}: {
  floor: number;
  hologramMode: HologramMode;
}) {
  const meta = getDreamHouseFloorMeta(floor);
  const indicator = useMemo(() => screenTexture('brand', meta.accent, floor % 12), [meta.accent, floor]);
  const screenTex = useMemo(() => screenTexture(floor < 25 ? 'dashboard' : 'code', meta.accent, floor), [floor, meta.accent]);
  const rugTex = useMemo(() => rugTexture('#182235', meta.accent, floor % 9), [meta.accent, floor]);
  const isResidentialTier = floor >= 26 && floor <= 49;
  const H_FLOOR = 4.8;

  return (
    <RoomShell
      width={W}
      depth={D}
      height={H_FLOOR}
      floor={isResidentialTier ? 'walnut' : 'marble'}
      floorTile={3.5}
      wallColor="#1b2639"
      ceilingColor="#101826"
      walls={{
        north: {
          openings: [
            { from: 2.0, to: 14.0, bottom: 0.7, top: 3.9, kind: 'window' },
            { from: 30.0, to: W - 2.0, bottom: 0.7, top: 3.9, kind: 'window' },
          ],
        },
        east: { openings: [{ from: 2.0, to: D - 2.0, bottom: 0.7, top: 3.9, kind: 'window' }] },
        west: { openings: [{ from: 2.0, to: D - 2.0, bottom: 0.7, top: 3.9, kind: 'window' }] },
        south: {
          openings: [
            { from: 2.0, to: HW - 5.5, bottom: 0.7, top: 3.9, kind: 'window' },
            { from: HW + 5.5, to: W - 2.0, bottom: 0.7, top: 3.9, kind: 'window' },
          ],
        },
      }}
    >
      {[-13, 0, 13].flatMap((x) =>
        [-9, 0, 9].map((z) => (
          <CeilingPanel key={`${x}-${z}`} x={x} z={z} y={H_FLOOR} w={2.2} d={0.6} color="#dbeafe" intensity={1.75} />
        )),
      )}

      {/* Interior Partition Wing Walls with 0.88m real-world internal doorways */}
      <Wall
        start={[-6.5, -HD]}
        end={[-6.5, HD]}
        height={H_FLOOR}
        color="#182234"
        openings={[{ from: 15.0, to: 18.0, bottom: 0, top: 2.08, kind: 'door' }]}
      />
      <Blocker x={-6.5} z={-10.5} w={0.44} d={15.0} />
      <Blocker x={-6.5} z={9.0} w={0.44} d={18.0} />

      <Wall
        start={[6.5, -HD]}
        end={[6.5, HD]}
        height={H_FLOOR}
        color="#182234"
        openings={[{ from: 15.0, to: 18.0, bottom: 0, top: 2.08, kind: 'door' }]}
      />
      <Blocker x={6.5} z={-10.5} w={0.44} d={15.0} />
      <Blocker x={6.5} z={9.0} w={0.44} d={18.0} />

      {/* Floor Directory Sign (1..144) */}
      <SignBoard
        text={meta.title.toUpperCase()}
        subtext={`${meta.wing} · Lift Serves Floors 1 to 144`}
        position={[0, 3.85, -17.5]}
        width={9.2}
        height={1.35}
        color={meta.accent}
      />

      {/* Central Sky Atrium Rug & Hologram Preview */}
      <Rug texture={rugTex} w={8.8} d={15.0} position={[0, 0.01, -1.5]} />
      <SagnikHologram position={[0, 0, -5.2]} scale={0.86} variant="executive" mode={hologramMode} />
      <Blocker x={0} z={-5.2} w={1.9} d={1.9} />

      <Sofa position={[0, 0, 2.8]} rotation={[0, Math.PI, 0]} color="#1e293b" w={2.8} />
      <Blocker x={0} z={2.8} w={3.0} d={1.0} />
      <CoffeeTable position={[0, 0, 0.5]} w={1.3} d={0.7} />
      <Blocker x={0} z={0.5} w={1.4} d={0.8} />

      {/* Express Dual Elevator Bank (Floors 1..144) + Protected Fire Stairwell */}
      <ElevatorBank position={[-2.8, 0, 17.55]} rotation={[0, Math.PI, 0]} w={2.8} h={3.5} accent="#22d3ee" indicator={indicator} />
      <SignBoard text={`LIFT · FLOORS 1–144 (NOW ${floor}F)`} position={[-2.8, 3.9, 17.2]} rotation={[0, Math.PI, 0]} width={3.6} height={0.55} color="#22d3ee" />
      <Blocker x={-2.8} z={17.0} w={3.0} d={0.9} />

      <ElevatorBank position={[2.8, 0, 17.55]} rotation={[0, Math.PI, 0]} w={2.8} h={3.5} accent="#ffc23a" indicator={indicator} />
      <SignBoard text="TO 1F EXIT OR 144F HELIPAD" position={[2.8, 3.9, 17.2]} rotation={[0, Math.PI, 0]} width={3.4} height={0.55} color="#ffc23a" />
      <Blocker x={2.8} z={17.0} w={3.0} d={0.9} />

      <ProtectedStairwell position={[-3.8, 0, -15.4]} />
      <Blocker x={-3.8} z={-15.4} w={1.7} d={2.3} />
      <SignBoard text="FIRE STAIR · TO 1F EXIT" position={[-3.8, 2.75, -17.5]} width={3.0} height={0.55} color="#4ade80" />
      <FireSafetyStation position={[4.8, 0, 17.3]} />

      {/* West Wing: Workstation Studio & Archive Shelves */}
      <Desk position={[-12.6, 0, -6.0]} w={1.4} d={0.75} top="#cbd5e1" legs="#1e293b" />
      <Blocker x={-12.6} z={-6.0} w={1.5} d={0.9} />
      <Monitor screen={screenTex} position={[-12.6, 0.75, -6.1]} />
      <OfficeChair position={[-12.6, 0, -4.6]} color="#1e3a8a" />
      <Blocker x={-12.6} z={-4.6} w={0.6} d={0.6} />

      <DiningTable position={[-14.2, 0, 6.2]} />
      <Blocker x={-14.2} z={6.2} w={0.95} d={0.95} />
      <Bookshelf position={[-19.8, 0, -8.5]} rotation={[0, Math.PI / 2, 0]} w={2.4} h={2.0} d={0.36} seed={floor} />
      <Blocker x={-19.8} z={-8.5} w={0.55} d={2.5} />
      <Whiteboard position={[-14.0, 2.1, -17.7]} w={4.4} h={1.5} />

      {/* East Wing: Residential Double Bed / Server Cluster + Accessible Toilet Cubicle */}
      {isResidentialTier ? (
        <>
          <DoubleBed position={[14.5, 0, -6.5]} duvetColor={meta.accent} />
          <Blocker x={14.5} z={-6.5} w={1.7} d={2.1} />
        </>
      ) : (
        <>
          <ServerRack position={[19.5, 0, -7.5]} rotation={[0, -Math.PI / 2, 0]} led={meta.accent} />
          <Blocker x={19.5} z={-7.5} w={1.0} d={0.9} />
          <Desk position={[12.6, 0, -6.0]} w={1.4} d={0.75} top="#cbd5e1" legs="#1e293b" />
          <Blocker x={12.6} z={-6.0} w={1.5} d={0.9} />
          <OfficeChair position={[12.6, 0, -4.6]} color="#0f766e" />
        </>
      )}

      {/* Real-world Accessible Restroom Cubicle (1.5m x 1.7m) */}
      <ToiletCubicle accessible position={[18.8, 0, 12.2]} rotation={[0, Math.PI, 0]} />
      <Blocker x={18.8} z={12.2} w={1.85} d={1.65} />

      {[
        [-19.5, 14.5],
        [19.5, -14.5],
      ].map(([px, pz]) => (
        <group key={`tp-${px}-${pz}`}>
          <Plant position={[px, 0, pz]} scale={1.15} />
          <Blocker x={px} z={pz} w={0.8} d={0.8} />
        </group>
      ))}
    </RoomShell>
  );
}

function RooftopTerraceFloor({ floor = 30 }: { floor?: number }) {
  const indicator = useMemo(() => screenTexture('brand', '#22d3ee', 21), []);
  const rug = useMemo(() => rugTexture('#1e293b', '#38bdf8', 22), []);
  const beaconMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    if (beaconMatRef.current) {
      const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 3.8));
      beaconMatRef.current.color.setRGB(pulse, 0.68 * pulse, 0.12 * pulse);
    }
  });

  const H30 = 1.45;
  const rail: Opening = { from: 0.4, to: W - 0.4, bottom: 0.14, top: H30 - 0.06, kind: 'window' };
  const sideRail: Opening = { from: 0.4, to: D - 0.4, bottom: 0.14, top: H30 - 0.06, kind: 'window' };

  return (
    <RoomShell
      width={W}
      depth={D}
      height={H30}
      floor="concrete"
      floorTile={3.5}
      wallColor="#1e293b"
      openSky
      walls={{
        north: { openings: [rail] },
        east: { openings: [sideRail] },
        west: { openings: [sideRail] },
        south: {
          openings: [
            { from: 0.4, to: HW - 2.3, bottom: 0.14, top: H30 - 0.06, kind: 'window' },
            { from: HW - 1.7, to: HW + 1.7, bottom: 0, top: H30, kind: 'door' },
            { from: HW + 2.3, to: W - 0.4, bottom: 0.14, top: H30 - 0.06, kind: 'window' },
          ],
        },
      }}
    >
      
      <group position={[0, 0.02, -3.5]}>
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[6.4, 6.7, 0.09, 8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.62} metalness={0.3} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]} receiveShadow>
          <circleGeometry args={[5.9, 40]} />
          <meshStandardMaterial color="#141e2e" roughness={0.7} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.096, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[5.35, 5.75, 40]} />
          <meshBasicMaterial color="#ffc23a" />
        </mesh>
        <mesh position={[0, 0.098, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.2, 4.42, 40]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.78} />
        </mesh>
        <mesh position={[-1.05, 0.102, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.52, 3.2]} />
          <meshBasicMaterial color="#ffc23a" />
        </mesh>
        <mesh position={[1.05, 0.102, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.52, 3.2]} />
          <meshBasicMaterial color="#ffc23a" />
        </mesh>
        <mesh position={[0, 0.102, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.1, 0.52]} />
          <meshBasicMaterial color="#ffc23a" />
        </mesh>
        {HELIPAD_BEACON_ANGLES.map((ang, i) => (
          <mesh key={i} position={[Math.cos(ang) * 6.0, 0.16, Math.sin(ang) * 6.0]}>
            <cylinderGeometry args={[0.1, 0.14, 0.16, 8]} />
            <meshBasicMaterial ref={i === 0 ? beaconMatRef : undefined} color="#ffc23a" />
          </mesh>
        ))}
        
        <DeveloperHelicopterMesh position={[0, 0.09, 0]} rotation={[0, -0.35, 0]} scale={0.92} idleSpin />
      </group>
      <Blocker x={0} z={-3.5} w={4.4} d={6.2} />

      
      <group position={[0, 0, -15.5]}>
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
      <Blocker x={0} z={-15.5} w={0.9} d={0.9} />

      
      <Rug texture={rug} w={6.8} d={6.2} position={[11.2, 0.01, 3.8]} />
      <Sofa position={[12.5, 0, 4.0]} rotation={[0, -Math.PI / 2, 0]} color="#1e293b" w={3.4} />
      <Blocker x={12.5} z={4.0} w={1.2} d={3.6} />
      <group position={[9.8, 0, 4.0]}>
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
      <Blocker x={9.8} z={4.0} w={1.7} d={1.7} />

      
      <Armchair position={[-13.5, 0, 1.5]} rotation={[0, Math.PI / 2, 0]} color="#0f766e" />
      <Blocker x={-13.5} z={1.5} w={1.1} d={1.1} />
      <Armchair position={[-13.5, 0, 5.2]} rotation={[0, Math.PI / 2, 0]} color="#0f766e" />
      <Blocker x={-13.5} z={5.2} w={1.1} d={1.1} />

      
      <group position={[0, 0, 17.6]}>
        <mesh position={[-4.8, 2.2, 0.15]} castShadow>
          <boxGeometry args={[4.2, 4.4, 0.55]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
        </mesh>
        <mesh position={[4.8, 2.2, 0.15]} castShadow>
          <boxGeometry args={[4.2, 4.4, 0.55]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
        </mesh>
        <ElevatorBank position={[-4.8, 0, -0.15]} rotation={[0, Math.PI, 0]} w={2.9} h={3.6} indicator={indicator} />
        <SignBoard text={floor === 144 ? 'LIFT · 1–144F SKY TOWER' : 'TO LEVEL 2 SKILL LABS'} position={[-4.8, 3.9, -0.25]} rotation={[0, Math.PI, 0]} width={3.1} height={0.58} color="#22d3ee" />
        <ElevatorBank position={[4.8, 0, -0.15]} rotation={[0, Math.PI, 0]} w={2.9} h={3.6} indicator={indicator} />
        <SignBoard text="TO FL 1 MAIN FOYER" position={[4.8, 3.9, -0.25]} rotation={[0, Math.PI, 0]} width={2.8} height={0.58} color="#ffc23a" />
      </group>
      <SignBoard
        text={floor === 144 ? '144F · PINNACLE SKY HELIPAD (TOP FLOOR)' : '30F · EXECUTIVE PANORAMA HELIPAD DECK'}
        subtext="AIR-1 HELICOPTER · EXPRESS LIFT (1–144F)"
        position={[0, 1.85, -17.2]}
        width={8.4}
        height={1.15}
        color="#ffc23a"
      />
      <Blocker x={-4.8} z={16.9} w={3.1} d={1} />
      <Blocker x={4.8} z={16.9} w={3.1} d={1} />

      
      {[
        [-19.5, -15.5],
        [19.5, -15.5],
        [-19.5, 15.5],
        [19.5, 15.5],
        [-17.0, -4.0],
        [17.0, -4.0],
      ].map(([x, z]) => (
        <group key={`${x}${z}`}>
          <Plant position={[x, 0, z]} scale={1.35} />
          <Blocker x={x} z={z} w={0.9} d={0.9} />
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
  const skillLevelOverrides = useGameStore((s) => s.skillLevelOverrides);
  const f = clampDreamHouseFloor(floor);
  if (f === 1) return <GroundShowcaseFloor hologramMode={hologramMode} />;
  if (f === 25) return <UpperSkillLabsFloor hologramMode={hologramMode} skillLevelOverrides={skillLevelOverrides} />;
  if (f === 30 || f === 144) return <RooftopTerraceFloor floor={f} />;
  return <DreamHouseTowerFloor floor={f} hologramMode={hologramMode} />;
}
