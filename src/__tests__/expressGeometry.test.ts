import { describe, expect, it } from 'vitest';
import { buildExpressFromCore, arcPositionOf, frameAt } from '../freecity/expressService';
import { platformPlacements, PLATFORM_OFFSET_M } from '../freecity/expressGeometry';
import { distPointPolyline } from '../freecity/geom';

const { track, stations } = buildExpressFromCore(17);
const arcs = stations.map((st) => arcPositionOf(track.pts, st.x, st.z));
const platforms = platformPlacements(track.pts, stations, arcs);

describe('express platforms', () => {
  it('places a platform on both sides of every station', () => {
    expect(platforms).toHaveLength(stations.length * 2);
    for (let i = 0; i < stations.length; i++) {
      const pair = platforms.filter((p) => p.stationIndex === i);
      expect(pair.map((p) => p.side).sort()).toEqual(['left', 'right']);
    }
  });

  it('keeps every platform clear of the track', () => {
    for (const p of platforms) {
      expect(distPointPolyline(p.cx, p.cz, track.pts)).toBeGreaterThanOrEqual(PLATFORM_OFFSET_M - 0.5);
    }
  });

  it('sits beside its own station, not far away', () => {
    for (const p of platforms) {
      const st = stations[p.stationIndex];
      expect(Math.hypot(p.cx - st.x, p.cz - st.z)).toBeCloseTo(PLATFORM_OFFSET_M, 3);
    }
  });

  it('puts the right platform on the right of travel and the left platform on the left', () => {
    for (const p of platforms) {
      const f = frameAt(track.pts, arcs[p.stationIndex]);
      const cross = f.headingX * (p.cz - f.z) - f.headingZ * (p.cx - f.x);
      expect(p.side === 'right' ? cross : -cross).toBeGreaterThan(0);
    }
  });
});
