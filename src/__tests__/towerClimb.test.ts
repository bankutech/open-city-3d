import { describe, expect, it } from 'vitest';
import {
  SKYWATCH_CLIMB_Z,
  SKYWATCH_CORE_COLLISION_RADIUS,
  SKYWATCH_DECK_Y,
  SKYWATCH_GATE_Z,
  SKYWATCH_LADDER_Z,
  SKYWATCH_TOWER_POS,
} from '../vehicles/liveMotion';

// Guards the ladder geometry in SkywatchTower.tsx: rungs and rails sit on the
// LADDER_Z plane, and the player climbs on the CLIMB_Z plane. Hands must reach
// the rungs, and the climb plane must stay clear of the spire core.
describe('Skywatch Tower ladder climb', () => {
  it('keeps the climb plane within arm reach of the rung plane', () => {
    const offset = Math.abs(SKYWATCH_CLIMB_Z - SKYWATCH_LADDER_Z);
    expect(offset).toBeGreaterThan(0);
    expect(offset).toBeLessThanOrEqual(0.6);
  });

  it('puts the climb plane on the open side of the ladder, away from the spire', () => {
    expect(SKYWATCH_CLIMB_Z).toBeLessThan(SKYWATCH_LADDER_Z);
    const distFromCore = Math.abs(SKYWATCH_CLIMB_Z - SKYWATCH_TOWER_POS[2]);
    expect(distFromCore).toBeGreaterThan(SKYWATCH_CORE_COLLISION_RADIUS);
  });

  it('keeps the deck gate between the climb plane and the deck centre', () => {
    expect(SKYWATCH_GATE_Z).toBeGreaterThan(SKYWATCH_CLIMB_Z);
    expect(SKYWATCH_GATE_Z).toBeLessThan(SKYWATCH_TOWER_POS[2]);
    expect(SKYWATCH_DECK_Y).toBe(140);
  });
});
