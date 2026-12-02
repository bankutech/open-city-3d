import { describe, expect, it } from 'vitest';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { buildCoreNetwork } from '../freecity/coreNetwork';
import { buildCorePlots } from '../freecity/corePlots';
import { CIRCLE_FEATURES, RECT_FEATURES, clearOfAllFeatures } from '../freecity/worldFeatures';

const places = ALL_CITY_PLACES.map((p) => [p.position[0], p.position[2]] as const);

describe('world features stay clear of the core plan', () => {
  const roads = buildCoreNetwork(17);
  const plots = buildCorePlots(roads, places, 41);

  it('keeps every plot clear of the airport, raceway and island', () => {
    for (const p of plots) expect(clearOfAllFeatures(p), p.id).toBe(true);
  });

  it('keeps every core road away from the airport and raceway', () => {
    for (const f of RECT_FEATURES) {
      for (const r of roads) {
        for (const [x, z] of r.pts) {
          const b = f.box;
          const inside = Math.abs(x - b.cx) < b.w / 2 && Math.abs(z - b.cz) < b.d / 2;
          expect(inside, `${r.id} enters ${f.id}`).toBe(false);
        }
      }
    }
  });

  it('keeps the island as a real offshore feature away from the core', () => {
    for (const f of CIRCLE_FEATURES) {
      expect(Math.hypot(f.cx, f.cz)).toBeGreaterThan(540);
    }
  });
});
