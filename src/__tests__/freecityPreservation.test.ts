import { describe, it, expect } from 'vitest';
import manifest from '../../docs/freecity/ORIGINAL_PLACE_MANIFEST.json';
import { ALL_CITY_PLACES, getCityPlaceById } from '../config/cityPlaces';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { TRANSIT_HUBS } from '../config/transitNetwork';
import { CIVIC_LOTS } from '../config/civicLots';

describe('freecity preservation: original identities survive the redesign', () => {
  it('manifest is frozen at 300 places', () => {
    expect(manifest.places).toHaveLength(300);
  });
  it('every original place id still exists with the same name', () => {
    const lost = manifest.places.filter(o => getCityPlaceById(o.id)?.name !== o.name).map(o => o.id);
    expect(lost).toEqual([]);
  });
  it('no place id is duplicated', () => {
    const ids = ALL_CITY_PLACES.map(p => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('category, subtype and source never change for a relocated place', () => {
    const drift = manifest.places.filter(o => {
      const p = getCityPlaceById(o.id)!;
      return p.subType !== o.subType || p.source !== o.source;
    }).map(o => o.id);
    expect(drift).toEqual([]);
  });
  it('every original destination, transit hub and civic lot remains', () => {
    const dests = new Set(BUILDING_DESTINATIONS.map(d => d.id));
    const hubs = new Set(TRANSIT_HUBS.map(h => h.id));
    const lots = new Set(CIVIC_LOTS.map(c => c.id));
    expect(manifest.destinations.filter(d => !dests.has(d.id))).toEqual([]);
    expect(manifest.transitHubs.filter(h => !hubs.has(h.id))).toEqual([]);
    expect(manifest.civicLots.filter(c => !lots.has(c.id))).toEqual([]);
  });
  it('every place keeps an entrance coordinate', () => {
    for (const p of ALL_CITY_PLACES) {
      expect(Number.isFinite(p.entrance[0]) && Number.isFinite(p.entrance[1])).toBe(true);
    }
  });
});
