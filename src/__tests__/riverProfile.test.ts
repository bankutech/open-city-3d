import { describe, expect, it } from 'vitest';
import { WATERCOURSES } from '../freecity/worldSpec';
import { distanceToRiver, riverBankHeight, riverCentreline } from '../freecity/riverProfile';

const RIVER = 'river-lakeside-outflow';
const control = WATERCOURSES.find((w) => w.id === RIVER)!;
const centre = riverCentreline(RIVER);

describe('river profile', () => {
  it('meanders: the centreline has many more points than the control polyline', () => {
    expect(centre.length).toBeGreaterThan(control.pts.length * 6);
  });

  it('stays in the original river corridor', () => {
    for (const s of centre) {
      let nearest = Infinity;
      for (const [cx, cz] of control.pts) nearest = Math.min(nearest, Math.hypot(s.x - cx, s.z - cz));
      expect(nearest).toBeLessThan(80);
    }
  });

  it('varies in width along its length', () => {
    const widths = centre.map((s) => s.width);
    expect(Math.max(...widths) - Math.min(...widths)).toBeGreaterThan(4);
  });

  it('is water inside its width and rises up the bank outside it', () => {
    const s = centre[Math.floor(centre.length / 2)];
    const d = distanceToRiver(centre, s.x, s.z);
    expect(d.d).toBeLessThan(0.01);
    expect(riverBankHeight(0, s.width)).toBeCloseTo(-2.2, 6);
    expect(riverBankHeight(s.width / 2 + 10, s.width)).toBeGreaterThan(-2.2 + 2);
  });

  it('is deterministic for a given seed', () => {
    expect(riverCentreline(RIVER, 7)).toEqual(centre);
  });
});
