
export type DispatchKind = 'ambulance' | 'fire';

export interface DispatchStation {
    id: string;
    name: string;
    kind: DispatchKind;
    x: number;
    z: number;
}

export type UnitPhase = 'idle' | 'responding' | 'on-scene' | 'returning';

export interface DispatchUnit {
    id: number;
    kind: DispatchKind;
    stationId: string;
    phase: UnitPhase;
    x: number;
    z: number;
    yaw: number;
    homeX: number;
    homeZ: number;
    targetX: number;
    targetZ: number;
    incidentId: number;
    phaseTimer: number;
}

export interface DispatchIncident {
    id: number;
    kind: DispatchKind;
    x: number;
    z: number;
    timeToLive: number;
    assignedUnit: number;
}

export interface DispatchEvent {
    type: 'spawn' | 'arrive' | 'resolve' | 'expire';
    kind: DispatchKind;
    x: number;
    z: number;
    incidentId: number;
    unitId: number;
}

export interface DispatchWorld {
    units: DispatchUnit[];
    incidents: DispatchIncident[];
    nextIncidentId: number;
    spawnTimer: number;
    spawned: number;
    resolved: number;
    expired: number;
}

export const AMBULANCE_SPEED_MS = 17;
export const FIRE_SPEED_MS = 13;

export const AMBULANCE_ON_SCENE_SEC = 16;
export const FIRE_ON_SCENE_SEC = 30;

export const INCIDENT_TTL_SEC = 9 * 60;

const ARRIVE_RADIUS_M = 2.5;

export const MAX_OPEN_INCIDENTS = 4;

export const UNITS_PER_STATION = 2;

export function speedOf(kind: DispatchKind): number {
    return kind === 'ambulance' ? AMBULANCE_SPEED_MS : FIRE_SPEED_MS;
}

export function onSceneSecondsOf(kind: DispatchKind): number {
    return kind === 'ambulance' ? AMBULANCE_ON_SCENE_SEC : FIRE_ON_SCENE_SEC;
}

export function incidentRatePerHour(hour: number): number {
    const h = ((hour % 24) + 24) % 24;
    if (h >= 7 && h < 22) return 1.6;
    if (h >= 22 || h < 5) return 0.7;
    return 1.0;
}

export function createDispatchWorld(stations: readonly DispatchStation[], unitsPerStation = UNITS_PER_STATION): DispatchWorld {
    const units: DispatchUnit[] = [];
    let nextId = 1;
    for (const station of stations) {
        for (let i = 0; i < unitsPerStation; i++) {
            const offset = (i - (unitsPerStation - 1) / 2) * 9;
            const homeX = station.x + offset;
            const homeZ = station.z;
            units.push({
                id: nextId++,
                kind: station.kind,
                stationId: station.id,
                phase: 'idle',
                x: homeX,
                z: homeZ,
                yaw: 0,
                homeX,
                homeZ,
                targetX: homeX,
                targetZ: homeZ,
                incidentId: -1,
                phaseTimer: 0,
            });
        }
    }
    return { units, incidents: [], nextIncidentId: 1, spawnTimer: 0, spawned: 0, resolved: 0, expired: 0 };
}

function moveToward(unit: DispatchUnit, tx: number, tz: number, speed: number, dt: number): boolean {
    const dx = tx - unit.x;
    const dz = tz - unit.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= ARRIVE_RADIUS_M) {
        unit.x = tx;
        unit.z = tz;
        return true;
    }
    unit.yaw = Math.atan2(dx, dz);
    const step = speed * dt;
    if (step >= dist) {
        unit.x = tx;
        unit.z = tz;
        return true;
    }
    unit.x += (dx / dist) * step;
    unit.z += (dz / dist) * step;
    return false;
}

function nearestIdleUnit(world: DispatchWorld, incident: DispatchIncident): DispatchUnit | null {
    let best: DispatchUnit | null = null;
    let bestDist = Infinity;
    for (const unit of world.units) {
        if (unit.phase !== 'idle' || unit.kind !== incident.kind) continue;
        const d = Math.hypot(unit.x - incident.x, unit.z - incident.z);
        if (d < bestDist) {
            bestDist = d;
            best = unit;
        }
    }
    return best;
}

function sendHome(unit: DispatchUnit): void {
    unit.incidentId = -1;
    unit.phase = 'returning';
    unit.targetX = unit.homeX;
    unit.targetZ = unit.homeZ;
}

export function stepDispatch(
    world: DispatchWorld,
    dt: number,
    hour: number,
    rng: () => number,
    incidentPoint: (random: () => number) => readonly [number, number],
): DispatchEvent[] {
    const events: DispatchEvent[] = [];
    if (!(dt > 0)) return events;

    for (let i = world.incidents.length - 1; i >= 0; i--) {
        const incident = world.incidents[i];
        incident.timeToLive -= dt;
        if (incident.timeToLive > 0) continue;
        const unit = incident.assignedUnit >= 0 ? world.units.find((u) => u.id === incident.assignedUnit) : undefined;
        if (unit && unit.phase === 'on-scene') continue;
        if (unit) sendHome(unit);
        world.incidents.splice(i, 1);
        world.expired++;
        events.push({ type: 'expire', kind: incident.kind, x: incident.x, z: incident.z, incidentId: incident.id, unitId: unit ? unit.id : -1 });
    }

    const rate = incidentRatePerHour(hour);
    if (rate > 0) {
        world.spawnTimer -= dt;
        let guard = 0;
        while (world.spawnTimer <= 0 && guard++ < 8) {
            world.spawnTimer += 3600 / rate;
            if (world.incidents.length >= MAX_OPEN_INCIDENTS) continue;
            const kind: DispatchKind = rng() < 0.62 ? 'ambulance' : 'fire';
            const [x, z] = incidentPoint(rng);
            const incident: DispatchIncident = {
                id: world.nextIncidentId++,
                kind,
                x,
                z,
                timeToLive: INCIDENT_TTL_SEC,
                assignedUnit: -1,
            };
            world.incidents.push(incident);
            world.spawned++;
            events.push({ type: 'spawn', kind, x, z, incidentId: incident.id, unitId: -1 });
        }
    }

    for (const incident of world.incidents) {
        if (incident.assignedUnit >= 0) continue;
        const unit = nearestIdleUnit(world, incident);
        if (!unit) continue;
        unit.phase = 'responding';
        unit.incidentId = incident.id;
        unit.targetX = incident.x;
        unit.targetZ = incident.z;
        incident.assignedUnit = unit.id;
    }

    for (const unit of world.units) {
        if (unit.phase === 'responding') {
            if (moveToward(unit, unit.targetX, unit.targetZ, speedOf(unit.kind), dt)) {
                unit.phase = 'on-scene';
                unit.phaseTimer = onSceneSecondsOf(unit.kind);
                events.push({ type: 'arrive', kind: unit.kind, x: unit.x, z: unit.z, incidentId: unit.incidentId, unitId: unit.id });
            }
            continue;
        }
        if (unit.phase === 'on-scene') {
            unit.phaseTimer -= dt;
            if (unit.phaseTimer > 0) continue;
            const index = world.incidents.findIndex((i) => i.id === unit.incidentId);
            const x = index >= 0 ? world.incidents[index].x : unit.x;
            const z = index >= 0 ? world.incidents[index].z : unit.z;
            if (index >= 0) {
                world.incidents.splice(index, 1);
                world.resolved++;
            }
            events.push({ type: 'resolve', kind: unit.kind, x, z, incidentId: unit.incidentId, unitId: unit.id });
            sendHome(unit);
            continue;
        }
        if (unit.phase === 'returning') {
            if (moveToward(unit, unit.homeX, unit.homeZ, speedOf(unit.kind) * 0.6, dt)) {
                unit.phase = 'idle';
                unit.x = unit.homeX;
                unit.z = unit.homeZ;
            }
        }
    }

    return events;
}

export function unitsOnDuty(world: DispatchWorld): number {
    let n = 0;
    for (const unit of world.units) if (unit.phase !== 'idle') n++;
    return n;
}
