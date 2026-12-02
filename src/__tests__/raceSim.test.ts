import { describe, expect, it } from 'vitest';
import { circuitCentreline, loopLength } from '../freecity/raceCircuit';
import { AI_PROFILES, prepareCentreline, stepAi, difficultyProfile } from '../racing/aiDriver';
import { advanceCar, createRace, currentPositions, results, startCountdown, tickCountdown, tickRace } from '../racing/raceEngine';

const pts = circuitCentreline(3) as [number, number][];
const L = loopLength(pts);

describe('race engine', () => {
    it('runs the grid, five lights and a go after the hold', () => {
        let s = startCountdown(createRace([{ id: 'p', name: 'P', isPlayer: true }], L, 1));
        s = tickCountdown(s, 0.1, 1);
        expect(s.lightsLit).toBe(0);
        s = tickCountdown(s, 2.0, 1);
        expect(s.lightsLit).toBe(2);
        s = tickCountdown(s, 3.0, 1);
        expect(s.phase).toBe('running');
    });

    it('counts laps and records lap times, then finishes at the total lap count', () => {
        let s = createRace([{ id: 'p', name: 'P', isPlayer: true }], 1000, 2);
        s = { ...s, phase: 'running' };
        for (let d = 0; d <= 2100; d += 50) { s = { ...s, time: d / 40 }; s = advanceCar(s, 'p', d); }
        const car = s.cars[0];
        expect(car.lap).toBe(2);
        expect(car.lapTimes.length).toBe(2);
        expect(car.finishTime).not.toBeNull();
    });

    it('orders positions by distance and finishers by finish time', () => {
        let s = createRace([{ id: 'a', name: 'A', isPlayer: false }, { id: 'b', name: 'B', isPlayer: false }], 1000, 1);
        s = { ...s, phase: 'running' };
        s = advanceCar({ ...s, time: 10 }, 'a', 500);
        s = advanceCar({ ...s, time: 10 }, 'b', 600);
        expect(currentPositions(s)[0].id).toBe('b');
        s = advanceCar({ ...s, time: 30 }, 'a', 1005);
        s = advanceCar({ ...s, time: 40 }, 'b', 1005);
        s = tickRace(s, 0.1);
        expect(results(s)[0].id).toBe('a');
    });
});

describe('AI driver', () => {
    const profile = AI_PROFILES.formula;
    const info = prepareCentreline(pts, profile);

    it('slows for corners and runs faster on straights', () => {
        const speeds = info.targetSpeed;
        expect(Math.min(...speeds)).toBeLessThan(Math.max(...speeds) * 0.6);
        expect(Math.max(...speeds)).toBeLessThanOrEqual(profile.topSpeed + 1e-6);
    });

    it('brakes before the slowest corner, not in it', () => {
        const slowest = info.targetSpeed.indexOf(Math.min(...info.targetSpeed));
        expect(info.targetSpeed[(slowest - 3 + info.pts.length) % info.pts.length]).toBeGreaterThan(info.targetSpeed[slowest]);
    });

    it('completes a lap in a believable time and never exceeds top speed', () => {
        let car = { distance: 0, speed: 0 };
        let t = 0;
        const dt = 0.1;
        while (car.distance < L && t < 200) {
            car = stepAi(info, profile, car, dt);
            expect(car.speed).toBeLessThanOrEqual(profile.topSpeed + 1e-6);
            t += dt;
        }
        expect(car.distance).toBeGreaterThanOrEqual(L);
        expect(t).toBeGreaterThan(20);
        expect(t).toBeLessThan(90);
    });

    it('a harder difficulty is never slower than an easier one', () => {
        const easy = prepareCentreline(pts, difficultyProfile(profile, 'easy'));
        const hard = prepareCentreline(pts, difficultyProfile(profile, 'hard'));
        expect(Math.max(...hard.targetSpeed)).toBeGreaterThanOrEqual(Math.max(...easy.targetSpeed));
    });
});
