import type { Pt } from '../freecity/geom';

export interface AiProfile {
    name: string;
    topSpeed: number;
    accel: number;
    brake: number;
    lateralGrip: number;
    skill: number;
}

export const AI_PROFILES: Record<string, AiProfile> = {
    formula: { name: 'Formula', topSpeed: 62, accel: 13, brake: 28, lateralGrip: 26, skill: 0.98 },
    gt3: { name: 'GT3', topSpeed: 54, accel: 9, brake: 20, lateralGrip: 18, skill: 0.96 },
    touring: { name: 'Touring', topSpeed: 50, accel: 8, brake: 17, lateralGrip: 15, skill: 0.94 },
};

export function difficultyProfile(base: AiProfile, difficulty: 'easy' | 'medium' | 'hard'): AiProfile {
    const k = difficulty === 'easy' ? 0.9 : difficulty === 'medium' ? 0.96 : 1.0;
    return { ...base, topSpeed: base.topSpeed * k, skill: Math.min(1, base.skill * (difficulty === 'hard' ? 1 : 0.97)) };
}

export interface CentrelineInfo {
    pts: Pt[];
    arc: number[];
    length: number;
    curvature: number[];
    targetSpeed: number[];
}

export function prepareCentreline(pts: Pt[], profile: AiProfile): CentrelineInfo {
    const n = pts.length;
    const arc: number[] = [0];
    for (let i = 1; i <= n; i++) {
        const a = pts[i - 1];
        const b = pts[i % n];
        arc.push(arc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const length = arc[n];
    const curvature: number[] = new Array(n);
    for (let i = 0; i < n; i++) {
        const a = pts[(i - 1 + n) % n];
        const b = pts[i];
        const c = pts[(i + 1) % n];
        const ab = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const bc = Math.hypot(c[0] - b[0], c[1] - b[1]);
        const ca = Math.hypot(a[0] - c[0], a[1] - c[1]);
        const area2 = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]));
        curvature[i] = area2 < 1e-9 ? 0 : (2 * area2) / (ab * bc * ca);
    }
    const v = new Array(n).fill(profile.topSpeed);
    for (let i = 0; i < n; i++) {
        const k = Math.max(curvature[i], 1e-6);
        v[i] = Math.min(profile.topSpeed, Math.sqrt((profile.lateralGrip * profile.skill) / k));
    }
    for (let pass = 0; pass < 2; pass++) {
        for (let i = n - 1; i >= 0; i--) {
            const next = v[(i + 1) % n];
            const segLen = arc[i + 1] - arc[i];
            const reachable = Math.sqrt(next * next + 2 * profile.brake * segLen);
            v[i] = Math.min(v[i], reachable);
        }
        for (let i = 0; i < n; i++) {
            const prev = v[(i - 1 + n) % n];
            const segLen = arc[(i + 1) % n === 0 ? n : i + 1] - arc[i];
            const reachable = Math.sqrt(prev * prev + 2 * profile.accel * segLen);
            v[i] = Math.min(v[i], reachable);
        }
    }
    return { pts, arc, length, curvature, targetSpeed: v };
}

export function sampleAt(info: CentrelineInfo, s: number): { index: number; speed: number } {
    const L = info.length;
    const d = ((s % L) + L) % L;
    let lo = 0;
    let hi = info.arc.length - 1;
    while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (info.arc[mid] <= d) lo = mid;
        else hi = mid;
    }
    return { index: lo, speed: info.targetSpeed[lo % info.pts.length] };
}

export interface AiCarState {
    distance: number;
    speed: number;
}

export function stepAi(info: CentrelineInfo, profile: AiProfile, car: AiCarState, dt: number, lookaheadM = 18): AiCarState {
    const ahead = sampleAt(info, car.distance + lookaheadM);
    const here = sampleAt(info, car.distance);
    const target = Math.min(here.speed, ahead.speed);
    let speed = car.speed;
    if (speed < target) speed = Math.min(target, speed + profile.accel * dt);
    else speed = Math.max(target, speed - profile.brake * dt);
    speed = Math.max(0, Math.min(profile.topSpeed, speed));
    return { distance: car.distance + speed * dt, speed };
}
