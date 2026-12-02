import type { CityPlace } from '../config/cityPlaces';
import type { NpcNeeds, SchedulePhase } from '../social/npcState';
export interface VisitConfig {
    hungerThreshold: number;
    lunchHungerThreshold: number;
    visitProbability: number;
    maxDistanceM: number;
    maxRecentDestinations: number;
    cooldownSec: number;
    occupancyPenalty: number;
}
export const DEFAULT_VISIT_CONFIG: VisitConfig = {
    hungerThreshold: 55,
    lunchHungerThreshold: 30,
    visitProbability: 0.12,
    maxDistanceM: 220,
    maxRecentDestinations: 3,
    cooldownSec: 90,
    occupancyPenalty: 14,
};
export interface VisitCandidate {
    place: CityPlace;
    distanceM: number;
    open: boolean;
    occupancy: number;
    capacity: number;
}
export function wantsToEat(needs: NpcNeeds, phase: SchedulePhase, config: VisitConfig, roll: number): boolean {
    const hungry = needs.hunger >= config.hungerThreshold || (phase === 'lunch' && needs.hunger >= config.lunchHungerThreshold);
    if (!hungry)
        return false;
    return roll < config.visitProbability;
}
export class VisitPlanner {
    private recent = new Map<number, string[]>();
    private cooldownUntil = new Map<number, number>();
    constructor(readonly config: VisitConfig = DEFAULT_VISIT_CONFIG) { }
    chooseDestination(npcIndex: number, candidates: VisitCandidate[], needs: NpcNeeds, phase: SchedulePhase, nowSec: number, roll: number): CityPlace | null {
        if ((this.cooldownUntil.get(npcIndex) ?? -Infinity) > nowSec)
            return null;
        if (!wantsToEat(needs, phase, this.config, roll))
            return null;
        const memory = this.recent.get(npcIndex) ?? [];
        let best: {
            place: CityPlace;
            score: number;
        } | null = null;
        for (const c of candidates) {
            if (!c.open)
                continue;
            if (c.distanceM > this.config.maxDistanceM)
                continue;
            if (c.occupancy >= c.capacity)
                continue;
            if (memory.includes(c.place.id))
                continue;
            const score = needs.hunger -
                (c.distanceM / this.config.maxDistanceM) * 40 -
                c.occupancy * this.config.occupancyPenalty +
                (phase === 'lunch' ? 8 : 0);
            if (!best || score > best.score || (score === best.score && c.place.id < best.place.id)) {
                best = { place: c.place, score };
            }
        }
        if (!best)
            return null;
        const next = [best.place.id, ...memory].slice(0, this.config.maxRecentDestinations);
        this.recent.set(npcIndex, next);
        this.cooldownUntil.set(npcIndex, nowSec + this.config.cooldownSec);
        return best.place;
    }
    forget(npcIndex: number): void {
        this.recent.delete(npcIndex);
        this.cooldownUntil.delete(npcIndex);
    }
}
export interface Footprint {
    cx: number;
    cz: number;
    hw: number;
    hd: number;
}
export function footprintOf(place: Pick<CityPlace, 'position' | 'size'>): Footprint {
    return { cx: place.position[0], cz: place.position[2], hw: place.size[0] / 2, hd: place.size[2] / 2 };
}
export function segmentCrossesRect(ax: number, az: number, bx: number, bz: number, minX: number, maxX: number, minZ: number, maxZ: number): boolean {
    const eps = 1e-6;
    let t0 = 0;
    let t1 = 1;
    const dx = bx - ax;
    const dz = bz - az;
    const clip = (p: number, q: number): boolean => {
        if (Math.abs(p) < eps)
            return q >= 0;
        const r = q / p;
        if (p < 0) {
            if (r > t1)
                return false;
            if (r > t0)
                t0 = r;
        }
        else {
            if (r < t0)
                return false;
            if (r < t1)
                t1 = r;
        }
        return true;
    };
    return (clip(-dx, ax - (minX + eps)) &&
        clip(dx, maxX - eps - ax) &&
        clip(-dz, az - (minZ + eps)) &&
        clip(dz, maxZ - eps - az) &&
        t0 < t1);
}
export function approachRoute(start: [
    number,
    number
], entrance: [
    number,
    number
], footprint: Footprint, clearance = 2.5): [
    number,
    number
][] {
    const blocked = (ax: number, az: number, bx: number, bz: number) => segmentCrossesRect(ax, az, bx, bz, footprint.cx - footprint.hw, footprint.cx + footprint.hw, footprint.cz - footprint.hd, footprint.cz + footprint.hd);
    if (!blocked(start[0], start[1], entrance[0], entrance[1]))
        return [start, entrance];
    const x0 = footprint.cx - footprint.hw - clearance;
    const x1 = footprint.cx + footprint.hw + clearance;
    const z0 = footprint.cz - footprint.hd - clearance;
    const z1 = footprint.cz + footprint.hd + clearance;
    const corners: [
        number,
        number
    ][] = [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
    ];
    let best: [
        number,
        number
    ][] | null = null;
    let bestLen = Infinity;
    const consider = (points: [
        number,
        number
    ][]) => {
        for (let i = 1; i < points.length; i++) {
            if (blocked(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]))
                return;
        }
        const len = routeLength(points);
        if (len < bestLen) {
            bestLen = len;
            best = points;
        }
    };
    for (let i = 0; i < 4; i++) {
        consider([start, corners[i], entrance]);
        for (let j = 0; j < 4; j++) {
            if (j === i)
                continue;
            consider([start, corners[i], corners[j], entrance]);
            for (let k = 0; k < 4; k++) {
                if (k === j || k === i)
                    continue;
                consider([start, corners[i], corners[j], corners[k], entrance]);
            }
        }
    }
    return best ?? [start, entrance];
}
export function routeLength(points: [
    number,
    number
][]): number {
    let total = 0;
    for (let i = 1; i < points.length; i++) {
        total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    }
    return total;
}
