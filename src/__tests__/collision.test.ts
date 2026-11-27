import { describe, expect, it } from 'vitest';
import { getCityBlueprint } from '../world/cityData';
import {
  clampCameraSpringArm,
  pushOutOfCircle,
  queryNearbyColliders,
  resolveWorldMovement,
} from '../physics/cityCollision';

const { props, buildings } = getCityBlueprint();

describe('city collision', () => {
  it('stops the player at a palm tree instead of letting them pass through', () => {
    const palm = props.find((p) => p.kind === 'palm' && Math.abs(p.x) < 300 && p.z > -200 && p.z < 300)!;
    let x = palm.x - 6;
    const z = palm.z;
    for (let i = 0; i < 400; i++) [x] = resolveWorldMovement(x + 0.05, z, 0.55, 0);
    expect(x).toBeLessThan(palm.x);
  });

  it('stops the player at a building wall', () => {
    const b = buildings[0];
    let x = b.x - b.w / 2 - 4;
    for (let i = 0; i < 200; i++) [x] = resolveWorldMovement(x + 0.1, b.z, 0.55, 0);
    expect(x).toBeLessThanOrEqual(b.x - b.w / 2 + 1e-6);
  });

  it('camera ignores trees but not buildings', () => {
    const palm = props.find((p) => p.kind === 'palm' && Math.abs(p.x) < 300 && p.z > -200 && p.z < 300)!;
    const [cx] = clampCameraSpringArm(palm.x - 4, 1.5, palm.z, palm.x + 4, 1.5, palm.z);
    expect(cx).toBeCloseTo(palm.x + 4, 6);
  });

  it('spatial queries never return duplicates', () => {
    const ids = queryNearbyColliders(0, 0, 200).map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('pushOutOfCircle separates two circles to their combined radius', () => {
    const [x, z] = pushOutOfCircle(0, 0, 0.55, 1, 0, 2.0);
    expect(Math.hypot(x - 1, z)).toBeCloseTo(2.55, 6);
  });
});
