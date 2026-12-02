import { WEST_AIRPORT_BOUNDS } from '../config/cityLayout';
export type AirportGateId = 'gate-2' | 'gate-3' | 'gate-4';
export type PassengerStage = 'arriving' | 'buying-ticket' | 'walking-to-gate' | 'waiting-at-gate' | 'boarding-plane' | 'boarded';
export interface AirportGateSpec {
    id: AirportGateId;
    gateLabel: string;
    flight: string;
    destination: string;
    gz: number;
    deskZ: number;
    curbX: number;
    ticketStandX: number;
    seatX: number;
    seatZ: number;
    portalPos: readonly [
        number,
        number,
        number
    ];
    rotundaPos: readonly [
        number,
        number,
        number
    ];
    doorPos: readonly [
        number,
        number,
        number
    ];
    cabinPos: readonly [
        number,
        number,
        number
    ];
}
export const AIRPORT_GATES: readonly AirportGateSpec[] = [
    {
        id: 'gate-3',
        gateLabel: 'GATE 3',
        flight: 'FC-402',
        destination: 'Sky Harbor',
        gz: -75,
        deskZ: -60,
        curbX: -644,
        ticketStandX: -692.2,
        seatX: -724.4,
        seatZ: -75,
        portalPos: [-746, 0.2, -75],
        rotundaPos: [-771, 2.55, -80.6],
        doorPos: [-796.5, 4.54, -78.71],
        cabinPos: [-796.5, 4.54, -75.8],
    },
    {
        id: 'gate-2',
        gateLabel: 'GATE 2',
        flight: 'FC-718',
        destination: 'Palm Bay',
        gz: -120,
        deskZ: -95,
        curbX: -644,
        ticketStandX: -692.2,
        seatX: -724.4,
        seatZ: -120,
        portalPos: [-746, 0.2, -120],
        rotundaPos: [-771, 2.55, -125.6],
        doorPos: [-796.5, 4.54, -123.71],
        cabinPos: [-796.5, 4.54, -120.8],
    },
    {
        id: 'gate-4',
        gateLabel: 'GATE 4',
        flight: 'FC-905',
        destination: 'Meridian City',
        gz: -30,
        deskZ: -25,
        curbX: -644,
        ticketStandX: -692.2,
        seatX: -724.4,
        seatZ: -30,
        portalPos: [-746, 0.2, -30],
        rotundaPos: [-771, 2.55, -35.6],
        doorPos: [-796.5, 4.54, -33.71],
        cabinPos: [-796.5, 4.54, -30.8],
    },
] as const;
export const GATE_BY_ID: Record<AirportGateId, AirportGateSpec> = {
    'gate-2': AIRPORT_GATES[1],
    'gate-3': AIRPORT_GATES[0],
    'gate-4': AIRPORT_GATES[2],
};
export interface AirportPassengerState {
    id: number;
    gateId: AirportGateId;
    stage: PassengerStage;
    stageTimer: number;
    buyDuration: number;
    boardingDelay: number;
    boardingTriggered: boolean;
    seatSlot: number;
    waypointIndex: number;
    x: number;
    y: number;
    z: number;
    yaw: number;
    speed: number;
    walkPhase: number;
    visible: boolean;
    shirtColor: string;
    pantsColor: string;
    skinColor: string;
    hairColor: string;
    bagColor: string;
}
export interface AirportDirectorState {
    elapsed: number;
    nextAnnouncementAt: number;
    announcementSeq: number;
    activeBoardingGate: AirportGateId | null;
    activeFlight: string | null;
    lastAnnouncementText: string | null;
    boardedTotal: number;
    passengers: AirportPassengerState[];
}
export const BOARDING_ANNOUNCE_INTERVAL_SEC = 18;
export const INITIAL_ANNOUNCE_DELAY_SEC = 4.2;
const SHIRT_PALETTE = ['#0284c7', '#e11d48', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#38bdf8', '#f97316'];
const PANTS_PALETTE = ['#1e293b', '#334155', '#475569', '#292524'];
const SKIN_PALETTE = ['#d6a587', '#c68b6e', '#a67153', '#e8c4a8', '#8d5a3c', '#f0d5b8'];
const HAIR_PALETTE = ['#1c1917', '#3b2416', '#92400e', '#ca8a04', '#64748b'];
const BAG_PALETTE = ['#0f172a', '#991b1b', '#0369a1', '#b45309', '#374151'];
export function seatWorldCoords(gate: AirportGateSpec, slot: number): {
    x: number;
    z: number;
    yaw: number;
} {
    const rowOffsets = [-7.2, 0, 7.2];
    const benchIdx = Math.floor(slot / 2) % rowOffsets.length;
    const sideOffset = slot % 2 === 0 ? -1.1 : 1.1;
    return {
        x: gate.seatX + 0.15,
        z: gate.seatZ + rowOffsets[benchIdx] + sideOffset,
        yaw: -Math.PI * 0.5,
    };
}
export function buildAirportAnnouncementMessage(gate: AirportGateSpec): string {
    return `Attention passengers, FreeCity Airlines Flight ${gate.flight} to ${gate.destination} is now boarding at ${gate.gateLabel}. Please proceed through the jetbridge into the aircraft.`;
}
export function isPlayerNearAirport(px: number, pz: number, activeInteriorId?: string | null): boolean {
    if (activeInteriorId === 'fac-freecity-intl-airport')
        return true;
    return (px >= WEST_AIRPORT_BOUNDS.minX - 20 &&
        px <= WEST_AIRPORT_BOUNDS.maxX + 60 &&
        pz >= WEST_AIRPORT_BOUNDS.minZ - 20 &&
        pz <= WEST_AIRPORT_BOUNDS.maxZ + 20);
}
export function createInitialAirportDirector(): AirportDirectorState {
    const passengers: AirportPassengerState[] = [];
    const totalCount = 18;
    for (let i = 0; i < totalCount; i++) {
        const gate = AIRPORT_GATES[i % AIRPORT_GATES.length];
        const seatSlot = Math.floor(i / AIRPORT_GATES.length);
        const inWave = i % AIRPORT_GATES.length;
        let stage: PassengerStage = 'waiting-at-gate';
        let x = seatWorldCoords(gate, seatSlot).x;
        let z = seatWorldCoords(gate, seatSlot).z;
        let yaw = -Math.PI * 0.5;
        if (seatSlot >= 4) {
            stage = 'arriving';
            x = gate.curbX - (i % 3) * 4;
            z = gate.deskZ + ((i % 2 === 0 ? -1 : 1) * 4);
            yaw = -Math.PI * 0.5;
        }
        else if (seatSlot === 3 || (inWave !== 0 && seatSlot === 2)) {
            stage = 'buying-ticket';
            x = gate.ticketStandX + (seatSlot % 2) * 1.4;
            z = gate.deskZ + ((seatSlot % 3) - 1) * 2.2;
            yaw = -Math.PI * 0.5;
        }
        passengers.push({
            id: i,
            gateId: gate.id,
            stage,
            stageTimer: 1.5 + (i % 4) * 0.9,
            buyDuration: 4.5 + (i % 3) * 1.2,
            boardingDelay: seatSlot * 0.65,
            boardingTriggered: false,
            seatSlot,
            waypointIndex: 0,
            x,
            y: 0.08,
            z,
            yaw,
            speed: 2.35 + (i % 3) * 0.22,
            walkPhase: i * 1.1,
            visible: true,
            shirtColor: SHIRT_PALETTE[i % SHIRT_PALETTE.length],
            pantsColor: PANTS_PALETTE[i % PANTS_PALETTE.length],
            skinColor: SKIN_PALETTE[i % SKIN_PALETTE.length],
            hairColor: HAIR_PALETTE[i % HAIR_PALETTE.length],
            bagColor: BAG_PALETTE[i % BAG_PALETTE.length],
        });
    }
    return {
        elapsed: 0,
        nextAnnouncementAt: INITIAL_ANNOUNCE_DELAY_SEC,
        announcementSeq: 0,
        activeBoardingGate: null,
        activeFlight: null,
        lastAnnouncementText: null,
        boardedTotal: 0,
        passengers,
    };
}
function moveToward3D(p: AirportPassengerState, tx: number, ty: number, tz: number, dt: number, speedMult = 1): boolean {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const dz = tz - p.z;
    const dist3 = Math.hypot(dx, dy, dz);
    const step = p.speed * speedMult * dt;
    if (dist3 <= Math.max(0.18, step)) {
        p.x = tx;
        p.y = ty;
        p.z = tz;
        return true;
    }
    const horiz = Math.hypot(dx, dz);
    if (horiz > 0.02) {
        p.yaw = Math.atan2(dx, dz);
    }
    const inv = step / dist3;
    p.x += dx * inv;
    p.y += dy * inv;
    p.z += dz * inv;
    p.walkPhase += dt * 7.8 * speedMult;
    return false;
}
export interface AirportStepEvent {
    gate: AirportGateSpec;
    message: string;
}
export function stepAirportDirector(state: AirportDirectorState, dt: number): AirportStepEvent | null {
    const clampedDt = Math.max(0, Math.min(0.1, dt));
    state.elapsed += clampedDt;
    let emittedAnnouncement: AirportStepEvent | null = null;
    if (state.elapsed >= state.nextAnnouncementAt) {
        const gate = AIRPORT_GATES[state.announcementSeq % AIRPORT_GATES.length];
        state.announcementSeq += 1;
        state.nextAnnouncementAt = state.elapsed + BOARDING_ANNOUNCE_INTERVAL_SEC;
        state.activeBoardingGate = gate.id;
        state.activeFlight = gate.flight;
        const message = buildAirportAnnouncementMessage(gate);
        state.lastAnnouncementText = message;
        let stagger = 0;
        for (const p of state.passengers) {
            if (p.gateId === gate.id && (p.stage === 'waiting-at-gate' || p.stage === 'walking-to-gate')) {
                p.boardingTriggered = true;
                if (p.stage === 'waiting-at-gate') {
                    p.stage = 'boarding-plane';
                    p.stageTimer = 0;
                    p.boardingDelay = stagger * 0.55;
                    p.waypointIndex = 0;
                    stagger += 1;
                }
            }
        }
        emittedAnnouncement = { gate, message };
    }
    for (const p of state.passengers) {
        const gate = GATE_BY_ID[p.gateId];
        p.stageTimer += clampedDt;
        switch (p.stage) {
            case 'arriving': {
                p.visible = true;
                p.y = 0.08;
                const queueOffsetZ = ((p.seatSlot % 3) - 1) * 2.4;
                const reached = moveToward3D(p, gate.ticketStandX, 0.08, gate.deskZ + queueOffsetZ, clampedDt);
                if (reached) {
                    p.stage = 'buying-ticket';
                    p.stageTimer = 0;
                    p.yaw = -Math.PI * 0.5;
                }
                break;
            }
            case 'buying-ticket': {
                p.visible = true;
                p.y = 0.08;
                p.yaw = -Math.PI * 0.5;
                if (p.stageTimer >= p.buyDuration) {
                    p.stage = 'walking-to-gate';
                    p.stageTimer = 0;
                    p.waypointIndex = 0;
                }
                break;
            }
            case 'walking-to-gate': {
                p.visible = true;
                p.y = 0.08;
                const seat = seatWorldCoords(gate, p.seatSlot);
                if (p.waypointIndex === 0) {
                    if (moveToward3D(p, -708, 0.08, seat.z, clampedDt)) {
                        p.waypointIndex = 1;
                    }
                }
                else {
                    if (moveToward3D(p, seat.x, 0.08, seat.z, clampedDt)) {
                        if (p.boardingTriggered || state.activeBoardingGate === gate.id) {
                            p.stage = 'boarding-plane';
                            p.stageTimer = 0;
                            p.boardingDelay = 0.2;
                            p.waypointIndex = 0;
                        }
                        else {
                            p.stage = 'waiting-at-gate';
                            p.stageTimer = 0;
                            p.yaw = seat.yaw;
                        }
                    }
                }
                break;
            }
            case 'waiting-at-gate': {
                p.visible = true;
                p.y = 0.08;
                p.yaw = -Math.PI * 0.5;
                break;
            }
            case 'boarding-plane': {
                p.visible = true;
                if (p.stageTimer < p.boardingDelay) {
                    break;
                }
                const targets: readonly (readonly [
                    number,
                    number,
                    number
                ])[] = [
                    gate.portalPos,
                    gate.rotundaPos,
                    gate.doorPos,
                    gate.cabinPos,
                ];
                const target = targets[Math.min(p.waypointIndex, targets.length - 1)];
                const reached = moveToward3D(p, target[0], target[1], target[2], clampedDt, 1.18);
                if (reached) {
                    if (p.waypointIndex < targets.length - 1) {
                        p.waypointIndex += 1;
                    }
                    else {
                        p.stage = 'boarded';
                        p.stageTimer = 0;
                        p.visible = false;
                        state.boardedTotal += 1;
                    }
                }
                break;
            }
            case 'boarded': {
                p.visible = false;
                if (p.stageTimer >= 5.0) {
                    p.stage = 'arriving';
                    p.stageTimer = 0;
                    p.boardingTriggered = false;
                    p.waypointIndex = 0;
                    p.y = 0.08;
                    p.x = gate.curbX + (p.id % 4) * 2.2;
                    p.z = gate.deskZ + ((p.id % 2 === 0 ? -1 : 1) * 5.2);
                    p.visible = true;
                }
                break;
            }
        }
    }
    return emittedAnnouncement;
}
