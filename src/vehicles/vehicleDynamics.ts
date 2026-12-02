import type { VehicleClass } from '../config/cityLayout';
export interface VehiclePerfStats {
    accel: number;
    maxSpeed: number;
    reverseMax: number;
    reverseAccel: number;
    brake: number;
    handbrake: number;
    turnRate: number;
}
export const VEHICLE_STATS: Record<VehicleClass, VehiclePerfStats> = {
    drift: { accel: 6.0, maxSpeed: 52, reverseMax: 8, reverseAccel: 2.5, brake: 9.5, handbrake: 3.5, turnRate: 2.55 },
    sports: { accel: 6.5, maxSpeed: 55, reverseMax: 8, reverseAccel: 2.5, brake: 9.5, handbrake: 4.5, turnRate: 2.25 },
    police: { accel: 4.8, maxSpeed: 50, reverseMax: 7, reverseAccel: 2.2, brake: 8.5, handbrake: 4.5, turnRate: 2.15 },
    ambulance: { accel: 3.2, maxSpeed: 42, reverseMax: 5, reverseAccel: 1.8, brake: 8.0, handbrake: 4.5, turnRate: 1.85 },
    motorcycle: { accel: 8.0, maxSpeed: 60, reverseMax: 1.5, reverseAccel: 1.0, brake: 8.5, handbrake: 4.0, turnRate: 2.65 },
    bicycle: { accel: 1.6, maxSpeed: 8.5, reverseMax: 0, reverseAccel: 0, brake: 5.0, handbrake: 4.0, turnRate: 3.1 },
    sedan: { accel: 3.4, maxSpeed: 50, reverseMax: 6, reverseAccel: 1.8, brake: 8.5, handbrake: 5.5, turnRate: 1.95 },
    suv: { accel: 3.0, maxSpeed: 46, reverseMax: 5, reverseAccel: 1.6, brake: 8.0, handbrake: 5.0, turnRate: 1.8 },
    bus: { accel: 1.2, maxSpeed: 22, reverseMax: 3, reverseAccel: 0.8, brake: 4.5, handbrake: 3.5, turnRate: 1.35 },
    truck: { accel: 1.0, maxSpeed: 24, reverseMax: 3, reverseAccel: 0.8, brake: 4.5, handbrake: 3.5, turnRate: 1.4 },
};
export interface LongitudinalStats {
    accel: number;
    maxSpeed: number;
    reverseMax: number;
    reverseAccel: number;
    brake: number;
    handbrake: number;
}
export const COAST_ROLLING = 0.12;
export const COAST_AERO = 0.00035;
export interface LongitudinalInput {
    speed: number;
    throttle: number;
    handbrake: boolean;
    topSpeedLimit: number;
    boostAccel: number;
    dt: number;
}
export function decelToward(current: number, decel: number, dt: number): number {
    const next = Math.abs(current) - decel * dt;
    return next <= 0 ? 0 : Math.sign(current) * next;
}
export function stepLongitudinalSpeed(stats: LongitudinalStats, input: LongitudinalInput): number {
    const { speed, throttle, handbrake, topSpeedLimit, boostAccel, dt } = input;
    if (handbrake)
        return decelToward(speed, stats.handbrake, dt);
    if (throttle > 0) {
        if (speed < 0)
            return decelToward(speed, stats.brake, dt);
        const powerFactor = Math.max(0, 1 - Math.pow(Math.max(0, speed) / topSpeedLimit, 2));
        return Math.min(topSpeedLimit, speed + stats.accel * boostAccel * powerFactor * dt);
    }
    if (throttle < 0) {
        if (speed > 0)
            return decelToward(speed, stats.brake, dt);
        return Math.max(-stats.reverseMax, speed - stats.reverseAccel * dt);
    }
    const coastDecel = COAST_ROLLING + COAST_AERO * speed * speed;
    const next = decelToward(speed, coastDecel, dt);
    return Math.abs(next) < 0.08 ? 0 : next;
}
export function dirtGripFactor(dirt: number): number {
    return 1 - 0.15 * (Math.max(0, Math.min(100, dirt)) / 100);
}
export function dirtBrakeFactor(dirt: number): number {
    return 1 - 0.1 * (Math.max(0, Math.min(100, dirt)) / 100);
}
