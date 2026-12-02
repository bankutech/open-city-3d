import { describe, expect, it } from 'vitest';
import {
  BANK_MIN_SEC,
  CARNAGE_POINTS_PER_HIT,
  CHAIN_MAX_MULT,
  CHAIN_STEP_SEC,
  COMBO_GRACE_SEC,
  DRIFT_POINTS_PER_SEC,
  STUNT_MIN_SPEED_KMH,
  chainMultiplier,
  createStuntState,
  flushStunt,
  stepStunt,
  stuntTitle,
  type StuntEvent,
  type StuntState,
} from '../game/stuntScoring';

const FAST = STUNT_MIN_SPEED_KMH + 20;

function run(state: StuntState, frames: Array<{ dt: number; speedKmh?: number; drifting?: boolean; pedHits?: number }>) {
  const events: StuntEvent[] = [];
  for (const f of frames) {
    const r = stepStunt(state, {
      dt: f.dt,
      speedKmh: f.speedKmh ?? FAST,
      drifting: f.drifting ?? true,
      pedHits: f.pedHits ?? 0,
    });
    events.push(...r.events);
  }
  return events;
}

describe('stunt scoring', () => {
  it('scores nothing when not drifting', () => {
    const s = createStuntState();
    run(s, [{ dt: 1, drifting: false }]);
    expect(s.chainSec).toBe(0);
    expect(s.unbanked).toBe(0);
    expect(s.banked).toBe(0);
  });

  it('scores nothing below the minimum speed even while drifting', () => {
    const s = createStuntState();
    run(s, [{ dt: 1, speedKmh: STUNT_MIN_SPEED_KMH - 1 }]);
    expect(s.chainSec).toBe(0);
    expect(s.unbanked).toBe(0);
  });

  it('accrues points each second at the live multiplier', () => {
    const s = createStuntState();
    run(s, [{ dt: 1 }]);
    expect(s.chainSec).toBeCloseTo(1);
    expect(s.multiplier).toBe(1);
    expect(s.unbanked).toBeCloseTo(DRIFT_POINTS_PER_SEC * 1);
  });

  it('raises the multiplier by one per CHAIN_STEP_SEC of continuous drift', () => {
    expect(chainMultiplier(0)).toBe(1);
    expect(chainMultiplier(CHAIN_STEP_SEC - 0.01)).toBe(1);
    expect(chainMultiplier(CHAIN_STEP_SEC)).toBe(2);
    expect(chainMultiplier(CHAIN_STEP_SEC * 2)).toBe(3);
  });

  it('caps the multiplier', () => {
    expect(chainMultiplier(10_000)).toBe(CHAIN_MAX_MULT);
  });

  it('banks a valid chain after the grace period expires', () => {
    const s = createStuntState();
    const events = run(s, [{ dt: 2 }, { dt: 0.1, drifting: false }]);
    expect(events).toEqual([]);
    const after = run(s, [{ dt: COMBO_GRACE_SEC, drifting: false }]);
    expect(after).toHaveLength(1);
    const bank = after[0];
    expect(bank.kind).toBe('bank');
    if (bank.kind === 'bank') {
      expect(bank.points).toBeGreaterThan(0);
      expect(bank.title).toBe(stuntTitle(bank.multiplier));
    }
    expect(s.banked).toBeGreaterThan(0);
    expect(s.chainSec).toBe(0);
    expect(s.unbanked).toBe(0);
    expect(s.multiplier).toBe(1);
  });

  it('keeps the chain alive when drift resumes inside the grace window', () => {
    const s = createStuntState();
    run(s, [{ dt: 1 }, { dt: COMBO_GRACE_SEC / 2, drifting: false }, { dt: 1 }]);
    expect(s.chainSec).toBeCloseTo(2);
    expect(s.banked).toBe(0);
  });

  it('does not bank a chain shorter than BANK_MIN_SEC', () => {
    const s = createStuntState();
    const events = run(s, [{ dt: BANK_MIN_SEC / 2 }, { dt: COMBO_GRACE_SEC + 0.1, drifting: false }]);
    expect(events).toEqual([]);
    expect(s.banked).toBe(0);
    expect(s.chainSec).toBe(0);
  });

  it('a wreck loses the live chain and pays carnage', () => {
    const s = createStuntState();
    run(s, [{ dt: 2 }]);
    const live = s.unbanked;
    const events = run(s, [{ dt: 0, pedHits: 2 }]);
    const wreck = events.find((e) => e.kind === 'wreck');
    const carnage = events.find((e) => e.kind === 'carnage');
    expect(wreck).toBeDefined();
    if (wreck && wreck.kind === 'wreck') expect(wreck.lost).toBe(Math.round(live));
    expect(carnage).toBeDefined();
    if (carnage && carnage.kind === 'carnage') {
      expect(carnage.points).toBe(CARNAGE_POINTS_PER_HIT * 2);
      expect(carnage.hits).toBe(2);
    }
    expect(s.banked).toBe(CARNAGE_POINTS_PER_HIT * 2);
    expect(s.unbanked).toBe(0);
    expect(s.chainSec).toBe(0);
  });

  it('a pedestrian hit with no live chain pays carnage but no wreck event', () => {
    const s = createStuntState();
    const events = run(s, [{ dt: 0, pedHits: 1 }]);
    expect(events.map((e) => e.kind)).toEqual(['carnage']);
  });

  it('flushStunt banks a live chain on exit without waiting for grace', () => {
    const s = createStuntState();
    run(s, [{ dt: BANK_MIN_SEC + 0.5 }]);
    const pending = s.unbanked;
    const events = flushStunt(s);
    expect(events).toHaveLength(1);
    expect(events[0].kind).toBe('bank');
    expect(s.banked).toBe(Math.round(pending));
    expect(flushStunt(s)).toEqual([]);
  });

  it('flushStunt does not bank a chain that is too short', () => {
    const s = createStuntState();
    run(s, [{ dt: 0.2 }]);
    expect(flushStunt(s)).toEqual([]);
    expect(s.banked).toBe(0);
  });

  it('stuntTitle escalates with the multiplier', () => {
    expect(stuntTitle(1)).toBe('SCRAPE');
    expect(stuntTitle(2)).toBe('SLIDE');
    expect(stuntTitle(4)).toBe('SIDEWAYS');
    expect(stuntTitle(6)).toBe('INSANE');
    expect(stuntTitle(CHAIN_MAX_MULT)).toBe('UNHINGED');
  });
});
