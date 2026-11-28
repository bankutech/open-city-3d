import { describe, expect, it } from 'vitest';
import { CINEMA_QUICK_SPOTS } from '../interiors/cinemaLayout';
import { buildUniversitySeats, type UniversityFloorId } from '../interiors/university/universityConfig';
import { getBuildingSeats } from '../utils/seating';

// Seat IDs are the keys the interaction system uses to sit a player down.
// A duplicate or a dangling reference would sit the player in the wrong seat
// or nowhere at all.
describe('seat ID integrity', () => {
  const cinemaSeats = getBuildingSeats('grand-cinema', 0);

  it('gives every cinema seat a unique ID', () => {
    const ids = cinemaSeats.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps every cinema quick-spot seat reference pointing at a real seat', () => {
    const ids = new Set(cinemaSeats.map((s) => s.id));
    for (const spot of CINEMA_QUICK_SPOTS) {
      if (spot.seatId === undefined) continue;
      expect(ids.has(spot.seatId), `${spot.label} -> ${spot.seatId}`).toBe(true);
    }
  });

  it('gives every university seat a unique ID on each floor', () => {
    for (const floor of [0, 1, 2] as UniversityFloorId[]) {
      const ids = buildUniversitySeats(floor).map((s) => s.id);
      expect(new Set(ids).size, `floor ${floor}`).toBe(ids.length);
    }
  });
});
