import { describe, expect, it } from 'vitest';
import { AIRPORT_ELEMENTS, airportElementsOfKind, airportIsConnected, taxiGraphComponents, validateAirportLayout } from '../freecity/airportLayout';
import { AIRPORT_SPEC } from '../freecity/worldSpec';

describe('airport layout', () => {
  it('has no taxi surface crossing a runway and nothing leaves the platform', () => {
    expect(validateAirportLayout()).toEqual([]);
  });

  it('builds one runway strip per spec runway at the spec width and span', () => {
    const runways = airportElementsOfKind('runway');
    expect(runways).toHaveLength(AIRPORT_SPEC.runways.length);
    for (const spec of AIRPORT_SPEC.runways) {
      const strip = runways.find((r) => r.id === spec.id)!;
      expect(strip.obb.w).toBe(spec.width);
      expect(strip.obb.d).toBe(Math.abs(spec.b[1] - spec.a[1]));
      expect(strip.obb.cz).toBeCloseTo((spec.a[1] + spec.b[1]) / 2, 6);
    }
  });

  it('connects every runway and every stand into one taxi network', () => {
    expect(airportIsConnected()).toBe(true);
    const components = taxiGraphComponents();
    expect(components).toHaveLength(1);
    const ids = components[0];
    for (const rw of airportElementsOfKind('runway')) expect(ids).toContain(rw.id);
    for (const st of airportElementsOfKind('stand')) expect(ids).toContain(st.id);
  });

  it('keeps the element ids unique', () => {
    const ids = AIRPORT_ELEMENTS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
