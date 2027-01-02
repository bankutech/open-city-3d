import { regionHeight, type RegionPlan, type RegionService } from './compactRegion';
import { buildWalkability, getPlatformTransform, yawForHeading } from './regionRuntime';
import type { Pt } from '../freecity/geom';

export type NpcModelId =
  | 'civilian_a'
  | 'road_worker'
  | 'dog_walker'
  | 'arjun_smart'
  | 'priya_casual';
export type TevyModelId = 'civilian_a' | 'road_worker' | 'dog_walker';
export type NpcRole = 'commuter' | 'pedestrian' | 'worker';
export type NpcAnimState = 'idle' | 'look_around' | 'walk' | 'wave' | 'talk' | 'phone';
export type NpcCity = 'freecity' | 'harbor' | 'hillcrest';

export const NPC_MODEL_URLS: Record<NpcModelId, string> = {
  civilian_a: '/models/characters/civilian_a.glb',
  road_worker: '/models/characters/road_worker.glb',
  dog_walker: '/models/characters/dog_walker.glb',
  arjun_smart: '/models/characters/rocketbox/arjun_smart-npc-lite.glb',
  priya_casual: '/models/characters/rocketbox/priya_casual-npc-lite.glb',
};

export function isRocketboxModel(id: NpcModelId): boolean {
  return id === 'arjun_smart' || id === 'priya_casual';
}

export function matchClipActionKey(clipName: string): NpcAnimState | null {
  const lower = clipName.toLowerCase();
  if (lower.includes('walk')) return 'walk';
  if (lower.includes('wave')) return 'wave';
  if (lower.includes('talk')) return 'talk';
  if (lower.includes('phone')) return 'phone';
  if (lower.includes('look')) return 'look_around';
  if (lower.includes('idle')) return 'idle';
  return null;
}

export const NPC_ATTRIBUTION =
  'Rigged CC0 characters by tevy.dev (https://tevy.dev); realistic avatars from Microsoft Rocketbox (MIT, Copyright (c) 2020 Microsoft) via avatar-studio.';
export const NPC_MAX_VISIBLE_DIST = 220;
export const NPC_MAX_ANIMATED_NORMAL = 12;
export const NPC_MAX_ANIMATED_LOW = 6;
export const NPC_INTERACT_DIST = 4.5;
export const NPC_PERSONAL_SPACE_M = 1.65;

export interface CompactNpcAgent {
  id: string;
  name: string;
  role: NpcRole;
  modelId: NpcModelId;
  fallbackModelId: TevyModelId;
  city: NpcCity;
  level: 'surface' | 'T1' | 'T2';
  x: number;
  y: number;
  z: number;
  yaw: number;
  targetYaw: number;
  heightM: number;
  walkSpeed: number;
  currentSpeed: number;
  anim: NpcAnimState;
  stateTimer: number;
  waveTimer: number;
  waypoints: Pt[];
  waypointIndex: number;
  direction: 1 | -1;
  tintHex: string;
  lines: string[];
  lineIndex: number;
}

const NAMES = [
  'Aarav', 'Meera', 'Rohan', 'Ananya', 'Kabir', 'Priya', 'Dev', 'Nisha',
  'Vikram', 'Kavya', 'Arjun', 'Diya', 'Siddharth', 'Tara', 'Karan', 'Sana',
  'Nikhil', 'Riya', 'Aditya', 'Isha', 'Rahul', 'Maya', 'Samir', 'Neha',
  'Tanvi', 'Varun', 'Zoya', 'Gaurav', 'Asha', 'Manish', 'Pooja', 'Kunal',
];

const TINTS: Record<NpcModelId, string[]> = {
  civilian_a: ['#ffffff', '#e6edf5', '#f5ebe0', '#e3f0ea', '#efe7f5'],
  road_worker: ['#ffffff', '#f8f0dc', '#eef2f6'],
  dog_walker: ['#ffffff', '#e8f1eb', '#f5e8e1'],
  arjun_smart: ['#ffffff'],
  priya_casual: ['#ffffff'],
};

const ROLE_LINES: Record<NpcRole, string[]> = {
  commuter: [
    'T1 metro runs right under downtown — stay behind the yellow edge.',
    'T2 intercity stops at FreeCity, Hillcrest, and Harbor Central.',
    'Trains reverse at each end stop once the doors close.',
  ],
  pedestrian: [
    'The golden-hour walk up toward the ridge is worth the climb.',
    'Check the Region Map in the corner to pin landmarks.',
    'Developer Dream House has two glass lifts serving all 13 floors.',
  ],
  worker: [
    'Keeping the sidewalks and platform ramps clear today.',
    'Ridge tunnels are lit all the way through Hillcrest.',
    'Mind the curb near the harbor causeway approaches.',
  ],
};

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function classifyCity(x: number, z: number): NpcCity {
  if (z < -420) return 'hillcrest';
  if (x > 260) return 'harbor';
  return 'freecity';
}

function normalizeAngleDiff(target: number, current: number): number {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function buildCompactNpcRoster(
  plan: RegionPlan,
  services: readonly [RegionService, RegionService],
): CompactNpcAgent[] {
  const canWalk = buildWalkability(plan);
  const rand = makeRng(20261230);
  const agents: CompactNpcAgent[] = [];
  let nameIdx = 0;

  const nextName = () => NAMES[nameIdx++ % NAMES.length];

  // 1. Platform commuters (safe back side of every T1 & T2 platform)
  for (const svc of services) {
    for (let i = 0; i < svc.stops.length; i++) {
      const plat = getPlatformTransform(svc, i, 'right');
      const rx = -plat.headingZ;
      const rz = plat.headingX;
      // Stand safely 1.25 m back from center of platform away from yellow rail edge
      const alongOffset = ((i % 3) - 1) * 11;
      const sx = plat.cx + plat.headingX * alongOffset + rx * 1.25;
      const sz = plat.cz + plat.headingZ * alongOffset + rz * 1.25;
      const isInterchange = i === 0 || i === svc.stops.length - 1 || (svc.id === 'T2' && i === 1);
      const modelId: NpcModelId = isInterchange
        ? i % 2 === 0
          ? 'arjun_smart'
          : 'priya_casual'
        : i % 3 === 0
          ? 'road_worker'
          : i % 2 === 0
            ? 'civilian_a'
            : 'dog_walker';
      const fallbackModelId: TevyModelId = i % 3 === 0 ? 'road_worker' : 'civilian_a';
      const faceTrackYaw = yawForHeading(-rx, -rz);
      const tints = TINTS[modelId];
      agents.push({
        id: `npc-commuter-${svc.id}-${i}`,
        name: modelId === 'arjun_smart' ? 'Arjun' : modelId === 'priya_casual' ? 'Priya' : nextName(),
        role: i % 3 === 0 && !isInterchange ? 'worker' : 'commuter',
        modelId,
        fallbackModelId,
        city: classifyCity(sx, sz),
        level: svc.id,
        x: sx,
        y: plat.cy,
        z: sz,
        yaw: faceTrackYaw,
        targetYaw: faceTrackYaw,
        heightM: 1.68 + rand() * 0.14,
        walkSpeed: 1.2,
        currentSpeed: 0,
        anim: i % 2 === 0 ? 'idle' : 'look_around',
        stateTimer: 2 + rand() * 4,
        waveTimer: 0,
        waypoints: [
          [sx - plat.headingX * 7, sz - plat.headingZ * 7],
          [sx + plat.headingX * 7, sz + plat.headingZ * 7],
        ],
        waypointIndex: 1,
        direction: 1,
        tintHex: tints[Math.floor(rand() * tints.length)],
        lines: ROLE_LINES[i % 3 === 0 ? 'worker' : 'commuter'],
        lineIndex: 0,
      });
    }
  }

  // 2. Street pedestrians & workers across FreeCity, Harbor City, and Hillcrest
  const cityQuotas: Record<NpcCity, number> = { freecity: 9, harbor: 6, hillcrest: 6 };
  const cityCounts: Record<NpcCity, number> = { freecity: 0, harbor: 0, hillcrest: 0 };

  for (const road of plan.roads) {
    if (road.pts.length < 3) continue;
    const mid = road.pts[Math.floor(road.pts.length / 2)];
    const city = classifyCity(mid[0], mid[1]);
    if (cityCounts[city] >= cityQuotas[city]) continue;

    const sideOff = road.width / 2 + 1.85;
    const sideSign = cityCounts[city] % 2 === 0 ? 1 : -1;
    const sidewalkPts: Pt[] = [];

    for (let i = 0; i < road.pts.length; i++) {
      const prev = road.pts[Math.max(0, i - 1)];
      const next = road.pts[Math.min(road.pts.length - 1, i + 1)];
      const dx = next[0] - prev[0];
      const dz = next[1] - prev[1];
      const len = Math.hypot(dx, dz) || 1;
      const wx = road.pts[i][0] + (-dz / len) * sideOff * sideSign;
      const wz = road.pts[i][1] + (dx / len) * sideOff * sideSign;
      if (canWalk(wx, wz, 0.55)) {
        sidewalkPts.push([wx, wz]);
      }
    }

    if (sidewalkPts.length < 2) continue;

    const start = sidewalkPts[0];
    const nextPt = sidewalkPts[1];
    const tooClose = agents.some((a) => a.level === 'surface' && Math.hypot(a.x - start[0], a.z - start[1]) < 6);
    if (tooClose) continue;

    const roleRoll = rand();
    const role: NpcRole = roleRoll < 0.28 ? 'worker' : 'pedestrian';
    const featuredCitySlot = role === 'pedestrian' && cityCounts[city] < 2;
    const modelId: NpcModelId = featuredCitySlot
      ? cityCounts[city] % 2 === 0
        ? 'arjun_smart'
        : 'priya_casual'
      : role === 'worker'
        ? 'road_worker'
        : roleRoll < 0.68
          ? 'civilian_a'
          : 'dog_walker';
    const fallbackModelId: TevyModelId = role === 'worker' ? 'road_worker' : 'civilian_a';
    const yaw = yawForHeading(nextPt[0] - start[0], nextPt[1] - start[1]);
    const tints = TINTS[modelId];

    agents.push({
      id: `npc-${city}-${cityCounts[city]}`,
      name: modelId === 'arjun_smart' ? 'Arjun' : modelId === 'priya_casual' ? 'Priya' : nextName(),
      role,
      modelId,
      fallbackModelId,
      city,
      level: 'surface',
      x: start[0],
      y: regionHeight(start[0], start[1]),
      z: start[1],
      yaw,
      targetYaw: yaw,
      heightM: 1.66 + rand() * 0.16,
      walkSpeed: 1.18 + rand() * 0.42,
      currentSpeed: 0,
      anim: 'walk',
      stateTimer: 4 + rand() * 5,
      waveTimer: 0,
      waypoints: sidewalkPts,
      waypointIndex: 1,
      direction: 1,
      tintHex: tints[Math.floor(rand() * tints.length)],
      lines: ROLE_LINES[role],
      lineIndex: Math.floor(rand() * ROLE_LINES[role].length),
    });
    cityCounts[city] += 1;
  }

  // 3. Extra lively plaza NPCs right near personal-hq (Developer Dream House)
  const hqPlazaOffsets: [number, number, NpcModelId, TevyModelId, NpcRole, string][] = [
    [-575.5, 146.5, 'arjun_smart', 'civilian_a', 'pedestrian', 'Arjun'],
    [-571.0, 145.5, 'priya_casual', 'dog_walker', 'pedestrian', 'Priya'],
    [-567.0, 146.0, 'road_worker', 'road_worker', 'worker', 'Vikram'],
  ];
  hqPlazaOffsets.forEach(([x, z, modelId, fallbackModelId, role, nm], idx) => {
    if (!canWalk(x, z, 0.5)) return;
    const y = regionHeight(x, z);
    const tints = TINTS[modelId];
    agents.push({
      id: `npc-dreamhouse-${idx}`,
      name: nm,
      role,
      modelId,
      fallbackModelId,
      city: 'freecity',
      level: 'surface',
      x,
      y,
      z,
      yaw: idx * 1.1,
      targetYaw: idx * 1.1,
      heightM: 1.68 + rand() * 0.12,
      walkSpeed: 1.2 + rand() * 0.25,
      currentSpeed: 0,
      anim: idx === 1 ? 'look_around' : 'idle',
      stateTimer: 2.5 + rand() * 3.5,
      waveTimer: 0,
      waypoints: [
        [x - 4, z],
        [x + 4, z],
      ],
      waypointIndex: 1,
      direction: 1,
      tintHex: tints[idx % tints.length],
      lines: ROLE_LINES[role],
      lineIndex: 0,
    });
  });

  return agents;
}

export function stepCompactNpc(
  npc: CompactNpcAgent,
  dt: number,
  neighbors: readonly CompactNpcAgent[],
): void {
  if (npc.waveTimer > 0) {
    npc.waveTimer = Math.max(0, npc.waveTimer - dt);
    npc.currentSpeed = 0;
    npc.anim = 'wave';
    const turn = normalizeAngleDiff(npc.targetYaw, npc.yaw);
    npc.yaw += turn * Math.min(1, dt * 6);
    return;
  }

  npc.stateTimer -= dt;
  if (npc.anim === 'idle' || npc.anim === 'look_around') {
    npc.currentSpeed = 0;
    if (npc.stateTimer <= 0) {
      npc.anim = 'walk';
      npc.stateTimer = 5 + (npc.id.length % 4);
    }
    return;
  }

  if (npc.waypoints.length < 2) {
    npc.anim = 'idle';
    npc.currentSpeed = 0;
    return;
  }

  const target = npc.waypoints[npc.waypointIndex];
  const dx = target[0] - npc.x;
  const dz = target[1] - npc.z;
  const dist = Math.hypot(dx, dz);

  if (dist < 0.8) {
    let nextIdx = npc.waypointIndex + npc.direction;
    if (nextIdx >= npc.waypoints.length || nextIdx < 0) {
      npc.direction = npc.direction === 1 ? -1 : 1;
      nextIdx = npc.waypointIndex + npc.direction;
    }
    npc.waypointIndex = Math.max(0, Math.min(npc.waypoints.length - 1, nextIdx));
    if (npc.stateTimer <= 0 || npc.role === 'commuter') {
      npc.anim = npc.waypointIndex % 2 === 0 ? 'look_around' : 'idle';
      npc.stateTimer = npc.role === 'commuter' ? 5.5 : 2.8;
      npc.currentSpeed = 0;
      return;
    }
  }

  // Personal space separation
  let sepX = 0;
  let sepZ = 0;
  for (const other of neighbors) {
    if (other === npc || other.level !== npc.level) continue;
    const ox = npc.x - other.x;
    const oz = npc.z - other.z;
    const od = Math.hypot(ox, oz);
    if (od > 0.01 && od < NPC_PERSONAL_SPACE_M) {
      const push = (NPC_PERSONAL_SPACE_M - od) / NPC_PERSONAL_SPACE_M;
      sepX += (ox / od) * push;
      sepZ += (oz / od) * push;
    }
  }

  const hx = dx / Math.max(0.01, dist);
  const hz = dz / Math.max(0.01, dist);
  const desiredX = hx + sepX * 0.7;
  const desiredZ = hz + sepZ * 0.7;
  const dLen = Math.hypot(desiredX, desiredZ) || 1;
  const nx = desiredX / dLen;
  const nz = desiredZ / dLen;

  npc.targetYaw = yawForHeading(nx, nz);
  const angleDiff = normalizeAngleDiff(npc.targetYaw, npc.yaw);
  npc.yaw += angleDiff * Math.min(1, dt * 3.8);

  const speedFactor = Math.max(0.25, Math.cos(Math.min(Math.PI / 2, Math.abs(angleDiff))));
  npc.currentSpeed = npc.walkSpeed * speedFactor;
  npc.x += nx * npc.currentSpeed * dt;
  npc.z += nz * npc.currentSpeed * dt;
  if (npc.level === 'surface') {
    npc.y = regionHeight(npc.x, npc.z);
  }
  npc.anim = 'walk';
}

export function findNearestNpc(
  agents: readonly CompactNpcAgent[],
  px: number,
  py: number,
  pz: number,
  level: 'surface' | 'T1' | 'T2',
  maxDist = NPC_INTERACT_DIST,
): CompactNpcAgent | null {
  let best: CompactNpcAgent | null = null;
  let bestD = maxDist;
  for (const a of agents) {
    if (a.level !== level) continue;
    if (Math.abs(a.y - py) > 2.4) continue;
    const d = Math.hypot(a.x - px, a.z - pz);
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  }
  return best;
}
