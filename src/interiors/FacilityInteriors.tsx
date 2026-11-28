import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CityPlace } from '../config/cityPlaces';
import { SignBoard } from '../world/SignBoard';
import { KitchenChef } from '../world/PlazaFoodCourtScene';
import { AirportInteriorConcourseLife } from '../cityLife/AirportLivingSystem';
import { Blocker, DOOR_WIDTH, ROOM_HALF, RoomShell, type Opening, type WallSpec } from './architecture';
import {
  Bookshelf,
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
  Rug,
  ServerRack,
  Sofa,
  TerminalKiosk,
  Whiteboard,
} from './furniture';
import { getFacilityInteriorTheme } from './facilityInteriorTheme';
import { rugTexture, screenTexture } from './surfaces';

const H = ROOM_HALF;
const DOOR: Opening = { from: H - DOOR_WIDTH / 2, to: H + DOOR_WIDTH / 2, bottom: 0, top: 3.7, kind: 'door' };
const SOUTH: WallSpec = {
  openings: [
    DOOR,
    { from: 2.0, to: H - DOOR_WIDTH / 2 - 0.6, bottom: 0.7, top: 4.5, kind: 'window' },
    { from: H + DOOR_WIDTH / 2 + 0.6, to: H * 2 - 2.0, bottom: 0.7, top: 4.5, kind: 'window' },
  ],
};

function CeilingGrid({ color = '#eef4ff', intensity = 1.65, height = 5.8 }: { color?: string; intensity?: number; height?: number }) {
  return (
    <>
      {[-7, 0, 7].flatMap((x) =>
        [-7, 0, 7].map((z) => <CeilingPanel key={`${x}-${z}`} x={x} z={z} y={height} w={1.8} d={0.6} color={color} intensity={intensity} />),
      )}
    </>
  );
}

function Treadmill({ position, accent }: { position: [number, number, number]; accent: string }) {
  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.22, 2.05]} />
        <meshStandardMaterial color="#111827" roughness={0.6} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.26, 0.08]}>
        <boxGeometry args={[0.72, 0.02, 1.68]} />
        <meshStandardMaterial color="#1f2937" roughness={0.9} />
      </mesh>
      {[-0.4, 0.4].map((x) => (
        <mesh key={x} position={[x, 0.72, -0.82]} castShadow>
          <boxGeometry args={[0.08, 1.15, 0.08]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 1.24, -0.78]} rotation={[-0.35, 0, 0]} castShadow>
        <boxGeometry args={[0.88, 0.34, 0.22]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, 1.26, -0.66]} rotation={[-0.35, 0, 0]}>
        <planeGeometry args={[0.52, 0.22]} />
        <meshStandardMaterial color="#000000" emissive={accent} emissiveIntensity={1.5} />
      </mesh>
    </group>
  );
}

function SquatRack({ position, accent }: { position: [number, number, number]; accent: string }) {
  return (
    <group position={position} rotation={[0, Math.PI / 2, 0]}>
      {[-0.78, 0.78].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.15, -0.35]} castShadow>
            <boxGeometry args={[0.1, 2.3, 0.1]} />
            <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.35} />
          </mesh>
          <mesh position={[x, 1.15, 0.35]} castShadow>
            <boxGeometry args={[0.1, 2.3, 0.1]} />
            <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.35} />
          </mesh>
          <mesh position={[x, 2.26, 0]}>
            <boxGeometry args={[0.1, 0.1, 0.8]} />
            <meshStandardMaterial color={accent} roughness={0.35} metalness={0.4} />
          </mesh>
        </group>
      ))}
      {/* Pull-up bar + barbell */}
      <mesh position={[0, 2.26, -0.35]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.03, 0.03, 1.6, 10]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.18, 0.35]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 2.2, 10]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.18} />
      </mesh>
      {[-0.98, -0.88, 0.88, 0.98].map((px, i) => (
        <mesh key={i} position={[px, 1.18, 0.35]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[i % 2 === 0 ? 0.24 : 0.28, i % 2 === 0 ? 0.24 : 0.28, 0.06, 16]} />
          <meshStandardMaterial color={i % 2 === 0 ? accent : '#0f172a'} roughness={0.45} />
        </mesh>
      ))}
      {/* Flat weight bench */}
      <mesh position={[0, 0.44, 0.5]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.12, 1.3]} />
        <meshStandardMaterial color="#111827" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.22, 0.95]} castShadow>
        <boxGeometry args={[0.18, 0.44, 0.18]} />
        <meshStandardMaterial color="#334155" metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.22, 0.05]} castShadow>
        <boxGeometry args={[0.18, 0.44, 0.18]} />
        <meshStandardMaterial color="#334155" metalness={0.6} />
      </mesh>
    </group>
  );
}

function GymBench({ position, rotation = [0, 0, 0] }: { position: [number, number, number]; rotation?: [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.1, 0.56]} />
        <meshStandardMaterial color="#92400e" roughness={0.55} />
      </mesh>
      {[-0.78, 0.78].map((x) => (
        <mesh key={x} position={[x, 0.2, 0]} castShadow>
          <boxGeometry args={[0.1, 0.4, 0.48]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function ShowroomCar({ color = '#0284c7', position }: { color?: string; position: [number, number, number] }) {
  const rotRef = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rotRef.current) rotRef.current.rotation.y += dt * 0.32;
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <cylinderGeometry args={[2.8, 3.0, 0.24, 36]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.8, 0.03, 8, 40]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      <group ref={rotRef} position={[0, 0.24, 0]}>
        <mesh position={[0, 0.46, 0]} castShadow>
          <boxGeometry args={[2.0, 0.54, 4.1]} />
          <meshStandardMaterial color={color} metalness={0.72} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.92, -0.25]} castShadow>
          <boxGeometry args={[1.68, 0.46, 2.1]} />
          <meshPhysicalMaterial color="#93c5fd" metalness={0.2} roughness={0.08} transparent opacity={0.85} />
        </mesh>
        {[
          [-0.95, 0.28, 1.35],
          [0.95, 0.28, 1.35],
          [-0.95, 0.28, -1.35],
          [0.95, 0.28, -1.35],
        ].map(([wx, wy, wz], idx) => (
          <mesh key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.22, 16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.75} />
          </mesh>
        ))}
      </group>
      <Blocker x={position[0]} z={position[2]} w={5.6} d={5.6} />
    </group>
  );
}

function GymInterior({ place, accent }: { place: CityPlace; accent: string }) {
  const screen = useMemo(() => screenTexture('dashboard', accent, 41), [accent]);
  return (
    <RoomShell height={5.8} floor="concrete" floorTile={3.5} wallColor="#18202c" ceilingColor="#0f1622" walls={{ south: SOUTH }}>
      <CeilingGrid color="#dbeafe" intensity={1.75} />
      <SignBoard text={place.name} subtext="Strength · Turf Track · Cardio Floor" width={7.2} height={1.25} color={accent} position={[0, 4.85, -13.65]} />

      {/* Emerald athletic turf sprint track running down the main floor */}
      <mesh position={[0, 0.014, 1.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.4, 22]} />
        <meshStandardMaterial color="#0d6e4c" roughness={0.92} />
      </mesh>
      {[-2.2, 2.2].map((lx) => (
        <mesh key={lx} position={[lx, 0.018, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.08, 22]} />
          <meshStandardMaterial color="#e2e8f0" emissive={accent} emissiveIntensity={0.45} />
        </mesh>
      ))}

      {/* Studio Mirror Wall along West Wall */}
      <mesh position={[-13.72, 2.4, -2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[18, 3.6]} />
        <meshPhysicalMaterial color="#a5d8ff" metalness={0.88} roughness={0.08} envMapIntensity={1.6} />
      </mesh>

      {/* Free Weights & Squat Racks (West Side) */}
      <SquatRack position={[-8.8, 0, -5.2]} accent={accent} />
      <Blocker x={-8.8} z={-5.2} w={2.4} d={2.8} />
      <SquatRack position={[-8.8, 0, 0.4]} accent={accent} />
      <Blocker x={-8.8} z={0.4} w={2.4} d={2.8} />

      {/* Cardio Row: 3 Treadmills (East Side) */}
      {[-6.0, -2.5, 1.0].map((z) => (
        <group key={z}>
          <Treadmill position={[8.8, 0, z]} accent={accent} />
          <Blocker x={8.8} z={z} w={2.4} d={1.3} />
        </group>
      ))}

      {/* Heavy Boxing Bag Corner (East Rear) */}
      <group position={[11.4, 0, -10.4]}>
        <mesh position={[0, 1.9, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 1.5, 14]} />
          <meshStandardMaterial color="#dc2626" roughness={0.5} />
        </mesh>
        <mesh position={[0, 2.9, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.6, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} />
        </mesh>
        <Blocker x={11.4} z={-10.4} w={1.2} d={1.2} />
      </group>

      {/* Rear Check-In & Smoothie Reception + Interactive Terminal */}
      <ReceptionDesk position={[0, 0, -9.2]} w={5.8} d={1.6} wood="#1e293b" brass={accent} />
      <Blocker x={0} z={-9.2} w={6.0} d={1.8} />
      <TerminalKiosk position={[0, 0, -7.2]} screen={screen} accent={accent} />
      <Blocker x={0} z={-7.2} w={1.1} d={0.8} />

      {/* Gym Benches (Sittable!) */}
      <GymBench position={[-6.8, 0, 6.2]} rotation={[0, Math.PI / 2, 0]} />
      <Blocker x={-6.8} z={6.2} w={0.7} d={2.1} />
      <GymBench position={[6.8, 0, 6.2]} rotation={[0, -Math.PI / 2, 0]} />
      <Blocker x={6.8} z={6.2} w={0.7} d={2.1} />

      <Plant position={[-12.2, 0, 11.2]} />
      <Plant position={[12.2, 0, 11.2]} />
    </RoomShell>
  );
}

function DiningInterior({ place, accent }: { place: CityPlace; accent: string }) {
  const screen = useMemo(() => screenTexture('dashboard', accent, 42), [accent]);
  const isPlazaFoodCourt = place.id === 'fac-plaza-food-court';

  return (
    <RoomShell height={5.6} floor="walnut" floorTile={3.5} wallColor="#f5ede2" ceilingColor="#efe5d6" walls={{ south: SOUTH }}>
      <CeilingGrid color="#fff1d6" intensity={1.55} height={5.6} />
      <SignBoard text={place.name} subtext="Open Kitchen & Dining Hall" width={7.2} height={1.25} color={accent} position={[0, 4.7, -13.65]} />

      {/* Warm Open Kitchen Counter & Equipment along Rear Wall */}
      <ReceptionDesk position={[0, 0, -8.8]} w={11.0} d={1.6} wood="#5c3a21" brass={accent} />
      <Blocker x={0} z={-8.8} w={11.2} d={1.8} />
      <mesh position={[-3.6, 1.35, -8.8]} castShadow>
        <boxGeometry args={[1.6, 0.55, 0.9]} />
        <meshPhysicalMaterial color="#d8eefc" transparent opacity={0.35} roughness={0.1} />
      </mesh>
      <mesh position={[3.6, 1.35, -8.8]} castShadow>
        <boxGeometry args={[1.6, 0.55, 0.9]} />
        <meshPhysicalMaterial color="#d8eefc" transparent opacity={0.35} roughness={0.1} />
      </mesh>

      {/* Rear Bakery Brick Oven & Stainless Grill */}
      <group position={[-4.5, 0, -12.1]}>
        <mesh position={[0, 1.25, 0]} castShadow>
          <boxGeometry args={[3.2, 2.5, 2.0]} />
          <meshStandardMaterial color="#b45309" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.95, 1.02]}>
          <boxGeometry args={[1.2, 0.85, 0.08]} />
          <meshStandardMaterial color="#000000" emissive="#fb923c" emissiveIntensity={1.9} />
        </mesh>
      </group>
      <group position={[4.5, 0, -12.1]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[3.2, 1.1, 1.6]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0, 2.9, 0]} castShadow>
          <boxGeometry args={[3.4, 0.7, 1.8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
      </group>

      {isPlazaFoodCourt && (
        <>
          <KitchenChef position={[-3.6, 0, -10.1]} mode="knead" apronColor="#f97316" />
          <KitchenChef position={[3.6, 0, -10.1]} mode="grill" apronColor="#1e293b" phaseOffset={1.3} />
        </>
      )}

      {/* Order Kiosk */}
      <TerminalKiosk position={[0, 0, -7.2]} screen={screen} accent={accent} />
      <Blocker x={0} z={-7.2} w={1.1} d={0.8} />

      {/* Dining Tables & Chairs (Sittable!) */}
      {[-7.8, 7.8].map((tx) =>
        [-1.2, 4.2].map((tz) => (
          <group key={`${tx}-${tz}`}>
            <Desk position={[tx, 0, tz]} w={1.7} d={1.1} top="#b48256" legs="#27272a" />
            <Blocker x={tx} z={tz} w={1.8} d={1.2} />
            <OfficeChair position={[tx, 0, tz - 0.95]} color="#7c2d12" />
            <OfficeChair position={[tx, 0, tz + 0.95]} rotation={[0, Math.PI, 0]} color="#7c2d12" />
            <Pendant x={tx} z={tz} y={3.8} ceiling={5.6} color="#fde68a" />
          </group>
        )),
      )}

      <Plant position={[-12.2, 0, -12.2]} />
      <Plant position={[12.2, 0, -12.2]} />
    </RoomShell>
  );
}

function BankInterior({ place, accent }: { place: CityPlace; accent: string }) {
  const screen = useMemo(() => screenTexture('dashboard', accent, 43), [accent]);
  return (
    <RoomShell height={6.0} floor="marble" floorTile={3.5} wallColor="#e7e0d2" ceilingColor="#f8f6f0" walls={{ south: SOUTH }}>
      <CeilingGrid color="#fff5df" intensity={1.7} height={6.0} />
      <SignBoard text={place.name} subtext="Reserve Vault & ATM Banking Hall" width={7.2} height={1.25} color="#eab308" position={[0, 5.05, -13.65]} />

      {/* Heavy Circular Bank Vault Door on North Center Wall */}
      <group position={[0, 2.2, -13.45]}>
        <mesh castShadow>
          <boxGeometry args={[4.2, 4.2, 0.55]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.45, 1.45, 0.22, 28]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0, 0.44]}>
          <torusGeometry args={[0.56, 0.06, 10, 24]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* Teller Counter */}
      <ReceptionDesk position={[0, 0, -8.4]} w={9.6} d={1.6} wood="#3f2718" brass="#d97706" />
      <Blocker x={0} z={-8.4} w={9.8} d={1.8} />
      <TerminalKiosk position={[0, 0, -6.6]} screen={screen} accent={accent} />
      <Blocker x={0} z={-6.6} w={1.1} d={0.8} />

      {/* ATM Terminals on East Wall */}
      {[-2.5, 0.5].map((z) => (
        <group key={z} position={[12.9, 0, z]} rotation={[0, -Math.PI / 2, 0]}>
          <TerminalKiosk position={[0, 0, 0]} screen={screen} accent="#10b981" />
          <Blocker x={12.9} z={z} w={1.0} d={1.0} />
        </group>
      ))}

      {/* Customer Lounge Sofas */}
      <Sofa position={[-9.4, 0, 3.2]} rotation={[0, Math.PI / 2, 0]} color="#1e3a5f" w={2.6} />
      <Blocker x={-9.4} z={3.2} w={1.0} d={2.7} />
      <Sofa position={[9.4, 0, 3.2]} rotation={[0, -Math.PI / 2, 0]} color="#1e3a5f" w={2.6} />
      <Blocker x={9.4} z={3.2} w={1.0} d={2.7} />
      <CoffeeTable position={[-6.8, 0, 3.2]} />
      <Blocker x={-6.8} z={3.2} w={1.3} d={0.7} />
      <Plant position={[-12.2, 0, -12.0]} />
      <Plant position={[12.2, 0, -12.0]} />
    </RoomShell>
  );
}

function MedicalInterior({ place, accent }: { place: CityPlace; accent: string }) {
  const screen = useMemo(() => screenTexture('dashboard', accent, 44), [accent]);
  return (
    <RoomShell height={5.6} floor="concrete" floorTile={3.0} wallColor="#eef6fa" ceilingColor="#f8fafc" walls={{ south: SOUTH }}>
      <CeilingGrid color="#ffffff" intensity={1.85} height={5.6} />
      <SignBoard text={place.name} subtext="Triage Reception & Care Ward" width={7.2} height={1.25} color={accent} position={[0, 4.7, -13.65]} />

      <ReceptionDesk position={[0, 0, -8.4]} w={7.6} d={1.6} wood="#e2e8f0" brass="#0ea5e9" />
      <Blocker x={0} z={-8.4} w={7.8} d={1.8} />
      <TerminalKiosk position={[0, 0, -6.6]} screen={screen} accent="#0ea5e9" />
      <Blocker x={0} z={-6.6} w={1.1} d={0.8} />

      {/* Exam Care Beds on West & East */}
      {[
        [-9.2, -5.0],
        [-9.2, -1.2],
        [9.2, -5.0],
      ].map(([bx, bz], i) => (
        <group key={i} position={[bx, 0, bz]}>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.3, 0.35, 1.25]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[2.1, 0.44, 1.05]} />
            <meshStandardMaterial color="#64748b" metalness={0.45} />
          </mesh>
          <Blocker x={bx} z={bz} w={2.4} d={1.4} />
        </group>
      ))}

      <Sofa position={[-9.4, 0, 3.2]} rotation={[0, Math.PI / 2, 0]} color="#0369a1" w={2.6} />
      <Blocker x={-9.4} z={3.2} w={1.0} d={2.7} />
      <Sofa position={[9.4, 0, 3.2]} rotation={[0, -Math.PI / 2, 0]} color="#0369a1" w={2.6} />
      <Blocker x={9.4} z={3.2} w={1.0} d={2.7} />
      <Plant position={[-12.2, 0, 11.2]} />
      <Plant position={[12.2, 0, 11.2]} />
    </RoomShell>
  );
}

function RetailShowroomInterior({ place, accent, autoMode }: { place: CityPlace; accent: string; autoMode: boolean }) {
  const screen = useMemo(() => screenTexture('dashboard', accent, 45), [accent]);
  return (
    <RoomShell height={5.8} floor={autoMode ? 'marble' : 'concrete'} floorTile={3.5} wallColor="#e2e8f0" ceilingColor="#f8fafc" walls={{ south: SOUTH }}>
      <CeilingGrid color="#ffffff" intensity={1.8} />
      <SignBoard text={place.name} subtext={autoMode ? 'Vehicle Showroom Floor' : 'Main Retail & Checkout Floor'} width={7.2} height={1.25} color={accent} position={[0, 4.85, -13.65]} />

      <ReceptionDesk position={[0, 0, -8.8]} w={6.6} d={1.5} wood="#1e293b" brass={accent} />
      <Blocker x={0} z={-8.8} w={6.8} d={1.7} />
      <TerminalKiosk position={[0, 0, autoMode ? -6.8 : -6.6]} screen={screen} accent={accent} />
      <Blocker x={0} z={autoMode ? -6.8 : -6.6} w={1.1} d={0.8} />

      {autoMode ? (
        <>
          <ShowroomCar position={[-7.2, 0, -0.8]} color={accent} />
          <ShowroomCar position={[7.2, 0, -0.8]} color="#ef4444" />
        </>
      ) : (
        <>
          {/* Store Display Aisles */}
          {[-8.8, -5.0, 5.0, 8.8].map((ax, idx) => (
            <group key={ax} position={[ax, 0, -0.4]}>
              <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.1, 2.1, 7.6]} />
                <meshStandardMaterial color="#334155" roughness={0.55} />
              </mesh>
              <mesh position={[0, 2.15, 0]}>
                <boxGeometry args={[1.14, 0.14, 7.64]} />
                <meshStandardMaterial color={idx % 2 === 0 ? accent : '#f59e0b'} />
              </mesh>
              <Blocker x={ax} z={-0.4} w={1.3} d={7.8} />
            </group>
          ))}
        </>
      )}

      <Sofa position={[-9.6, 0, 5.2]} rotation={[0, Math.PI / 2, 0]} color="#475569" w={2.6} />
      <Blocker x={-9.6} z={5.2} w={1.0} d={2.7} />
      <Plant position={[12.2, 0, 11.2]} />
    </RoomShell>
  );
}

function CivicOfficeInterior({ place, accent, theme }: { place: CityPlace; accent: string; theme: 'civic' | 'hospitality' | 'office' | 'transit' | 'workshop' | 'library-museum' | 'entertainment' }) {
  const screen = useMemo(() => screenTexture('dashboard', accent, 46), [accent]);
  const wallTex = useMemo(() => screenTexture(theme === 'transit' ? 'map' : 'chart', accent, 47), [accent, theme]);
  const rug = useMemo(() => rugTexture('#182234', accent, 12), [accent]);
  const wallCol =
    theme === 'entertainment'
      ? '#141724'
      : theme === 'workshop'
        ? '#cbd5e1'
        : theme === 'civic' || theme === 'hospitality'
          ? '#d8cbb8'
          : '#e5e7eb';

  return (
    <RoomShell
      height={5.8}
      floor={theme === 'workshop' || theme === 'transit' ? 'concrete' : theme === 'hospitality' || theme === 'library-museum' ? 'walnut' : 'marble'}
      floorTile={3.5}
      wallColor={wallCol}
      ceilingColor={theme === 'entertainment' ? '#090d16' : '#f1f5f9'}
      walls={{ south: SOUTH }}
    >
      <CeilingGrid color={theme === 'entertainment' ? '#c7d2fe' : '#fff5e4'} intensity={theme === 'entertainment' ? 1.2 : 1.65} />
      <SignBoard text={place.name} subtext={place.subTypeLabel} width={7.4} height={1.25} color={accent} position={[0, 4.85, -13.65]} />

      {theme === 'hospitality' && <ElevatorBank position={[0, 0, -13.45]} indicator={screen} accent={accent} />}
      {(theme === 'transit' || theme === 'entertainment') && <LedWall texture={wallTex} w={10} h={3.1} position={[0, 2.75, -13.7]} />}

      <ReceptionDesk position={[0, 0, -8.6]} w={6.8} d={1.6} wood="#3f2b1c" brass={accent} />
      <Blocker x={0} z={-8.6} w={7.0} d={1.8} />
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent={accent} />
      <Blocker x={0} z={-6.5} w={1.1} d={0.8} />

      {theme === 'hospitality' && <Rug texture={rug} w={9} d={6} position={[0, 0.01, 2.5]} />}

      {theme === 'office' && (
        <>
          <Whiteboard position={[0, 2.1, -13.72]} w={6.0} h={2.0} />
          {[-7.6, 7.6].map((x) =>
            [-2.2, 3.2].map((z) => (
              <group key={`${x}-${z}`}>
                <Desk position={[x, 0, z]} w={2.2} d={1.0} top="#cbd5e1" legs="#1e293b" />
                <Blocker x={x} z={z} w={2.3} d={1.1} />
                <Monitor screen={screen} position={[x, 0.75, z - 0.15]} />
                <OfficeChair position={[x, 0, z + 1.05]} rotation={[0, Math.PI, 0]} color="#1e293b" />
              </group>
            )),
          )}
          <ServerRack position={[12.8, 0, -10.0]} rotation={[0, -Math.PI / 2, 0]} led={accent} />
          <Blocker x={12.8} z={-10.0} w={1.0} d={0.9} />
        </>
      )}

      {theme === 'library-museum' && (
        <>
          {[-9.2, 9.2].map((x) => (
            <group key={x}>
              <Bookshelf position={[x, 0, -3.5]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} w={4.4} h={2.6} seed={x < 0 ? 4 : 9} />
              <Blocker x={x} z={-3.5} w={0.7} d={4.6} />
              <Pedestal position={[x * 0.6, 0, -0.5]} w={1.1} d={1.1} h={1.05} color={accent} />
              <Blocker x={x * 0.6} z={-0.5} w={1.2} d={1.2} />
            </group>
          ))}
        </>
      )}

      {theme === 'workshop' && (
        <>
          {[-9.5, 9.5].map((x, idx) => (
            <group key={x} position={[x, 0, -1.5]}>
              <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
                <boxGeometry args={[2.2, 2.1, 4.2]} />
                <meshStandardMaterial color={idx === 0 ? '#b45309' : '#0369a1'} roughness={0.65} metalness={0.25} />
              </mesh>
              <Blocker x={x} z={-1.5} w={2.4} d={4.4} />
            </group>
          ))}
        </>
      )}

      {(theme === 'civic' || theme === 'hospitality' || theme === 'library-museum' || theme === 'entertainment' || theme === 'transit') && (() => {
        const sofaX = theme === 'transit' ? 8.2 : theme === 'library-museum' ? 8.0 : 9.4;
        const sofaZ = theme === 'transit' ? 2.5 : theme === 'library-museum' ? 3.4 : 3.2;
        return (
          <>
            <Sofa position={[-sofaX, 0, sofaZ]} rotation={[0, Math.PI / 2, 0]} color="#334155" w={2.6} />
            <Blocker x={-sofaX} z={sofaZ} w={1.0} d={2.7} />
            <Sofa position={[sofaX, 0, sofaZ]} rotation={[0, -Math.PI / 2, 0]} color="#334155" w={2.6} />
            <Blocker x={sofaX} z={sofaZ} w={1.0} d={2.7} />
          </>
        );
      })()}

      <Plant position={[-12.2, 0, -12.0]} />
      <Plant position={[12.2, 0, -12.0]} />
      {place.subType === 'airport' && <AirportInteriorConcourseLife />}
    </RoomShell>
  );
}

/** Walkable, furnished 3D interior rendered inside `<InteriorScene />` for non-landmark city buildings. */
export function FacilityInteriorScene({ place }: { place: CityPlace }) {
  const theme = getFacilityInteriorTheme(place);
  const accent = place.accentColor || '#22d3ee';
  switch (theme) {
    case 'gym':
      return <GymInterior place={place} accent={accent} />;
    case 'dining':
      return <DiningInterior place={place} accent={accent} />;
    case 'bank':
      return <BankInterior place={place} accent={accent} />;
    case 'medical':
      return <MedicalInterior place={place} accent={accent} />;
    case 'auto-showroom':
      return <RetailShowroomInterior place={place} accent={accent} autoMode />;
    case 'retail':
      return <RetailShowroomInterior place={place} accent={accent} autoMode={false} />;
    default:
      return <CivicOfficeInterior place={place} accent={accent} theme={theme} />;
  }
}
