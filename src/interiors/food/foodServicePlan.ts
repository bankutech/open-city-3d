import { solidRuns, wallBlockers, type PoliceBlocker, type PoliceGap, type PoliceWall } from '../police/policeStationLayout';
import { POLICE_UPPER_PROBES, UPPER_WALLS } from '../police/policeUpperFloors';

export const FOOD_H = 14;
export const FOOD_DOOR_H = 2.9;
export const FOOD_WALL_H = 5.2;

export type FoodKind = 'table' | 'counter' | 'appliance' | 'fridge' | 'shelf' | 'toilet' | 'basin' | 'desk' | 'lockers' | 'seat' | 'plant' | 'firebox' | 'bench'
    | 'bar' | 'booth' | 'sofa' | 'dj' | 'stool' | 'dancefloor';

export interface FoodItem {
    id: string;
    kind: FoodKind;
    x: number;
    z: number;
    w: number;
    d: number;
    rot?: number;
    solid?: boolean;
}

export interface FoodStation {
    id: string;
    label: string;
    sublabel: string;
    x: number;
    z: number;
    radius: number;
}

export interface FoodPlaque {
    text: string;
    reason: string;
    x: number;
    y: number;
    z: number;
    rotationY: number;
}

export type Probes = Record<string, [number, number]>;

export interface FoodPlan {
    placeId: string;
    signSubtext: string;
    lift: { x: number; z: number };
    ground: {
        furniture: FoodItem[];
        plaques: FoodPlaque[];
        stations: FoodStation[];
        probes: Probes;
        extraWalls?: readonly PoliceWall[];
    };
    upper: {
        furniture: FoodItem[];
        plaques: FoodPlaque[];
    };
}

const H = FOOD_H;

export const FOOD_GROUND_WALLS: readonly PoliceWall[] = [
    { id: 'outer-north', axis: 'x', at: -H, from: -H, to: H, gaps: [] },
    { id: 'outer-east', axis: 'z', at: H, from: -H, to: H, gaps: [] },
    { id: 'outer-west', axis: 'z', at: -H, from: -H, to: H, gaps: [] },
    { id: 'outer-south', axis: 'x', at: H, from: -H, to: H, gaps: [{ from: -1.2, to: 1.2 } as PoliceGap] },
    { id: 'kitchen-wall', axis: 'z', at: -2, from: -H, to: H, gaps: [{ from: -5, to: -3.4 }] },
    { id: 'corridor-east', axis: 'z', at: 4, from: -H, to: 0, gaps: [{ from: -11, to: -9.4 }, { from: -5, to: -3.4 }] },
    { id: 'corridor-dining', axis: 'x', at: 0, from: -2, to: H, gaps: [{ from: 0.4, to: 2.4 }] },
    { id: 'staff-restroom', axis: 'x', at: -7, from: 4, to: H, gaps: [] },
];

export const FOOD_BACK_OF_HOUSE: readonly FoodItem[] = [
    { id: 'dish-sink', kind: 'appliance', x: -4, z: -11, w: 2.4, d: 1 },
    { id: 'cold-store', kind: 'fridge', x: -12.4, z: 7, w: 2.6, d: 3 },
    { id: 'kitchen-shelving', kind: 'shelf', x: -13.5, z: 2, w: 3.6, d: 0.8, rot: Math.PI / 2 },
    { id: 'staff-lockers', kind: 'lockers', x: 9, z: -13.6, w: 6, d: 0.8 },
    { id: 'staff-table', kind: 'desk', x: 9, z: -10, w: 2.4, d: 1.2 },
    { id: 'restroom-cubicle', kind: 'toilet', x: 12.8, z: -5.6, w: 1.2, d: 1.6 },
    { id: 'restroom-basin', kind: 'basin', x: 10.6, z: -1.6, w: 0.8, d: 0.5 },
];

export const FOOD_UPPER_WALLS = UPPER_WALLS;
export const FOOD_UPPER_PROBES = POLICE_UPPER_PROBES;

export const FOOD_UPPER_PLAN_FRAME = [
    'lift lobby', 'investigation office (NW)', 'meeting room (W)', 'open office (NE)', 'restroom (E)', 'supervisor office (SE)',
] as const;

export function foodFloorBlockers(plan: FoodPlan, floor: number): PoliceBlocker[] {
    const walls = floor <= 1 ? [...FOOD_GROUND_WALLS, ...(plan.ground.extraWalls ?? [])] : FOOD_UPPER_WALLS;
    const furniture = floor <= 1 ? [...FOOD_BACK_OF_HOUSE, ...plan.ground.furniture] : plan.upper.furniture;
    const liftCar: PoliceBlocker = { id: 'lift-car', x: plan.lift.x, z: plan.lift.z, w: 2.8, d: 0.9 };
    return [...walls.flatMap(wallBlockers), ...furniture.filter((f) => f.solid !== false).map((f) => toBlocker(f)), liftCar];
}

export function toBlocker(f: FoodItem): PoliceBlocker {
    const quarter = f.rot !== undefined && Math.abs(Math.sin(f.rot)) > 0.5;
    return { id: f.id, x: f.x, z: f.z, w: quarter ? f.d : f.w, d: quarter ? f.w : f.d };
}

export { solidRuns };
