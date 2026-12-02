import { describe, expect, it } from 'vitest';
import { GYM_EQUIPMENT, GYM_WORKOUT_TEXT, equipmentStationId, equipmentFacing, type GymWorkoutKind } from '../economy/gymWorkouts';

const FIXED = [
    { x: 8.8, z: -6.0, w: 2.4, d: 1.3 }, { x: 8.8, z: -2.5, w: 2.4, d: 1.3 }, { x: 8.8, z: 1.0, w: 2.4, d: 1.3 },
    { x: -8.8, z: -5.2, w: 2.4, d: 2.8 }, { x: -8.8, z: 0.4, w: 2.4, d: 2.8 },
    { x: -10.5, z: 4.2, w: 0.9, d: 2.3 }, { x: 11.4, z: -10.4, w: 1.2, d: 1.2 },
    { x: 0, z: -9.2, w: 6.0, d: 1.8 }, { x: 0, z: -7.2, w: 1.1, d: 0.8 },
    { x: -6.8, z: 6.2, w: 0.7, d: 2.1 }, { x: 6.8, z: 6.2, w: 0.7, d: 2.1 },
];

const overlaps = (a: { x: number; z: number; w: number; d: number }, b: { x: number; z: number; w: number; d: number }) =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2;

describe('gym workouts and equipment', () => {
    it('gives every exercise kind a title and a set label', () => {
        const kinds = Object.keys(GYM_WORKOUT_TEXT) as GymWorkoutKind[];
        expect(kinds).toHaveLength(9);
        for (const k of kinds) {
            expect(GYM_WORKOUT_TEXT[k].title.length).toBeGreaterThan(3);
            expect(GYM_WORKOUT_TEXT[k].setLabel.length).toBeGreaterThan(3);
        }
    });

    it('adds the five new exercise kinds to the gym floor', () => {
        const added = new Set(GYM_EQUIPMENT.map((e) => e.kind));
        for (const k of ['rowing', 'cycling', 'bench', 'cable', 'pullup'] as const) expect(added.has(k)).toBe(true);
    });

    it('keeps every machine inside the gym room', () => {
        for (const e of GYM_EQUIPMENT) {
            expect(Math.abs(e.pos[0])).toBeLessThan(12.5);
            expect(e.pos[2]).toBeGreaterThan(-12.5);
            expect(e.pos[2]).toBeLessThan(11.5);
            expect(Math.abs(e.stand[0])).toBeLessThan(12.5);
            expect(e.stand[2]).toBeGreaterThan(-12.5);
            expect(e.stand[2]).toBeLessThan(11.5);
        }
    });

    it('never overlaps existing gym fixtures or another new machine', () => {
        const boxes = GYM_EQUIPMENT.map((e) => ({ x: e.pos[0], z: e.pos[2], w: e.w, d: e.d }));
        for (const b of boxes) for (const f of FIXED) expect(overlaps(b, f)).toBe(false);
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) expect(overlaps(boxes[i], boxes[j])).toBe(false);
    });

    it('stands the player beside the machine, not inside it, and faces it', () => {
        for (const e of GYM_EQUIPMENT) {
            const dist = Math.hypot(e.pos[0] - e.stand[0], e.pos[2] - e.stand[2]);
            expect(dist).toBeGreaterThan(0.9);
            expect(Number.isFinite(equipmentFacing(e))).toBe(true);
        }
    });

    it('gives every station a unique id', () => {
        const ids = GYM_EQUIPMENT.map((e) => equipmentStationId('fac-meridian-gym', e));
        expect(new Set(ids).size).toBe(ids.length);
    });
});
