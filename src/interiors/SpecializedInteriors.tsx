import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { BuildingDestination } from '../config/destinations';
import { RoomShell, Blocker, ROOM_HALF, DOOR_WIDTH, type Opening, type WallSpec } from './architecture';
import { GrandCinema } from './GrandCinema';
import { OpenUniversityBuilding } from './university/OpenUniversityBuilding';
import { BarCounter, BarStool, Bookshelf, CeilingPanel, CoffeeTable, Desk, LedWall, Monitor, OfficeChair, Pedestal, Plant, Pendant, Rug, ServerRack, Softbox, Sofa, TerminalKiosk, Whiteboard, } from './furniture';
import { ArcadeCabinet } from './programs/interiorShared';
import { rugTexture, screenTexture } from './surfaces';
import { SignBoard } from '../world/SignBoard';
import { getCityPlaceById } from '../config/cityPlaces';
import { InteriorLivingNPCs } from './InteriorLivingNPCs';
import { GroceryStoreEquipment } from './programs/VenueCareRetailInterior';
const H = ROOM_HALF;
const DOOR: Opening = { from: H - DOOR_WIDTH / 2, to: H + DOOR_WIDTH / 2, bottom: 0, top: 3.7, kind: 'door' };
const SOUTH: WallSpec = { openings: [DOOR] };
function CameraRig({ position }: {
    position: [
        number,
        number,
        number
    ];
}) {
    return (<group position={position}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.05, 1.1, 8]}/>
        <meshStandardMaterial color="#1f2937" metalness={0.5} roughness={0.5}/>
      </mesh>
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[0.42, 0.36, 0.6]}/>
        <meshStandardMaterial color="#111827" metalness={0.5} roughness={0.4}/>
      </mesh>
      <mesh position={[0, 1.2, -0.36]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.11, 0.2, 16]}/>
        <meshStandardMaterial color="#0b0f19" metalness={0.8} roughness={0.2}/>
      </mesh>
    </group>);
}
const NEURAL_NODES = Array.from({ length: 6 }, (_, i) => ({
    angle: (i / 6) * Math.PI * 2,
    height: (i % 2 === 0 ? 0.34 : -0.34),
    color: i % 3 === 0 ? '#22d3ee' : i % 3 === 1 ? '#ffc23a' : '#a78bfa',
}));
function HoloTable({ position, color }: {
    position: [
        number,
        number,
        number
    ];
    color: string;
}) {
    const holoRef = useRef<THREE.Group>(null);
    const coreRef = useRef<THREE.Mesh>(null);
    const orbitRef = useRef<THREE.Group>(null);
    useFrame((state) => {
        const t = state.clock.elapsedTime;
        if (holoRef.current) {
            holoRef.current.rotation.y = t * 0.55;
        }
        if (coreRef.current) {
            coreRef.current.rotation.y = -t * 1.1;
            coreRef.current.rotation.x = Math.sin(t * 0.7) * 0.35;
        }
        if (orbitRef.current) {
            orbitRef.current.rotation.y = t * 0.85;
            orbitRef.current.rotation.z = Math.sin(t * 0.45) * 0.2;
        }
    });
    return (<group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[1.5, 1.6, 1, 40]}/>
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.25}/>
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <cylinderGeometry args={[1.45, 1.45, 0.03, 40]}/>
        <meshStandardMaterial color="#0f172a" emissive={color} emissiveIntensity={0.55}/>
      </mesh>
      <mesh position={[0, 1.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.38, 0.02, 8, 48]}/>
        <meshBasicMaterial color={color} transparent opacity={0.85}/>
      </mesh>
      <group ref={holoRef} position={[0, 2.35, 0]}>
        <mesh ref={coreRef}>
          <icosahedronGeometry args={[0.56, 1]}/>
          <meshBasicMaterial color={color} wireframe transparent opacity={0.88}/>
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.26, 0]}/>
          <meshBasicMaterial color="#ffc23a" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false}/>
        </mesh>
        <group ref={orbitRef}>
          {NEURAL_NODES.map((n, idx) => (<group key={idx} position={[Math.cos(n.angle) * 1.05, n.height, Math.sin(n.angle) * 1.05]}>
              <mesh>
                <icosahedronGeometry args={[0.12, 0]}/>
                <meshBasicMaterial color={n.color} transparent opacity={0.92}/>
              </mesh>
              <mesh scale={[1.3, 1.3, 1.3]}>
                <icosahedronGeometry args={[0.12, 0]}/>
                <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.35}/>
              </mesh>
            </group>))}
        </group>
      </group>
      <pointLight position={[0, 2.3, 0]} intensity={2.6} distance={7.5} color={color}/>
    </group>);
}
function YoutubeStudio({ accent }: {
    accent: string;
}) {
    const screen = useMemo(() => screenTexture('chart', accent, 4), [accent]);
    return (<RoomShell height={5.6} floor="concrete" floorTile={3} wallColor="#1c1917" ceilingColor="#121212" walls={{ south: SOUTH }}>
      {[-6, 0, 6].flatMap((x) => [-6, 0, 6].map((z) => <CeilingPanel key={`${x}${z}`} x={x} z={z} y={5.6} w={1.4} d={0.6} color="#dfe7ff" intensity={1.8}/>))}
      <LedWall texture={screen} w={12} h={4.2} position={[0, 2.7, -13.75]} intensity={1.05}/>
      <SignBoard text="OPEN CITY STUDIO" subtext="Broadcast Screening Wall" width={6.2} height={1.3} color={accent} position={[0, 5.0, -13.5]}/>

      <Pedestal position={[0, 0, -8.5]} w={2.4} d={1.0} h={0.6} color="#262626"/>
      <Blocker x={0} z={-8.5} w={2.5} d={1.1}/>

      <Desk position={[-7.5, 0, 1.5]} w={3.2} d={1.5} top="#4a3427"/>
      <Blocker x={-7.5} z={1.5} w={3.3} d={1.6}/>
      <OfficeChair position={[-7.5, 0, 0.2]} color="#262626"/>
      <CameraRig position={[-7.5, 0, 3.9]}/>
      <Softbox position={[-10.4, 0, 1.5]} rotation={[0, Math.PI / 2, 0]} color="#fff3e0"/>
      <Softbox position={[-4.6, 0, 1.5]} rotation={[0, -Math.PI / 2, 0]} color="#fff3e0"/>

      {[-7, -3, 1, 5].map((z) => (<mesh key={z} position={[13.72, 2.4, z]}>
          <boxGeometry args={[0.1, 1.6, 2.2]}/>
          <meshStandardMaterial color="#2a2a2e" roughness={1}/>
        </mesh>))}
      <Plant position={[12.6, 0, -12.6]}/>
      <Blocker x={12.6} z={-12.6} w={0.8} d={0.8}/>
    </RoomShell>);
}
function ProjectLab({ accent }: {
    accent: string;
}) {
    const screenA = useMemo(() => screenTexture('code', accent, 1), [accent]);
    const screenB = useMemo(() => screenTexture('chart', '#60a5fa', 2), []);
    const wall = useMemo(() => screenTexture('dashboard', accent, 7), [accent]);
    return (<RoomShell height={5.8} floor="oak" floorTile={4} wallColor="#e5e7eb" ceilingColor="#f3f4f6" walls={{ south: SOUTH }}>
      {[-6, 0, 6].flatMap((x) => [-6, 0, 6].map((z) => <CeilingPanel key={`${x}${z}`} x={x} z={z} y={5.8} w={1.6} d={0.6} color="#fbfbf7" intensity={2}/>))}
      <LedWall texture={wall} w={12} h={3.6} position={[0, 2.6, -13.75]} intensity={0.9}/>

      {[-7.5, 7.5].map((x, i) => (<group key={x}>
          <Desk position={[x, 0, -5]} w={1.8} d={0.9} top="#d6d3d1" legs="#374151"/>
          <Blocker x={x} z={-5} w={1.9} d={1.0}/>
          <Monitor screen={i === 0 ? screenA : screenB} position={[x - 0.4, 0.75, -5.25]}/>
          <Monitor screen={i === 0 ? screenB : screenA} position={[x + 0.4, 0.75, -5.25]}/>
          <OfficeChair position={[x, 0, -3.5]} rotation={[0, Math.PI, 0]} color="#374151"/>
          <Blocker x={x} z={-3.5} w={0.6} d={0.6}/>
          <Desk position={[x, 0, 2]} w={1.8} d={0.9} top="#d6d3d1" legs="#374151"/>
          <Blocker x={x} z={2} w={1.9} d={1.0}/>
        </group>))}

      <TerminalKiosk position={[0, 0, -9.2]} screen={screenA} accent={accent}/>
      <Blocker x={0} z={-9.2} w={1.2} d={0.8}/>
      {[-6, -1.5, 3].map((z) => (<group key={z}>
          <ServerRack position={[13.1, 0, z]} rotation={[0, -Math.PI / 2, 0]} led="#60a5fa"/>
          <Blocker x={13.1} z={z} w={1.0} d={0.7}/>
        </group>))}
      <Whiteboard w={5} h={1.6} position={[-13.72, 2.4, 0]} rotation={[0, Math.PI / 2, 0]}/>
      <Plant position={[12.6, 0, -12.6]}/>
      <Blocker x={12.6} z={-12.6} w={0.8} d={0.8}/>
      <Plant position={[12.6, 0, 12.4]}/>
      <Blocker x={12.6} z={12.4} w={0.8} d={0.8}/>
      <Plant position={[-12.6, 0, 12.4]}/>
      <Blocker x={-12.6} z={12.4} w={0.8} d={0.8}/>
    </RoomShell>);
}
function AiResearch({ accent }: {
    accent: string;
}) {
    const screen = useMemo(() => screenTexture('dashboard', accent, 3), [accent]);
    const kiosk = useMemo(() => screenTexture('map', accent, 5), [accent]);
    return (<RoomShell height={6.4} floor="dark-tile" floorTile={4} wallColor="#0b1220" ceilingColor="#0a1020" walls={{ south: SOUTH }}>
      {[-6, 0, 6].flatMap((x) => [-6, 0, 6].map((z) => <CeilingPanel key={`${x}${z}`} x={x} z={z} y={6.4} w={1.4} d={0.5} color="#a5f3fc" intensity={1.6}/>))}
      <LedWall texture={screen} w={11} h={3.2} position={[0, 3.0, -13.75]} intensity={1.0}/>
      {[-10, -5, 0, 5].map((z) => (<group key={z}>
          <ServerRack position={[-13.1, 0, z]} rotation={[0, Math.PI / 2, 0]} led="#22d3ee"/>
          <Blocker x={-13.1} z={z} w={1.0} d={0.7}/>
          <ServerRack position={[13.1, 0, z]} rotation={[0, -Math.PI / 2, 0]} led="#a78bfa"/>
          <Blocker x={13.1} z={z} w={1.0} d={0.7}/>
        </group>))}
      <HoloTable position={[0, 0, 1]} color={accent}/>
      <Blocker x={0} z={1} w={3.2} d={3.2}/>

      <TerminalKiosk position={[0, 0, -7.2]} screen={kiosk} accent={accent}/>
      <Blocker x={0} z={-7.2} w={1.2} d={0.8}/>
    </RoomShell>);
}
function GamingCenter({ accent }: {
    accent: string;
}) {
    const kiosk = useMemo(() => screenTexture('dashboard', accent, 8), [accent]);
    const wall = useMemo(() => screenTexture('map', accent, 9), [accent]);
    const arcade = useMemo(() => [screenTexture('code', accent, 10), screenTexture('chart', '#22d3ee', 11)], [accent]);
    return (<RoomShell height={5.6} floor="dark-tile" floorTile={3} wallColor="#09090f" ceilingColor="#07070c" walls={{ south: SOUTH }}>
      {[-6, 0, 6].flatMap((x) => [-6, 0, 6].map((z) => <CeilingPanel key={`${x}${z}`} x={x} z={z} y={5.6} w={1.2} d={0.6} color="#c4b5fd" intensity={0.9}/>))}
      <LedWall texture={wall} w={13} h={3.6} position={[0, 2.6, -13.75]} intensity={1.15}/>

      {[
            [0, 0.12, -13.7, 26, 0.04, 0.04],
            [13.7, 0.12, 0, 0.04, 0.04, 26],
            [-13.7, 0.12, 0, 0.04, 0.04, 26],
        ].map(([x, y, z, w, h, d], i) => (<mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[w, h, d]}/>
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={2.2}/>
        </mesh>))}
      {[-9, -5.5, -2].map((z, i) => (<group key={z}>
          <ArcadeCabinet position={[13.2, 0, z]} rotation={[0, -Math.PI / 2, 0]} screen={arcade[i % 2]} neon={accent}/>
          <Blocker x={13.1} z={z} w={0.9} d={0.8}/>
        </group>))}
      <Sofa position={[-8, 0, 5]} rotation={[0, Math.PI / 2, 0]} color="#312e81"/>
      <Blocker x={-8} z={5} w={1.0} d={2.8}/>
      <Sofa position={[-4.5, 0, 7.2]} rotation={[0, Math.PI, 0]} color="#4c1d95" w={2.2}/>
      <Blocker x={-4.5} z={7.2} w={2.4} d={1.2}/>
      <TerminalKiosk position={[0, 0, -7.2]} screen={kiosk} accent={accent}/>
      <Blocker x={0} z={-7.2} w={1.2} d={0.8}/>
    </RoomShell>);
}
function TechCampus({ accent }: {
    accent: string;
}) {
    const screen = useMemo(() => screenTexture('code', accent, 16), [accent]);
    const kiosk = useMemo(() => screenTexture('dashboard', accent, 17), [accent]);
    const wall = useMemo(() => screenTexture('dashboard', accent, 18), [accent]);
    const pods: ReactNode[] = [];
    for (const [x, z] of [
        [-7, -3],
        [7, -3],
        [-7, 4],
        [7, 4],
    ]) {
        pods.push(<group key={`${x}${z}`}>
        <Desk position={[x, 0, z]} w={3} d={1.4} top="#cbd5e1" legs="#334155"/>
        <Blocker x={x} z={z} w={3.1} d={1.5}/>
        <Monitor screen={screen} position={[x - 0.6, 0.75, z - 0.25]} rotation={[0, 0, 0]}/>
        <Monitor screen={screen} position={[x + 0.6, 0.75, z - 0.25]} rotation={[0, 0, 0]}/>
        <OfficeChair position={[x - 0.9, 0, z + 1.0]} rotation={[0, Math.PI, 0]} color="#0f766e"/>
        <OfficeChair position={[x + 0.9, 0, z + 1.0]} rotation={[0, Math.PI, 0]} color="#0f766e"/>
      </group>);
    }
    return (<RoomShell height={6} floor="concrete" floorTile={3} wallColor="#243041" ceilingColor="#1b2431" walls={{ south: SOUTH }}>
      {[-6, 0, 6].flatMap((x) => [-6, 0, 6].map((z) => <CeilingPanel key={`${x}${z}`} x={x} z={z} y={6} w={1.5} d={0.6} color="#e0f2fe" intensity={1.8}/>))}
      <LedWall texture={wall} w={11} h={3.2} position={[0, 2.8, -13.75]} intensity={0.8}/>
      {pods}
      <TerminalKiosk position={[0, 0, -7.2]} screen={kiosk} accent={accent}/>
      <Blocker x={0} z={-7.2} w={1.2} d={0.8}/>
      <Plant position={[-12.6, 0, -12.6]}/>
      <Blocker x={-12.6} z={-12.6} w={0.8} d={0.8}/>
      <Plant position={[12.6, 0, 12.4]}/>
      <Blocker x={12.6} z={12.4} w={0.8} d={0.8}/>
    </RoomShell>);
}
function SocialHub({ accent }: {
    accent: string;
}) {
    const kiosk = useMemo(() => screenTexture('map', accent, 19), [accent]);
    const wall = useMemo(() => screenTexture('brand', accent, 20), [accent]);
    return (<RoomShell height={5.4} floor="walnut" floorTile={4} wallColor="#2a1f1a" ceilingColor="#1a1310" walls={{ south: SOUTH }}>
      {[-6, 0, 6].flatMap((x) => [-6, 0, 6].map((z) => <CeilingPanel key={`${x}${z}`} x={x} z={z} y={5.4} w={1.2} d={0.6} color="#fff1d6" intensity={1.4}/>))}
      <LedWall texture={wall} w={6} h={2} position={[0, 3.0, -13.75]} intensity={0.9}/>

      <BarCounter position={[11.2, 0, 0]} rotation={[0, -Math.PI / 2, 0]} w={8} d={1.1}/>
      <Blocker x={11.2} z={0} w={1.3} d={8.2}/>
      {[-3, -1.5, 0, 1.5, 3].map((z) => (<group key={z}>
          <BarStool position={[10.1, 0, z]}/>
          <Blocker x={10.1} z={z} w={0.5} d={0.5}/>
        </group>))}
      <Pendant x={11} z={-2} y={3.6} ceiling={5.4} color="#fde68a"/>
      <Pendant x={11} z={2} y={3.6} ceiling={5.4} color="#fde68a"/>

      {[-6, 2].map((z) => (<group key={z}>
          <Sofa position={[-10, 0, z]} rotation={[0, Math.PI / 2, 0]} color="#7c2d12"/>
          <Blocker x={-10} z={z} w={1.0} d={2.8}/>
          <CoffeeTable position={[-8.1, 0, z]}/>
          <Blocker x={-8.1} z={z} w={1.3} d={0.7}/>
        </group>))}
      <Bookshelf position={[-12.7, 0, -11]} rotation={[0, Math.PI / 2, 0]} w={2.2} h={2.4} seed={6}/>
      <Blocker x={-12.7} z={-11} w={0.6} d={2.4}/>
      <TerminalKiosk position={[0, 0, -7.2]} screen={kiosk} accent={accent}/>
      <Blocker x={0} z={-7.2} w={1.2} d={0.8}/>
      <Plant position={[12.5, 0, -12.5]}/>
      <Blocker x={12.5} z={-12.5} w={0.8} d={0.8}/>
    </RoomShell>);
}
function SoundstageRoom({ accent }: {
    accent: string;
}) {
    const screen = useMemo(() => screenTexture('chart', accent, 22), [accent]);
    const kiosk = useMemo(() => screenTexture('dashboard', accent, 23), [accent]);
    const rug = useMemo(() => rugTexture('#13241c', accent, 24), [accent]);
    return (<RoomShell height={5.6} floor="walnut" floorTile={3.5} wallColor="#161f1a" ceilingColor="#0d1310" walls={{ south: SOUTH }}>
      {[-6, 0, 6].flatMap((x) => [-6, 0, 6].map((z) => <CeilingPanel key={`${x}${z}`} x={x} z={z} y={5.6} w={1.3} d={0.6} color="#dcfce7" intensity={1.1}/>))}
      <Rug texture={rug} w={10} d={6} position={[0, 0.01, 2.5]}/>
      <LedWall texture={screen} w={10} h={3.2} position={[0, 2.9, -13.75]} intensity={1.05}/>
      <SignBoard text="AUDIO SOUNDSTAGE" subtext="FreeCity FM · Live Synth Deck" width={6.2} height={1.25} color={accent} position={[0, 4.95, -13.5]}/>

      
      {[-5.6, 5.6].map((x) => (<group key={x} position={[x, 0, -11.4]}>
          <mesh position={[0, 1.35, 0]} castShadow>
            <boxGeometry args={[1.3, 2.7, 1.0]}/>
            <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.35}/>
          </mesh>
          <mesh position={[0, 0.9, 0.51]}>
            <cylinderGeometry args={[0.38, 0.38, 0.04, 20]}/>
            <meshStandardMaterial color="#1f2937" roughness={0.3} metalness={0.6}/>
          </mesh>
          <mesh position={[0, 1.95, 0.51]}>
            <cylinderGeometry args={[0.24, 0.24, 0.04, 18]}/>
            <meshStandardMaterial color="#000000" emissive={accent} emissiveIntensity={1.6}/>
          </mesh>
          <Blocker x={x} z={-11.4} w={1.5} d={1.2}/>
        </group>))}

      
      <Desk position={[0, 0, -10.4]} w={4.6} d={1.4} top="#1f2937" legs="#111827"/>
      <Blocker x={0} z={-10.4} w={4.8} d={1.6}/>
      <Monitor screen={screen} position={[-1.0, 0.78, -10.7]} rotation={[0, 0, 0]} w={0.9} h={0.52}/>
      <Monitor screen={kiosk} position={[1.0, 0.78, -10.7]} rotation={[0, 0, 0]} w={0.9} h={0.52}/>
      <OfficeChair position={[0, 0, -9.2]} rotation={[0, Math.PI, 0]} color="#065f46"/>

      
      <Sofa position={[-7.5, 0, 2.5]} rotation={[0, Math.PI / 2, 0]} color="#1e3a2f" w={3.0}/>
      <Blocker x={-7.5} z={2.5} w={1.0} d={3.0}/>
      <CoffeeTable position={[-5.4, 0, 2.5]}/>
      <Blocker x={-5.4} z={2.5} w={1.3} d={0.7}/>
      <Pendant x={0} z={2.5} y={3.7} ceiling={5.6} color="#bbf7d0"/>

      <TerminalKiosk position={[0, 0, -7.2]} screen={kiosk} accent={accent}/>
      <Blocker x={0} z={-7.2} w={1.2} d={0.8}/>
      <Plant position={[12.4, 0, -12.4]}/>
      <Blocker x={12.4} z={-12.4} w={0.8} d={0.8}/>
    </RoomShell>);
}
function HarborCommerceRoom({ accent }: {
    accent: string;
}) {
    const wall = useMemo(() => screenTexture('dashboard', accent, 25), [accent]);
    const dispatchScreen = useMemo(() => screenTexture('map', '#38bdf8', 26), []);
    const cargoScreen = useMemo(() => screenTexture('chart', accent, 27), [accent]);
    const kiosk = useMemo(() => screenTexture('dashboard', accent, 28), [accent]);
    return (<RoomShell height={6.2} floor="concrete" floorTile={3.5} wallColor="#1a2230" ceilingColor="#0f1520" walls={{ south: SOUTH }}>
      {[-6, 0, 6].flatMap((x) => [-6, 0, 6].map((z) => <CeilingPanel key={`${x}${z}`} x={x} z={z} y={6.2} w={1.5} d={0.6} color="#fff2d6" intensity={1.65}/>))}
      <LedWall texture={wall} w={12} h={3.6} position={[0, 2.9, -13.75]} intensity={1.0}/>
      <SignBoard text="HARBOR COMMERCE CENTER" subtext="Supply Chain & Cloud Logistics Ops" width={6.8} height={1.25} color={accent} position={[0, 5.15, -13.5]}/>

      <HoloTable position={[0, 0, 1.5]} color={accent}/>
      <Blocker x={0} z={1.5} w={3.2} d={3.2}/>

      {[-7.2, 7.2].map((x, idx) => (<group key={x}>
          <Desk position={[x, 0, -4.8]} w={3.0} d={1.3} top="#cbd5e1" legs="#1e293b"/>
          <Blocker x={x} z={-4.8} w={3.1} d={1.4}/>
          <Monitor screen={idx === 0 ? dispatchScreen : cargoScreen} position={[x - 0.6, 0.75, -5.05]}/>
          <Monitor screen={idx === 0 ? cargoScreen : dispatchScreen} position={[x + 0.6, 0.75, -5.05]}/>
          <OfficeChair position={[x, 0, -3.4]} rotation={[0, Math.PI, 0]} color="#9a3412"/>
          <Blocker x={x} z={-3.4} w={0.7} d={0.7}/>
        </group>))}

      {[-7, -2.5, 2].map((z) => (<group key={z}>
          <ServerRack position={[13.1, 0, z]} rotation={[0, -Math.PI / 2, 0]} led={accent}/>
          <Blocker x={13.1} z={z} w={1.0} d={0.7}/>
        </group>))}

      {[
            [-12.2, -9.2, '#b45309'],
            [-12.2, -7.2, '#0369a1'],
        ].map(([cx, cz, col], i) => (<group key={i} position={[Number(cx), 0, Number(cz)]}>
          <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 1.3, 1.4]}/>
            <meshStandardMaterial color={String(col)} roughness={0.65} metalness={0.25}/>
          </mesh>
          <Blocker x={Number(cx)} z={Number(cz)} w={1.7} d={1.5}/>
        </group>))}

      <Sofa position={[-9.2, 0, 4.5]} rotation={[0, Math.PI / 2, 0]} color="#334155" w={2.8}/>
      <Blocker x={-9.2} z={4.5} w={1.0} d={2.9}/>
      <CoffeeTable position={[-7.2, 0, 4.5]}/>
      <Blocker x={-7.2} z={4.5} w={1.3} d={0.7}/>

      <TerminalKiosk position={[0, 0, -7.2]} screen={kiosk} accent={accent}/>
      <Blocker x={0} z={-7.2} w={1.2} d={0.8}/>
      <Plant position={[12.6, 0, -12.6]}/>
      <Blocker x={12.6} z={-12.6} w={0.8} d={0.8}/>
    </RoomShell>);
}
function CityGroceryRoom({ accent }: {
    accent: string;
}) {
    const cityGrocery = useMemo(() => getCityPlaceById('city-grocery'), []);
    return (<RoomShell height={5.6} floor="oak" floorTile={3.5} wallColor="#f1f5f9" ceilingColor="#ffffff" walls={{ south: SOUTH }}>
      {[-6, 0, 6].flatMap((x) => [-6, 0, 6].map((z) => <CeilingPanel key={`${x}${z}`} x={x} z={z} y={5.6} w={1.6} d={0.6} color="#ffffff" intensity={1.8}/>))}
      <SignBoard text="CITY GROCERY" subtext="Fresh Produce · Chilled Dairy & Bakery · Twin Express Checkouts" width={7.4} height={1.2} color={accent} position={[0, 4.75, -13.65]}/>

      <GroceryStoreEquipment accent={accent}/>

      {[-8.8, -5.2, 5.2, 8.8].map((ax, idx) => (<group key={ax} position={[ax, 0, -0.6]}>
          <Bookshelf position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]} w={5.6} h={2.2} d={0.75} seed={idx + 40}/>
          <mesh position={[0, 2.28, 0]}>
            <boxGeometry args={[0.85, 0.14, 5.65]}/>
            <meshStandardMaterial color={idx % 2 === 0 ? accent : '#16a34a'}/>
          </mesh>
          <SignBoard text={['PRODUCE', 'DAIRY & EGGS', 'BAKERY', 'DRINKS & SNACKS'][idx]} width={1.8} height={0.42} color="#f8fafc" position={[0, 2.65, 0]}/>
          <Blocker x={ax} z={-0.6} w={1.1} d={5.8}/>
        </group>))}

      {[-12.8, 12.8].map((cx) => [-4.0, 1.5].map((cz) => (<group key={`${cx}-${cz}`} position={[cx, 0, cz]}>
            <mesh position={[0, 1.15, 0]} castShadow>
              <boxGeometry args={[0.9, 2.3, 3.6]}/>
              <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.4}/>
            </mesh>
            <mesh position={[cx < 0 ? 0.46 : -0.46, 1.2, 0]}>
              <boxGeometry args={[0.04, 1.85, 3.3]}/>
              <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={0.35}/>
            </mesh>
            <Blocker x={cx} z={cz} w={1.1} d={3.8}/>
          </group>)))}

      <Sofa position={[-9.2, 0, 5.0]} rotation={[0, Math.PI / 2, 0]} color="#334155" w={2.0}/>
      <Blocker x={-9.2} z={5.0} w={1.0} d={2.1}/>
      <Plant position={[12.4, 0, -12.4]}/>
      <Blocker x={12.4} z={-12.4} w={0.8} d={0.8}/>
      {cityGrocery && <InteriorLivingNPCs place={cityGrocery} floor={1}/>}
    </RoomShell>);
}
function DefaultRoom({ accent }: {
    accent: string;
}) {
    const kiosk = useMemo(() => screenTexture('dashboard', accent, 21), [accent]);
    return (<RoomShell height={5.6} floor="oak" wallColor="#e5e7eb" ceilingColor="#f8fafc" walls={{ south: SOUTH }}>
      <TerminalKiosk position={[0, 0, -7.2]} screen={kiosk} accent={accent}/>
      <Blocker x={0} z={-7.2} w={1.2} d={0.8}/>
    </RoomShell>);
}
export function SpecializedInteriors({ dest, playerPos = [0, 0, 11.8], }: {
    dest: BuildingDestination;
    playerPos?: [
        number,
        number,
        number
    ];
}) {
    const accent = dest.accentColor;
    switch (dest.id) {
        case 'youtube-studio':
            return <YoutubeStudio accent={accent}/>;
        case 'project-lab':
            return <ProjectLab accent={accent}/>;
        case 'ai-research-center':
            return <AiResearch accent={accent}/>;
        case 'gaming-center':
            return <GamingCenter accent={accent}/>;
        case 'grand-cinema':
            return <GrandCinema accent={accent}/>;
        case 'open-university':
            return <OpenUniversityBuilding playerX={playerPos[0]} playerZ={playerPos[2]}/>;
        case 'tech-campus':
            return <TechCampus accent={accent}/>;
        case 'social-hub':
            return <SocialHub accent={accent}/>;
        case 'soundstage':
            return <SoundstageRoom accent={accent}/>;
        case 'harbor-commerce':
            return <HarborCommerceRoom accent={accent}/>;
        case 'city-grocery':
            return <CityGroceryRoom accent={accent}/>;
        default:
            return <DefaultRoom accent={accent}/>;
    }
}
