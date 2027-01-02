import { describe, expect, it } from 'vitest';
import {
  DOOR_TIME_S,
  LIFT_BUILDINGS,
  LIFT_BUILDING_IDS,
  PERSONAL_HQ_FLOOR_COUNT,
  canEnterLift,
  canExitLift,
  createElevator,
  floorLocalY,
  getLiftCarLocalY,
  getLiftDoorRatio,
  requestFloor,
  tickElevator,
  travelSeconds,
} from '../region/elevatorBank';

describe('compact region dual elevator banks (4 landmarks)', () => {
  it('spans all approved floors monotonically for all 4 landmarks', () => {
    expect(LIFT_BUILDING_IDS).toEqual([
      'personal-hq',
      'open-university',
      'tech-campus',
      'ai-research-center',
    ]);
    for (const id of LIFT_BUILDING_IDS) {
      const spec = LIFT_BUILDINGS[id];
      for (let f = 1; f < spec.floors; f++) {
        expect(floorLocalY(f + 1, id)).toBeGreaterThan(floorLocalY(f, id) + 3);
      }
      expect(floorLocalY(1, id)).toBeCloseTo(spec.baseLocalY, 2);
    }
    expect(LIFT_BUILDINGS['personal-hq'].floors).toBe(13);
    expect(LIFT_BUILDINGS['open-university'].floors).toBe(15);
    expect(LIFT_BUILDINGS['tech-campus'].floors).toBe(18);
    expect(LIFT_BUILDINGS['ai-research-center'].floors).toBe(40);
  });

  it('runs two independent cars, closes doors, moves smoothly, blocks exit, arrives, and reopens', () => {
    let liftA = createElevator(PERSONAL_HQ_FLOOR_COUNT, 1);
    let liftB = createElevator(PERSONAL_HQ_FLOOR_COUNT, 6);

    expect(canEnterLift(liftA, 1).ok).toBe(true);
    expect(canEnterLift(liftB, 1).ok).toBe(false);

    liftA = requestFloor(liftA, 8);
    expect(liftA.phase).toBe('closing');
    expect(canExitLift(liftA).ok).toBe(false);

    liftA = tickElevator(liftA, DOOR_TIME_S + 0.05);
    expect(liftA.phase).toBe('moving');
    expect(getLiftDoorRatio(liftA)).toBe(0);
    expect(canExitLift(liftA).ok).toBe(false);

    const midY = getLiftCarLocalY(tickElevator(liftA, travelSeconds(1, 8) * 0.5));
    expect(midY).toBeGreaterThan(floorLocalY(1));
    expect(midY).toBeLessThan(floorLocalY(8));

    liftA = tickElevator(liftA, travelSeconds(1, 8) + 0.05);
    expect(liftA.phase).toBe('opening');
    expect(liftA.floor).toBe(8);
    expect(canExitLift(liftA).ok).toBe(false);

    liftA = tickElevator(liftA, DOOR_TIME_S + 0.1);
    expect(liftA.phase).toBe('idle');
    expect(getLiftDoorRatio(liftA)).toBe(1);
    expect(canExitLift(liftA).ok).toBe(true);

    expect(liftB.floor).toBe(6);
    expect(liftB.phase).toBe('idle');
  });

  it('blocks lift entry when far away and blocks shortcuts while inside a lift', async () => {
    const { useCompactRegionStore } = await import('../region/useCompactRegionStore');
    const store = useCompactRegionStore.getState();
    useCompactRegionStore.setState({
      journey: null,
      insideLift: null,
      activeBuildingFloor: 1,
      playerPos: [0, 0, 0],
    });
    expect(store.enterLift('A')).toBe(false);
    expect(store.visitPersonalHqLifts()).toBe(true);
    expect(store.enterLift('A')).toBe(true);
    expect(store.visitPersonalHqLifts()).toBe(false);
    useCompactRegionStore.setState({ insideLift: null });
  });
});
