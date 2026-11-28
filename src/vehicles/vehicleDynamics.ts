// Pure longitudinal speed model for drivable vehicles (m/s). Kept free of React and three.js
// so it can be unit tested against real-world figures.
import type { VehicleClass } from '../config/cityLayout';

// Real-world units: speeds in m/s, accelerations and decelerations in m/s².
// Reference points: a typical family car does 0-100 km/h in about 9-10 s (≈3 m/s²),
// a sports car in about 4.5 s (≈6.5 m/s²), a superbike in about 3 s (≈9 m/s²).
// Brake decel is the tyre-limited figure for each class (a dry road allows about 0.9 g for cars).
// Coast-down uses real rolling resistance plus aero drag (see COAST_ROLLING, COAST_AERO).
export interface VehiclePerfStats {
  accel: number;      // forward acceleration from rest-ish, m/s²
  maxSpeed: number;   // top speed, m/s
  reverseMax: number; // top reverse speed, m/s
  reverseAccel: number; // reverse acceleration, m/s²
  brake: number;      // service braking decel, m/s²
  handbrake: number;  // handbrake decel, m/s²
  turnRate: number;
}

export const VEHICLE_STATS: Record<VehicleClass, VehiclePerfStats> = {
  drift:      { accel: 6.0, maxSpeed: 52, reverseMax: 8,   reverseAccel: 2.5, brake: 9.5, handbrake: 3.5, turnRate: 2.55 },
  sports:     { accel: 6.5, maxSpeed: 55, reverseMax: 8,   reverseAccel: 2.5, brake: 9.5, handbrake: 4.5, turnRate: 2.25 },
  police:     { accel: 4.8, maxSpeed: 50, reverseMax: 7,   reverseAccel: 2.2, brake: 8.5, handbrake: 4.5, turnRate: 2.15 },
  ambulance:  { accel: 3.2, maxSpeed: 42, reverseMax: 5,   reverseAccel: 1.8, brake: 8.0, handbrake: 4.5, turnRate: 1.85 },
  motorcycle: { accel: 8.0, maxSpeed: 60, reverseMax: 1.5, reverseAccel: 1.0, brake: 8.5, handbrake: 4.0, turnRate: 2.65 },
  bicycle:    { accel: 1.6, maxSpeed: 8.5, reverseMax: 0,  reverseAccel: 0,   brake: 5.0, handbrake: 4.0, turnRate: 3.1 },
  sedan:      { accel: 3.4, maxSpeed: 50, reverseMax: 6,   reverseAccel: 1.8, brake: 8.5, handbrake: 5.5, turnRate: 1.95 },
  suv:        { accel: 3.0, maxSpeed: 46, reverseMax: 5,   reverseAccel: 1.6, brake: 8.0, handbrake: 5.0, turnRate: 1.8 },
  bus:        { accel: 1.2, maxSpeed: 22, reverseMax: 3,   reverseAccel: 0.8, brake: 4.5, handbrake: 3.5, turnRate: 1.35 },
  truck:      { accel: 1.0, maxSpeed: 24, reverseMax: 3,   reverseAccel: 0.8, brake: 4.5, handbrake: 3.5, turnRate: 1.4 },
};

export interface LongitudinalStats {
  accel: number;
  maxSpeed: number;
  reverseMax: number;
  reverseAccel: number;
  brake: number;
  handbrake: number;
}

// Rolling resistance (m/s²) and aero drag (m/s² per (m/s)²) used when coasting.
export const COAST_ROLLING = 0.12;
export const COAST_AERO = 0.00035;

export interface LongitudinalInput {
  speed: number;
  throttle: number; // +1 forward, -1 brake/reverse, 0 coast
  handbrake: boolean;
  topSpeedLimit: number;
  boostAccel: number;
  dt: number;
}

/** Move speed toward zero by a constant deceleration, never crossing zero. */
export function decelToward(current: number, decel: number, dt: number): number {
  const next = Math.abs(current) - decel * dt;
  return next <= 0 ? 0 : Math.sign(current) * next;
}

export function stepLongitudinalSpeed(stats: LongitudinalStats, input: LongitudinalInput): number {
  const { speed, throttle, handbrake, topSpeedLimit, boostAccel, dt } = input;
  if (handbrake) return decelToward(speed, stats.handbrake, dt);
  if (throttle > 0) {
    if (speed < 0) return decelToward(speed, stats.brake, dt);
    // Engine force falls off towards top speed, so the car approaches it smoothly.
    const powerFactor = Math.max(0, 1 - Math.pow(Math.max(0, speed) / topSpeedLimit, 2));
    return Math.min(topSpeedLimit, speed + stats.accel * boostAccel * powerFactor * dt);
  }
  if (throttle < 0) {
    if (speed > 0) return decelToward(speed, stats.brake, dt);
    return Math.max(-stats.reverseMax, speed - stats.reverseAccel * dt);
  }
  const coastDecel = COAST_ROLLING + COAST_AERO * speed * speed;
  const next = decelToward(speed, coastDecel, dt);
  return Math.abs(next) < 0.08 ? 0 : next;
}

/** Dirt on the tyres and paint cuts grip by up to 15% at full dirt. */
export function dirtGripFactor(dirt: number): number {
  return 1 - 0.15 * (Math.max(0, Math.min(100, dirt)) / 100);
}

/** Dirt on the brakes and tyres cuts braking by up to 10% at full dirt. */
export function dirtBrakeFactor(dirt: number): number {
  return 1 - 0.1 * (Math.max(0, Math.min(100, dirt)) / 100);
}
