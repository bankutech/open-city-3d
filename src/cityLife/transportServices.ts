
export type TransportNodeKind = 'taxi' | 'bus' | 'charger';

export interface TransportNode {
    id: string;
    name: string;
    kind: TransportNodeKind;
    x: number;
    z: number;
}

export interface TaxiState {
    id: number;
    nodeId: string;
    present: boolean;
    tripTimer: number;
    yaw: number;
}

export interface BusState {
    id: number;
    nodeId: string;
    phase: 'away' | 'dwelling';
    timer: number;
    passengers: number;
}

export interface ChargerState {
    id: number;
    nodeId: string;
    occupied: boolean;
    timer: number;
}

export interface TransportWorld {
    taxis: TaxiState[];
    buses: BusState[];
    chargers: ChargerState[];
    waiting: Map<string, number>;
    rides: number;
    fares: number;
    boardings: number;
    chargeSessions: number;
}

export interface TransportEvent {
    type: 'taxi-depart' | 'taxi-return' | 'bus-board' | 'charge-start' | 'charge-done';
    nodeId: string;
    kind: TransportNodeKind;
    x: number;
    z: number;
    amount: number;
}

export const TAXI_FARE = 14;
export const TAXI_TRIP_SEC = 75;
export const TAXI_SPAWN_PER_HOUR = 5.5;
export const BUS_HEADWAY_SEC = 240;
export const BUS_DWELL_SEC = 22;
export const BUS_CAPACITY = 40;
export const BUS_SPAWN_PER_HOUR = 26;
export const CHARGE_SESSION_SEC = 240;
export const CHARGE_ARRIVAL_PER_HOUR = 1.1;
export const TAXIS_PER_RANK = 2;
export const CHARGER_BAYS_PER_HUB = 4;

export function demandFactor(hour: number): number {
    const h = ((hour % 24) + 24) % 24;
    if (h >= 7 && h < 10) return 1.6;
    if (h >= 16 && h < 20) return 1.5;
    if (h >= 22 || h < 6) return 0.35;
    return 1;
}

export function createTransportWorld(nodes: readonly TransportNode[]): TransportWorld {
    const world: TransportWorld = {
        taxis: [],
        buses: [],
        chargers: [],
        waiting: new Map(),
        rides: 0,
        fares: 0,
        boardings: 0,
        chargeSessions: 0,
    };
    let nextId = 1;
    for (const node of nodes) {
        world.waiting.set(node.id, 0);
        if (node.kind === 'taxi') {
            for (let i = 0; i < TAXIS_PER_RANK; i++) {
                world.taxis.push({
                    id: nextId++,
                    nodeId: node.id,
                    present: true,
                    tripTimer: 0,
                    yaw: i % 2 === 0 ? 0 : Math.PI,
                });
            }
        } else if (node.kind === 'bus') {
            world.buses.push({ id: nextId++, nodeId: node.id, phase: 'away', timer: 30 + (nextId % 5) * 20, passengers: 0 });
        } else {
            for (let i = 0; i < CHARGER_BAYS_PER_HUB; i++) {
                world.chargers.push({ id: nextId++, nodeId: node.id, occupied: i === 0, timer: CHARGE_SESSION_SEC * 0.5 });
            }
        }
    }
    return world;
}

export function stepTransportServices(world: TransportWorld, dt: number, hour: number, rng: () => number): TransportEvent[] {
    const events: TransportEvent[] = [];
    if (!(dt > 0)) return events;
    const demand = demandFactor(hour);
    const byId = new Map<string, TransportNode>();
    for (const taxi of world.taxis) byId.set(taxi.nodeId, byId.get(taxi.nodeId) ?? { id: taxi.nodeId, name: '', kind: 'taxi', x: 0, z: 0 });
    for (const ch of world.chargers) byId.set(ch.nodeId, byId.get(ch.nodeId) ?? { id: ch.nodeId, name: '', kind: 'charger', x: 0, z: 0 });

    for (const [nodeId, count] of world.waiting) {
        const node = byId.get(nodeId);
        const rate = node?.kind === 'taxi' ? TAXI_SPAWN_PER_HOUR : node?.kind === 'bus' ? BUS_SPAWN_PER_HOUR : 0;
        if (rate <= 0) continue;
        const expected = (rate * demand * dt) / 3600;
        let next = count + expected;
        if (rng() < next - Math.floor(next)) next = Math.floor(next) + 1;
        else next = Math.floor(next);
        world.waiting.set(nodeId, Math.min(nodeId.includes('bus') ? BUS_CAPACITY : 12, next));
    }

    for (const taxi of world.taxis) {
        if (!taxi.present) {
            taxi.tripTimer -= dt;
            if (taxi.tripTimer <= 0) {
                taxi.present = true;
                taxi.tripTimer = 0;
                events.push({ type: 'taxi-return', nodeId: taxi.nodeId, kind: 'taxi', x: 0, z: 0, amount: 0 });
            }
            continue;
        }
        const waiting = world.waiting.get(taxi.nodeId) ?? 0;
        if (waiting <= 0) continue;
        world.waiting.set(taxi.nodeId, waiting - 1);
        taxi.present = false;
        taxi.tripTimer = TAXI_TRIP_SEC;
        world.rides++;
        world.fares += TAXI_FARE;
        events.push({ type: 'taxi-depart', nodeId: taxi.nodeId, kind: 'taxi', x: 0, z: 0, amount: TAXI_FARE });
    }

    for (const bus of world.buses) {
        bus.timer -= dt;
        if (bus.timer > 0) continue;
        if (bus.phase === 'away') {
            bus.phase = 'dwelling';
            bus.timer = BUS_DWELL_SEC;
            const waiting = world.waiting.get(bus.nodeId) ?? 0;
            const room = Math.max(0, BUS_CAPACITY - bus.passengers);
            const boarded = Math.min(room, waiting);
            if (boarded > 0) {
                bus.passengers += boarded;
                world.waiting.set(bus.nodeId, waiting - boarded);
                world.boardings += boarded;
                events.push({ type: 'bus-board', nodeId: bus.nodeId, kind: 'bus', x: 0, z: 0, amount: boarded });
            }
        } else {
            bus.phase = 'away';
            bus.timer = BUS_HEADWAY_SEC;
            bus.passengers = Math.max(0, bus.passengers - Math.round(bus.passengers * 0.6));
        }
    }

    for (const charger of world.chargers) {
        if (charger.occupied) {
            charger.timer -= dt;
            if (charger.timer <= 0) {
                charger.occupied = false;
                charger.timer = 0;
                world.chargeSessions++;
                events.push({ type: 'charge-done', nodeId: charger.nodeId, kind: 'charger', x: 0, z: 0, amount: 0 });
            }
            continue;
        }
        const chance = (CHARGE_ARRIVAL_PER_HOUR * demand * dt) / 3600;
        if (rng() < chance) {
            charger.occupied = true;
            charger.timer = CHARGE_SESSION_SEC;
            events.push({ type: 'charge-start', nodeId: charger.nodeId, kind: 'charger', x: 0, z: 0, amount: 0 });
        }
    }

    return events;
}

export function presentTaxis(world: TransportWorld, nodeId: string): TaxiState[] {
    return world.taxis.filter((t) => t.present && t.nodeId === nodeId);
}

export function dwellingBuses(world: TransportWorld, nodeId: string): BusState[] {
    return world.buses.filter((b) => b.phase === 'dwelling' && b.nodeId === nodeId);
}

export function occupiedBays(world: TransportWorld, nodeId: string): ChargerState[] {
    return world.chargers.filter((c) => c.occupied && c.nodeId === nodeId);
}
