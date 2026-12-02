import { describe, expect, it } from 'vitest';
import { buildExpressFromCore, EXPRESS_ACCEL_MS2, EXPRESS_BRAKE_MS2, EXPRESS_MAX_SPEED_MS, frameAt, trainStateAt, trackLength } from '../freecity/expressService';

const { track, stations, schedule } = buildExpressFromCore(17);

describe('express service', () => {
  it('has five stations spaced along the track', () => {
    expect(stations).toHaveLength(5);
    const ss = schedule.stations.map((s) => s.s);
    for (let i = 1; i < ss.length; i++) expect(ss[i]).toBeGreaterThan(ss[i - 1]);
  });

  it('stops at every station with doors open only while stopped', () => {
    for (const st of schedule.stations) {
      const phase = schedule.phases.find((p) => p.kind === 'dwell' && p.stationIndex === st.stationIndex)!;
      const mid = trainStateAt(schedule, (phase.t0 + phase.t1) / 2);
      expect(mid.stopped).toBe(true);
      expect(mid.doorsOpen).toBe(true);
      expect(mid.atStation).toBe(st.stationIndex);
      expect(mid.s).toBeCloseTo(st.s, 3);
    }
  });

  it('never exceeds the top speed and respects acceleration and braking limits', () => {
    const dt = 0.1;
    let prev = trainStateAt(schedule, 0);
    for (let t = dt; t < schedule.period; t += dt) {
      const cur = trainStateAt(schedule, t);
      expect(cur.speed).toBeLessThanOrEqual(EXPRESS_MAX_SPEED_MS + 1e-6);
      const dv = (cur.speed - prev.speed) / dt;
      expect(dv).toBeLessThanOrEqual(EXPRESS_ACCEL_MS2 + 0.05);
      expect(dv).toBeGreaterThanOrEqual(-EXPRESS_BRAKE_MS2 - 0.05);
      prev = cur;
    }
  });

  it('never teleports: position changes no faster than speed allows', () => {
    const dt = 0.1;
    let prev = trainStateAt(schedule, 0);
    for (let t = dt; t < schedule.period; t += dt) {
      const cur = trainStateAt(schedule, t);
      expect(Math.abs(cur.s - prev.s)).toBeLessThanOrEqual(Math.max(cur.speed, prev.speed) * dt + 0.05);
      prev = cur;
    }
  });

  it('keeps the train on the track polyline', () => {
    const len = trackLength(track.pts);
    for (let t = 0; t < schedule.period; t += 7) {
      const st = trainStateAt(schedule, t);
      expect(st.s).toBeGreaterThanOrEqual(-1e-6);
      expect(st.s).toBeLessThanOrEqual(len + 1e-6);
      const f = frameAt(track.pts, st.s);
      expect(Number.isFinite(f.x) && Number.isFinite(f.z)).toBe(true);
    }
  });

  it('runs a full loop: back at the start after one period', () => {
    const start = trainStateAt(schedule, 0);
    const end = trainStateAt(schedule, schedule.period - 0.001);
    expect(end.s).toBeCloseTo(start.s, 1);
  });
});

import { canBoardOrAlight } from '../freecity/expressService';
describe('boarding', () => {
  it('lets a passenger board only at the right station with doors open', () => {
    const phase = schedule.phases.find((p) => p.kind === 'dwell' && p.stationIndex === 2)!;
    const open = trainStateAt(schedule, (phase.t0 + phase.t1) / 2);
    expect(canBoardOrAlight(open, 2)).toBe(true);
    expect(canBoardOrAlight(open, 0)).toBe(false);
    const moving = trainStateAt(schedule, phase.t1 + 5);
    expect(canBoardOrAlight(moving, 2)).toBe(false);
  });
});
