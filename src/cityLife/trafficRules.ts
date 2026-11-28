import type { SignalColor } from './trafficSignals';
import type { VehicleClass } from '../config/cityLayout';
import type { WeatherType } from '../store/useGameStore';

/**
 * Speed-proportional following distance (2-second rule scaled for city block speeds).
 */
export function computeSafeFollowDist(speedMs: number, vehicleClass?: VehicleClass): number {
  const heavyExtra = vehicleClass === 'bus' || vehicleClass === 'truck' ? 2.6 : 0;
  return 7.2 + Math.max(0, speedMs) * 0.65 + heavyExtra;
}

/**
 * Stop before the intersection stop line on red, or on yellow if far enough
 * back to brake comfortably without stranding the car inside the crosswalk.
 */
export function shouldStopForSignal(distAhead: number, sig: SignalColor, speedMs: number): boolean {
  if (distAhead <= 8.8 || distAhead >= 24.0) return false;
  if (sig === 'red') return true;
  if (sig === 'yellow') {
    const dilemmaThreshold = 11.4 + Math.max(0, speedMs - 10) * 0.25;
    return distAhead > dilemmaThreshold;
  }
  return false;
}

/**
 * Checks whether an intersection box is still occupied by a perpendicular vehicle
 * so green-phase vehicles wait for late cross-traffic to clear.
 */
export function isIntersectionOccupied(
  interX: number,
  interZ: number,
  otherX: number,
  otherZ: number,
  otherY: number,
  selfY: number,
  otherAxis?: 'x' | 'z',
  selfAxis?: 'x' | 'z',
): boolean {
  if (Math.abs(otherY - selfY) > 3.2) return false;
  if (otherAxis && selfAxis && otherAxis === selfAxis) return false;
  return Math.abs(otherX - interX) < 9.2 && Math.abs(otherZ - interZ) < 9.2;
}

/**
 * Real-world automatic vehicle headlights for dusk, night, rain, fog, and storms.
 */
export function isTrafficHeadlightsActive(timeOfDay: number, weather: WeatherType): boolean {
  const h = ((timeOfDay % 24) + 24) % 24;
  return h >= 17.6 || h <= 6.4 || weather !== 'clear';
}

/**
 * Returns lateral pull-right offset and speed cap when an active emergency siren is nearby.
 */
export function evaluateEmergencyYield(
  carX: number,
  carZ: number,
  carY: number,
  sirenSources: readonly { x: number; y: number; z: number }[],
): { yielding: boolean; extraRightOffset: number; speedCap: number } {
  let nearest = Infinity;
  for (let i = 0; i < sirenSources.length; i++) {
    const s = sirenSources[i];
    if (Math.abs(s.y - carY) > 5.0) continue;
    const d = Math.hypot(s.x - carX, s.z - carZ);
    if (d < nearest) nearest = d;
  }
  if (nearest > 44) {
    return { yielding: false, extraRightOffset: 0, speedCap: Infinity };
  }
  if (nearest < 24) {
    return { yielding: true, extraRightOffset: 2.1, speedCap: 2.2 };
  }
  return { yielding: true, extraRightOffset: 1.5, speedCap: 6.5 };
}

/**
 * Computes pedestrian panic/evade reaction when a fast vehicle approaches on road/curb
 * or an active police pursuit passes close by.
 */
export function computePedestrianHazardOffset(
  pedX: number,
  pedZ: number,
  carX: number,
  carZ: number,
  carSpeed: number,
  pursuitActive: boolean,
  pursuitNearestDist: number,
): { dodgeVx: number; dodgeVz: number; panic: boolean } | null {
  const dx = pedX - carX;
  const dz = pedZ - carZ;
  const dist = Math.hypot(dx, dz);
  const fastDanger = Math.abs(carSpeed) > 6.5 && dist < 9.5 && dist > 0.05;
  const sirenPanic = pursuitActive && pursuitNearestDist < 22 && dist < 24 && dist > 0.05;

  if (!fastDanger && !sirenPanic) return null;

  const inv = 1 / dist;
  const pushSpeed = fastDanger ? 3.8 : 2.1;
  return {
    dodgeVx: dx * inv * pushSpeed,
    dodgeVz: dz * inv * pushSpeed,
    panic: true,
  };
}
