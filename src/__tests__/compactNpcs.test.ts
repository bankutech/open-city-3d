import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validateRegion, type RegionPlan } from '../region/compactRegion';
import { buildWalkability, getPlatformTransform } from '../region/regionRuntime';
import {
  NPC_ATTRIBUTION,
  NPC_PERSONAL_SPACE_M,
  buildCompactNpcRoster,
  findNearestNpc,
  isRocketboxModel,
  matchClipActionKey,
  stepCompactNpc,
} from '../region/compactNpcs';

const plan = JSON.parse(readFileSync('public/models/blender/compact-region/layout.json', 'utf8')) as RegionPlan;
const services = validateRegion(plan);

describe('compact region rigged NPC system', () => {
  it('populates all three cities on walkable paths and keeps commuters safely off tracks', () => {
    const canWalk = buildWalkability(plan);
    const roster = buildCompactNpcRoster(plan, services);

    expect(NPC_ATTRIBUTION).toContain('https://tevy.dev');
    expect(NPC_ATTRIBUTION).toContain('Microsoft Rocketbox');
    expect(matchClipActionKey('Idle')).toBe('idle');
    expect(matchClipActionKey('Walk')).toBe('walk');
    expect(matchClipActionKey('Wave')).toBe('wave');
    expect(matchClipActionKey('Talk')).toBe('talk');
    expect(matchClipActionKey('Phone')).toBe('phone');
    expect(isRocketboxModel('arjun_smart')).toBe(true);
    expect(isRocketboxModel('priya_casual')).toBe(true);
    expect(isRocketboxModel('civilian_a')).toBe(false);
    expect(roster.some((a) => a.modelId === 'arjun_smart')).toBe(true);
    expect(roster.some((a) => a.modelId === 'priya_casual')).toBe(true);
    expect(roster.length).toBeGreaterThanOrEqual(24);
    expect(roster.some((a) => a.city === 'freecity')).toBe(true);
    expect(roster.some((a) => a.city === 'harbor')).toBe(true);
    expect(roster.some((a) => a.city === 'hillcrest')).toBe(true);

    for (const a of roster) {
      expect(a.heightM).toBeGreaterThanOrEqual(1.65);
      expect(a.heightM).toBeLessThanOrEqual(1.85);
      if (a.level === 'surface') {
        expect(canWalk(a.x, a.z, 0.45)).toBe(true);
      } else {
        const svc = a.level === 'T1' ? services[0] : services[1];
        const stopIdx = Number(a.id.split('-').pop());
        const plat = getPlatformTransform(svc, stopIdx, 'right');
        const distFromTrack = Math.hypot(a.x - plat.trackX, a.z - plat.trackZ);
        expect(distFromTrack).toBeGreaterThan(2.5);
      }
    }
  });

  it('advances walking, respects personal space, and triggers wave on greeting', () => {
    const roster = buildCompactNpcRoster(plan, services);
    const walker = roster.find((a) => a.level === 'surface' && a.anim === 'walk')!;
    const startX = walker.x;
    const startZ = walker.z;

    for (let i = 0; i < 40; i++) {
      stepCompactNpc(walker, 0.05, roster);
    }
    expect(Math.hypot(walker.x - startX, walker.z - startZ)).toBeGreaterThan(0.5);

    const a = { ...walker, id: 'p1', x: 0, z: 0 };
    const b = { ...walker, id: 'p2', x: 0.4, z: 0 };
    stepCompactNpc(a, 0.1, [a, b]);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0);
    expect(NPC_PERSONAL_SPACE_M).toBeGreaterThan(1);

    const near = findNearestNpc([a], 1, a.y, 0, 'surface', 4);
    expect(near?.id).toBe('p1');
    a.waveTimer = 1.5;
    stepCompactNpc(a, 0.1, [a]);
    expect(a.anim).toBe('wave');
    expect(a.currentSpeed).toBe(0);
  });
});
