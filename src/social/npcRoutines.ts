import type { CityPlace } from '../config/cityPlaces';

export const HOME_CATEGORY = 'Residential Areas';
export const FOOD_CATEGORY = 'Food & Dining';
export const REST_CATEGORY = 'Recreation & Parks';
export const LAWYER_WORK_CATEGORIES: readonly string[] = ['Government', 'Business & Industry'];

export const WORK_CATEGORIES: readonly string[] = [
  'Business & Industry',
  'Education',
  'Healthcare',
  'Government',
  'Shopping & Commercial',
  'Food & Dining',
  'Entertainment',
  'Accommodation',
  'Emergency Services',
  'Automotive',
  'Public Utilities',
  'Other Services',
];

export type NpcRole = 'resident' | 'lawyer' | 'homeless';
export type RoutineKind = 'home' | 'work' | 'eat' | 'rest';

export interface NpcRoutine {
  npcIndex: number;
  role: NpcRole;
  homeId: string | null;
  restId: string | null;
  workId: string | null;
  shiftStart: number;
  shiftEnd: number;
  lunchFoodId: string;
}

export interface Destination {
  kind: RoutineKind;
  placeId: string;
}

function hash(n: number): number {
  let x = (n + 0x9e3779b9) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

export function roleFor(npcIndex: number): NpcRole {
  if (npcIndex % 25 === 7) return 'homeless';
  if (npcIndex % 25 === 13) return 'lawyer';
  return 'resident';
}

export interface RoutineOptions {
  maxTripM?: number;
  capacityOf?: (place: CityPlace) => number;
}

function distanceM(a: CityPlace, b: CityPlace): number {
  return Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]);
}

function nearby(pool: readonly CityPlace[], origin: CityPlace, maxM: number | undefined): readonly CityPlace[] {
  if (maxM === undefined) return pool;
  const close = pool.filter((p) => distanceM(p, origin) <= maxM);
  if (close.length > 0) return close;
  return [...pool].sort((a, b) => distanceM(a, origin) - distanceM(b, origin)).slice(0, 8);
}

function pickWorkplace(pool: readonly CityPlace[], h: number, load: Map<string, number>, capacityOf?: (p: CityPlace) => number): CityPlace {
  if (!capacityOf) return pool[h % pool.length];
  const open = pool.filter((p) => (load.get(p.id) ?? 0) < capacityOf(p));
  if (open.length > 0) return open[h % open.length];
  return [...pool].sort((a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0))[0];
}

export function buildRoutines(places: readonly CityPlace[], npcCount: number, options: RoutineOptions = {}): NpcRoutine[] {
  const homes = places.filter((p) => p.categoryLabel === HOME_CATEGORY);
  const works = places.filter((p) => WORK_CATEGORIES.includes(p.categoryLabel));
  const lawWorks = places.filter((p) => LAWYER_WORK_CATEGORIES.includes(p.categoryLabel));
  const foods = places.filter((p) => p.categoryLabel === FOOD_CATEGORY);
  const rests = places.filter((p) => p.categoryLabel === REST_CATEGORY);
  if (homes.length === 0 || works.length === 0 || lawWorks.length === 0 || foods.length === 0 || rests.length === 0) {
    throw new Error('Routine assignment needs homes, workplaces, lawyer offices, food places and public rest places');
  }
  const out: NpcRoutine[] = [];
  const load = new Map<string, number>();
  for (let i = 0; i < npcCount; i++) {
    const h = hash(i);
    const role = roleFor(i);
    const shiftStart = 8 + (h % 3);
    if (role === 'homeless') {
      const anchor = rests[hash(i * 3 + 1) % rests.length];
      const restId = nearby(rests, anchor, options.maxTripM)[hash(i * 5 + 4) % nearby(rests, anchor, options.maxTripM).length].id;
      out.push({ npcIndex: i, role, homeId: null, restId, workId: null, shiftStart, shiftEnd: shiftStart, lunchFoodId: foods[hash(i * 3 + 3) % foods.length].id });
      continue;
    }
    const home = homes[hash(i * 3 + 1) % homes.length];
    const homeId = home.id;
    const pool = nearby(role === 'lawyer' ? lawWorks : works, home, options.maxTripM);
    const work = pickWorkplace(pool, hash(i * 3 + 2), load, options.capacityOf);
    const workId = work.id;
    const lunchPool = nearby(foods, work, options.maxTripM);
    const lunchFoodId = lunchPool[hash(i * 3 + 3) % lunchPool.length].id;
    const restPool = nearby(rests, home, options.maxTripM);
    const restId = restPool[hash(i * 5 + 4) % restPool.length].id;
    load.set(workId, (load.get(workId) ?? 0) + 1);
    out.push({ npcIndex: i, role, homeId, restId, workId, shiftStart, shiftEnd: shiftStart + 8, lunchFoodId });
  }
  return out;
}

export function destinationFor(routine: NpcRoutine, hour: number): Destination {
  const h = ((hour % 24) + 24) % 24;
  if (routine.role === 'homeless') {
    return { kind: 'rest', placeId: routine.restId! };
  }
  const lunchStart = routine.shiftStart + 4;
  if (h >= lunchStart && h < lunchStart + 1) {
    return { kind: 'eat', placeId: routine.lunchFoodId };
  }
  if (h >= routine.shiftStart && h < routine.shiftEnd) {
    return { kind: 'work', placeId: routine.workId! };
  }
  return { kind: 'home', placeId: routine.homeId! };
}
