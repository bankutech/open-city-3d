import { useMemo } from 'react';
import type { CityPlace } from '../../config/cityPlaces';
import { SignBoard } from '../../world/SignBoard';
import { Blocker, RoomShell } from '../architecture';
import { Desk, Monitor, OfficeChair, Plant, ReceptionDesk, ServerRack, Sofa, TerminalKiosk } from '../furniture';
import { screenTexture } from '../surfaces';
import { PROGRAM_SOUTH, ProgramCeilingGrid, StaticInteriorVehicle } from './interiorShared';

export function ParkingDeckInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const screen = useMemo(() => screenTexture('dashboard', accent, 101 + floor), [accent, floor]);
    const bayZ = [-4.2, 2.2] as const;
    return (<RoomShell height={5.2} floor="concrete" floorTile={4} wallColor="#94a3b8" ceilingColor="#475569" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#f1f5f9" intensity={1.5} height={5.2}/>
      <SignBoard text={`${place.name} · DECK ${floor}F`} subtext="Clearance 2.1m · Drive Slow · EV Charging Bays West" width={7.6} height={1.15} color="#eab308" position={[0, 4.35, -13.65]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={5.2} d={1.4} wood="#1e293b" brass="#eab308"/>
      <Blocker x={0} z={-8.6} w={5.4} d={1.6}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent="#eab308"/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {[[-4.4, -2.5], [4.4, -2.5], [-4.4, 5.2], [4.4, 5.2]].map(([cx, cz], idx) => (<group key={idx} position={[cx, 0, cz]}>
          <mesh position={[0, 2.5, 0]} castShadow>
            <boxGeometry args={[0.68, 5.0, 0.68]}/>
            <meshStandardMaterial color="#64748b" roughness={0.8}/>
          </mesh>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[0.74, 1.1, 0.74]}/>
            <meshStandardMaterial color="#eab308" roughness={0.55}/>
          </mesh>
          <Blocker x={cx} z={cz} w={0.8} d={0.8}/>
        </group>))}

      {bayZ.map((bz, idx) => (<group key={bz}>
          <mesh position={[-9.2, 0.012, bz]} receiveShadow>
            <boxGeometry args={[4.8, 0.02, 2.8]}/>
            <meshStandardMaterial color="#334155" roughness={0.95}/>
          </mesh>
          <mesh position={[-11.2, 0.08, bz]}>
            <boxGeometry args={[0.22, 0.16, 1.8]}/>
            <meshStandardMaterial color="#eab308" roughness={0.6}/>
          </mesh>
          <StaticInteriorVehicle position={[-9.0, 0, bz]} rotation={[0, Math.PI / 2, 0]} bodyColor={idx === 0 ? '#0284c7' : '#b91c1c'}/>
          <Blocker x={-9.0} z={bz} w={4.2} d={2.1}/>

          <mesh position={[9.2, 0.012, bz]} receiveShadow>
            <boxGeometry args={[4.8, 0.02, 2.8]}/>
            <meshStandardMaterial color="#334155" roughness={0.95}/>
          </mesh>
          <mesh position={[11.2, 0.08, bz]}>
            <boxGeometry args={[0.22, 0.16, 1.8]}/>
            <meshStandardMaterial color="#22c55e" roughness={0.6}/>
          </mesh>
          {idx === 0 && (<>
              <StaticInteriorVehicle position={[9.0, 0, bz]} rotation={[0, -Math.PI / 2, 0]} bodyColor="#475569"/>
              <Blocker x={9.0} z={bz} w={4.2} d={2.1}/>
            </>)}
        </group>))}

      {[-8.4, -5.8].map((ez) => (<group key={ez} position={[-13.5, 0, ez]}>
          <mesh position={[0, 1.0, 0]} castShadow>
            <boxGeometry args={[0.45, 2.0, 0.55]}/>
            <meshStandardMaterial color="#0f172a" roughness={0.4}/>
          </mesh>
          <mesh position={[0.24, 1.4, 0]}>
            <boxGeometry args={[0.04, 0.45, 0.35]}/>
            <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={1.4}/>
          </mesh>
          <Blocker x={-13.5} z={ez} w={0.7} d={0.7}/>
        </group>))}

      <group position={[-8.8, 0, -10.8]}>
        <mesh position={[0, 0.28, 0]} rotation={[0.14, 0, 0]} receiveShadow>
          <boxGeometry args={[3.4, 0.2, 4.2]}/>
          <meshStandardMaterial color="#64748b" roughness={0.85}/>
        </mesh>
        <SignBoard text={floor > 1 ? `RAMP FROM ${floor - 1}F` : 'UP RAMP → DECK 2F'} width={2.8} height={0.55} color="#eab308" position={[0, 2.6, -1.8]}/>
        <Blocker x={-8.8} z={-10.8} w={3.6} d={4.4}/>
      </group>
    </RoomShell>);
}

export function CarServiceInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const screen = useMemo(() => screenTexture('chart', accent, 108), [accent]);
    return (<RoomShell height={6.0} floor="concrete" floorTile={3.5} wallColor="#d1d5db" ceilingColor="#334155" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#f8fafc" intensity={1.75} height={6.0}/>
      <SignBoard text={place.name} subtext={floor > 1 ? `Floor ${floor}F · Diagnostics & Parts Warehouse` : 'Bay 1–2 Hydraulic Lifts · Wheel Alignment'} width={7.4} height={1.2} color={accent} position={[0, 4.9, -13.65]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.2} d={1.4} wood="#1e293b" brass={accent}/>
      <Blocker x={0} z={-8.6} w={6.4} d={1.6}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent={accent}/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      <group position={[-8.4, 0, -1.4]}>
        {[-1.45, 1.45].map((px) => (<mesh key={px} position={[px, 1.75, 0]} castShadow>
            <boxGeometry args={[0.24, 3.5, 0.28]}/>
            <meshStandardMaterial color="#dc2626" roughness={0.45} metalness={0.55}/>
          </mesh>))}
        <mesh position={[0, 3.5, 0]} castShadow>
          <boxGeometry args={[3.2, 0.2, 0.28]}/>
          <meshStandardMaterial color="#b91c1c" roughness={0.45} metalness={0.55}/>
        </mesh>
        <group position={[0, 1.35, 0]}>
          <StaticInteriorVehicle position={[0, 0, 0]} bodyColor="#f59e0b"/>
        </group>
        <Blocker x={-8.4} z={-1.4} w={3.4} d={4.4}/>
      </group>

      <group position={[8.4, 0, -1.4]}>
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[2.8, 0.04, 4.4]}/>
          <meshStandardMaterial color="#1e293b" roughness={0.9}/>
        </mesh>
        {[-1.3, 1.3].map((rx) => (<mesh key={rx} position={[rx, 0.03, 0]}>
            <boxGeometry args={[0.14, 0.05, 4.4]}/>
            <meshStandardMaterial color="#eab308" roughness={0.5}/>
          </mesh>))}
        <StaticInteriorVehicle position={[0, 0, 0]} bodyColor="#0f766e"/>
        <Blocker x={8.4} z={-1.4} w={3.0} d={4.4}/>
      </group>

      <group position={[-12.6, 0, -9.2]}>
        <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 1.16, 2.2]}/>
          <meshStandardMaterial color="#b91c1c" roughness={0.4} metalness={0.45}/>
        </mesh>
        <Blocker x={-12.6} z={-9.2} w={1.2} d={2.4}/>
      </group>
      <group position={[12.4, 0, -9.2]}>
        {[0.38, 1.25].map((y) => [-0.6, 0, 0.6].map((tz) => (<mesh key={`${y}-${tz}`} position={[0, y, tz]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.24, 16]}/>
            <meshStandardMaterial color="#111827" roughness={0.85}/>
          </mesh>)))}
        <Blocker x={12.4} z={-9.2} w={1.0} d={2.2}/>
      </group>

      <Sofa position={[-7.6, 0, 4.4]} rotation={[0, Math.PI / 2, 0]} color="#334155" w={2.4}/>
      <Blocker x={-7.6} z={4.4} w={1.0} d={2.5}/>
    </RoomShell>);
}

export function EvHubInterior({ place, accent }: {
    place: CityPlace;
    accent: string;
}) {
    const gridScreen = useMemo(() => screenTexture('dashboard', '#10b981', 112), []);
    return (<RoomShell height={5.6} floor="concrete" floorTile={3.5} wallColor="#e2e8f0" ceilingColor="#0f172a" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#ccfbf1" intensity={1.7} height={5.6}/>
      <SignBoard text={place.name} subtext="800V DC Fast-Charge Grid Control · Driver Lounge" width={7.6} height={1.2} color={accent || '#10b981'} position={[0, 4.65, -13.65]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={5.6} d={1.4} wood="#0f172a" brass="#10b981"/>
      <Blocker x={0} z={-8.6} w={5.8} d={1.6}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={gridScreen} accent="#10b981"/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {[-9.6, -6.2].map((rx) => (<group key={rx} position={[rx, 0, -2.5]}>
          <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 2.5, 1.3]}/>
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.5}/>
          </mesh>
          <mesh position={[0, 1.6, 0.67]}>
            <boxGeometry args={[1.1, 0.2, 0.04]}/>
            <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={1.6}/>
          </mesh>
          <Blocker x={rx} z={-2.5} w={1.8} d={1.5}/>
        </group>))}

      <Desk position={[8.6, 0, -2.2]} w={3.0} d={1.1} top="#f8fafc" legs="#0f172a"/>
      <Blocker x={8.6} z={-2.2} w={3.1} d={1.2}/>
      <Monitor screen={gridScreen} position={[8.6, 0.78, -2.2]}/>
      <Sofa position={[8.8, 0, 2.6]} rotation={[0, -Math.PI / 2, 0]} color="#0f766e" w={2.8}/>
      <Blocker x={8.8} z={2.6} w={1.0} d={2.9}/>
      <Sofa position={[-8.8, 0, 3.6]} rotation={[0, Math.PI / 2, 0]} color="#1e293b" w={2.6}/>
      <Blocker x={-8.8} z={3.6} w={1.0} d={2.7}/>
      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}

export function IndustrialWorksInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const screen = useMemo(() => screenTexture('chart', accent, 119), [accent]);
    return (<RoomShell height={6.2} floor="concrete" floorTile={4} wallColor="#cbd5e1" ceilingColor="#334155" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#fef3c7" intensity={1.65} height={6.2}/>
      <SignBoard text={place.name} subtext={floor > 1 ? `Floor ${floor}F · QA & Logistics Dispatch` : 'Fabrication Floor · PPE Safety Zone'} width={7.6} height={1.2} color="#f59e0b" position={[0, 5.1, -13.65]}/>

      <mesh position={[0, 5.15, -1.5]} castShadow>
        <boxGeometry args={[24.0, 0.42, 0.48]}/>
        <meshStandardMaterial color="#eab308" roughness={0.45} metalness={0.45}/>
      </mesh>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.0} d={1.4} wood="#334155" brass="#f59e0b"/>
      <Blocker x={0} z={-8.6} w={6.2} d={1.6}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent="#f59e0b"/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {[-9.2, -5.8].map((cx) => (<group key={cx} position={[cx, 0, -1.2]}>
          <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.2, 2.4, 3.0]}/>
            <meshStandardMaterial color="#0369a1" roughness={0.5} metalness={0.35}/>
          </mesh>
          <mesh position={[0, 1.35, 1.52]}>
            <boxGeometry args={[1.3, 1.1, 0.06]}/>
            <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.6}/>
          </mesh>
          <Blocker x={cx} z={-1.2} w={2.4} d={3.2}/>
        </group>))}

      {[-3.2, 1.2].map((pz, idx) => (<group key={pz} position={[9.2, 0, pz]}>
          <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.0, 2.7, 2.6]}/>
            <meshStandardMaterial color={idx === 0 ? '#b45309' : '#78350f'} roughness={0.75}/>
          </mesh>
          <mesh position={[0, 2.74, 0]}>
            <boxGeometry args={[2.1, 0.1, 2.7]}/>
            <meshStandardMaterial color="#f59e0b" roughness={0.5}/>
          </mesh>
          <Blocker x={9.2} z={pz} w={2.2} d={2.8}/>
        </group>))}

      <Desk position={[-8.8, 0, 4.2]} w={2.2} d={1.0} top="#d6d3d1" legs="#1e293b"/>
      <Blocker x={-8.8} z={4.2} w={2.3} d={1.1}/>
      <Monitor screen={screen} position={[-8.8, 0.75, 4.05]}/>
      <OfficeChair position={[-8.8, 0, 5.2]} rotation={[0, Math.PI, 0]} color="#334155"/>
      <ServerRack position={[12.8, 0, -10.5]} rotation={[0, -Math.PI / 2, 0]} led="#f59e0b"/>
      <Blocker x={12.8} z={-10.5} w={1.0} d={0.9}/>
    </RoomShell>);
}
