import { expect, it } from 'vitest';
import { conditionAfterImpact, tractionFactor } from '../vehicles/roadResponse';

it('ignores glancing contact and bounds severe impact damage', () => {
    expect(conditionAfterImpact(100, 0.18)).toBe(100);
    expect(conditionAfterImpact(100, 0.5)).toBe(91);
    expect(conditionAfterImpact(100, 1)).toBe(64);
    expect(conditionAfterImpact(20, 1)).toBe(0);
});

it('reduces grip progressively while retaining control', () => {
    expect(tractionFactor('clear', 100)).toBe(1);
    expect(tractionFactor('rain', 100)).toBeLessThan(1);
    expect(tractionFactor('storm', 100)).toBeLessThan(tractionFactor('rain', 100));
    expect(tractionFactor('storm', 10)).toBeLessThan(tractionFactor('storm', 100));
    expect(tractionFactor('storm', 0)).toBeGreaterThan(0.5);
});
