import { wallLayout, type InteriorBlocker } from './layout';
export type SpaRoomKind = 'reception' | 'consultation' | 'relaxation' | 'massage' | 'facial' | 'steam' | 'sauna' | 'changing' | 'shower' | 'staff';
export interface SpaRoom {
    id: string;
    label: string;
    kind: SpaRoomKind;
    cx: number;
    cz: number;
    w: number;
    d: number;
    walkX: number;
    walkZ: number;
}
export const SPA_SHELL_HALF = 12.5;
export const SPA_PLAYER_RADIUS = 0.55;
export const SPA_PARTITION_THICKNESS = 0.2;
export const SPA_PARTITION_HEIGHT = 3.6;
export const SPA_DOOR_TOP = 2.2;
export const SPA_ROOMS: readonly SpaRoom[] = [
    { id: 'spa-reception', label: 'Reception & waiting lounge', kind: 'reception', cx: 0, cz: 8.5, w: 14, d: 6, walkX: 0, walkZ: 10.4 },
    { id: 'spa-consult', label: 'Consultation room', kind: 'consultation', cx: -9.425, cz: 8.5, w: 4.65, d: 6, walkX: -9.0, walkZ: 8.8 },
    { id: 'spa-relax', label: 'Relaxation lounge', kind: 'relaxation', cx: 9.425, cz: 8.5, w: 4.65, d: 6, walkX: 9.0, walkZ: 8.5 },
    { id: 'spa-massage-a', label: 'Massage room A', kind: 'massage', cx: -8.875, cz: -1.95, w: 5.75, d: 3.9, walkX: -8.6, walkZ: -2.6 },
    { id: 'spa-massage-b', label: 'Massage room B', kind: 'massage', cx: -8.875, cz: 1.95, w: 5.75, d: 3.9, walkX: -8.6, walkZ: 2.6 },
    { id: 'spa-facial-a', label: 'Facial room A', kind: 'facial', cx: 8.875, cz: -1.95, w: 5.75, d: 3.9, walkX: 8.6, walkZ: -2.6 },
    { id: 'spa-facial-b', label: 'Facial room B', kind: 'facial', cx: 8.875, cz: 1.95, w: 5.75, d: 3.9, walkX: 8.6, walkZ: 2.6 },
    { id: 'spa-steam', label: 'Steam room', kind: 'steam', cx: -3.625, cz: 0, w: 4.75, d: 4.5, walkX: -3.6, walkZ: 0 },
    { id: 'spa-sauna', label: 'Sauna', kind: 'sauna', cx: 3.625, cz: 0, w: 4.75, d: 4.5, walkX: 3.6, walkZ: 0 },
    { id: 'spa-changing', label: 'Changing rooms', kind: 'changing', cx: 0, cz: -8.5, w: 8, d: 6, walkX: 0, walkZ: -6.8 },
    { id: 'spa-shower', label: 'Shower & washroom', kind: 'shower', cx: -9.5, cz: -8.5, w: 5, d: 6, walkX: -9.4, walkZ: -6.0 },
    { id: 'spa-staff', label: 'Staff & storage', kind: 'staff', cx: 9.5, cz: -8.5, w: 5, d: 6, walkX: 9.5, walkZ: -7.0 },
];
export interface SpaOpening {
    from: number;
    to: number;
    kind: 'door' | 'window';
    bottom?: number;
    top?: number;
}
export interface SpaPartition {
    id: string;
    axis: 'x' | 'z';
    at: number;
    from: number;
    to: number;
    color: string;
    openings?: SpaOpening[];
}
const PLASTER = '#ebe5d8';
const TILE = '#d4ecf1';
const WOOD = '#b98457';
const WET = '#dbeef3';
export const SPA_PARTITIONS: readonly SpaPartition[] = [
    {
        id: 'reception-north',
        axis: 'x',
        at: 5.5,
        from: -11.75,
        to: 11.75,
        color: PLASTER,
        openings: [
            { from: -1.0, to: 1.0, kind: 'door' },
            { from: -10.5, to: -8.5, kind: 'window', bottom: 0.9, top: 2.4 },
            { from: 8.5, to: 10.5, kind: 'window', bottom: 0.9, top: 2.4 },
        ],
    },
    { id: 'consult-door-wall', axis: 'z', at: -7.1, from: 5.5, to: 11.5, color: PLASTER, openings: [{ from: 7.5, to: 9.5, kind: 'door' }] },
    { id: 'relax-door-wall', axis: 'z', at: 7.1, from: 5.5, to: 11.5, color: PLASTER, openings: [{ from: 7.5, to: 9.5, kind: 'door' }] },
    { id: 'massage-b-south', axis: 'x', at: 3.9, from: -11.75, to: -6.0, color: PLASTER, openings: [{ from: -9.5, to: -7.5, kind: 'door' }] },
    { id: 'massage-divider', axis: 'x', at: 0, from: -11.75, to: -6.0, color: PLASTER },
    { id: 'massage-a-north', axis: 'x', at: -3.9, from: -11.75, to: -6.0, color: PLASTER, openings: [{ from: -9.5, to: -7.5, kind: 'door' }] },
    { id: 'facial-b-south', axis: 'x', at: 3.9, from: 6.0, to: 11.75, color: PLASTER, openings: [{ from: 7.5, to: 9.5, kind: 'door' }] },
    { id: 'facial-divider', axis: 'x', at: 0, from: 6.0, to: 11.75, color: PLASTER },
    { id: 'facial-a-north', axis: 'x', at: -3.9, from: 6.0, to: 11.75, color: PLASTER, openings: [{ from: 7.5, to: 9.5, kind: 'door' }] },
    { id: 'steam-south', axis: 'x', at: 2.25, from: -6.0, to: -1.25, color: TILE },
    { id: 'steam-north', axis: 'x', at: -2.25, from: -6.0, to: -1.25, color: TILE },
    { id: 'steam-east', axis: 'z', at: -1.25, from: -2.25, to: 2.25, color: TILE, openings: [{ from: -1.0, to: 1.0, kind: 'door' }] },
    { id: 'sauna-south', axis: 'x', at: 2.25, from: 1.25, to: 6.0, color: WOOD },
    { id: 'sauna-north', axis: 'x', at: -2.25, from: 1.25, to: 6.0, color: WOOD },
    { id: 'sauna-west', axis: 'z', at: 1.25, from: -2.25, to: 2.25, color: WOOD, openings: [{ from: -1.0, to: 1.0, kind: 'door' }] },
    { id: 'massage-steam-wall', axis: 'z', at: -6.0, from: -3.9, to: 3.9, color: PLASTER },
    { id: 'facial-sauna-wall', axis: 'z', at: 6.0, from: -3.9, to: 3.9, color: PLASTER },
    {
        id: 'changing-row-north',
        axis: 'x',
        at: -5.5,
        from: -12,
        to: 12,
        color: PLASTER,
        openings: [
            { from: -1.0, to: 1.0, kind: 'door' },
            { from: -10.5, to: -8.5, kind: 'door' },
            { from: 8.5, to: 10.5, kind: 'door' },
        ],
    },
    { id: 'changing-west', axis: 'z', at: -4.0, from: -11.5, to: -5.5, color: PLASTER },
    { id: 'changing-east', axis: 'z', at: 4.0, from: -11.5, to: -5.5, color: PLASTER },
    { id: 'shower-east', axis: 'z', at: -7.0, from: -11.5, to: -5.5, color: WET },
    { id: 'staff-west', axis: 'z', at: 7.0, from: -11.5, to: -5.5, color: PLASTER },
];
export interface SpaFurnitureBlocker {
    id: string;
    x: number;
    z: number;
    w: number;
    d: number;
}
export const SPA_FURNITURE_BLOCKERS: readonly SpaFurnitureBlocker[] = [
    { id: 'reception-desk', x: 0, z: 8.0, w: 6.2, d: 1.6 },
    { id: 'reception-sofa-left', x: -4.6, z: 10.2, w: 2.6, d: 1.0 },
    { id: 'reception-sofa-right', x: 4.6, z: 10.2, w: 2.6, d: 1.0 },
    { id: 'consult-table', x: -9.2, z: 6.0, w: 1.4, d: 0.8 },
    { id: 'consult-sofa', x: -11.2, z: 8.5, w: 1.0, d: 2.4 },
    { id: 'relax-chair-a', x: 10.6, z: 7.2, w: 1.0, d: 1.9 },
    { id: 'relax-chair-b', x: 10.6, z: 10.2, w: 1.0, d: 1.9 },
    { id: 'relax-water', x: 11.2, z: 10.8, w: 0.7, d: 0.7 },
    { id: 'massage-bed-a', x: -10.9, z: -1.95, w: 1.0, d: 2.2 },
    { id: 'massage-bed-b', x: -10.9, z: 1.95, w: 1.0, d: 2.2 },
    { id: 'facial-bed-a', x: 10.9, z: -1.95, w: 1.0, d: 2.2 },
    { id: 'facial-bed-b', x: 10.9, z: 1.95, w: 1.0, d: 2.2 },
    { id: 'steam-bench-a', x: -3.6, z: -1.9, w: 2.8, d: 0.7 },
    { id: 'steam-bench-b', x: -3.6, z: 1.9, w: 2.8, d: 0.7 },
    { id: 'sauna-bench-a', x: 3.6, z: -1.9, w: 2.8, d: 0.7 },
    { id: 'sauna-bench-b', x: 3.6, z: 1.9, w: 2.8, d: 0.7 },
    { id: 'sauna-heater', x: 5.7, z: 0, w: 0.25, d: 1.2 },
    { id: 'changing-lockers', x: 0, z: -11.0, w: 6.2, d: 0.7 },
    { id: 'changing-bench', x: 0, z: -8.4, w: 5.2, d: 0.7 },
    { id: 'shower-stall-a', x: -11.0, z: -10.0, w: 1.1, d: 1.1 },
    { id: 'shower-stall-b', x: -8.4, z: -10.0, w: 1.1, d: 1.1 },
    { id: 'washroom-sink-a', x: -11.4, z: -7.0, w: 0.9, d: 0.5 },
    { id: 'washroom-sink-b', x: -7.9, z: -7.0, w: 0.9, d: 0.5 },
    { id: 'staff-shelving', x: 9.5, z: -11.0, w: 3.2, d: 0.7 },
    { id: 'towel-trolley', x: 7.6, z: -8.5, w: 0.9, d: 0.6 },
    { id: 'cleaning-cart', x: 11.2, z: -8.4, w: 0.8, d: 0.5 },
];
export function spaPartitionBlockers(): InteriorBlocker[] {
    const out: InteriorBlocker[] = [];
    for (const p of SPA_PARTITIONS) {
        const length = p.to - p.from;
        const openings = (p.openings ?? []).map((o) => ({
            from: o.from - p.from,
            to: o.to - p.from,
            bottom: o.bottom ?? 0,
            top: o.top ?? SPA_DOOR_TOP,
            kind: o.kind,
        }));
        const { solid } = wallLayout(length, SPA_PARTITION_HEIGHT, openings);
        for (const piece of solid) {
            if (piece.v0 >= 1.8)
                continue;
            const a = p.from + piece.u0;
            const b = p.from + piece.u1;
            const mid = (a + b) / 2;
            const len = b - a;
            if (p.axis === 'x') {
                out.push({ x: mid, z: p.at, hw: len / 2, hd: SPA_PARTITION_THICKNESS / 2 });
            }
            else {
                out.push({ x: p.at, z: mid, hw: SPA_PARTITION_THICKNESS / 2, hd: len / 2 });
            }
        }
    }
    return out;
}
export function spaAllBlockers(): InteriorBlocker[] {
    const furniture = SPA_FURNITURE_BLOCKERS.map((b) => ({ x: b.x, z: b.z, hw: b.w / 2, hd: b.d / 2 }));
    return [...spaPartitionBlockers(), ...furniture];
}
export function spaDoorways(): {
    id: string;
    x: number;
    z: number;
    axis: 'x' | 'z';
    width: number;
}[] {
    const out: {
        id: string;
        x: number;
        z: number;
        axis: 'x' | 'z';
        width: number;
    }[] = [];
    for (const p of SPA_PARTITIONS) {
        for (const o of p.openings ?? []) {
            if (o.kind !== 'door')
                continue;
            const mid = (o.from + o.to) / 2;
            out.push({
                id: `${p.id}@${mid.toFixed(2)}`,
                x: p.axis === 'x' ? mid : p.at,
                z: p.axis === 'x' ? p.at : mid,
                axis: p.axis,
                width: o.to - o.from,
            });
        }
    }
    return out;
}
export function spaRoomBounds(room: SpaRoom) {
    return {
        minX: room.cx - room.w / 2,
        maxX: room.cx + room.w / 2,
        minZ: room.cz - room.d / 2,
        maxZ: room.cz + room.d / 2,
    };
}
