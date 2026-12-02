import type { CityPlace } from '../config/cityPlaces';
import { getVenueRuntimeStatus } from '../config/citySchedule';
import { SHOPPERS, type Shopper } from '../economy/npcShoppers';
import { getShopProducts, shopForSubType } from '../economy/shopStock';
import type { Basket } from '../economy/groceryCart';

export type Vec2Tuple = [number, number];

export interface QueueLaneSlot {
    laneIndex: number;
    slotIndex: number;
    x: number;
    z: number;
    yaw: number;
}

export class DynamicQueueManager {
    readonly lanes: string[][];
    readonly counterPositions: Vec2Tuple[];
    readonly spacingMeters: number;
    readonly maxPerLane: number;
    readonly queueDirZ: number;

    constructor(
        counterPositions: Vec2Tuple[],
        spacingMeters = 1.45,
        maxPerLane = 6,
        queueDirZ = 1,
    ) {
        this.counterPositions = counterPositions.map(([x, z]) => [x, z]);
        this.lanes = counterPositions.map(() => []);
        this.spacingMeters = spacingMeters;
        this.maxPerLane = maxPerLane;
        this.queueDirZ = queueDirZ;
    }

    findMember(memberId: string): { laneIndex: number; slotIndex: number } | null {
        for (let l = 0; l < this.lanes.length; l++) {
            const idx = this.lanes[l].indexOf(memberId);
            if (idx >= 0) return { laneIndex: l, slotIndex: idx };
        }
        return null;
    }

    joinShortestLane(memberId: string, preferredLane?: number): QueueLaneSlot | null {
        const existing = this.findMember(memberId);
        if (existing) {
            return this.slotFor(existing.laneIndex, existing.slotIndex);
        }
        let bestLane = -1;
        let bestLen = Infinity;
        for (let l = 0; l < this.lanes.length; l++) {
            const len = this.lanes[l].length;
            if (len < this.maxPerLane && (len < bestLen || (preferredLane === l && len === bestLen))) {
                bestLen = len;
                bestLane = l;
            }
        }
        if (bestLane < 0) return null;
        this.lanes[bestLane].push(memberId);
        return this.slotFor(bestLane, this.lanes[bestLane].length - 1);
    }

    rebalanceMember(memberId: string): QueueLaneSlot | null {
        const pos = this.findMember(memberId);
        if (!pos) return null;
        if (pos.slotIndex <= 1) return this.slotFor(pos.laneIndex, pos.slotIndex);
        let shorterLane = -1;
        let minLen = this.lanes[pos.laneIndex].length;
        for (let l = 0; l < this.lanes.length; l++) {
            if (l === pos.laneIndex) continue;
            const len = this.lanes[l].length;
            if (len < this.maxPerLane && len + 1 < pos.slotIndex && len < minLen) {
                minLen = len;
                shorterLane = l;
            }
        }
        if (shorterLane < 0) return this.slotFor(pos.laneIndex, pos.slotIndex);
        this.lanes[pos.laneIndex].splice(pos.slotIndex, 1);
        this.lanes[shorterLane].push(memberId);
        return this.slotFor(shorterLane, this.lanes[shorterLane].length - 1);
    }

    advanceLane(laneIndex: number): string | undefined {
        const lane = this.lanes[laneIndex];
        if (!lane || lane.length === 0) return undefined;
        return lane.shift();
    }

    removeMember(memberId: string): boolean {
        const found = this.findMember(memberId);
        if (!found) return false;
        this.lanes[found.laneIndex].splice(found.slotIndex, 1);
        return true;
    }

    frontMember(laneIndex: number): string | undefined {
        return this.lanes[laneIndex]?.[0];
    }

    slotFor(laneIndex: number, slotIndex: number): QueueLaneSlot {
        const [cx, cz] = this.counterPositions[laneIndex] ?? [0, -7.2];
        const z = cz + this.queueDirZ * (1.25 + slotIndex * this.spacingMeters);
        const yaw = this.queueDirZ > 0 ? Math.PI : 0;
        return { laneIndex, slotIndex, x: cx, z, yaw };
    }
}

export type GroceryNpcStage =
    | 'approaching-door'
    | 'entering'
    | 'taking-carrier'
    | 'browsing-aisle'
    | 'picking-item'
    | 'moving-to-queue'
    | 'waiting-in-queue'
    | 'placing-items'
    | 'cashier-scanning'
    | 'paying'
    | 'packing-bags'
    | 'picking-bags'
    | 'exiting'
    | 'walking-to-car'
    | 'loading-vehicle'
    | 'completed';

export type CarryItemKind = 'none' | 'basket' | 'trolley' | 'bags' | 'coffee' | 'tray' | 'guidebook';

export interface GroceryNpcAgent {
    id: string;
    shopper: Shopper;
    stage: GroceryNpcStage;
    carrier: 'none' | 'basket' | 'trolley';
    carryItem: CarryItemKind;
    bagCount: number;
    x: number;
    y: number;
    z: number;
    yaw: number;
    speed: number;
    walkPhase: number;
    armReach: number;
    aisleWaypoints: Vec2Tuple[];
    waypointIndex: number;
    basket: Basket;
    pickedCount: number;
    targetItemCount: number;
    scannedCount: number;
    queueLane: number;
    stageTimer: number;
    shirtColor: string;
    pantsColor: string;
    skinColor: string;
    hairColor: string;
    carPos: Vec2Tuple | null;
    totalPaidCents: number;
    badge: string;
}

const GROCERY_AISLE_SPOTS: readonly Vec2Tuple[] = [
    [-7.1, 1.5],
    [-7.1, -2.5],
    [-3.5, -2.5],
    [-3.5, 1.5],
    [3.5, 1.5],
    [3.5, -2.5],
    [7.1, -2.5],
    [7.1, 1.5],
    [-11.2, -3.5],
    [11.2, -3.5],
];

const SHIRT_COLORS = ['#0284c7', '#16a34a', '#dc2626', '#7c3aed', '#ea580c', '#0f766e', '#db2777', '#2563eb'];
const PANTS_COLORS = ['#1e293b', '#334155', '#475569', '#292524'];
const SKIN_COLORS = ['#d6a587', '#c68b6e', '#e8c4a8', '#8d5a3c', '#f0d5b8'];
const HAIR_COLORS = ['#1c1917', '#3b2416', '#92400e', '#ca8a04', '#475569'];

export interface GroceryCheckoutCallbackResult {
    ok: boolean;
    totalCents: number;
}

export interface GrocerySimulationState {
    queue: DynamicQueueManager;
    customers: GroceryNpcAgent[];
    cashierScanActive: [boolean, boolean];
    cashierScanPulse: [number, number];
    playerStage: 'browsing' | 'queued' | 'scanning' | 'ready-to-pay' | 'paid';
    playerScannedCount: number;
    playerTargetScanCount: number;
    playerScanTimer: number;
    completedCheckouts: number;
    spawnTimer: number;
    nextSeq: number;
}

function moveTowards(agent: { x: number; z: number; yaw: number; walkPhase: number }, tx: number, tz: number, speed: number, dt: number): boolean {
    const dx = tx - agent.x;
    const dz = tz - agent.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= 0.14) {
        agent.x = tx;
        agent.z = tz;
        return true;
    }
    const step = Math.min(dist, speed * dt);
    agent.x += (dx / dist) * step;
    agent.z += (dz / dist) * step;
    agent.yaw = Math.atan2(dx, dz);
    agent.walkPhase += dt * speed * 3.6;
    return dist - step <= 0.14;
}

export function createGrocerySimulation(rng: () => number = Math.random): GrocerySimulationState {
    const queue = new DynamicQueueManager(
        [
            [-4.2, -8.5],
            [4.2, -8.5],
        ],
        1.42,
        6,
        1,
    );
    const state: GrocerySimulationState = {
        queue,
        customers: [],
        cashierScanActive: [false, false],
        cashierScanPulse: [0, 0],
        playerStage: 'browsing',
        playerScannedCount: 0,
        playerTargetScanCount: 0,
        playerScanTimer: 0,
        completedCheckouts: 0,
        spawnTimer: 1.5,
        nextSeq: 0,
    };

    for (let i = 0; i < 4; i++) {
        spawnGroceryCustomer(state, rng, i);
    }
    return state;
}

export function spawnGroceryCustomer(state: GrocerySimulationState, rng: () => number = Math.random, presetIndex?: number): GroceryNpcAgent {
    const seq = state.nextSeq++;
    const shopper = SHOPPERS[seq % SHOPPERS.length];
    const startStage: GroceryNpcStage =
        presetIndex === 0
            ? 'browsing-aisle'
            : presetIndex === 1
                ? 'moving-to-queue'
                : presetIndex === 2
                    ? 'waiting-in-queue'
                    : 'approaching-door';
    const waypointCount = 3 + (seq % 3);
    const waypoints: Vec2Tuple[] = [];
    for (let w = 0; w < waypointCount; w++) {
        const idx = Math.floor(rng() * GROCERY_AISLE_SPOTS.length) % GROCERY_AISLE_SPOTS.length;
        waypoints.push([...GROCERY_AISLE_SPOTS[idx]]);
    }
    const useTrolley = waypointCount >= 4 || shopper.style === 'premium' || shopper.style === 'casual';
    const products = getShopProducts('grocery');
    const basket: Basket = {};
    const targetItems = Math.min(5, Math.max(2, waypointCount));
    for (let p = 0; p < targetItems && products.length > 0; p++) {
        const prod = products[(seq * 3 + p * 5) % products.length];
        basket[prod.id] = 1;
    }

    const startX = startStage === 'approaching-door' ? (seq % 2 === 0 ? -2.2 : 2.2) : waypoints[0][0];
    const startZ = startStage === 'approaching-door' ? 12.6 : startStage === 'waiting-in-queue' ? -5.0 : waypoints[0][1];
    const hasVehicle = seq % 2 === 0;
    const carPos: Vec2Tuple | null = hasVehicle ? [seq % 4 === 0 ? -9.8 : 9.8, 12.5] : null;
    const id = `groc-npc-${seq}`;

    const agent: GroceryNpcAgent = {
        id,
        shopper,
        stage: startStage,
        carrier: startStage === 'approaching-door' ? 'none' : useTrolley ? 'trolley' : 'basket',
        carryItem: startStage === 'approaching-door' ? 'none' : useTrolley ? 'trolley' : 'basket',
        bagCount: 0,
        x: startX,
        y: 0,
        z: startZ,
        yaw: Math.PI,
        speed: 1.55 + (seq % 4) * 0.14,
        walkPhase: seq * 1.1,
        armReach: 0,
        aisleWaypoints: waypoints,
        waypointIndex: startStage === 'moving-to-queue' || startStage === 'waiting-in-queue' ? waypoints.length : 0,
        basket,
        pickedCount: startStage === 'moving-to-queue' || startStage === 'waiting-in-queue' ? targetItems : 0,
        targetItemCount: targetItems,
        scannedCount: 0,
        queueLane: -1,
        stageTimer: 0.4,
        shirtColor: SHIRT_COLORS[seq % SHIRT_COLORS.length],
        pantsColor: PANTS_COLORS[seq % PANTS_COLORS.length],
        skinColor: SKIN_COLORS[seq % SKIN_COLORS.length],
        hairColor: HAIR_COLORS[seq % HAIR_COLORS.length],
        carPos,
        totalPaidCents: 0,
        badge: startStage === 'waiting-in-queue' ? 'In Checkout Line' : 'Shopping',
    };

    if (startStage === 'waiting-in-queue') {
        const slot = state.queue.joinShortestLane(agent.id);
        if (slot) {
            agent.queueLane = slot.laneIndex;
            agent.x = slot.x;
            agent.z = slot.z;
            agent.yaw = slot.yaw;
        } else {
            agent.stage = 'browsing-aisle';
        }
    }

    state.customers.push(agent);
    return agent;
}

export function stepGrocerySimulation(
    state: GrocerySimulationState,
    dt: number,
    onNpcPay: (shopper: Shopper, basket: Basket) => GroceryCheckoutCallbackResult,
    onPlayerCheckoutReady?: () => GroceryCheckoutCallbackResult | null,
    rng: () => number = Math.random,
): void {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0 && state.customers.length < 7) {
        spawnGroceryCustomer(state, rng);
        state.spawnTimer = 6.5;
    }

    state.cashierScanActive = [false, false];

    const playerQueue = state.queue.findMember('player');
    if (playerQueue) {
        if (playerQueue.slotIndex === 0) {
            if (state.playerStage === 'queued') {
                state.playerStage = 'scanning';
                state.playerScanTimer = 0.55;
            } else if (state.playerStage === 'scanning') {
                state.cashierScanActive[playerQueue.laneIndex] = true;
                state.cashierScanPulse[playerQueue.laneIndex] += dt * 7;
                state.playerScanTimer -= dt;
                if (state.playerScanTimer <= 0) {
                    state.playerScannedCount++;
                    if (state.playerScannedCount >= Math.max(1, state.playerTargetScanCount)) {
                        state.playerStage = 'ready-to-pay';
                    } else {
                        state.playerScanTimer = 0.52;
                    }
                }
            } else if (state.playerStage === 'ready-to-pay' && onPlayerCheckoutReady) {
                const res = onPlayerCheckoutReady();
                if (res && res.ok) {
                    state.playerStage = 'paid';
                    state.queue.advanceLane(playerQueue.laneIndex);
                    state.completedCheckouts++;
                }
            }
        } else {
            state.queue.rebalanceMember('player');
        }
    }

    for (const c of state.customers) {
        c.armReach = Math.max(0, c.armReach - dt * 2.8);
        switch (c.stage) {
            case 'approaching-door': {
                c.badge = 'Entering Market';
                if (moveTowards(c, -2.5, 10.6, c.speed, dt)) {
                    c.stage = 'entering';
                    c.stageTimer = 0.3;
                }
                break;
            }
            case 'entering': {
                if (moveTowards(c, -9.8, 8.2, c.speed, dt)) {
                    c.stage = 'taking-carrier';
                    c.stageTimer = 0.6;
                    c.badge = 'Grabbing Basket';
                }
                break;
            }
            case 'taking-carrier': {
                c.stageTimer -= dt;
                c.armReach = 0.7;
                if (c.stageTimer <= 0) {
                    c.carrier = c.targetItemCount >= 4 ? 'trolley' : 'basket';
                    c.carryItem = c.carrier;
                    c.stage = 'browsing-aisle';
                    c.badge = 'Browsing Aisles';
                }
                break;
            }
            case 'browsing-aisle': {
                const target = c.aisleWaypoints[c.waypointIndex];
                if (!target) {
                    c.stage = 'moving-to-queue';
                    c.badge = 'Heading to Checkout';
                    break;
                }
                if (moveTowards(c, target[0], target[1], c.speed, dt)) {
                    c.stage = 'picking-item';
                    c.stageTimer = 1.15;
                    c.yaw = target[0] < 0 ? -Math.PI / 2 : Math.PI / 2;
                    c.badge = 'Examining Shelf';
                }
                break;
            }
            case 'picking-item': {
                c.stageTimer -= dt;
                c.armReach = Math.sin(Math.min(1, 1 - c.stageTimer / 1.15) * Math.PI);
                if (c.stageTimer <= 0) {
                    c.pickedCount++;
                    c.waypointIndex++;
                    if (c.waypointIndex >= c.aisleWaypoints.length) {
                        c.stage = 'moving-to-queue';
                        c.badge = 'To Checkout';
                    } else {
                        c.stage = 'browsing-aisle';
                        c.badge = `In ${c.carrier === 'trolley' ? 'Trolley' : 'Basket'}: ${c.pickedCount}`;
                    }
                }
                break;
            }
            case 'moving-to-queue': {
                const slot = state.queue.joinShortestLane(c.id);
                if (!slot) {
                    c.stageTimer = 0.8;
                    c.badge = 'Waiting for Open Lane';
                    break;
                }
                c.queueLane = slot.laneIndex;
                c.stage = 'waiting-in-queue';
                c.badge = `Lane ${slot.laneIndex + 1} · Pos ${slot.slotIndex + 1}`;
                break;
            }
            case 'waiting-in-queue': {
                const rebalanced = state.queue.rebalanceMember(c.id);
                if (!rebalanced) {
                    c.stage = 'moving-to-queue';
                    break;
                }
                c.queueLane = rebalanced.laneIndex;
                const arrived = moveTowards(c, rebalanced.x, rebalanced.z, c.speed, dt);
                if (arrived) c.yaw = rebalanced.yaw;
                c.badge = rebalanced.slotIndex === 0 ? 'Unloading Items' : `Queue #${rebalanced.slotIndex + 1}`;
                if (arrived && rebalanced.slotIndex === 0) {
                    c.stage = 'placing-items';
                    c.stageTimer = 0.75;
                    c.scannedCount = 0;
                }
                break;
            }
            case 'placing-items': {
                c.stageTimer -= dt;
                c.armReach = 0.65;
                c.badge = 'Placing on Belt';
                if (c.stageTimer <= 0) {
                    c.stage = 'cashier-scanning';
                    c.stageTimer = 0.55;
                }
                break;
            }
            case 'cashier-scanning': {
                if (c.queueLane >= 0) {
                    state.cashierScanActive[c.queueLane] = true;
                    state.cashierScanPulse[c.queueLane] += dt * 7;
                }
                c.stageTimer -= dt;
                c.badge = `Scanning (${c.scannedCount}/${Math.max(1, c.pickedCount)})`;
                if (c.stageTimer <= 0) {
                    c.scannedCount++;
                    if (c.scannedCount >= Math.max(1, c.pickedCount)) {
                        c.stage = 'paying';
                        c.stageTimer = 0.65;
                    } else {
                        c.stageTimer = 0.45;
                    }
                }
                break;
            }
            case 'paying': {
                c.stageTimer -= dt;
                c.armReach = 0.55;
                c.badge = 'Paying Total';
                if (c.stageTimer <= 0) {
                    const paid = onNpcPay(c.shopper, c.basket);
                    c.totalPaidCents = paid.ok ? paid.totalCents : 0;
                    c.bagCount = Math.max(1, Math.ceil(Math.max(1, c.pickedCount) / 2));
                    c.stage = 'packing-bags';
                    c.stageTimer = 0.8;
                }
                break;
            }
            case 'packing-bags': {
                c.stageTimer -= dt;
                c.badge = 'Bagging Groceries';
                if (c.stageTimer <= 0) {
                    c.stage = 'picking-bags';
                    c.stageTimer = 0.45;
                }
                break;
            }
            case 'picking-bags': {
                c.stageTimer -= dt;
                c.armReach = 0.85;
                c.carrier = 'none';
                c.carryItem = 'bags';
                c.badge = 'Carrying Bags';
                if (c.stageTimer <= 0) {
                    if (c.queueLane >= 0) {
                        state.queue.advanceLane(c.queueLane);
                    } else {
                        state.queue.removeMember(c.id);
                    }
                    state.completedCheckouts++;
                    c.stage = 'exiting';
                }
                break;
            }
            case 'exiting': {
                c.badge = 'Heading Out';
                if (moveTowards(c, c.queueLane === 0 ? -1.4 : 1.4, 11.4, c.speed, dt)) {
                    if (c.carPos) {
                        c.stage = 'walking-to-car';
                    } else {
                        c.stage = 'completed';
                    }
                }
                break;
            }
            case 'walking-to-car': {
                const car = c.carPos ?? [0, 12.6];
                c.badge = 'To Vehicle';
                if (moveTowards(c, car[0], car[1], c.speed, dt)) {
                    c.stage = 'loading-vehicle';
                    c.stageTimer = 0.9;
                }
                break;
            }
            case 'loading-vehicle': {
                c.stageTimer -= dt;
                c.armReach = 0.7;
                c.badge = 'Loading Trunk';
                if (c.stageTimer <= 0) {
                    c.carryItem = 'none';
                    c.stage = 'completed';
                }
                break;
            }
            case 'completed':
                break;
        }
    }

    state.customers = state.customers.filter((c) => c.stage !== 'completed');
}

export interface MuseumExhibitSpec {
    id: string;
    stopIndex: number;
    title: string;
    subtitle: string;
    detail: string;
    position: Vec2Tuple;
    plaquePosition: Vec2Tuple;
    curatorLine: string;
}

export type MuseumThemeId = 'natural' | 'royal' | 'maritime' | 'railway' | 'aviation' | 'art';

export function resolveMuseumTheme(place: Pick<CityPlace, 'id' | 'name' | 'subType'>): MuseumThemeId {
    const k = `${place.id} ${place.name}`.toLowerCase();
    if (k.includes('royal') || k.includes('palace')) return 'royal';
    if (k.includes('maritime')) return 'maritime';
    if (k.includes('railway')) return 'railway';
    if (k.includes('aviation')) return 'aviation';
    if (place.subType === 'art-gallery' || k.includes('art')) return 'art';
    return 'natural';
}

export function getMuseumExhibits(theme: MuseumThemeId): MuseumExhibitSpec[] {
    if (theme === 'maritime') {
        return [
            { id: 'ex-1', stopIndex: 0, title: '1892 CLIPPER HULL', subtitle: 'Timber Naval Architecture', detail: 'Hand-built oak ribs and brass fittings from FreeCity Old Harbor dockyard.', position: [-7.8, -2.5], plaquePosition: [-5.8, -2.5], curatorLine: 'Notice how the oak ribs curved to survive Atlantic gales.' },
            { id: 'ex-2', stopIndex: 1, title: 'BRASS SEXTANT & COMPASS', subtitle: 'Open Ocean Navigation', detail: '19th-century gimballed binnacle used aboard Harbor steam packets.', position: [-7.8, 2.2], plaquePosition: [-5.8, 2.2], curatorLine: 'Before GPS satellites, mariners measured horizon altitude to the arcminute.' },
            { id: 'ex-3', stopIndex: 2, title: 'DOCKYARD CRANE GEAR', subtitle: 'Heavy Port Engineering', detail: 'Cast steel planetary winch gear restored from Pier 01.', position: [7.8, -2.5], plaquePosition: [5.8, -2.5], curatorLine: 'This winch lifted 12-ton cargo crates straight onto waiting wagons.' },
            { id: 'ex-4', stopIndex: 3, title: 'LIGHTHOUSE FRESNEL OPTIC', subtitle: 'Bayview Beacon Assembly', detail: 'Catadioptric prism ring visible 24 nautical miles offshore.', position: [7.8, 2.2], plaquePosition: [5.8, 2.2], curatorLine: 'Concentric crystal lenses focused oil-lamp flame into a coastal beam.' },
        ];
    }
    if (theme === 'aviation') {
        return [
            { id: 'ex-1', stopIndex: 0, title: 'CUTAWAY TURBOFAN CORE', subtitle: 'High-Bypass Jet Propulsion', detail: 'Full cross-section showing fan blades, compressor stages, and turbine exhaust.', position: [-7.8, -2.5], plaquePosition: [-5.8, -2.5], curatorLine: 'Ninety percent of thrust comes from the front bypass fan air.' },
            { id: 'ex-2', stopIndex: 1, title: 'SILVER RADIAL PROPELLER', subtitle: '1938 Pioneer Airframe', detail: 'Variable-pitch alloy propeller from FreeCity First Airmail Route.', position: [-7.8, 2.2], plaquePosition: [-5.8, 2.2], curatorLine: 'FreeCity International Airport began as a two-hangar mail strip.' },
            { id: 'ex-3', stopIndex: 2, title: 'ANALOG FLIGHT DECK', subtitle: 'Steam-Gauge Avionics', detail: 'Restored artificial horizon, VOR dials, and throttle quadrant.', position: [7.8, -2.5], plaquePosition: [5.8, -2.5], curatorLine: 'Every dial operated on gyroscopes and pitot static air pressure.' },
            { id: 'ex-4', stopIndex: 3, title: 'BLACK-BOX FLIGHT DATA', subtitle: 'Safety & Radar Telemetry', detail: 'Armored solid-state flight recorder and ATC transponder unit.', position: [7.8, 2.2], plaquePosition: [5.8, 2.2], curatorLine: 'Engineered to preserve 25 hours of cockpit voice and sensor data.' },
        ];
    }
    if (theme === 'railway') {
        return [
            { id: 'ex-1', stopIndex: 0, title: 'STEAM DRIVE WHEEL', subtitle: 'Union Rail 4-6-2 Pacific', detail: 'Six-foot forged steel driving wheel from the 1924 express line.', position: [-7.8, -2.5], plaquePosition: [-5.8, -2.5], curatorLine: 'Steel counterweights balanced piston force at 85 miles per hour.' },
            { id: 'ex-2', stopIndex: 1, title: 'SEMAPHORE SIGNAL BOX', subtitle: 'Mechanical Interlocking', detail: 'Original lever frame preventing conflicting track switches.', position: [-7.8, 2.2], plaquePosition: [-5.8, 2.2], curatorLine: 'No two opposing routes could ever be pulled simultaneously.' },
            { id: 'ex-3', stopIndex: 2, title: 'BRASS BUILDER PLATE', subtitle: 'Union Locomotive Works', detail: 'Serial plate No. 114 from FreeCity Union Station inauguration.', position: [7.8, -2.5], plaquePosition: [5.8, -2.5], curatorLine: 'Locomotive 114 pulled the first commuter train into Central Plaza.' },
            { id: 'ex-4', stopIndex: 3, title: 'EXPRESS Bogie Traction', subtitle: '2060 Mag-Rail Era', detail: 'High-speed overhead catenary collector and commuter telemetry unit.', position: [7.8, 2.2], plaquePosition: [5.8, 2.2], curatorLine: 'Modern elevated express trains link every FreeCity sector cleanly.' },
        ];
    }
    if (theme === 'royal') {
        return [
            { id: 'ex-1', stopIndex: 0, title: 'SOVEREIGN STATE CROWN', subtitle: '1880 Meridian Regency', detail: 'Filigree gold regalia crafted for the founding city charter.', position: [-7.8, -2.5], plaquePosition: [-5.8, -2.5], curatorLine: 'Crafted from alluvial river gold mined east of Meridian Ridge.' },
            { id: 'ex-2', stopIndex: 1, title: 'CHARTER MARBLE BUST', subtitle: 'Architectural Marble Study', detail: 'Carved Carrara bust from the old Grand Rotunda portico.', position: [-7.8, 2.2], plaquePosition: [-5.8, 2.2], curatorLine: 'Restored using laser photogrammetry across 400 fragments.' },
            { id: 'ex-3', stopIndex: 2, title: 'GILDED CEREMONIAL KEY', subtitle: 'Keys to the Citadel', detail: 'Symbolic key gifted when the city charter passed in 1904.', position: [7.8, -2.5], plaquePosition: [5.8, -2.5], curatorLine: 'Every elected mayor still receives a replica on inauguration day.' },
            { id: 'ex-4', stopIndex: 3, title: 'CHRONOMETER CLOCKWORK', subtitle: 'Observatory Pendulum', detail: 'Synchronized palace escapement driving town square chimes.', position: [7.8, 2.2], plaquePosition: [5.8, 2.2], curatorLine: 'Calibrated daily by Greenwich meridian radio pips.' },
        ];
    }
    if (theme === 'art') {
        return [
            { id: 'ex-1', stopIndex: 0, title: 'ORBITAL BRASS FORM', subtitle: 'Kinetic Sculpture Series', detail: 'Balanced bronze rings exploring gravity and urban symmetry.', position: [-7.8, -2.5], plaquePosition: [-5.8, -2.5], curatorLine: 'Observe how shadows rotate smoothly along the travertine plinth.' },
            { id: 'ex-2', stopIndex: 1, title: 'AZURE MONOLITH', subtitle: 'Cast Studio Glass', detail: 'Kiln-annealed cyan prism refracting atrium ceiling spots.', position: [-7.8, 2.2], plaquePosition: [-5.8, 2.2], curatorLine: 'Slow-cooled for three weeks to hold clarity without internal stress.' },
            { id: 'ex-3', stopIndex: 2, title: 'CHROMATIC RELIEF NO. 7', subtitle: 'Modernist Wall Panel', detail: 'Layered geometric wood and anodized aluminum composition.', position: [7.8, -2.5], plaquePosition: [5.8, -2.5], curatorLine: 'Commissioned for FreeCity’s Downtown Cultural Biennial.' },
            { id: 'ex-4', stopIndex: 3, title: 'STEEL MOBIUS ARCH', subtitle: 'Contemporary Civic Form', detail: 'Continuous stainless ribbon symbolising connected districts.', position: [7.8, 2.2], plaquePosition: [5.8, 2.2], curatorLine: 'Follow the curve all the way round—it has only a single edge.' },
        ];
    }
    return [
        { id: 'ex-1', stopIndex: 0, title: 'FOSSIL AMMONITE SLAB', subtitle: 'Prehistoric Seabed Era', detail: '110-million-year-old spiral shell unearthed beneath West Bay.', position: [-7.8, -2.5], plaquePosition: [-5.8, -2.5], curatorLine: 'Before FreeCity rose above sea level, this basin lay under warm reefs.' },
        { id: 'ex-2', stopIndex: 1, title: 'METEORITE IRON CORE', subtitle: 'Nickel-Iron Specimen', detail: 'Widmanstatten crystalline lattice preserved in vacuum vitrine.', position: [-7.8, 2.2], plaquePosition: [-5.8, 2.2], curatorLine: 'Aged 4.5 billion years—older than the granite bedrock beneath town.' },
        { id: 'ex-3', stopIndex: 2, title: 'FOUNDERS BRONZE SURVEY', subtitle: '1901 Meridian Theodolite', detail: 'Optical brass surveyor that laid out the 120m square avenues.', position: [7.8, -2.5], plaquePosition: [5.8, -2.5], curatorLine: 'Every North-South and East-West block stems from this very instrument.' },
        { id: 'ex-4', stopIndex: 3, title: 'SOLAR BAY CRYSTAL', subtitle: 'Clean Energy Diorama', detail: 'High-purity silicon ingot powering Meridian Solar Farm.', position: [7.8, 2.2], plaquePosition: [5.8, 2.2], curatorLine: 'Connecting heritage surveying to FreeCity’s renewable future.' },
    ];
}

export type MuseumVisitorRole = 'curator' | 'receptionist' | 'visitor';

export interface MuseumNpcAgent {
    id: string;
    role: MuseumVisitorRole;
    x: number;
    y: number;
    z: number;
    yaw: number;
    walkPhase: number;
    stopIndex: number;
    dwellTimer: number;
    resting: boolean;
    badge: string;
    shirtColor: string;
    pantsColor: string;
    skinColor: string;
    hairColor: string;
}

export interface MuseumSimulationState {
    theme: MuseumThemeId;
    exhibits: MuseumExhibitSpec[];
    tourStopIndex: number;
    tourDwellTimer: number;
    actors: MuseumNpcAgent[];
}

export function createMuseumSimulation(place: Pick<CityPlace, 'id' | 'name' | 'subType'>): MuseumSimulationState {
    const theme = resolveMuseumTheme(place);
    const exhibits = getMuseumExhibits(theme);
    const actors: MuseumNpcAgent[] = [
        {
            id: 'mus-receptionist',
            role: 'receptionist',
            x: 0,
            y: 0,
            z: -10.0,
            yaw: 0,
            walkPhase: 0,
            stopIndex: 0,
            dwellTimer: 0,
            resting: false,
            badge: 'Tickets & Info',
            shirtColor: '#0f172a',
            pantsColor: '#0f172a',
            skinColor: '#e8c4a8',
            hairColor: '#1c1917',
        },
        {
            id: 'mus-curator',
            role: 'curator',
            x: exhibits[0].plaquePosition[0],
            y: 0,
            z: exhibits[0].plaquePosition[1],
            yaw: -Math.PI / 2,
            walkPhase: 0.4,
            stopIndex: 0,
            dwellTimer: 5.5,
            resting: false,
            badge: 'Guided Tour',
            shirtColor: '#78350f',
            pantsColor: '#1e293b',
            skinColor: '#c68b6e',
            hairColor: '#94a3b8',
        },
        {
            id: 'mus-visitor-0',
            role: 'visitor',
            x: exhibits[0].plaquePosition[0] + 1.1,
            y: 0,
            z: exhibits[0].plaquePosition[1] + 0.9,
            yaw: -Math.PI * 0.65,
            walkPhase: 1.2,
            stopIndex: 0,
            dwellTimer: 6.0,
            resting: false,
            badge: 'Reading Plaque',
            shirtColor: '#0284c7',
            pantsColor: '#334155',
            skinColor: '#d6a587',
            hairColor: '#3b2416',
        },
        {
            id: 'mus-visitor-1',
            role: 'visitor',
            x: exhibits[2].plaquePosition[0] - 0.8,
            y: 0,
            z: exhibits[2].plaquePosition[1] + 0.6,
            yaw: Math.PI * 0.5,
            walkPhase: 2.1,
            stopIndex: 2,
            dwellTimer: 4.0,
            resting: false,
            badge: 'Inspecting Exhibit',
            shirtColor: '#be123c',
            pantsColor: '#1e293b',
            skinColor: '#8d5a3c',
            hairColor: '#111827',
        },
        {
            id: 'mus-visitor-2',
            role: 'visitor',
            x: -5.4,
            y: 0,
            z: 6.4,
            yaw: 0,
            walkPhase: 0,
            stopIndex: 1,
            dwellTimer: 3.2,
            resting: true,
            badge: 'Resting on Bench',
            shirtColor: '#0f766e',
            pantsColor: '#475569',
            skinColor: '#f0d5b8',
            hairColor: '#ca8a04',
        },
    ];
    return {
        theme,
        exhibits,
        tourStopIndex: 0,
        tourDwellTimer: 5.5,
        actors,
    };
}

export function stepMuseumSimulation(state: MuseumSimulationState, dt: number): void {
    const count = state.exhibits.length;
    if (count === 0) return;

    state.tourDwellTimer -= dt;
    if (state.tourDwellTimer <= 0) {
        state.tourStopIndex = (state.tourStopIndex + 1) % count;
        state.tourDwellTimer = 6.5;
    }

    for (let i = 0; i < state.actors.length; i++) {
        const a = state.actors[i];
        if (a.role === 'receptionist') {
            a.yaw = Math.sin(state.tourDwellTimer * 0.35) * 0.15;
            continue;
        }
        if (a.role === 'curator') {
            const ex = state.exhibits[state.tourStopIndex];
            const tx = ex.plaquePosition[0] + (ex.position[0] < 0 ? 1.2 : -1.2);
            const tz = ex.plaquePosition[1];
            const arrived = moveTowards(a, tx, tz, 1.45, dt);
            if (arrived) {
                a.yaw = Math.atan2(ex.position[0] - a.x, ex.position[1] - a.z);
                a.badge = `Tour: ${ex.title.slice(0, 14)}`;
            } else {
                a.badge = 'Leading Group';
            }
            continue;
        }

        if (i === 2) {
            const ex = state.exhibits[state.tourStopIndex];
            const tx = ex.plaquePosition[0] + (ex.position[0] < 0 ? 2.2 : -2.2);
            const tz = ex.plaquePosition[1] + 1.1;
            const arrived = moveTowards(a, tx, tz, 1.35, dt);
            if (arrived) {
                a.yaw = Math.atan2(ex.position[0] - a.x, ex.position[1] - a.z);
                a.badge = 'With Tour Guide';
            } else {
                a.badge = 'Following Tour';
            }
            continue;
        }

        a.dwellTimer -= dt;
        if (a.dwellTimer <= 0) {
            if (!a.resting && i === 4) {
                a.resting = true;
                a.dwellTimer = 5.0;
            } else {
                a.resting = false;
                a.stopIndex = (a.stopIndex + 1) % count;
                a.dwellTimer = 5.5 + (i % 3);
            }
        }
        if (a.resting) {
            const arrived = moveTowards(a, -5.4, 6.4, 1.25, dt);
            if (arrived) {
                a.yaw = Math.PI;
                a.badge = 'Bench Rest';
            }
        } else {
            const ex = state.exhibits[a.stopIndex];
            const tx = ex.plaquePosition[0] + (ex.position[0] < 0 ? 0.9 : -0.9);
            const tz = ex.plaquePosition[1] - 0.6;
            const arrived = moveTowards(a, tx, tz, 1.3, dt);
            if (arrived) {
                a.yaw = Math.atan2(ex.position[0] - a.x, ex.position[1] - a.z);
                a.badge = i === 3 ? 'Reading Info Board' : 'Admiring Exhibit';
            } else {
                a.badge = 'Next Gallery';
            }
        }
    }
}

export type CarWashStage =
    | 'idle'
    | 'directing'
    | 'entering'
    | 'pre-rinse'
    | 'foam'
    | 'brushes'
    | 'rinse'
    | 'dry'
    | 'exiting'
    | 'complete';

export interface CarWashBayState {
    placeId: string;
    activeVehicleId: string | null;
    isNpcCustomer: boolean;
    npcCarColor: string;
    stage: CarWashStage;
    stageTimer: number;
    totalProgress: number;
    gantryZOffset: number;
    brushSpin: number;
    sprayIntensity: number;
    foamIntensity: number;
    blowerIntensity: number;
    startDirt: number;
    currentDirt: number;
    carZOffset: number;
    washesCompleted: number;
    npcSpawnTimer: number;
}

const WASH_STAGE_SEQUENCE: readonly { stage: CarWashStage; duration: number }[] = [
    { stage: 'directing', duration: 0.7 },
    { stage: 'entering', duration: 1.1 },
    { stage: 'pre-rinse', duration: 1.5 },
    { stage: 'foam', duration: 1.6 },
    { stage: 'brushes', duration: 2.2 },
    { stage: 'rinse', duration: 1.6 },
    { stage: 'dry', duration: 1.4 },
    { stage: 'exiting', duration: 0.9 },
];

export function createCarWashBayState(placeId = 'fac-hwy1-car-wash'): CarWashBayState {
    return {
        placeId,
        activeVehicleId: null,
        isNpcCustomer: false,
        npcCarColor: '#38bdf8',
        stage: 'idle',
        stageTimer: 0,
        totalProgress: 0,
        gantryZOffset: -3.8,
        brushSpin: 0,
        sprayIntensity: 0,
        foamIntensity: 0,
        blowerIntensity: 0,
        startDirt: 0,
        currentDirt: 0,
        carZOffset: 6.5,
        washesCompleted: 0,
        npcSpawnTimer: 4.0,
    };
}

export function startCarWashCycle(
    bay: CarWashBayState,
    vehicleId: string,
    startDirt: number,
    isNpc = false,
    npcCarColor = '#0284c7',
): boolean {
    if (bay.stage !== 'idle' && bay.stage !== 'complete') return false;
    bay.activeVehicleId = vehicleId;
    bay.isNpcCustomer = isNpc;
    bay.npcCarColor = npcCarColor;
    bay.stage = 'directing';
    bay.stageTimer = WASH_STAGE_SEQUENCE[0].duration;
    bay.totalProgress = 0;
    bay.gantryZOffset = -3.8;
    bay.startDirt = Math.max(0, Math.min(100, startDirt));
    bay.currentDirt = bay.startDirt;
    bay.carZOffset = isNpc ? 7.2 : 0;
    bay.sprayIntensity = 0;
    bay.foamIntensity = 0;
    bay.blowerIntensity = 0;
    return true;
}

export function stepCarWashBay(bay: CarWashBayState, dt: number): { finished: boolean; vehicleId: string | null; isNpc: boolean } {
    let finished = false;
    const finishedVeh = bay.activeVehicleId;
    const wasNpc = bay.isNpcCustomer;

    if (bay.stage === 'idle' || bay.stage === 'complete') {
        bay.sprayIntensity = 0;
        bay.foamIntensity = 0;
        bay.blowerIntensity = 0;
        bay.brushSpin += dt * 0.4;
        bay.gantryZOffset += (-3.8 - bay.gantryZOffset) * Math.min(1, dt * 3);
        bay.npcSpawnTimer -= dt;
        if (bay.stage === 'complete') {
            bay.stage = 'idle';
            bay.activeVehicleId = null;
        }
        return { finished: false, vehicleId: null, isNpc: false };
    }

    bay.stageTimer -= dt;
    const seqIdx = WASH_STAGE_SEQUENCE.findIndex((s) => s.stage === bay.stage);
    const totalSec = WASH_STAGE_SEQUENCE.reduce((acc, s) => acc + s.duration, 0);
    let elapsedBefore = 0;
    for (let i = 0; i < seqIdx; i++) elapsedBefore += WASH_STAGE_SEQUENCE[i].duration;
    const currDur = WASH_STAGE_SEQUENCE[seqIdx]?.duration ?? 1;
    const inStageT = Math.max(0, Math.min(1, 1 - bay.stageTimer / currDur));
    bay.totalProgress = Math.max(0, Math.min(1, (elapsedBefore + inStageT * currDur) / totalSec));

    if (bay.stage === 'directing') {
        bay.carZOffset = bay.isNpcCustomer ? 7.2 - inStageT * 2.2 : 0;
        bay.sprayIntensity = 0;
        bay.foamIntensity = 0;
        bay.blowerIntensity = 0;
    } else if (bay.stage === 'entering') {
        bay.carZOffset = bay.isNpcCustomer ? 5.0 * (1 - inStageT) : 0;
    } else if (bay.stage === 'pre-rinse') {
        bay.carZOffset = 0;
        bay.gantryZOffset = -3.8 + inStageT * 7.6;
        bay.sprayIntensity = 1;
        bay.foamIntensity = 0;
        bay.blowerIntensity = 0;
        bay.currentDirt = bay.startDirt * (1 - inStageT * 0.15);
    } else if (bay.stage === 'foam') {
        bay.gantryZOffset = 3.8 - inStageT * 7.6;
        bay.sprayIntensity = 0.65;
        bay.foamIntensity = 1;
        bay.blowerIntensity = 0;
        bay.currentDirt = bay.startDirt * (0.85 - inStageT * 0.15);
    } else if (bay.stage === 'brushes') {
        bay.gantryZOffset = -3.8 + Math.sin(inStageT * Math.PI) * 7.6;
        bay.brushSpin += dt * 15;
        bay.sprayIntensity = 0.45;
        bay.foamIntensity = 0.85;
        bay.blowerIntensity = 0;
        bay.currentDirt = bay.startDirt * (0.7 - inStageT * 0.45);
    } else if (bay.stage === 'rinse') {
        bay.gantryZOffset = 3.8 - inStageT * 7.6;
        bay.brushSpin += dt * 4;
        bay.sprayIntensity = 1;
        bay.foamIntensity = Math.max(0, 1 - inStageT * 1.25);
        bay.blowerIntensity = 0;
        bay.currentDirt = bay.startDirt * Math.max(0, 0.25 * (1 - inStageT));
    } else if (bay.stage === 'dry') {
        bay.gantryZOffset = -3.8 + inStageT * 7.6;
        bay.sprayIntensity = 0;
        bay.foamIntensity = 0;
        bay.blowerIntensity = 1;
        bay.currentDirt = 0;
    } else if (bay.stage === 'exiting') {
        bay.sprayIntensity = 0;
        bay.foamIntensity = 0;
        bay.blowerIntensity = Math.max(0, 1 - inStageT * 2);
        bay.carZOffset = bay.isNpcCustomer ? -inStageT * 9.5 : 0;
        bay.currentDirt = 0;
    }

    if (bay.stageTimer <= 0) {
        if (seqIdx + 1 < WASH_STAGE_SEQUENCE.length) {
            const next = WASH_STAGE_SEQUENCE[seqIdx + 1];
            bay.stage = next.stage;
            bay.stageTimer = next.duration;
        } else {
            bay.stage = 'complete';
            bay.totalProgress = 1;
            bay.currentDirt = 0;
            bay.sprayIntensity = 0;
            bay.foamIntensity = 0;
            bay.blowerIntensity = 0;
            bay.washesCompleted++;
            bay.npcSpawnTimer = 14.0;
            finished = true;
        }
    }

    return { finished, vehicleId: finished ? finishedVeh : null, isNpc: wasNpc };
}

export interface AmbientInteriorActor {
    id: string;
    roleLabel: string;
    x: number;
    y: number;
    z: number;
    yaw: number;
    seated: boolean;
    stationary: boolean;
    carryItem: CarryItemKind;
    patrolA: Vec2Tuple;
    patrolB: Vec2Tuple;
    shirtColor: string;
    pantsColor: string;
    skinColor: string;
    hairColor: string;
    phase: number;
}

export function buildInteriorLivingRoster(place: CityPlace, floor: number, timeOfDay: number): AmbientInteriorActor[] {
    const status = getVenueRuntimeStatus(place, timeOfDay);
    const st = place.subType;
    const isClosed = status.state !== 'open';
    const isShop = shopForSubType(st) !== null;
    const seed = Array.from(place.id).reduce((s, ch) => (s * 31 + ch.charCodeAt(0)) & 0x7fffffff, 7);
    const pick = (arr: readonly string[], offset: number) => arr[(seed + offset) % arr.length];

    if (isClosed) {
        return [
            {
                id: `${place.id}-guard`,
                roleLabel: 'After-Hours Security',
                x: 0,
                y: 0,
                z: -6.5,
                yaw: 0,
                seated: false,
                stationary: false,
                carryItem: 'none',
                patrolA: [-5.5, -5.5],
                patrolB: [5.5, 4.5],
                shirtColor: '#0f172a',
                pantsColor: '#0f172a',
                skinColor: pick(SKIN_COLORS, 1),
                hairColor: pick(HAIR_COLORS, 2),
                phase: 0,
            },
        ];
    }

    if (st === 'restaurant' || st === 'cafe' || st === 'bakery' || st === 'fast-food' || st === 'food-court' || st === 'club') {
        const isCafe = st === 'cafe' || st === 'bakery';
        return [
            {
                id: `${place.id}-staff-0`,
                roleLabel: isCafe ? 'Barista' : st === 'club' ? 'Mixologist' : 'Chef & Counter',
                x: 0,
                y: 0,
                z: -10.2,
                yaw: 0,
                seated: false,
                stationary: true,
                carryItem: isCafe ? 'coffee' : 'none',
                patrolA: [-1.4, -10.2],
                patrolB: [1.4, -10.2],
                shirtColor: isCafe ? '#065f46' : '#f8fafc',
                pantsColor: '#1e293b',
                skinColor: pick(SKIN_COLORS, 0),
                hairColor: pick(HAIR_COLORS, 1),
                phase: 0,
            },
            {
                id: `${place.id}-server`,
                roleLabel: isCafe ? 'Counter Host' : 'Table Server',
                x: -4.2,
                y: 0,
                z: -4.2,
                yaw: Math.PI / 2,
                seated: false,
                stationary: false,
                carryItem: 'tray',
                patrolA: [-5.4, -5.0],
                patrolB: [5.4, 2.0],
                shirtColor: '#1e293b',
                pantsColor: '#0f172a',
                skinColor: pick(SKIN_COLORS, 2),
                hairColor: pick(HAIR_COLORS, 0),
                phase: 0.7,
            },
            {
                id: `${place.id}-diner-1`,
                roleLabel: isCafe ? 'Sipping Espresso' : 'Dining Guest',
                x: -6.2,
                y: 0,
                z: 1.2,
                yaw: Math.PI,
                seated: true,
                stationary: true,
                carryItem: 'coffee',
                patrolA: [-6.2, 1.2],
                patrolB: [-6.2, 1.2],
                shirtColor: pick(SHIRT_COLORS, 3),
                pantsColor: pick(PANTS_COLORS, 1),
                skinColor: pick(SKIN_COLORS, 3),
                hairColor: pick(HAIR_COLORS, 3),
                phase: 1.2,
            },
            {
                id: `${place.id}-diner-2`,
                roleLabel: isCafe ? 'Cafe Regular' : 'Lunch Guest',
                x: 6.2,
                y: 0,
                z: 1.2,
                yaw: Math.PI,
                seated: true,
                stationary: true,
                carryItem: 'none',
                patrolA: [6.2, 1.2],
                patrolB: [6.2, 1.2],
                shirtColor: pick(SHIRT_COLORS, 5),
                pantsColor: pick(PANTS_COLORS, 2),
                skinColor: pick(SKIN_COLORS, 4),
                hairColor: pick(HAIR_COLORS, 4),
                phase: 2.0,
            },
        ];
    }

    if (st === 'bank' || st === 'financial-institution') {
        return [
            {
                id: `${place.id}-teller-1`,
                roleLabel: 'Bank Teller 1',
                x: -3.2,
                y: 0,
                z: -9.8,
                yaw: 0,
                seated: false,
                stationary: true,
                carryItem: 'none',
                patrolA: [-3.2, -9.8],
                patrolB: [-3.2, -9.8],
                shirtColor: '#1e3a8a',
                pantsColor: '#0f172a',
                skinColor: pick(SKIN_COLORS, 1),
                hairColor: pick(HAIR_COLORS, 0),
                phase: 0,
            },
            {
                id: `${place.id}-teller-2`,
                roleLabel: 'Bank Teller 2',
                x: 3.2,
                y: 0,
                z: -9.8,
                yaw: 0,
                seated: false,
                stationary: true,
                carryItem: 'none',
                patrolA: [3.2, -9.8],
                patrolB: [3.2, -9.8],
                shirtColor: '#1e3a8a',
                pantsColor: '#0f172a',
                skinColor: pick(SKIN_COLORS, 2),
                hairColor: pick(HAIR_COLORS, 3),
                phase: 1.1,
            },
            {
                id: `${place.id}-client-q1`,
                roleLabel: 'Teller Queue #1',
                x: -3.2,
                y: 0,
                z: -6.4,
                yaw: Math.PI,
                seated: false,
                stationary: true,
                carryItem: 'none',
                patrolA: [-3.2, -6.4],
                patrolB: [-3.2, -6.4],
                shirtColor: pick(SHIRT_COLORS, 4),
                pantsColor: pick(PANTS_COLORS, 0),
                skinColor: pick(SKIN_COLORS, 0),
                hairColor: pick(HAIR_COLORS, 2),
                phase: 0.4,
            },
            {
                id: `${place.id}-atm-user`,
                roleLabel: 'Using ATM',
                x: 9.8,
                y: 0,
                z: -2.0,
                yaw: Math.PI / 2,
                seated: false,
                stationary: true,
                carryItem: 'none',
                patrolA: [9.8, -2.0],
                patrolB: [9.8, -2.0],
                shirtColor: pick(SHIRT_COLORS, 6),
                pantsColor: pick(PANTS_COLORS, 3),
                skinColor: pick(SKIN_COLORS, 4),
                hairColor: pick(HAIR_COLORS, 1),
                phase: 1.8,
            },
        ];
    }

    if (st === 'government-hospital' || st === 'private-hospital' || st === 'multispeciality-hospital' || st === 'clinic' || st === 'dental-hospital' || st === 'emergency-care' || st === 'diagnostic-lab' || st === 'blood-bank' || st === 'veterinary-clinic' || st === 'animal-hospital' || st === 'pharmacy') {
        const isVet = st === 'veterinary-clinic' || st === 'animal-hospital';
        return [
            {
                id: `${place.id}-triage`,
                roleLabel: st === 'pharmacy' ? 'Lead Pharmacist' : 'Triage Nurse',
                x: 0,
                y: 0,
                z: -10.0,
                yaw: 0,
                seated: false,
                stationary: true,
                carryItem: 'none',
                patrolA: [0, -10.0],
                patrolB: [0, -10.0],
                shirtColor: '#f8fafc',
                pantsColor: '#0284c7',
                skinColor: pick(SKIN_COLORS, 1),
                hairColor: pick(HAIR_COLORS, 2),
                phase: 0,
            },
            {
                id: `${place.id}-doctor`,
                roleLabel: isVet ? 'Attending Vet' : floor > 1 ? `Ward Specialist ${floor}F` : 'Attending Doctor',
                x: -6.5,
                y: 0,
                z: -2.0,
                yaw: Math.PI / 2,
                seated: false,
                stationary: false,
                carryItem: 'none',
                patrolA: [-7.5, -3.5],
                patrolB: [7.5, -1.5],
                shirtColor: '#f8fafc',
                pantsColor: '#1e293b',
                skinColor: pick(SKIN_COLORS, 3),
                hairColor: pick(HAIR_COLORS, 0),
                phase: 0.9,
            },
            {
                id: `${place.id}-patient-1`,
                roleLabel: isVet ? 'Pet Owner' : 'Waiting Patient',
                x: 8.0,
                y: 0,
                z: 3.4,
                yaw: -Math.PI / 2,
                seated: true,
                stationary: true,
                carryItem: 'none',
                patrolA: [8.0, 3.4],
                patrolB: [8.0, 3.4],
                shirtColor: pick(SHIRT_COLORS, 2),
                pantsColor: pick(PANTS_COLORS, 2),
                skinColor: pick(SKIN_COLORS, 0),
                hairColor: pick(HAIR_COLORS, 4),
                phase: 1.5,
            },
        ];
    }

    if (st === 'gym' || st === 'sports-complex' || st === 'stadium') {
        return [
            {
                id: `${place.id}-trainer`,
                roleLabel: 'Fitness Coach',
                x: 0,
                y: 0,
                z: -5.5,
                yaw: 0,
                seated: false,
                stationary: false,
                carryItem: 'none',
                patrolA: [-4.5, -5.5],
                patrolB: [4.5, -5.5],
                shirtColor: '#f97316',
                pantsColor: '#0f172a',
                skinColor: pick(SKIN_COLORS, 2),
                hairColor: pick(HAIR_COLORS, 1),
                phase: 0.4,
            },
            {
                id: `${place.id}-member-1`,
                roleLabel: 'Cardio Session',
                x: 8.6,
                y: 0.27,
                z: -6.0,
                yaw: Math.PI / 2,
                seated: false,
                stationary: false,
                carryItem: 'none',
                patrolA: [8.6, -6.0],
                patrolB: [8.6, -5.99],
                shirtColor: '#22d3ee',
                pantsColor: '#1e293b',
                skinColor: pick(SKIN_COLORS, 4),
                hairColor: pick(HAIR_COLORS, 0),
                phase: 1.3,
            },
        ];
    }

    if (isShop) {
        return [
            {
                id: `${place.id}-clerk`,
                roleLabel: 'Sales Associate',
                x: 0,
                y: 0,
                z: -10.0,
                yaw: 0,
                seated: false,
                stationary: true,
                carryItem: 'none',
                patrolA: [0, -10.0],
                patrolB: [0, -10.0],
                shirtColor: '#0f172a',
                pantsColor: '#1e293b',
                skinColor: pick(SKIN_COLORS, 2),
                hairColor: pick(HAIR_COLORS, 0),
                phase: 0,
            },
            {
                id: `${place.id}-shopper-1`,
                roleLabel: 'Browsing Shelf',
                x: -6.8,
                y: 0,
                z: -1.5,
                yaw: Math.PI / 2,
                seated: false,
                stationary: false,
                carryItem: 'basket',
                patrolA: [-6.8, -3.5],
                patrolB: [-6.8, 3.0],
                shirtColor: pick(SHIRT_COLORS, 1),
                pantsColor: pick(PANTS_COLORS, 1),
                skinColor: pick(SKIN_COLORS, 3),
                hairColor: pick(HAIR_COLORS, 2),
                phase: 1.0,
            },
            {
                id: `${place.id}-shopper-2`,
                roleLabel: 'Carrying Purchase',
                x: 6.4,
                y: 0,
                z: 1.8,
                yaw: 0,
                seated: false,
                stationary: false,
                carryItem: 'bags',
                patrolA: [5.5, -5.0],
                patrolB: [5.5, 5.5],
                shirtColor: pick(SHIRT_COLORS, 4),
                pantsColor: pick(PANTS_COLORS, 2),
                skinColor: pick(SKIN_COLORS, 0),
                hairColor: pick(HAIR_COLORS, 3),
                phase: 2.2,
            },
        ];
    }

    const staffRole =
        st === 'hotel' || st === 'resort' || st === 'lodge' || st === 'guest-house' || st === 'hostel'
            ? 'Front Desk Concierge'
            : st === 'car-service' || st === 'garage' || st === 'car-wash' || st === 'vehicle-inspection' || st === 'driving-test-centre'
                ? 'Service Technician'
                : st === 'police-station' || st === 'police-hq'
                    ? 'Duty Sergeant'
                    : st === 'court'
                        ? 'Court Clerk'
                        : st === 'school' || st === 'international-school' || st === 'university' || st === 'engineering-college' || st === 'arts-science-college' || st === 'coaching-centre' || st === 'training-centre'
                            ? 'Faculty Lecturer'
                            : 'Reception Specialist';

    const visitorRole =
        st === 'hotel' || st === 'resort' || st === 'lodge' || st === 'guest-house'
            ? 'Checking In'
            : st === 'car-service' || st === 'garage' || st === 'car-wash'
                ? 'Waiting for Vehicle'
                : st === 'school' || st === 'international-school' || st === 'university' || st === 'engineering-college' || st === 'arts-science-college' || st === 'coaching-centre' || st === 'training-centre' || st === 'library'
                    ? 'Studying'
                    : 'Lobby Visitor';

    return [
        {
            id: `${place.id}-staff`,
            roleLabel: staffRole,
            x: 0,
            y: 0,
            z: -10.0,
            yaw: 0,
            seated: false,
            stationary: true,
            carryItem: 'none',
            patrolA: [0, -10.0],
            patrolB: [0, -10.0],
            shirtColor: '#1e293b',
            pantsColor: '#0f172a',
            skinColor: pick(SKIN_COLORS, 0),
            hairColor: pick(HAIR_COLORS, 0),
            phase: 0,
        },
        {
            id: `${place.id}-visitor-a`,
            roleLabel: visitorRole,
            x: -5.8,
            y: 0,
            z: -2.0,
            yaw: 0,
            seated: false,
            stationary: false,
            carryItem: st === 'library' ? 'guidebook' : 'none',
            patrolA: [-5.8, -4.5],
            patrolB: [5.8, 3.0],
            shirtColor: pick(SHIRT_COLORS, 2),
            pantsColor: pick(PANTS_COLORS, 1),
            skinColor: pick(SKIN_COLORS, 3),
            hairColor: pick(HAIR_COLORS, 2),
            phase: 0.8,
        },
        {
            id: `${place.id}-visitor-b`,
            roleLabel: floor > 1 ? `Floor ${floor}F Resident` : 'Seated Guest',
            x: 8.2,
            y: 0,
            z: 3.4,
            yaw: -Math.PI / 2,
            seated: true,
            stationary: true,
            carryItem: 'none',
            patrolA: [8.2, 3.4],
            patrolB: [8.2, 3.4],
            shirtColor: pick(SHIRT_COLORS, 7),
            pantsColor: pick(PANTS_COLORS, 3),
            skinColor: pick(SKIN_COLORS, 4),
            hairColor: pick(HAIR_COLORS, 4),
            phase: 1.9,
        },
    ];
}

const grocerySims = new Map<string, GrocerySimulationState>();
const museumSims = new Map<string, MuseumSimulationState>();
const washBays = new Map<string, CarWashBayState>();

export function getGrocerySim(placeId: string): GrocerySimulationState {
    let sim = grocerySims.get(placeId);
    if (!sim) {
        sim = createGrocerySimulation();
        grocerySims.set(placeId, sim);
    }
    return sim;
}

export function joinPlayerGroceryQueue(placeId: string, preferredLane?: number): QueueLaneSlot | null {
    const sim = getGrocerySim(placeId);
    const slot = sim.queue.joinShortestLane('player', preferredLane);
    if (slot) {
        sim.playerStage = 'queued';
        sim.playerScannedCount = 0;
        sim.playerScanTimer = 0.55;
    }
    return slot;
}

export function getMuseumSim(place: Pick<CityPlace, 'id' | 'name' | 'subType'>): MuseumSimulationState {
    let sim = museumSims.get(place.id);
    if (!sim) {
        sim = createMuseumSimulation(place);
        museumSims.set(place.id, sim);
    }
    return sim;
}

export function getCarWashBay(placeId: string): CarWashBayState {
    let bay = washBays.get(placeId);
    if (!bay) {
        bay = createCarWashBayState(placeId);
        washBays.set(placeId, bay);
    }
    return bay;
}
