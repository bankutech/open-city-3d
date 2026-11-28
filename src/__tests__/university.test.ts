import { describe, expect, it, vi } from 'vitest';

vi.mock('zustand', async (importOriginal) => {
  const actual = await importOriginal<typeof import('zustand')>();
  return {
    ...actual,
    create: ((...args: unknown[]) => {
      const created = (actual.create as (...a: unknown[]) => unknown)(...args);
      if (typeof created === 'function' && !('getState' in created)) {
        return (fn: unknown) => {
          const store = (created as (f: unknown) => ((s?: (st: unknown) => unknown) => unknown) & { getState: () => unknown })(fn);
          const hook = (sel?: (st: unknown) => unknown) =>
            typeof sel === 'function' ? sel(store.getState()) : store.getState();
          return Object.assign(hook, store);
        };
      }
      const store = created as ((s?: (st: unknown) => unknown) => unknown) & { getState: () => unknown };
      const hook = (sel?: (st: unknown) => unknown) =>
        typeof sel === 'function' ? sel(store.getState()) : store.getState();
      return Object.assign(hook, store);
    }) as typeof actual.create,
  };
});

import {
  buildUniversityColliders,
  getRoomAtPosition,
  getUniversityFloorY,
  getUniversityQualityProfile,
  isUniversityRoomVisible,
  LECTURE_HALL_TIERS,
  resolveUniversityCollision,
  UNI_BUILDING,
  UNIVERSITY_FLOORS,
} from '../interiors/university/universityConfig';
import { getBuildingSeats } from '../utils/seating';
import { useGameStore } from '../store/useGameStore';

describe('Open University 3-floor campus building architecture & interactions', () => {
  it('defines a 3-floor 60x30 campus layout with Lecture Hall (120 seats), 30-seat Classrooms, Library, Seminars, and 5 Faculty Offices', () => {
    expect(UNI_BUILDING.width).toBe(60);
    expect(UNI_BUILDING.depth).toBe(30);
    expect(Object.keys(UNIVERSITY_FLOORS)).toHaveLength(3);

    const floor0Seats = getBuildingSeats('open-university', 0);
    const lectureSeats = floor0Seats.filter((s) => s.id.startsWith('uni-lh-'));
    expect(lectureSeats).toHaveLength(120);

    // Preserve all 12 legacy Classroom seat IDs `uni-${x}-${z}`
    for (const lz of [-2, 2.5, 7]) {
      for (const lx of [-6, -2, 2, 6]) {
        expect(floor0Seats.some((s) => s.id === `uni-${lx}-${lz}`)).toBe(true);
      }
    }

    // Standard classrooms have 30 seats
    const class202Seats = getBuildingSeats('open-university', 1).filter((s) =>
      s.id.startsWith('u-f1-class-202-chair-'),
    );
    expect(class202Seats).toHaveLength(30);

    // 5 faculty offices on Floor 2
    const facultyRooms = UNIVERSITY_FLOORS[2].rooms.filter((r) => r.type === 'faculty-office');
    expect(facultyRooms).toHaveLength(5);
    expect(facultyRooms.every((r) => r.facultyName?.startsWith('Dr.') && r.department)).toBe(true);
  });

  it('blocks closed doorways, passes through open doors freely, and climbs tiered lecture hall smoothly', () => {
    const closedCols = buildUniversityColliders(0, {});
    const [bx, bz] = resolveUniversityCollision(-1.8, -2.2, 0.38, closedCols);
    // Player is kept clear of closed Classroom 101 door
    expect(Math.abs(bz + 2.2)).toBeGreaterThanOrEqual(0.45);
    expect(bx).toBeCloseTo(-1.8, 3);

    const openCols = buildUniversityColliders(0, { 'door-101-main': true });
    const [ox, oz] = resolveUniversityCollision(-1.8, -2.2, 0.38, openCols);
    // Open doorway (1.04m wide) lets 0.38m-radius player pass freely
    expect(ox).toBeCloseTo(-1.8, 3);
    expect(oz).toBeCloseTo(-2.2, 3);

    // Lecture hall flat row tiers & sloped center aisle climb smoothly from row 1 to row 8
    const yFrontRow = getUniversityFloorY(0, -23.5, LECTURE_HALL_TIERS.firstRowZ);
    const yBackRow = getUniversityFloorY(
      0,
      -23.5,
      LECTURE_HALL_TIERS.firstRowZ + 7 * LECTURE_HALL_TIERS.rowPitch,
    );
    expect(yFrontRow).toBeCloseTo(0, 3);
    expect(yBackRow).toBeCloseTo(7 * LECTURE_HALL_TIERS.stepRise, 3);

    const yAisleStart = getUniversityFloorY(0, -20.8, LECTURE_HALL_TIERS.firstRowZ - 0.8);
    const yAisleMid = getUniversityFloorY(0, -20.8, LECTURE_HALL_TIERS.firstRowZ + 3.5 * LECTURE_HALL_TIERS.rowPitch);
    expect(yAisleStart).toBeCloseTo(0, 3);
    expect(yAisleMid).toBeGreaterThan(0.5);
  });

  it('tracks live room + floor HUD labels, culls distant rooms by quality tier, and supports elevator transitions', () => {
    const lobbyHit = getRoomAtPosition(0, 0, 10);
    expect(lobbyHit.hudLabel).toBe('Main Lobby · Ground Floor');

    const lectureHit = getRoomAtPosition(0, -20, 0);
    expect(lectureHit.hudLabel).toBe('Lecture Hall A · Ground Floor');

    const libRoom = UNIVERSITY_FLOORS[1].rooms.find((r) => r.id === 'u-f1-library')!;
    const wcRoom = UNIVERSITY_FLOORS[1].rooms.find((r) => r.id === 'u-f1-restroom')!;
    expect(isUniversityRoomVisible(wcRoom, libRoom, 'LOW')).toBe(false);
    expect(isUniversityRoomVisible(libRoom, libRoom, 'LOW')).toBe(true);

    const low = getUniversityQualityProfile('LOW');
    const high = getUniversityQualityProfile('HIGH');
    expect(low.shadowMapSize).toBe(512);
    expect(high.shadowMapSize).toBe(2048);
    expect(low.activeLightCount).toBeLessThan(high.activeLightCount);

    vi.useFakeTimers();
    try {
      useGameStore.setState({ activeInteriorId: 'open-university', universityFloor: 0, elevatorMoving: false });
      useGameStore.getState().rideUniversityFloor(1, 'elevator');
      expect(useGameStore.getState().elevatorMoving).toBe(true);
      vi.advanceTimersByTime(650);
      expect(useGameStore.getState().universityFloor).toBe(1);
      expect(useGameStore.getState().elevatorMoving).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
