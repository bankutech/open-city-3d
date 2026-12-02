import { describe, expect, it } from 'vitest';
import { circuitCentreline, insideRaceBounds, loopLength, minTurnRadius, longestStraight, selfIntersections } from '../freecity/raceCircuit';

const loop = circuitCentreline(3);

describe('race circuit geometry', () => {
    it('is a single closed loop that never crosses itself', () => {
        expect(selfIntersections(loop)).toBe(0);
    });

    it('fits inside the raceway peninsula with the kerb and runoff margin', () => {
        expect(insideRaceBounds(loop)).toBe(true);
    });

    it('is a realistic compact lap length for the site', () => {
        const len = loopLength(loop);
        expect(len).toBeGreaterThan(700);
        expect(len).toBeLessThan(1500);
    });

    it('has no corner tighter than a real hairpin allows', () => {
        expect(minTurnRadius(loop)).toBeGreaterThan(9);
    });

    it('has a main straight long enough to race on', () => {
        expect(longestStraight(loop)).toBeGreaterThan(200);
    });
});

import { INITIAL_PARKED_VEHICLES } from '../config/cityLayout';
import { distPointPolyline } from '../freecity/geom';
describe('placed racing cars sit on the new circuit', () => {
    it('keeps every racing car on the road surface', () => {
        const racers = INITIAL_PARKED_VEHICLES.filter((v) => ['drift', 'motorcycle'].includes(v.vehicleClass as string) && v.id.startsWith('car-raceway-'));
        expect(racers.length).toBeGreaterThan(0);
        for (const v of racers) {
            expect(distPointPolyline(v.position[0], v.position[2], loop), v.id).toBeLessThan(11);
        }
    });
});
