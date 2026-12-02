import { describe, expect, it } from 'vitest';
import { EXPRESS, EXPRESS_PLATFORMS, expressStateAt, carCentreAt, PLATFORM_TOP_Y } from '../freecity/expressRuntime';
import { boardingOpportunity, exitPointOn } from '../freecity/expressBoarding';
import { distPointPolyline } from '../freecity/geom';
import { TRAIN_CAR_WIDTH } from '../freecity/expressRuntime';
import { frameAt } from '../freecity/expressService';

const dwellMid = (stationIndex: number) => {
  const ph = EXPRESS.schedule.phases.find((p) => p.kind === 'dwell' && p.stationIndex === stationIndex)!;
  return (ph.t0 + ph.t1) / 2;
};

describe('express boarding', () => {
  it('allows boarding from the right-hand platform while doors are open', () => {
    const st = expressStateAt(dwellMid(1));
    const right = EXPRESS_PLATFORMS.find((p) => p.stationIndex === 1 && p.side === 'right')!;
    expect(boardingOpportunity(EXPRESS_PLATFORMS, st, right.cx, right.cz)?.stationIndex).toBe(1);
  });

  it('allows boarding from the left-hand platform too', () => {
    const st = expressStateAt(dwellMid(1));
    const left = EXPRESS_PLATFORMS.find((p) => p.stationIndex === 1 && p.side === 'left')!;
    expect(boardingOpportunity(EXPRESS_PLATFORMS, st, left.cx, left.cz)?.stationIndex).toBe(1);
  });

  it('refuses boarding while the train is moving', () => {
    const ph = EXPRESS.schedule.phases.find((p) => p.kind === 'dwell' && p.stationIndex === 1)!;
    const moving = expressStateAt(ph.t1 + 3);
    const right = EXPRESS_PLATFORMS.find((p) => p.stationIndex === 1 && p.side === 'right')!;
    expect(boardingOpportunity(EXPRESS_PLATFORMS, moving, right.cx, right.cz)).toBeNull();
  });

  it('refuses boarding at the wrong station', () => {
    const st = expressStateAt(dwellMid(1));
    const other = EXPRESS_PLATFORMS.find((p) => p.stationIndex === 3 && p.side === 'right')!;
    expect(boardingOpportunity(EXPRESS_PLATFORMS, st, other.cx, other.cz)).toBeNull();
  });

  it('refuses boarding from the track itself and from far away', () => {
    const st = expressStateAt(dwellMid(1));
    const f = frameAt(EXPRESS.track.pts, EXPRESS.schedule.stations[1].s);
    expect(boardingOpportunity(EXPRESS_PLATFORMS, st, f.x, f.z)).toBeNull();
    const far = EXPRESS_PLATFORMS.find((p) => p.stationIndex === 1)!;
    expect(boardingOpportunity(EXPRESS_PLATFORMS, st, far.cx + 200, far.cz)).toBeNull();
  });

  it('puts the exit point on the platform, clear of the car, never on the track', () => {
    const right = EXPRESS_PLATFORMS.find((p) => p.stationIndex === 2 && p.side === 'right')!;
    const exit = exitPointOn(right);
    expect(exit.y).toBe(PLATFORM_TOP_Y);
    expect(distPointPolyline(exit.x, exit.z, EXPRESS.track.pts)).toBeGreaterThan(TRAIN_CAR_WIDTH / 2 + 3);
  });

  it('keeps the car centre on the track for the whole timetable', () => {
    for (let t = 0; t < EXPRESS.schedule.period; t += 5) {
      const c = carCentreAt(expressStateAt(t).s);
      expect(distPointPolyline(c.x, c.z, EXPRESS.track.pts)).toBeLessThan(0.5);
    }
  });
});

import { exitPlatformFor } from '../freecity/expressBoarding';
describe('express exit', () => {
  it('lets a passenger leave at any stop with doors open, on the side they boarded', () => {
    const at3 = expressStateAt(dwellMid(3));
    const exitPlat = exitPlatformFor(EXPRESS_PLATFORMS, at3, 'left');
    expect(exitPlat?.stationIndex).toBe(3);
    expect(exitPlat?.side).toBe('left');
  });

  it('does not allow leaving while the train is moving', () => {
    const ph = EXPRESS.schedule.phases.find((p) => p.kind === 'dwell' && p.stationIndex === 2)!;
    expect(exitPlatformFor(EXPRESS_PLATFORMS, expressStateAt(ph.t1 + 4), 'right')).toBeNull();
  });
});
