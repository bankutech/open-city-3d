import { describe, expect, it } from 'vitest';
import { dirtBrakeFactor, dirtGripFactor, stepLongitudinalSpeed, VEHICLE_STATS } from '../vehicles/vehicleDynamics';
import { pushOutOfCircle, resolveWorldMovement } from '../physics/cityCollision';
import { getSurfaceHeight } from '../config/cityLayout';

function simulateDrive(dt: number, totalSeconds: number, throttle: number) {
    const stats = VEHICLE_STATS.sedan;
    let speed = 0;
    const steps = Math.round(totalSeconds / dt);
    for (let i = 0; i < steps; i++) {
        speed = stepLongitudinalSpeed(stats, {
            speed,
            throttle,
            handbrake: false,
            topSpeedLimit: stats.maxSpeed,
            boostAccel: 1,
            dt,
        });
    }
    return speed;
}

describe('FREECITY 06/10 — Vehicle & pedestrian physics stability', () => {
    it('converges consistently across 30, 60, and 120 FPS during acceleration', () => {
        const v30 = simulateDrive(1 / 30, 4, 1);
        const v60 = simulateDrive(1 / 60, 4, 1);
        const v120 = simulateDrive(1 / 120, 4, 1);
        expect(v30).toBeGreaterThan(10);
        expect(Math.abs(v30 - v60)).toBeLessThan(0.5);
        expect(Math.abs(v60 - v120)).toBeLessThan(0.25);
    });

    it('brakes smoothly to zero, reverses safely, and applies bounded dirt grip factors', () => {
        const stats = VEHICLE_STATS.sports;
        let speed = 25;
        for (let i = 0; i < 240; i++) {
            speed = stepLongitudinalSpeed(stats, {
                speed,
                throttle: -1,
                handbrake: false,
                topSpeedLimit: stats.maxSpeed,
                boostAccel: 1,
                dt: 1 / 60,
            });
            if (speed <= 0) break;
        }
        expect(speed).toBe(0);
        expect(dirtGripFactor(0)).toBe(1);
        expect(dirtGripFactor(100)).toBeCloseTo(0.85, 5);
        expect(dirtBrakeFactor(100)).toBeCloseTo(0.9, 5);
    });

    it('resolves obstacle separation and curb/surface heights without NaN or clipping', () => {
        const [ox, oz] = pushOutOfCircle(0.1, 0, 0.55, 0, 0, 2.0);
        expect(Math.hypot(ox, oz)).toBeGreaterThanOrEqual(2.54);

        const [rx, rz] = resolveWorldMovement(0, 55.2, 0.55, 0.2);
        expect(Number.isFinite(rx)).toBe(true);
        expect(Number.isFinite(rz)).toBe(true);
        expect(Number.isFinite(getSurfaceHeight(0, 56, 0.2))).toBe(true);
    });
});
