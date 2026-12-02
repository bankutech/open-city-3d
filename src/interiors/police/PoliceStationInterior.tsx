import { useMemo } from 'react';
import type { Texture } from 'three';
import type { CityPlace } from '../../config/cityPlaces';
import { SignBoard } from '../../world/SignBoard';
import { Blocker, RoomShell, Wall, type Opening } from '../architecture';
import { Bookshelf, CeilingPanel, Desk, ElevatorBank, FireSafetyStation, Monitor, OfficeChair, Plant, ReceptionDesk, ServerRack, Sofa, TerminalKiosk, ToiletCubicle, Whiteboard, } from '../furniture';
import { screenTexture } from '../surfaces';
import { POLICE_DOOR_HEIGHT, POLICE_ROOM_HALF, POLICE_WALL_HEIGHT, type PoliceWall } from './policeStationLayout';
import { POLICE_UPPER_LIFT, getPoliceFloorData } from './policeUpperFloors';

const WALL_COLOR = '#d8d2c4';
const OUTER_WALL_COLOR = '#cfc8b8';
const CEILING_COLOR = '#e9e4da';
const H = POLICE_ROOM_HALF;

function partitionOpenings(w: PoliceWall): Opening[] {
    return w.gaps.map((g) => ({ from: g.from - w.from, to: g.to - w.from, bottom: 0, top: POLICE_DOOR_HEIGHT, kind: 'door' }));
}

function PartitionWall({ w }: {
    w: PoliceWall;
}) {
    const start: [number, number] = w.axis === 'x' ? [w.from, w.at] : [w.at, w.from];
    const end: [number, number] = w.axis === 'x' ? [w.to, w.at] : [w.at, w.to];
    return <Wall start={start} end={end} height={POLICE_WALL_HEIGHT} color={WALL_COLOR} openings={partitionOpenings(w)}/>;
}

const CEILING_LIGHTS: readonly [number, number][] = [
    [-9, -10], [0, -10], [9, -10],
    [-9, -4], [0, -4], [9, -4],
    [-9, 4], [0, 4], [9, 9],
];

function LiftBank({ accent }: {
    accent: string;
}) {
    const indicator = useMemo(() => screenTexture('brand', accent, 19), [accent]);
    return (<ElevatorBank position={[POLICE_UPPER_LIFT.doorX, 0, POLICE_UPPER_LIFT.doorZ]} rotation={[0, Math.PI, 0]} w={2.8} h={3.2} accent={accent} indicator={indicator}/>);
}

function GroundFurnishings({ place, accent }: {
    place: CityPlace;
    accent: string;
}) {
    const kioskScreen = useMemo(() => screenTexture('dashboard', accent, 46), [accent]);
    return (<>
      <SignBoard text={place.name.toUpperCase()} subtext="Public entrance · Front desk" width={6.4} height={1.1} color={accent} position={[0, 4.3, H - 0.15]} rotation={[0, Math.PI, 0]}/>
      <ReceptionDesk position={[0, 0, 9.2]} w={8} d={1.2} wood="#3b281c" brass={accent}/>
      <TerminalKiosk position={[-10, 0, 4]} screen={kioskScreen} accent={accent}/>
      <Sofa position={[-11.6, 0, 8.8]} rotation={[0, Math.PI / 2, 0]} w={2.6} color="#334155"/>
      <Sofa position={[-11.6, 0, 11.8]} rotation={[0, Math.PI / 2, 0]} w={2.6} color="#334155"/>
      <FireSafetyStation position={[-13.3, 0, 5.8]} rotation={[0, Math.PI / 2, 0]}/>
      <Plant position={[-12.6, 0, 2.8]}/>
      <Plant position={[12.4, 0, 12.6]}/>
      <ToiletCubicle position={[13, 0, 3.2]} accessible/>
      <mesh position={[10.9, 0.45, 5.2]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.9, 0.5]}/>
        <meshStandardMaterial color="#f8fafc" roughness={0.4}/>
      </mesh>
      <ReceptionDesk position={[-7, 0, -11.2]} w={3.6} d={1} wood="#4a3323" brass={accent}/>
      <Bookshelf position={[-13.5, 0, -10.5]} rotation={[0, Math.PI / 2, 0]} w={3.6} h={2.4} seed={4}/>
      <Bookshelf position={[-9.5, 0, -13.5]} rotation={[0, 0, 0]} w={3.2} h={2.4} seed={9}/>
      <Desk position={[-8, 0, -4]} w={2.4} d={1.2} top="#3f2b1c" legs="#1c1917"/>
      <OfficeChair position={[-9.6, 0, -4]} rotation={[0, Math.PI / 2, 0]}/>
      <OfficeChair position={[-6.4, 0, -4]} rotation={[0, -Math.PI / 2, 0]}/>
      <Bookshelf position={[-9, 0, -0.5]} rotation={[0, 0, 0]} w={3} h={2.4} seed={3}/>
      <Sofa position={[-12.8, 0, 0.9]} rotation={[0, Math.PI / 2, 0]} w={1.8} color="#475569"/>
      {[
        { x: 5.2, z: -11.2, chairZ: -10.2 },
        { x: 9, z: -11.2, chairZ: -10.2 },
        { x: 5.2, z: -8, chairZ: -7.2 },
        { x: 9, z: -8, chairZ: -7.2 },
    ].map((d) => (<DeskSet key={`${d.x}-${d.z}`} x={d.x} z={d.z} chairZ={d.chairZ}/>))}
      <Whiteboard position={[8, 2.1, -H + 0.28]} w={6} h={2}/>
      <ServerRack position={[13, 0, -12.6]} rotation={[0, -Math.PI / 2, 0]} led={accent}/>
      <Desk position={[8, 0, -3]} w={4.8} d={1.4} top="#6b4f36" legs="#1c1917"/>
      {[6.4, 8, 9.6].map((x) => (<OfficeChair key={`n-${x}`} position={[x, 0, -4.5]} rotation={[0, 0, 0]}/>))}
      {[6.4, 8, 9.6].map((x) => (<OfficeChair key={`s-${x}`} position={[x, 0, -1.6]} rotation={[0, Math.PI, 0]}/>))}
      <Bookshelf position={[6, 0, -0.5]} rotation={[0, 0, 0]} w={2.6} h={2.4} seed={5}/>
      <Bookshelf position={[13.5, 0, 0.5]} rotation={[0, -Math.PI / 2, 0]} w={2.6} h={2.4} seed={6}/>
      <Plant position={[-12.2, 0, -12.6]}/>
      <LiftBank accent={accent}/>
    </>);
}

function UpperFurnishings({ accent, floor }: {
    accent: string;
    floor: number;
}) {
    const officeScreen = useMemo(() => screenTexture('dashboard', '#38bdf8', 52 + floor), [floor]);
    const dispatchScreen = useMemo(() => screenTexture('map', '#22d3ee', 64), []);
    if (floor === 3) {
        return (<>
          <SignBoard text="FORENSICS & 911 DISPATCH · 3F" subtext="Crime Laboratory · Live Dispatch Center" width={6.8} height={0.95} color="#22d3ee" position={[0, 3.85, 1.85]} rotation={[0, Math.PI, 0]}/>
          <Desk position={[-8.5, 0, -12.2]} w={4.2} d={1.1} top="#e2e8f0" legs="#475569"/>
          <Desk position={[-8.5, 0, -8.2]} w={3.2} d={1.1} top="#e2e8f0" legs="#475569"/>
          <Monitor screen={dispatchScreen} position={[-9.2, 0.78, -12.2]}/>
          <Monitor screen={officeScreen} position={[-7.5, 0.78, -8.2]}/>
          <mesh position={[-13.1, 1.1, -12.2]} castShadow receiveShadow>
            <boxGeometry args={[1.4, 2.2, 1.2]}/>
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.4}/>
          </mesh>
          <mesh position={[-5.2, 0.9, -13.3]} castShadow receiveShadow>
            <boxGeometry args={[1.8, 1.8, 0.8]}/>
            <meshStandardMaterial color="#fef08a" roughness={0.5}/>
          </mesh>
          <Desk position={[-7.4, 0, -2.0]} w={2.8} d={1.2} top="#cbd5e1" legs="#334155"/>
          <Bookshelf position={[-13.4, 0, 0.4]} rotation={[0, Math.PI / 2, 0]} w={2.4} h={2.2} seed={31}/>
          {[5.5, 9.0, 12.4].map((dx) => (<group key={dx}>
              <Desk position={[dx, 0, -12.0]} w={2.4} d={1.0} top="#1e293b" legs="#0f172a"/>
              <Monitor screen={dispatchScreen} position={[dx, 0.78, -12.25]} w={0.95} h={0.55}/>
              <OfficeChair position={[dx, 0, -10.8]} rotation={[0, Math.PI, 0]} color="#0284c7"/>
            </group>))}
          <ServerRack position={[13.2, 0, -9.2]} rotation={[0, -Math.PI / 2, 0]} led="#22d3ee"/>
          <Desk position={[7.2, 0, -7.6]} w={2.6} d={1.1} top="#334155" legs="#0f172a"/>
          <ToiletCubicle position={[4.2, 0, -2.4]} accessible/>
          <mesh position={[5.2, 0.45, 0.5]} castShadow receiveShadow>
            <boxGeometry args={[0.8, 0.9, 0.5]}/>
            <meshStandardMaterial color="#f8fafc" roughness={0.4}/>
          </mesh>
          <Desk position={[9.2, 0, -2.0]} w={2.2} d={1.1} top="#3f2b1c" legs="#1c1917"/>
          <Sofa position={[-11.6, 0, 9]} rotation={[0, Math.PI / 2, 0]} w={2.6} color="#334155"/>
          <Whiteboard position={[8, 2.2, -H + 0.28]} w={5.2} h={1.8}/>
          <LiftBank accent={accent}/>
        </>);
    }
    if (floor >= 4) {
        return (<>
          <SignBoard text="CHIEF OF POLICE & SWAT COMMAND · 4F" subtext="Executive Office · Tactical Strategy Room" width={7.2} height={0.95} color="#f59e0b" position={[0, 3.85, 1.85]} rotation={[0, Math.PI, 0]}/>
          <Desk position={[-8.5, 0, -11.2]} w={3.2} d={1.4} top="#451a03" legs="#1c1917"/>
          <OfficeChair position={[-8.5, 0, -12.4]} rotation={[0, 0, 0]} color="#78350f"/>
          <Sofa position={[-13.0, 0, -12.2]} rotation={[0, Math.PI / 2, 0]} w={2.2} color="#1e293b"/>
          <Desk position={[-7.5, 0, -2.2]} w={3.8} d={1.8} top="#3f2b1c" legs="#111827"/>
          <Monitor screen={dispatchScreen} position={[-7.5, 0.8, -2.2]} w={1.2} h={0.5}/>
          <Bookshelf position={[-13.3, 0, -0.2]} rotation={[0, Math.PI / 2, 0]} w={2.6} h={2.3} seed={42}/>
          <Desk position={[6.8, 0, -11.6]} w={3.4} d={1.1} top="#1e293b" legs="#0f172a"/>
          <Monitor screen={dispatchScreen} position={[6.8, 0.78, -11.8]} w={1.1} h={0.6}/>
          <Desk position={[11.4, 0, -11.6]} w={2.6} d={1.1} top="#1e293b" legs="#0f172a"/>
          <Monitor screen={officeScreen} position={[11.4, 0.78, -11.8]} w={0.95} h={0.55}/>
          <mesh position={[5.0, 1.15, -6.2]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 2.3, 0.9]}/>
            <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.3}/>
          </mesh>
          <ServerRack position={[13.2, 0, -9.2]} rotation={[0, -Math.PI / 2, 0]} led="#f59e0b"/>
          <ToiletCubicle position={[4.2, 0, -2.4]} accessible/>
          <mesh position={[5.2, 0.45, 0.5]} castShadow receiveShadow>
            <boxGeometry args={[0.8, 0.9, 0.5]}/>
            <meshStandardMaterial color="#f8fafc" roughness={0.4}/>
          </mesh>
          <Desk position={[9.5, 0, -1.8]} w={2.4} d={1.2} top="#451a03" legs="#1c1917"/>
          <Sofa position={[-11.6, 0, 9]} rotation={[0, Math.PI / 2, 0]} w={2.6} color="#1e293b"/>
          <Whiteboard position={[-H + 0.28, 2.1, -2]} w={3.4} h={1.6} rotation={[0, Math.PI / 2, 0]}/>
          <LiftBank accent={accent}/>
        </>);
    }
    const desks: Array<{ x: number; z: number; chairZ: number }> = [
        { x: -10, z: -12.2, chairZ: -10.8 },
        { x: -6.5, z: -12.2, chairZ: -10.8 },
        { x: 5.2, z: -12.2, chairZ: -11 },
        { x: 9, z: -12.2, chairZ: -11 },
        { x: 12.4, z: -12.2, chairZ: -11 },
        { x: 9, z: -9, chairZ: -7.8 },
    ];
    return (<>
      <SignBoard text="CID & DETECTIVE BUREAU · 2F" subtext="Investigation Caserooms · Detective Bullpen" width={6.6} height={0.95} color="#3b82f6" position={[0, 3.85, 1.85]} rotation={[0, Math.PI, 0]}/>
      {desks.map((d) => (<DeskSet key={`${d.x}-${d.z}`} x={d.x} z={d.z} chairZ={d.chairZ} screen={officeScreen}/>))}
      <Bookshelf position={[-13.5, 0, -9.5]} rotation={[0, Math.PI / 2, 0]} w={3.2} h={2.4} seed={7}/>
      <Desk position={[-8, 0, -2]} w={3.6} d={1.4} top="#6b4f36" legs="#1c1917"/>
      <OfficeChair position={[-8, 0, -3.6]} rotation={[0, 0, 0]}/>
      <OfficeChair position={[-8, 0, -0.4]} rotation={[0, Math.PI, 0]}/>
      <Plant position={[-12.6, 0, 1.2]}/>
      <ToiletCubicle position={[4.2, 0, -2.4]} accessible/>
      <mesh position={[5.2, 0.45, 0.5]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.9, 0.5]}/>
        <meshStandardMaterial color="#f8fafc" roughness={0.4}/>
      </mesh>
      <Desk position={[10, 0, -1]} w={2.4} d={1.2} top="#3f2b1c" legs="#1c1917"/>
      <OfficeChair position={[10, 0, -2.4]} rotation={[0, 0, 0]}/>
      <Sofa position={[-11.6, 0, 9]} rotation={[0, Math.PI / 2, 0]} w={2.6} color="#334155"/>
      <Whiteboard position={[-H + 0.28, 2.1, -6]} w={3.4} h={1.6} rotation={[0, Math.PI / 2, 0]}/>
      <LiftBank accent={accent}/>
    </>);
}

function DeskSet({ x, z, chairZ, screen }: {
    x: number;
    z: number;
    chairZ: number;
    screen?: Texture;
}) {
    const fallback = useMemo(() => screenTexture('dashboard', '#38bdf8', 52), []);
    return (<group>
      <Desk position={[x, 0, z]} w={2.2} d={1} top="#cbd5e1" legs="#1e293b"/>
      <Monitor screen={screen ?? fallback} position={[x, 0.75, z - 0.15]}/>
      <OfficeChair position={[x, 0, chairZ]} rotation={[0, Math.PI, 0]}/>
    </group>);
}

export function PoliceStationInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const data = getPoliceFloorData(floor);
    const ground = floor <= 1;
    return (<RoomShell key={`floor-${floor}`} height={POLICE_WALL_HEIGHT} floor="concrete" floorTile={4} wallColor={OUTER_WALL_COLOR} ceilingColor={CEILING_COLOR} walls={{
            south: {
                openings: ground
                    ? [
                        { from: H - 2.4, to: H + 2.4, bottom: 0, top: POLICE_DOOR_HEIGHT, kind: 'door' },
                        { from: 2, to: 9.5, bottom: 0.9, top: 3.8, kind: 'window' },
                        { from: 18.5, to: 25, bottom: 0.9, top: 3.8, kind: 'window' },
                    ]
                    : [
                        { from: 2, to: 9.5, bottom: 0.9, top: 3.8, kind: 'window' },
                        { from: 18.5, to: 25, bottom: 0.9, top: 3.8, kind: 'window' },
                    ],
            },
        }}>
      {data.blockers.map((b) => (<Blocker key={b.id} x={b.x} z={b.z} w={b.w} d={b.d}/>))}
      {data.walls.filter((w) => !w.id.startsWith('outer')).map((w) => (<PartitionWall key={w.id} w={w}/>))}
      {CEILING_LIGHTS.map(([x, z]) => (<CeilingPanel key={`${x}-${z}`} x={x} z={z} y={POLICE_WALL_HEIGHT - 0.12} w={1.6} d={0.6} color="#fff5e4" intensity={1.5}/>))}
      {data.plaques.map((p) => (<SignBoard key={p.text} text={p.text} subtext={p.reason} width={1.7} height={0.42} color="#1e3a6e" position={[p.x, p.y, p.z]} rotation={[0, p.rotationY, 0]}/>))}
      {ground ? <GroundFurnishings place={place} accent={accent}/> : <UpperFurnishings accent={accent} floor={floor}/>}
    </RoomShell>);
}
