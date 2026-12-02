import type { Obb, Pt } from './geom';

const deg = (a: number) => (a * Math.PI) / 180;
const box = (cx: number, cz: number, w: number, d: number, rot = 0): Obb => ({ cx, cz, w, d, rot: deg(rot) });

export const WORLD_EXTENT = { minX: -2200, maxX: 1300, minZ: -1560, maxZ: 1300 } as const;

export const RECLAIM_LAND: readonly Pt[] = [
  [768, -186], [930, -198], [1100, -186], [1230, -140], [1278, -60], [1290, 20],
  [1282, 110], [1240, 196], [1130, 244], [980, 252], [820, 236], [772, 190],
];
export const RECLAIM_TOP_HEIGHT_M = 0.6;
export const RECLAIM_EDGE_HEIGHT_M = -0.4;
export const RECLAIM_SLOPE_M = 18;
export const WORLD_SPAN_X = WORLD_EXTENT.maxX - WORLD_EXTENT.minX;
export const WORLD_SPAN_Z = WORLD_EXTENT.maxZ - WORLD_EXTENT.minZ;

export const NEW_LAND: readonly Pt[] = [
  [610, -590], [700, -700], [790, -850], [830, -1040], [770, -1240], [610, -1380], [400, -1445],
  [170, -1415], [110, -1290], [40, -1180], [-30, -1150], [-100, -1250], [-150, -1440],
  [-400, -1410], [-650, -1440], [-900, -1385], [-1180, -1445], [-1450, -1400], [-1720, -1425],
  [-1960, -1340], [-2045, -1150], [-1995, -930], [-2060, -700], [-2005, -500], [-2045, -300],
  [-1985, -70], [-2040, 200], [-1990, 400], [-1880, 475], [-1700, 440], [-1520, 478],
  [-1380, 430], [-1250, 445], [-900, 420], [-700, 412], [-700, -300], [-700, -480],
  [-600, -500], [-530, -500], [-520, -545], [0, -555], [500, -555],
];

export const LAKES: readonly { id: string; name: string; outline: readonly Pt[] }[] = [
  {
    id: 'lake-northwest-reservoir',
    name: 'Northwest Lakeside Reservoir',
    outline: [
      [-1330, -1010], [-1360, -1110], [-1450, -1170], [-1560, -1160], [-1650, -1090],
      [-1670, -990], [-1610, -900], [-1500, -870], [-1390, -910],
    ],
  },
];

export interface WaterCourse {
  id: string;
  name: string;
  width: number;
  pts: readonly Pt[];
}

export const WATERCOURSES: readonly WaterCourse[] = [
  { id: 'river-lakeside-outflow', name: 'Lakeside Outflow River', width: 34, pts: [[-1520, -1160], [-1500, -1260], [-1470, -1340], [-1470, -1405]] },
  { id: 'canal-north-shore', name: 'North Shore Harbour Canal', width: 22, pts: [[-30, -1150], [-30, -1090], [-45, -1060]] },
];

export const ISLANDS: readonly { id: string; name: string; x: number; z: number; r: number }[] = [
  { id: 'isle-skerry-north', name: 'North Skerry', x: -300, z: -1520, r: 46 },
  { id: 'isle-gull-rock', name: 'Gull Rock', x: -1000, z: -1515, r: 28 },
];

export const HILLS: readonly { id: string; x: number; z: number, r: number; h: number }[] = [
  { id: 'hill-northwest-ridge', x: -1750, z: -1100, r: 280, h: 38 },
  { id: 'hill-lakeside-bluff', x: -1250, z: -1250, r: 200, h: 22 },
  { id: 'hill-north-headland', x: 520, z: -1180, r: 230, h: 20 },
  { id: 'hill-west-reach-rise', x: -1750, z: 60, r: 300, h: 12 },
  { id: 'hill-shore-dune', x: -650, z: -1330, r: 150, h: 8 },
];

export type LandUse =
  | 'transit' | 'rail-depot' | 'commercial' | 'residential-high' | 'residential-mid' | 'residential-low'
  | 'industrial' | 'logistics' | 'institutional' | 'park' | 'energy' | 'tourism' | 'open' | 'airport-support';

export type StreetPattern = 'grid' | 'organic' | 'cul-de-sac' | 'campus' | 'superblock' | 'service-spine' | 'none';

export interface DistrictSpec {
  id: string;
  name: string;
  zone: 'Z1' | 'Z2' | 'Z3';
  landUse: LandUse;
  density: number;
  pattern: StreetPattern;
  box: Obb;
  program: string;
  access?: readonly string[];
}

export const NEW_DISTRICTS: readonly DistrictSpec[] = [
  { id: 'd-nw-transit-hub', name: 'Northwest Transit Hub', zone: 'Z1', landUse: 'transit', density: 0.7, pattern: 'superblock', box: box(-960, -727, 300, 80), program: 'Rail station, bus terminal, taxi and auto stands, park-and-ride' },
  { id: 'd-nw-rail-depot', name: 'Northwest Rail Terminal & Depot', zone: 'Z1', landUse: 'rail-depot', density: 0.35, pattern: 'service-spine', box: box(-1850, -815, 220, 110), program: 'Rail terminus, rolling-stock depot, maintenance sheds, freight sidings', access: ['line-rail-northwest'] },
  { id: 'd-nw-gateway', name: 'Northwest Gateway Commercial', zone: 'Z1', landUse: 'commercial', density: 0.6, pattern: 'grid', box: box(-800, -590, 280, 90), program: 'Shops, offices, hotels, markets facing the airport gateway', access: ['r-gateway-local'] },
  { id: 'd-nw-residential-west', name: 'Westgate Residential', zone: 'Z1', landUse: 'residential-mid', density: 0.55, pattern: 'organic', box: box(-1700, -560, 460, 100), program: 'Mid-rise apartments, gated communities, local shops, schools' },
  { id: 'd-nw-residential-north', name: 'Highfield Residential', zone: 'Z1', landUse: 'residential-low', density: 0.3, pattern: 'cul-de-sac', box: box(-760, -1190, 420, 190, -4), program: 'Detached houses, villas, gardens, small parks' },
  { id: 'd-nw-lakeside-institutional', name: 'Lakeside Institutional Quarter', zone: 'Z1', landUse: 'institutional', density: 0.4, pattern: 'campus', box: box(-940, -870, 280, 120), program: 'Regional hospital, university campus, research institute' },
  { id: 'd-nw-parks-schools', name: 'Hillside Parks & Schools', zone: 'Z1', landUse: 'park', density: 0.1, pattern: 'organic', box: box(-1250, -1180, 120, 260), program: 'Lakeside trails, schools, sports grounds, viewpoints' },
  { id: 'd-nw-industrial', name: 'Northwest Industrial & Logistics', zone: 'Z1', landUse: 'industrial', density: 0.5, pattern: 'service-spine', box: box(-1735, -1265, 330, 140, 3), program: 'Factories, warehouses, truck terminal, loading yards' },
  { id: 'd-ns-business-park', name: 'North Shore Business Park', zone: 'Z2', landUse: 'commercial', density: 0.5, pattern: 'grid', box: box(-250, -722, 360, 70), program: 'Offices, showrooms, service retail beside the rail line' },
  { id: 'd-ns-residential', name: 'Rail Row Residential', zone: 'Z2', landUse: 'residential-mid', density: 0.5, pattern: 'grid', box: box(250, -728, 280, 90), program: 'Apartment blocks, mixed-use ground floors' },
  { id: 'd-ns-port-industrial', name: 'North Shore Port Industrial', zone: 'Z2', landUse: 'industrial', density: 0.55, pattern: 'service-spine', box: box(625, -810, 170, 150), program: 'Port-side factories, freight terminal, container stacks', access: ['r-port-spine'] },
  { id: 'd-ns-tourism', name: 'Harbour Cove Tourism', zone: 'Z2', landUse: 'tourism', density: 0.4, pattern: 'organic', box: box(240, -1180, 210, 170), program: 'Resort hotels, marina, promenade shops, beach', access: ['r-harbour-cove-road'] },
  { id: 'd-ns-parks', name: 'North Shore Parklands', zone: 'Z2', landUse: 'park', density: 0.08, pattern: 'organic', box: box(-330, -1130, 380, 170), program: 'Open parkland, trails, sports fields, dunes' },
  { id: 'd-ns-energy', name: 'Northern Energy Park', zone: 'Z2', landUse: 'energy', density: 0.15, pattern: 'service-spine', box: box(560, -1130, 330, 250, 8), program: 'Solar arrays, battery storage, grid substation', access: ['r-energy-access'] },
  { id: 'd-z3-logistics', name: 'West Reach Logistics', zone: 'Z3', landUse: 'logistics', density: 0.45, pattern: 'service-spine', box: box(-1720, -250, 460, 220), program: 'Distribution centres, freight forwarding, truck yards' },
  { id: 'd-z3-airport-support', name: 'Airport Support Zone', zone: 'Z3', landUse: 'airport-support', density: 0.4, pattern: 'service-spine', box: box(-1360, 80, 190, 420), program: 'Ground-support yards, catering, fuel storage, staff parking' },
  { id: 'd-z3-farmland', name: 'West Reach Farmland', zone: 'Z3', landUse: 'open', density: 0.02, pattern: 'none', box: box(-1720, 270, 460, 280), program: 'Open fields, hedgerows, farm tracks, wind turbines' },
];

export type RoadClass = 'expressway' | 'arterial' | 'secondary' | 'service' | 'pedestrian';
export type Grade = 'ground' | 'elevated' | 'tunnel';

export interface RoadSpec {
  id: string;
  name: string;
  cls: RoadClass;
  width: number;
  lanes: number;
  grade: Grade;
  pts: readonly Pt[];
}

export const NEW_ROADS: readonly RoadSpec[] = [
  { id: 'r-nw-link', name: 'Northwest Link Road', cls: 'arterial', width: 24, lanes: 6, grade: 'ground', pts: [[-540, -540], [-540, -660]] },
  { id: 'r-nw-boulevard', name: 'Northwest Boulevard', cls: 'arterial', width: 26, lanes: 6, grade: 'ground', pts: [[-540, -660], [-900, -668], [-1180, -668], [-1500, -655], [-1900, -690]] },
  { id: 'r-north-shore-expressway', name: 'North Shore Expressway', cls: 'expressway', width: 30, lanes: 8, grade: 'ground', pts: [[540, -540], [515, -620], [490, -720], [435, -900], [300, -1005], [0, -1015], [-400, -1000], [-800, -1010], [-1100, -990], [-1190, -900], [-1200, -760], [-1190, -668]] },
  { id: 'r-airport-gateway', name: 'Airport Gateway Road', cls: 'arterial', width: 26, lanes: 6, grade: 'ground', pts: [[-1000, -668], [-1000, -520]] },
  { id: 'r-west-perimeter', name: 'West Perimeter Road', cls: 'service', width: 14, lanes: 2, grade: 'ground', pts: [[-1215, -666], [-1215, 440]] },
  { id: 'r-west-reach-link', name: 'West Reach Link', cls: 'secondary', width: 18, lanes: 4, grade: 'ground', pts: [[-1215, -440], [-1500, -430], [-1900, -450]] },
  { id: 'r-nw-spine-south', name: 'Rail Row Avenue', cls: 'secondary', width: 18, lanes: 4, grade: 'ground', pts: [[-540, -660], [-380, -668], [-120, -660], [500, -660]] },
  { id: 'r-gateway-local', name: 'Gateway Court', cls: 'secondary', width: 14, lanes: 2, grade: 'ground', pts: [[-940, -668], [-940, -560], [-660, -560], [-660, -668]] },
  { id: 'r-lakeside-drive', name: 'Lakeside Drive', cls: 'secondary', width: 16, lanes: 2, grade: 'ground', pts: [[-1190, -900], [-1160, -1000], [-1140, -1140], [-1150, -1280]] },
  { id: 'r-harbour-cove-road', name: 'Harbour Cove Road', cls: 'secondary', width: 16, lanes: 2, grade: 'ground', pts: [[300, -1005], [260, -1090], [240, -1260]] },
  { id: 'r-port-spine', name: 'Port Spine Road', cls: 'service', width: 16, lanes: 2, grade: 'ground', pts: [[477, -762], [680, -780]] },
  { id: 'r-energy-access', name: 'Energy Park Access', cls: 'service', width: 12, lanes: 2, grade: 'ground', pts: [[435, -900], [440, -1060], [560, -1130]] },
];

export type RailKind = 'rail';

export interface RailSegment {
  grade: Grade;
  pts: readonly Pt[];
}

export interface StationSpec {
  id: string;
  name: string;
  x: number;
  z: number;
  grade: Grade;
}

export interface RailLine {
  id: string;
  name: string;
  kind: RailKind;
  segments: readonly RailSegment[];
  stations: readonly StationSpec[];
}

export const RAIL_LINES: readonly RailLine[] = [
  {
    id: 'line-rail-northwest',
    name: 'Northwest Mainline',
    kind: 'rail',
    segments: [
      { grade: 'tunnel', pts: [[87, -209], [60, -209], [60, -600]] },
      { grade: 'elevated', pts: [[60, -600], [60, -790], [-300, -800], [-700, -785], [-1100, -790], [-1700, -805]] },
    ],
    stations: [
      { id: 'st-rail-north-portal', name: 'North Portal', x: 60, z: -620, grade: 'elevated' },
      { id: 'st-rail-north-shore', name: 'North Shore Station', x: -300, z: -800, grade: 'elevated' },
      { id: 'st-rail-nw-central', name: 'Northwest Central Rail', x: -900, z: -787, grade: 'elevated' },
      { id: 'st-rail-nw-terminal', name: 'Northwest Terminal & Depot', x: -1700, z: -805, grade: 'elevated' },
    ],
  },
];

export const CORRIDOR_CLEARANCE = 16;

export interface RunwaySpec {
  id: string;
  name: string;
  a: Pt;
  b: Pt;
  width: number;
  resa: number;
}

export const AIRPORT_SPEC = {
  platform: { minX: -1180, maxX: -576, minZ: -520, maxZ: 400 },
  aircraftScale: 0.5,
  runways: [
    { id: 'rwy-18l-36r', name: 'Runway 18L/36R', a: [-1060, -460], b: [-1060, 350], width: 45, resa: 40 },
    { id: 'rwy-18r-36l', name: 'Runway 18R/36L', a: [-930, -460], b: [-930, 350], width: 45, resa: 40 },
  ] as readonly RunwaySpec[],
  accessRoadId: 'r-airport-gateway',
  existingFacilityIds: [
    'fac-freecity-intl-airport', 'fac-airport-terminal-2', 'fac-atc-tower', 'fac-aviation-hangar',
    'fac-air-cargo-terminal', 'fac-airport-ground-ops',
  ],
} as const;

export const OLD_NETWORK_ANCHORS: readonly Pt[] = [[-540, -540], [540, -540]];
