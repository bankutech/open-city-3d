import { useMemo } from 'react';
import type { CityPlace } from '../../config/cityPlaces';
import { SignBoard } from '../../world/SignBoard';
import { Blocker, RoomShell, Wall, type Opening } from '../architecture';
import { Bookshelf, CeilingPanel, Desk, FireSafetyStation, Monitor, OfficeChair, Plant, ReceptionDesk, ServerRack, Sofa, TerminalKiosk, ToiletCubicle, ElevatorBank, } from '../furniture';
import { screenTexture } from '../surfaces';
import type { PoliceWall } from '../police/policeStationLayout';
import { POLICE_UPPER_LIFT } from '../police/policeUpperFloors';
import { FIRE_DOOR_HEIGHT, FIRE_H, FIRE_WALL_HEIGHT, getFireFloorData, type FirePlaque } from './fireStationLayout';

const H = FIRE_H;

const WALL_COLOR = '#e4d6c9';
const OUTER_WALL_COLOR = '#d4bfb0';
const CEILING_COLOR = '#ece6dc';
const APPARATUS_RED = '#b13a2b';
const CEILING_LIGHTS: readonly [number, number][] = [
    [-9, -10], [-9, -2], [-9, 6],
    [0, -10], [7, -10], [7, 6],
    [0, 10], [9, 10],
];

function partitionOpenings(w: PoliceWall): Opening[] {
    return w.gaps.map((g) => ({ from: g.from - w.from, to: g.to - w.from, bottom: 0, top: FIRE_DOOR_HEIGHT, kind: 'door' }));
}

function PartitionWall({ w }: {
    w: PoliceWall;
}) {
    const start: [number, number] = w.axis === 'x' ? [w.from, w.at] : [w.at, w.from];
    const end: [number, number] = w.axis === 'x' ? [w.to, w.at] : [w.at, w.to];
    return <Wall start={start} end={end} height={FIRE_WALL_HEIGHT} color={WALL_COLOR} openings={partitionOpenings(w)}/>;
}

function Box({ x, y, z, w, h, d, color }: {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    color: string;
}) {
    return (<mesh position={[x, y, z]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]}/>
      <meshStandardMaterial color={color} roughness={0.6}/>
    </mesh>);
}

function Bunk({ x, z }: {
    x: number;
    z: number;
}) {
    return (<group>
      <Box x={x} y={0.25} z={z} w={2.2} h={0.5} d={1.1} color="#64748b"/>
      <Box x={x} y={0.9} z={z - 0.45} w={2.2} h={0.5} d={0.1} color="#475569"/>
    </group>);
}

function Appliance({ x, z }: {
    x: number;
    z: number;
}) {
    return (<group>
      <Box x={x} y={1.1} z={z} w={3.0} h={2.2} d={8.6} color={APPARATUS_RED}/>
      <Box x={x} y={2.4} z={z} w={2.6} h={0.4} d={8} color="#fbe3d6"/>
    </group>);
}

function GroundFurnishings({ place, accent }: {
    place: CityPlace;
    accent: string;
}) {
    const screen = useMemo(() => screenTexture('dashboard', accent, 46), [accent]);
    const liftIndicator = useMemo(() => screenTexture('brand', accent, 19), [accent]);
    return (<>
      <SignBoard text={place.name.toUpperCase()} subtext="Public enquiries · Fire safety advice" width={6.4} height={1.1} color={accent} position={[4, 4.3, H - 0.15]} rotation={[0, Math.PI, 0]}/>
      <Appliance x={-10} z={-7}/>
      <Appliance x={-10} z={5}/>
      <Box x={-12.8} y={0.5} z={12} w={1.2} h={1} d={3} color="#78716c"/>
      <Bookshelf position={[1, 0, -13.6]} rotation={[0, 0, 0]} w={5} h={2.4} seed={11}/>
      <Sofa position={[0, 0, -7]} rotation={[0, 0, 0]} w={2.6} color="#475569"/>
      <Desk position={[2.5, 0, -1.5]} w={2} d={1.2} top="#6b4f36" legs="#1c1917"/>
      <Desk position={[9, 0, -12]} w={4.4} d={1.2} top="#cbd5e1" legs="#1e293b"/>
      <Monitor screen={screen} position={[9, 0.75, -12.2]}/>
      <OfficeChair position={[9, 0, -10.6]} rotation={[0, Math.PI, 0]}/>
      <ServerRack position={[13, 0, -12.6]} rotation={[0, -Math.PI / 2, 0]} led={accent}/>
      <ReceptionDesk position={[6, 0, 9.2]} w={6} d={1.2} wood="#3b281c" brass={accent}/>
      <TerminalKiosk position={[2.2, 0, 6.2]} screen={screen} accent={accent}/>
      <Sofa position={[12.5, 0, 12.8]} rotation={[0, 0, 0]} w={2.6} color="#334155"/>
      <FireSafetyStation position={[-1.4, 0, 12.8]} rotation={[0, Math.PI / 2, 0]}/>
      <ToiletCubicle position={[13, 0, 5.6]} accessible/>
      <mesh position={[11.9, 0.45, 6.9]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.9, 0.6]}/>
        <meshStandardMaterial color="#f8fafc" roughness={0.4}/>
      </mesh>
      <Plant position={[12.4, 0, 2.2]}/>
      <ElevatorBank position={[8.5, 0, 13.6]} rotation={[0, Math.PI, 0]} w={2.8} h={3.2} accent={accent} indicator={liftIndicator}/>
    </>);
}

function UpperFurnishings({ accent }: {
    accent: string;
}) {
    const liftIndicator = useMemo(() => screenTexture('brand', accent, 19), [accent]);
    return (<>
      <Bunk x={-10} z={-12}/>
      <Bunk x={-6.5} z={-12}/>
      <Bookshelf position={[-13.5, 0, -9.5]} rotation={[0, Math.PI / 2, 0]} w={3.2} h={2.4} seed={12}/>
      <Desk position={[-8, 0, -2]} w={3.6} d={1.4} top="#6b4f36" legs="#1c1917"/>
      <Plant position={[-12.6, 0, 1.2]}/>
      {[5.2, 9, 12.4].map((x) => (<Bookshelf key={x} position={[x, 0, -13.6]} rotation={[0, 0, 0]} w={2.2} h={2.4} seed={Math.round(x) + 20}/>))}
      <ToiletCubicle position={[4.2, 0, -2.4]} accessible/>
      <Box x={5.2} y={0.45} z={0.5} w={0.8} h={0.9} d={0.5} color="#f8fafc"/>
      <Desk position={[10, 0, -1]} w={2.4} d={1.2} top="#3f2b1c" legs="#1c1917"/>
      <Sofa position={[10, 0, -2.4]} rotation={[0, 0, 0]} w={2} color="#475569"/>
      <Box x={POLICE_UPPER_LIFT.doorX} y={0} z={13.4} w={2.8} h={0.1} d={0.9} color="#334155"/>
      <ElevatorBank position={[POLICE_UPPER_LIFT.doorX, 0, POLICE_UPPER_LIFT.doorZ]} rotation={[0, Math.PI, 0]} w={2.8} h={3.2} accent={accent} indicator={liftIndicator}/>
    </>);
}

function FirePlaqueSign({ p }: {
    p: FirePlaque;
}) {
    return (<SignBoard text={p.text} subtext={p.reason} width={1.7} height={0.42} color={APPARATUS_RED} position={[p.x, p.y, p.z]} rotation={[0, p.rotationY, 0]}/>);
}

export function FireStationInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const data = getFireFloorData(floor);
    const ground = floor <= 1;
    const blockers = data.blockers;
    return (<RoomShell key={`fire-floor-${floor}`} height={FIRE_WALL_HEIGHT} floor="concrete" floorTile={4} wallColor={OUTER_WALL_COLOR} ceilingColor={CEILING_COLOR} walls={{
            south: {
                openings: ground
                    ? [
                        { from: H - 1.2, to: H + 1.2, bottom: 0, top: FIRE_DOOR_HEIGHT, kind: 'door' },
                        { from: 17, to: 24, bottom: 1.2, top: 4, kind: 'window' },
                    ]
                    : [
                        { from: 2, to: 9.5, bottom: 0.9, top: 3.8, kind: 'window' },
                        { from: 18.5, to: 25, bottom: 0.9, top: 3.8, kind: 'window' },
                    ],
            },
        }}>
      {blockers.map((b) => (<Blocker key={b.id} x={b.x} z={b.z} w={b.w} d={b.d}/>))}
      {data.walls.filter((w) => !w.id.startsWith('outer')).map((w) => (<PartitionWall key={w.id} w={w}/>))}
      {CEILING_LIGHTS.map(([x, z]) => (<CeilingPanel key={`${x}-${z}`} x={x} z={z} y={FIRE_WALL_HEIGHT - 0.12} w={1.6} d={0.6} color="#fff5e4" intensity={1.5}/>))}
      {data.plaques.map((p) => (<FirePlaqueSign key={p.text} p={p}/>))}
      {ground ? <GroundFurnishings place={place} accent={accent}/> : <UpperFurnishings accent={accent}/>}
    </RoomShell>);
}
