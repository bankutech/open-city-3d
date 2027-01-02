import { expect, it } from 'vitest';
import { minimapZoom, tripSummary } from '../navigation/tripDisplay';

it('formats long routes and arrival distances', () => {
    expect(tripSummary(18400, 960)).toBe('18.4 km · 16 min');
    expect(tripSummary(95, 12)).toBe('95 m · 12 s');
    expect(tripSummary(-1, -1)).toBe('0 m · 0 s');
});

it('keeps parking zoom stable and bounds highway zoom', () => {
    expect(minimapZoom(-10)).toBe(minimapZoom(0));
    expect(minimapZoom(80)).toBeLessThan(minimapZoom(15));
    expect(minimapZoom(220)).toBe(minimapZoom(120));
});
