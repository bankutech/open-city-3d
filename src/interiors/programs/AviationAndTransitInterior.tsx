import { useMemo } from 'react';
import type { CityPlace } from '../../config/cityPlaces';
import { SignBoard } from '../../world/SignBoard';
import { Blocker, RoomShell } from '../architecture';
import { Bookshelf, Desk, LedWall, Monitor, OfficeChair, Pendant, Plant, ReceptionDesk, ServerRack, Sofa, TerminalKiosk } from '../furniture';
import { screenTexture } from '../surfaces';
import { PROGRAM_SOUTH, ProgramCeilingGrid, QueueStanchions, StaticInteriorVehicle } from './interiorShared';

export function AviationFacilityInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const st = place.subType;
    const isAtc = st === 'air-traffic-control';
    const isHangarOrCargo = st === 'aircraft-hangar' || st === 'air-cargo-terminal' || st === 'airport-ground-ops';
    const radarScreen = useMemo(() => screenTexture('map', '#22d3ee', 250 + floor), [floor]);
    const flightBoard = useMemo(() => screenTexture('dashboard', accent || '#38bdf8', 255), [accent]);

    const subtext = isAtc
        ? `ATC Radar Scope Deck · Floor ${floor}F · Runway Clearance Control`
        : st === 'aircraft-hangar'
            ? 'Widebody Turbine Bay · Overhead Hoist & Avionics Test Bench'
            : isHangarOrCargo
                ? 'ULD Air Freight Sorting · Customs & Ground Tug Dispatch'
                : `Check-in Counters · Security Gates · Departures Board`;

    return (<RoomShell height={6.2} floor="concrete" floorTile={3.5} wallColor={isAtc ? '#0f172a' : '#e2e8f0'} ceilingColor={isAtc ? '#090d16' : '#f1f5f9'} walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color={isAtc ? '#a5f3fc' : '#ffffff'} intensity={1.7} height={6.2}/>
      <SignBoard text={`${place.name} · ${floor}F`} subtext={subtext} width={8.0} height={1.2} color={accent || '#38bdf8'} position={[0, 5.1, -13.65]}/>
      <LedWall texture={isAtc ? radarScreen : flightBoard} w={8.2} h={2.5} position={[-2.2, 2.75, -13.7]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.8} d={1.45} wood="#1e293b" brass={accent || '#38bdf8'}/>
      <Blocker x={0} z={-8.6} w={7.0} d={1.65}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={flightBoard} accent={accent || '#38bdf8'}/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {isAtc ? (<>
          {[-7.6, 7.6].map((rx) => (<group key={rx}>
              <Desk position={[rx, 0, -2.2]} w={3.8} d={1.25} top="#0f172a" legs="#334155"/>
              <Blocker x={rx} z={-2.2} w={3.9} d={1.35}/>
              <Monitor screen={radarScreen} position={[rx - 0.85, 0.78, -2.4]}/>
              <Monitor screen={flightBoard} position={[rx + 0.85, 0.78, -2.4]}/>
              <OfficeChair position={[rx, 0, -0.8]} rotation={[0, Math.PI, 0]} color="#0284c7"/>
            </group>))}
          <ServerRack position={[-12.8, 0, -10.0]} rotation={[0, Math.PI / 2, 0]} led="#22d3ee"/>
          <Blocker x={-12.8} z={-10.0} w={1.0} d={0.9}/>
        </>) : isHangarOrCargo ? (<>
          <mesh position={[0, 5.2, -1.6]} castShadow>
            <boxGeometry args={[24.0, 0.4, 0.45]}/>
            <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.45}/>
          </mesh>
          <StaticInteriorVehicle position={[-8.2, 0, -1.4]} bodyColor="#f59e0b"/>
          <Blocker x={-8.2} z={-1.4} w={2.4} d={4.4}/>
          {[ -3.0, 1.5 ].map((cz, i) => (<group key={cz} position={[8.2, 0, cz]}>
              <mesh position={[0, 0.85, 0]} castShadow>
                <boxGeometry args={[2.2, 1.7, 2.2]}/>
                <meshStandardMaterial color={i === 0 ? '#0284c7' : '#d97706'} metalness={0.45} roughness={0.4}/>
              </mesh>
              <Blocker x={8.2} z={cz} w={2.4} d={2.4}/>
            </group>))}
        </>) : (<>
          <QueueStanchions x={-5.8} z={-4.0} width={3.0} cordColor="#0284c7"/>
          <QueueStanchions x={5.8} z={-4.0} width={3.0} cordColor="#0284c7"/>
          {[-7.2, 7.2].map((gx) => (<group key={gx} position={[gx, 0, -1.2]}>
              <mesh position={[-0.7, 1.15, 0]} castShadow>
                <boxGeometry args={[0.24, 2.3, 0.65]}/>
                <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.28}/>
              </mesh>
              <mesh position={[0.7, 1.15, 0]} castShadow>
                <boxGeometry args={[0.24, 2.3, 0.65]}/>
                <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.28}/>
              </mesh>
              <mesh position={[0, 2.35, 0]} castShadow>
                <boxGeometry args={[1.65, 0.25, 0.65]}/>
                <meshStandardMaterial color="#0284c7"/>
              </mesh>
              <Blocker x={gx - 0.7} z={-1.2} w={0.4} d={0.8}/>
              <Blocker x={gx + 0.7} z={-1.2} w={0.4} d={0.8}/>
            </group>))}
          <Sofa position={[-8.4, 0, 3.4]} rotation={[0, Math.PI / 2, 0]} color="#1e3a5f" w={2.8}/>
          <Blocker x={-8.4} z={3.4} w={1.0} d={2.9}/>
          <Sofa position={[8.4, 0, 3.4]} rotation={[0, -Math.PI / 2, 0]} color="#1e3a5f" w={2.8}/>
          <Blocker x={8.4} z={3.4} w={1.0} d={2.9}/>
        </>)}
      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}

export function TransitHubTerminalInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const st = place.subType;
    const isMaritime = st === 'ferry-terminal' || st === 'water-taxi' || st === 'marina';
    const isFreightOrDepot = st === 'truck-terminal' || st === 'bus-depot' || st === 'toll-plaza';
    const routeBoard = useMemo(() => screenTexture('map', accent || '#0ea5e9', 262 + floor), [accent, floor]);

    const subtext = isMaritime
        ? 'Pier Boarding Gates · Marine Weather Map & Lifejacket Store'
        : isFreightOrDepot
            ? 'Waybill Weighbridge · Route Scheduling & Maintenance Bay'
            : 'Bay Departures Board · Express Tickets & Passenger Lounge';

    return (<RoomShell height={5.8} floor="concrete" floorTile={3.5} wallColor={isMaritime ? '#e0f2fe' : '#e5e7eb'} ceilingColor="#f8fafc" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#ffffff" intensity={1.75} height={5.8}/>
      <SignBoard text={`${place.name} · ${floor}F`} subtext={subtext} width={7.8} height={1.2} color={accent || '#0284c7'} position={[0, 4.85, -13.65]}/>
      <LedWall texture={routeBoard} w={7.8} h={2.2} position={[-2.2, 2.75, -13.7]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.6} d={1.45} wood="#1e293b" brass={accent || '#0ea5e9'}/>
      <Blocker x={0} z={-8.6} w={6.8} d={1.65}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={routeBoard} accent={accent || '#0ea5e9'}/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      <QueueStanchions x={-5.8} z={-4.0} width={2.8} cordColor={isMaritime ? '#0284c7' : '#d97706'}/>
      <QueueStanchions x={5.8} z={-4.0} width={2.8} cordColor={isMaritime ? '#0284c7' : '#d97706'}/>

      <Bookshelf position={[-12.8, 0, -8.8]} rotation={[0, Math.PI / 2, 0]} w={3.4} h={2.2} seed={92}/>
      <Blocker x={-12.8} z={-8.8} w={0.7} d={3.6}/>
      <Desk position={[8.2, 0, -1.6]} w={3.0} d={1.2} top="#cbd5e1" legs="#1e293b"/>
      <Blocker x={8.2} z={-1.6} w={3.1} d={1.3}/>
      <Monitor screen={routeBoard} position={[8.2, 0.78, -1.8]}/>
      <Pendant x={0} z={1.5} y={3.8} ceiling={5.8} color="#bae6fd"/>

      <Sofa position={[-8.6, 0, 2.8]} rotation={[0, Math.PI / 2, 0]} color="#334155" w={2.8}/>
      <Blocker x={-8.6} z={2.8} w={1.0} d={2.9}/>
      <Sofa position={[8.6, 0, 2.8]} rotation={[0, -Math.PI / 2, 0]} color="#334155" w={2.8}/>
      <Blocker x={8.6} z={2.8} w={1.0} d={2.9}/>
      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}

export function FleetAndInspectionInterior({ place, accent }: {
    place: CityPlace;
    accent: string;
}) {
    const st = place.subType;
    const isInspection = st === 'driving-test-centre' || st === 'vehicle-inspection';
    const screen = useMemo(() => screenTexture('dashboard', accent, 272), [accent]);
    return (<RoomShell height={5.8} floor="concrete" floorTile={3.5} wallColor="#e2e8f0" ceilingColor="#f8fafc" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#ffffff" intensity={1.8} height={5.8}/>
      <SignBoard text={place.name} subtext={isInspection ? 'Roller Dyno Test Bay · Driving Simulator · Licensing Desk' : 'Fleet Key Vault · Vehicle Showcase & Quick Pickup'} width={7.8} height={1.2} color={accent} position={[0, 4.85, -13.65]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.4} d={1.45} wood="#1e293b" brass={accent}/>
      <Blocker x={0} z={-8.6} w={6.6} d={1.65}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent={accent}/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      <StaticInteriorVehicle position={[-8.2, 0, -1.2]} bodyColor={accent || '#0284c7'}/>
      <Blocker x={-8.2} z={-1.2} w={2.4} d={4.4}/>

      <Desk position={[8.0, 0, -1.5]} w={3.4} d={1.2} top="#cbd5e1" legs="#1e293b"/>
      <Blocker x={8.0} z={-1.5} w={3.5} d={1.3}/>
      <Monitor screen={screen} position={[8.0 - 0.7, 0.78, -1.7]}/>
      <Monitor screen={screen} position={[8.0 + 0.7, 0.78, -1.7]}/>
      <OfficeChair position={[8.0, 0, -0.3]} rotation={[0, Math.PI, 0]} color="#334155"/>

      <Sofa position={[8.4, 0, 3.6]} rotation={[0, -Math.PI / 2, 0]} color="#334155" w={2.5}/>
      <Blocker x={8.4} z={3.6} w={1.0} d={2.6}/>
      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}
