import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { HOME_CATEGORY, LAWYER_WORK_CATEGORIES, REST_CATEGORY, WORK_CATEGORIES, buildRoutines, destinationFor, roleFor } from '../social/npcRoutines';

const ids = new Set(ALL_CITY_PLACES.map((p) => p.id));
const byId = new Map(ALL_CITY_PLACES.map((p) => [p.id, p]));
const routines = buildRoutines(ALL_CITY_PLACES, 224);
const residents = routines.filter((r) => r.role === 'resident');
const lawyers = routines.filter((r) => r.role === 'lawyer');
const homeless = routines.filter((r) => r.role === 'homeless');

describe('residents', () => {
  it('give every resident a real home and a real workplace', () => {
    for (const r of residents) {
      expect(byId.get(r.homeId!)!.categoryLabel).toBe(HOME_CATEGORY);
      expect(WORK_CATEGORIES).toContain(byId.get(r.workId!)!.categoryLabel);
    }
  });

  it('spread workers across many workplaces', () => {
    expect(new Set(residents.map((r) => r.workId)).size).toBeGreaterThan(50);
  });
});

describe('civic roles', () => {
  it('include lawyers and homeless people in the city', () => {
    expect(lawyers.length).toBeGreaterThan(0);
    expect(homeless.length).toBeGreaterThan(0);
  });

  it('send lawyers to courts, government and business offices, from a real home', () => {
    for (const r of lawyers) {
      expect(byId.get(r.homeId!)!.categoryLabel).toBe(HOME_CATEGORY);
      expect(LAWYER_WORK_CATEGORIES).toContain(byId.get(r.workId!)!.categoryLabel);
    }
  });

  it('give homeless people no home and no workplace, and a public rest place', () => {
    for (const r of homeless) {
      expect(r.homeId).toBeNull();
      expect(r.workId).toBeNull();
      expect(byId.get(r.restId!)!.categoryLabel).toBe(REST_CATEGORY);
    }
  });

  it('keeps homeless people resting at their place all day', () => {
    const r = homeless[0];
    for (let h = 0; h < 24; h++) {
      expect(destinationFor(r, h + 0.5)).toEqual({ kind: 'rest', placeId: r.restId });
    }
  });

  it('assigns roles deterministically', () => {
    expect(roleFor(7)).toBe('homeless');
    expect(roleFor(13)).toBe('lawyer');
    expect(roleFor(8)).toBe('resident');
    expect(buildRoutines(ALL_CITY_PLACES, 224)).toEqual(routines);
  });
});

describe('daily destinations for residents', () => {
  const r = residents[0];

  it('sends a resident home in the small hours', () => {
    expect(destinationFor(r, 3)).toEqual({ kind: 'home', placeId: r.homeId });
  });

  it('sends a resident to work during the shift', () => {
    expect(destinationFor(r, r.shiftStart + 1)).toEqual({ kind: 'work', placeId: r.workId });
  });

  it('sends a resident to eat at lunch', () => {
    expect(destinationFor(r, r.shiftStart + 4.5)).toEqual({ kind: 'eat', placeId: r.lunchFoodId });
  });

  it('gives a real destination for every hour, wrapping outside 0 to 24', () => {
    for (let h = 0; h < 24; h++) expect(ids.has(destinationFor(r, h + 0.25).placeId)).toBe(true);
    expect(destinationFor(r, 27)).toEqual(destinationFor(r, 3));
  });
});
