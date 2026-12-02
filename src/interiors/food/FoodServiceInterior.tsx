import { useMemo } from 'react';
import type { CityPlace } from '../../config/cityPlaces';
import { SignBoard } from '../../world/SignBoard';
import { Blocker, RoomShell, Wall, type Opening } from '../architecture';
import { Bookshelf, CeilingPanel, ElevatorBank, FireSafetyStation, Plant, ToiletCubicle } from '../furniture';
import { screenTexture } from '../surfaces';
import type { PoliceWall } from '../police/policeStationLayout';
import { FOOD_DOOR_H, FOOD_GROUND_WALLS, FOOD_H, FOOD_UPPER_WALLS, FOOD_WALL_H, FOOD_BACK_OF_HOUSE, foodFloorBlockers, type FoodItem, type FoodPlan, type FoodPlaque } from './foodServicePlan';

const WALL_COLOR = '#f5ede2';
const OUTER_COLOR = '#e6d5c1';
const STEEL = '#cbd5e1';
const CEILING_LIGHTS: readonly [number, number][] = [[0, -10], [7, -10], [-8, -10], [0, 0], [-8, 4], [7, 5], [0, 10], [9, 10]];
const H = FOOD_H;

function partitionOpenings(w: PoliceWall): Opening[] {
    return w.gaps.map((g) => ({ from: g.from - w.from, to: g.to - w.from, bottom: 0, top: FOOD_DOOR_H, kind: 'door' }));
}

function PartitionWall({ w }: {
    w: PoliceWall;
}) {
    const start: [number, number] = w.axis === 'x' ? [w.from, w.at] : [w.at, w.from];
    const end: [number, number] = w.axis === 'x' ? [w.to, w.at] : [w.at, w.to];
    return <Wall start={start} end={end} height={FOOD_WALL_H} color={WALL_COLOR} openings={partitionOpenings(w)}/>;
}

function Box({ x, y, z, w, h, d, color, rot = 0 }: {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    color: string;
    rot?: number;
}) {
    return (<mesh position={[x, y, z]} rotation={[0, rot, 0]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]}/>
      <meshStandardMaterial color={color} roughness={0.45} metalness={color === STEEL ? 0.4 : 0}/>
    </mesh>);
}

function Table({ item }: {
    item: FoodItem;
}) {
    const s = item.w;
    return (<group>
      <Box x={item.x} y={0.74} z={item.z} w={s} h={0.06} d={s} color="#8b6b4a"/>
      <Box x={item.x} y={0.36} z={item.z} w={0.12} h={0.72} d={0.12} color="#1c1917"/>
      <Box x={item.x - s / 2 - 0.4} y={0.45} z={item.z} w={0.45} h={0.06} d={0.45} color="#7c2d12"/>
      <Box x={item.x + s / 2 + 0.4} y={0.45} z={item.z} w={0.45} h={0.06} d={0.45} color="#7c2d12"/>
    </group>);
}

function Item({ item }: {
    item: FoodItem;
}) {
    switch (item.kind) {
        case 'table':
            return <Table item={item}/>;
        case 'counter':
            return (<group>
          <Box x={item.x} y={0.55} z={item.z} w={item.w} h={1.1} d={item.d} color={STEEL}/>
          <Box x={item.x} y={1.12} z={item.z} w={item.w + 0.1} h={0.06} d={item.d + 0.1} color="#e2e8f0"/>
        </group>);
        case 'appliance':
            return <Box x={item.x} y={0.9} z={item.z} w={item.w} h={0.9} d={item.d} color={STEEL}/>;
        case 'fridge':
            return <Box x={item.x} y={1.3} z={item.z} w={item.w} h={2.6} d={item.d} color="#94a3b8"/>;
        case 'shelf':
            return <Bookshelf position={[item.x, 0, item.z]} rotation={[0, item.rot ?? 0, 0]} w={item.w} h={2.4} seed={item.x * 3 + item.z}/>;
        case 'lockers':
            return <Bookshelf position={[item.x, 0, item.z]} rotation={[0, 0, 0]} w={item.w} h={2.4} seed={item.x + 40}/>;
        case 'toilet':
            return <ToiletCubicle position={[item.x, 0, item.z]} accessible/>;
        case 'basin':
            return <Box x={item.x} y={0.45} z={item.z} w={item.w} h={0.9} d={item.d} color="#f8fafc"/>;
        case 'desk':
            return <Box x={item.x} y={0.74} z={item.z} w={item.w} h={0.06} d={item.d} color="#6b4f36"/>;
        case 'bench':
            return <Box x={item.x} y={0.5} z={item.z} w={item.w} h={1} d={item.d} color="#78716c"/>;
        case 'plant':
            return <Plant position={[item.x, 0, item.z]}/>;
        case 'firebox':
            return <FireSafetyStation position={[item.x, 0, item.z]} rotation={[0, item.rot ?? 0, 0]}/>;
        case 'seat':
            return <Box x={item.x} y={0.45} z={item.z} w={item.w} h={0.9} d={item.d} color="#334155"/>;
        case 'bar':
            return (<group>
          <Box x={item.x} y={0.6} z={item.z} w={item.w} h={1.2} d={item.d} color="#1f2937"/>
          <Box x={item.x} y={1.23} z={item.z} w={item.w + 0.12} h={0.07} d={item.d + 0.12} color="#b45309"/>
        </group>);
        case 'booth':
            return (<group>
          <Box x={item.x} y={0.45} z={item.z} w={item.w} h={0.9} d={item.d} color="#7f1d1d"/>
          <Box x={item.x} y={0.78} z={item.z} w={item.w * 0.6} h={0.06} d={item.d * 0.5} color="#1c1917"/>
        </group>);
        case 'sofa':
            return <Box x={item.x} y={0.4} z={item.z} w={item.w} h={0.8} d={item.d} color="#4c1d95"/>;
        case 'dj':
            return (<group>
          <Box x={item.x} y={0.55} z={item.z} w={item.w} h={1.1} d={item.d} color="#0f172a"/>
          <Box x={item.x} y={1.12} z={item.z} w={item.w} h={0.05} d={item.d} color="#312e81"/>
        </group>);
        case 'stool':
            return <Box x={item.x} y={0.7} z={item.z} w={item.w} h={0.08} d={item.d} color="#1f2937"/>;
        case 'dancefloor':
            return <Box x={item.x} y={0.01} z={item.z} w={item.w} h={0.02} d={item.d} color="#2e1065"/>;
        default:
            return null;
    }
}

function Plaque({ p }: {
    p: FoodPlaque;
}) {
    return (<SignBoard text={p.text} subtext={p.reason} width={1.7} height={0.42} color="#7c2d12" position={[p.x, p.y, p.z]} rotation={[0, p.rotationY, 0]}/>);
}

export function FoodServiceInterior({ place, accent, floor, plan }: {
    place: CityPlace;
    accent: string;
    floor: number;
    plan: FoodPlan;
}) {
    const ground = floor <= 1;
    const walls = ground ? [...FOOD_GROUND_WALLS, ...(plan.ground.extraWalls ?? [])] : FOOD_UPPER_WALLS;
    const blockers = useMemo(() => foodFloorBlockers(plan, floor), [plan, floor]);
    const furniture = ground ? [...FOOD_BACK_OF_HOUSE, ...plan.ground.furniture] : plan.upper.furniture;
    const plaques = ground ? plan.ground.plaques : plan.upper.plaques;
    const liftIndicator = useMemo(() => screenTexture('brand', accent, 19), [accent]);
    return (<RoomShell key={`food-${plan.placeId}-${floor}`} height={FOOD_WALL_H} floor="walnut" floorTile={3.5} wallColor={OUTER_COLOR} ceilingColor="#efe5d6" walls={{
            south: {
                openings: ground
                    ? [
                        { from: H - 1.2, to: H + 1.2, bottom: 0, top: FOOD_DOOR_H, kind: 'door' },
                        { from: 17, to: 24, bottom: 0.9, top: 3.6, kind: 'window' },
                    ]
                    : [
                        { from: 2, to: 9.5, bottom: 0.9, top: 3.8, kind: 'window' },
                        { from: 18.5, to: 25, bottom: 0.9, top: 3.8, kind: 'window' },
                    ],
            },
        }}>
      {blockers.map((b) => (<Blocker key={b.id} x={b.x} z={b.z} w={b.w} d={b.d}/>))}
      {walls.filter((w) => !w.id.startsWith('outer')).map((w) => (<PartitionWall key={w.id} w={w}/>))}
      {CEILING_LIGHTS.map(([x, z]) => (<CeilingPanel key={`${x}-${z}`} x={x} z={z} y={FOOD_WALL_H - 0.12} w={1.6} d={0.6} color="#fff1d6" intensity={1.45}/>))}
      {ground && <SignBoard text={place.name.toUpperCase()} subtext={plan.signSubtext} width={6.4} height={1.1} color={accent} position={[0, 4.3, H - 0.15]} rotation={[0, Math.PI, 0]}/>}
      {plaques.map((p) => (<Plaque key={`${p.text}-${p.z}`} p={p}/>))}
      {furniture.map((f) => (<Item key={f.id} item={f}/>))}
      <ElevatorBank position={[plan.lift.x, 0, plan.lift.z]} rotation={[0, Math.PI, 0]} w={2.8} h={3.2} accent={accent} indicator={liftIndicator}/>
    </RoomShell>);
}
