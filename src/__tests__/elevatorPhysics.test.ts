import { describe, expect, it } from 'vitest';
import {
  CABIN_ACCEL_MPS2,
  CABIN_MAX_SPEED_MPS,
  cabinMotionAt,
  chooseCar,
  doorsMayClose,
  floorWorldY,
  travelTimeS,
  type CarState,
} from '../interiors/elevatorPhysics';
import { STOREY_HEIGHT_M } from '../config/buildingFloors';

const samples = (from: number, to: number) => {
  const T = travelTimeS(from, to);
  const out = [];
  for (let i = 0; i <= 400; i++) out.push(cabinMotionAt(from, to, (T * i) / 400));
  return out;
};

describe('floor heights', () => {
  it('places floors on the building storey height', () => {
    expect(floorWorldY(0)).toBe(0);
    expect(floorWorldY(5)).toBeCloseTo(5 * STOREY_HEIGHT_M);
  });
});

describe('cabin motion', () => {
  it('lands exactly on the target height for short and long moves', () => {
    for (const d of [0.5, 3.4, 20, 150]) {
      const end = cabinMotionAt(0, d, travelTimeS(0, d) + 1);
      expect(end.y).toBe(d);
      expect(end.done).toBe(true);
    }
  });

  it('never overshoots the target', () => {
    for (const d of [3.4, 30, 200]) {
      for (const s of samples(0, d)) expect(s.y).toBeLessThanOrEqual(d + 1e-9);
    }
  });

  it('moves monotonically upward on an upward trip', () => {
    const s = samples(0, 60);
    for (let i = 1; i < s.length; i++) expect(s[i].y).toBeGreaterThanOrEqual(s[i - 1].y - 1e-9);
  });

  it('never exceeds the top speed or the acceleration limit', () => {
    const s = samples(0, 200);
    for (let i = 1; i < s.length; i++) {
      expect(Math.abs(s[i].velocity)).toBeLessThanOrEqual(CABIN_MAX_SPEED_MPS + 1e-6);
      const dt = travelTimeS(0, 200) / 400;
      const accel = Math.abs(s[i].velocity - s[i - 1].velocity) / dt;
      expect(accel).toBeLessThanOrEqual(CABIN_ACCEL_MPS2 * 1.05);
    }
  });

  it('starts and ends at rest', () => {
    const s = samples(0, 60);
    expect(s[0].velocity).toBeCloseTo(0, 6);
    expect(s[s.length - 1].velocity).toBeCloseTo(0, 6);
  });

  it('reaches cruising speed on a long trip and not on a short one', () => {
    expect(samples(0, 200).some((s) => s.phase === 'cruising')).toBe(true);
    expect(samples(0, 2).some((s) => s.phase === 'cruising')).toBe(false);
  });

  it('is deterministic for the same inputs', () => {
    expect(cabinMotionAt(0, 40, 3.3)).toEqual(cabinMotionAt(0, 40, 3.3));
  });

  it('moves downward correctly', () => {
    const end = cabinMotionAt(60, 0, travelTimeS(60, 0));
    expect(end.y).toBe(0);
    expect(cabinMotionAt(60, 0, travelTimeS(60, 0) / 2).y).toBeLessThan(60);
  });
});

describe('dispatch', () => {
  const car = (id: string, floorIndex: number, extra: Partial<CarState> = {}): CarState => ({
    id, floorIndex, direction: 'idle', passengers: 0, queuedStops: 0, ...extra,
  });

  it('chooses the nearest idle car', () => {
    expect(chooseCar([car('A', 0), car('B', 10)], { floorIndex: 9, direction: 'up' })).toBe('B');
  });

  it('never chooses a full car', () => {
    expect(chooseCar([car('A', 5, { passengers: 8 }), car('B', 20)], { floorIndex: 5, direction: 'up' })).toBe('B');
  });

  it('returns null when every car is full', () => {
    expect(chooseCar([car('A', 0, { passengers: 8 })], { floorIndex: 0, direction: 'up' })).toBeNull();
  });

  it('penalises a car already moving away from the caller', () => {
    const away = car('A', 4, { direction: 'up' });
    const idle = car('B', 9);
    expect(chooseCar([away, idle], { floorIndex: 2, direction: 'up' })).toBe('B');
  });

  it('breaks ties by id deterministically', () => {
    expect(chooseCar([car('Z', 5), car('A', 5)], { floorIndex: 5, direction: 'up' })).toBe('A');
  });
});

describe('door safety', () => {
  it('does not allow the doors to close on someone in the doorway', () => {
    expect(doorsMayClose(true)).toBe(false);
    expect(doorsMayClose(false)).toBe(true);
  });
});
