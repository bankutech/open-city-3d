import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import {
  BANK_SERVICE_SUBTYPES,
  OUTDOOR_ONLY_SUBTYPES,
  canEnterPlaceInterior,
  getPlaceActions,
  type PlaceActionId,
} from '../config/placeActions';
import { shopForSubType } from '../economy/shopStock';

const KNOWN: PlaceActionId[] = ['set-route', 'fast-travel', 'enter-interior', 'open-shop', 'bank-services', 'recreation', 'services'];

describe('place action registry across all 209 named places', () => {
  it('every place offers GPS route and fast travel', () => {
    for (const p of ALL_CITY_PLACES) {
      const a = getPlaceActions(p);
      expect(a).toContain('set-route');
      expect(a).toContain('fast-travel');
    }
  });

  it('only known, implemented action ids are produced', () => {
    for (const p of ALL_CITY_PLACES) {
      for (const id of getPlaceActions(p)) expect(KNOWN).toContain(id);
    }
  });

  it('every landmark and every enclosed building supports entering its interior, while outdoor-only venues stay outdoors', () => {
    for (const p of ALL_CITY_PLACES) {
      const can = getPlaceActions(p).includes('enter-interior');
      expect(can).toBe(canEnterPlaceInterior(p));
      if (p.source === 'landmark') {
        expect(can).toBe(true);
      } else if (OUTDOOR_ONLY_SUBTYPES.has(p.subType) || !p.solidCollider) {
        expect(can).toBe(false);
      } else {
        expect(can).toBe(true);
      }
    }
  });

  it('shop actions are offered exactly at places with a shop type', () => {
    for (const p of ALL_CITY_PLACES) {
      expect(getPlaceActions(p).includes('open-shop')).toBe(shopForSubType(p.subType) !== null);
    }
  });

  it('City Grocery is a grocery shop', () => {
    const city = ALL_CITY_PLACES.find((p) => p.id === 'city-grocery');
    expect(city && shopForSubType(city.subType)).toBe('grocery');
  });

  it('bank services are offered at exactly the bank-service subtypes', () => {
    for (const p of ALL_CITY_PLACES) {
      expect(getPlaceActions(p).includes('bank-services')).toBe(BANK_SERVICE_SUBTYPES.has(p.subType));
    }
  });

  it('over 150 enclosed or serviced places offer interactive building/facility actions beyond navigation', () => {
    const interactive = ALL_CITY_PLACES.filter((p) => getPlaceActions(p).length > 2);
    expect(interactive.length).toBeGreaterThan(150);
  });

  it('petrol stations, car wash bays, parking buildings, street shops, and local markets are enterable', () => {
    for (const st of ['petrol-pump', 'ev-charging', 'car-wash', 'parking-building', 'street-shop', 'local-market']) {
      const sample = ALL_CITY_PLACES.find((p) => p.subType === st);
      expect(sample, `Missing place for subType ${st}`).toBeDefined();
      expect(canEnterPlaceInterior(sample!), `Expected ${st} to be enterable`).toBe(true);
    }
    const petrol = ALL_CITY_PLACES.find((p) => p.id === 'fac-north-petrol-pump')!;
    expect(getPlaceActions(petrol)).toContain('enter-interior');
    expect(getPlaceActions(petrol)).toContain('services');
    expect(getPlaceActions(petrol)).toContain('open-shop');
  });
});
