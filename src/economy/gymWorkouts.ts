export type GymWorkoutKind = 'treadmill' | 'squat' | 'weights' | 'boxing' | 'rowing' | 'cycling' | 'bench' | 'cable' | 'pullup';

export const GYM_WORKOUT_TEXT: Record<GymWorkoutKind, { title: string; setLabel: string }> = {
    treadmill: { title: 'TREADMILL SPRINT', setLabel: 'CARDIO SPRINT SET' },
    squat: { title: 'BARBELL SQUATS & PRESS', setLabel: 'BARBELL SQUAT SET' },
    weights: { title: 'DUMBBELL CURLS', setLabel: 'DUMBBELL CURL SET' },
    boxing: { title: 'HEAVY BAG BOXING', setLabel: 'HEAVY BAG COMBO SET' },
    rowing: { title: 'ROWING INTERVALS', setLabel: 'ROWING INTERVAL SET' },
    cycling: { title: 'STATIONARY CYCLE', setLabel: 'CYCLE INTERVAL SET' },
    bench: { title: 'BENCH PRESS', setLabel: 'BENCH PRESS SET' },
    cable: { title: 'CABLE CROSSOVER', setLabel: 'CABLE CROSSOVER SET' },
    pullup: { title: 'PULL-UP CIRCUIT', setLabel: 'PULL-UP SET' },
};

export type GymEquipmentKind = Exclude<GymWorkoutKind, 'treadmill' | 'squat' | 'weights' | 'boxing'>;

export interface GymEquipment {
    key: string;
    kind: GymEquipmentKind;
    idx: number;
    label: string;
    pos: [number, number, number];
    stand: [number, number, number];
    w: number;
    d: number;
}

export const GYM_EQUIPMENT: readonly GymEquipment[] = [
    { key: 'rowing', kind: 'rowing', idx: 0, label: 'WORKOUT · ROWING INTERVALS', pos: [4.2, 0, 5.4], stand: [4.2, 0, 4.0], w: 2.2, d: 0.9 },
    { key: 'rowing', kind: 'rowing', idx: 1, label: 'WORKOUT · ROWING INTERVALS', pos: [4.2, 0, 7.6], stand: [4.2, 0, 9.0], w: 2.2, d: 0.9 },
    { key: 'cycling', kind: 'cycling', idx: 0, label: 'WORKOUT · STATIONARY CYCLE', pos: [-4.6, 0, 6.6], stand: [-3.2, 0, 6.6], w: 0.8, d: 1.6 },
    { key: 'cycling', kind: 'cycling', idx: 1, label: 'WORKOUT · STATIONARY CYCLE', pos: [-4.6, 0, 8.6], stand: [-3.2, 0, 8.6], w: 0.8, d: 1.6 },
    { key: 'bench', kind: 'bench', idx: 0, label: 'WORKOUT · BENCH PRESS', pos: [4.4, 0, -4.0], stand: [4.4, 0, -2.4], w: 2.2, d: 1.2 },
    { key: 'cable', kind: 'cable', idx: 0, label: 'WORKOUT · CABLE CROSSOVER', pos: [-4.2, 0, -11.4], stand: [-4.2, 0, -9.6], w: 1.4, d: 1.4 },
    { key: 'pullup', kind: 'pullup', idx: 0, label: 'WORKOUT · PULL-UP CIRCUIT', pos: [-9.6, 0, 10.4], stand: [-9.6, 0, 8.8], w: 3.0, d: 0.5 },
];

export function equipmentFacing(e: GymEquipment): number {
    const dx = e.pos[0] - e.stand[0];
    const dz = e.pos[2] - e.stand[2];
    return Math.atan2(-dx, -dz);
}

export function equipmentStationId(placeId: string, e: GymEquipment): string {
    return `${placeId}-${e.key}-${e.idx}`;
}
