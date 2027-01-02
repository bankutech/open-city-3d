import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { validateRegion, type RegionPlan } from '../region/compactRegion';
import {
  AIRPORT_CONNECTORS,
  COACH_SPECS,
  T1_TRACK_Y,
  T2_TRACK_Y,
  buildWalkability,
  canBoardAtStop,
  getCenteredTrainArc,
  getConsistFrames,
  getDisembarkPose,
  getJourneyCameraPose,
  getPlatformTransform,
  getServiceTelemetry,
  isPointOnPlatform,
  t2SegmentKind,
} from '../region/regionRuntime';
import { projectToMiniMap } from '../region/CompactMiniMap';
import { useCompactRegionStore } from '../region/useCompactRegionStore';

const plan = JSON.parse(readFileSync('public/models/blender/compact-region/layout.json', 'utf8')) as RegionPlan;
const [t1, t2] = validateRegion(plan);

describe('compact region runtime', () => {
  beforeEach(() => {
    useCompactRegionStore.setState({
      journey: null,
      playerLevel: 'surface',
      activeStopIndex: 0,
      telemetry: { T1: null, T2: null },
      toast: null,
      reducedMotion: false,
      lowGraphics: false,
    });
  });

  it('preserves exact approved route IDs and stop counts', () => {
    expect(t1.id).toBe('T1');
    expect(t1.stops.length).toBe(8);
    expect(t1.stops[0].id).toBe('metro-fac-meridian-rail-junction');
    expect(t1.stops[7].id).toBe('metro-harbor-civic-regional-railway-station');

    expect(t2.id).toBe('T2');
    expect(t2.stops.length).toBe(3);
    expect(t2.stops[0].id).toBe('fac-meridian-rail-junction');
    expect(t2.stops[1].id).toBe('hillcrest-oldtown-regional-railway-station');
    expect(t2.stops[2].id).toBe('harbor-civic-regional-railway-station');
  });

  it('keeps airport access connectors walkable within finite bounds', () => {
    const canWalk = buildWalkability(plan);
    for (const c of AIRPORT_CONNECTORS) {
      const mx = (c.airportAccess[0] + c.existingRoadPoint[0]) / 2;
      const mz = (c.airportAccess[1] + c.existingRoadPoint[1]) / 2;
      expect(canWalk(mx, mz)).toBe(true);
    }
    expect(canWalk(plan.bounds.minX - 50, 0)).toBe(false);
    expect(canWalk(plan.bounds.maxX + 50, 0)).toBe(false);
  });

  it('aligns side platforms cleanly with zero track overlap for all stops', () => {
    for (const svc of [t1, t2]) {
      const spec = COACH_SPECS[svc.id];
      for (let i = 0; i < svc.stops.length; i++) {
        const plat = getPlatformTransform(svc, i, 'right');
        const distFromTrack = Math.hypot(plat.cx - plat.trackX, plat.cz - plat.trackZ);
        expect(distFromTrack).toBeCloseTo(spec.width / 2 + spec.platformGap + spec.platformWidth / 2, 3);
        expect(isPointOnPlatform(plat.cx, plat.cz, plat)).toBe(true);
        expect(isPointOnPlatform(plat.trackX, plat.trackZ, plat)).toBe(false);
        expect(plat.cy).toBeCloseTo(svc.id === 'T1' ? T1_TRACK_Y + 1.1 : T2_TRACK_Y + 1.1, 3);
      }
    }
  });

  it('keeps articulated consist cars inside track bounds during travel and reversal', () => {
    for (const svc of [t1, t2]) {
      const spec = COACH_SPECS[svc.id];
      for (const sampleTime of [0, svc.period * 0.15, svc.period * 0.5, svc.period * 0.85]) {
        const tel = getServiceTelemetry(svc, sampleTime, null);
        const centered = getCenteredTrainArc(svc, tel.arc);
        const cars = getConsistFrames(svc, centered, tel.direction);
        expect(cars).toHaveLength(spec.carCount);
        for (const car of cars) {
          expect(car.s).toBeGreaterThanOrEqual(0);
          expect(car.s).toBeLessThanOrEqual(svc.length);
          expect(car.y).toBe(spec.trackY);
        }
      }
    }
  });

  it('allows boarding only when stopped with doors open at the matching platform', () => {
    const dwellPhase = t2.phases.find((p) => p.dwell && p.from === 0)!;
    const movePhase = t2.phases.find((p) => !p.dwell && p.from === 0)!;
    const plat0 = getDisembarkPose(t2, 0);

    expect(canBoardAtStop(t2, dwellPhase.start + 1, 0, plat0.x, plat0.z).ok).toBe(true);
    expect(canBoardAtStop(t2, dwellPhase.start + 1, 1, plat0.x, plat0.z).ok).toBe(false);
    expect(canBoardAtStop(t2, movePhase.start + 2, 0, plat0.x, plat0.z).ok).toBe(false);
    expect(canBoardAtStop(t2, dwellPhase.start + 1, 0, plat0.x + 400, plat0.z).ok).toBe(false);
  });

  it('blocks in-transit teleports and moving disembarks, then exits to exact platform when stopped', () => {
    const store = useCompactRegionStore.getState();
    const dwell0 = t2.phases.find((p) => p.dwell && p.from === 0)!;
    const move0 = t2.phases.find((p) => !p.dwell && p.from === 0)!;
    const dwell1 = t2.phases.find((p) => p.dwell && p.from === 1)!;

    store.setTelemetry('T2', getServiceTelemetry(t2, dwell0.start + 1, 1));
    expect(store.boardTrain(t2, 0, 1, 'left')).toBe(true);

    expect(store.moveToStationPlatform(t1, 3)).toBe(false);
    expect(store.exitPlatformToSurface(t2, 0)).toBe(false);

    store.setTelemetry('T2', getServiceTelemetry(t2, move0.start + 3, 1));
    expect(store.disembarkTrain(t2)).toBe(false);

    store.setTelemetry('T2', getServiceTelemetry(t2, dwell1.start + 1, 1));
    expect(store.disembarkTrain(t2)).toBe(true);

    const after = useCompactRegionStore.getState();
    const expected = getDisembarkPose(t2, 1);
    expect(after.journey).toBeNull();
    expect(after.activeStopIndex).toBe(1);
    expect(after.playerPos[0]).toBeCloseTo(expected.x, 3);
    expect(after.playerPos[2]).toBeCloseTo(expected.z, 3);
  });

  it('anchors window, interior, and cinematic cameras and respects reduced motion', () => {
    const tel = getServiceTelemetry(t2, t2.period * 0.25, 2);
    const car = getConsistFrames(t2, getCenteredTrainArc(t2, tel.arc), tel.direction)[1];

    const win = getJourneyCameraPose('T2', car, 5.1, false, 'window', 'right', false, false);
    const winReduced = getJourneyCameraPose('T2', car, 5.1, false, 'window', 'right', true, false);
    const interior = getJourneyCameraPose('T2', car, 5.1, false, 'interior', 'right', false, false);
    const cine = getJourneyCameraPose('T2', car, 5.1, false, 'cinematic', 'right', false, false);

    expect(Math.hypot(win.position[0] - car.x, win.position[2] - car.z)).toBeLessThan(3);
    expect(winReduced.position[1]).toBeCloseTo(car.y + COACH_SPECS.T2.windowEyeOffsetY, 5);
    expect(Math.hypot(interior.position[0] - car.x, interior.position[2] - car.z)).toBeLessThan(COACH_SPECS.T2.length / 2);
    expect(Math.hypot(cine.position[0] - car.x, cine.position[2] - car.z)).toBeGreaterThan(15);
  });

  it('classifies T2 ridge crossings as tunnels and flat areas as viaducts', () => {
    expect(t2SegmentKind(-625, -720)).toBe('tunnel');
    expect(t2SegmentKind(410, -660)).toBe('tunnel');
    expect(t2SegmentKind(-1149, -132)).toBe('viaduct');
    expect(t2SegmentKind(1150, 110)).toBe('viaduct');
  });

  it('keeps tunnel cinematic camera inside carriage clearance and cycles sky/audio toggles', () => {
    const tel = getServiceTelemetry(t2, t2.period * 0.25, 2);
    const car = getConsistFrames(t2, getCenteredTrainArc(t2, tel.arc), tel.direction)[1];
    const cineTunnel = getJourneyCameraPose('T2', car, 5.1, false, 'cinematic', 'right', false, true);
    expect(Math.hypot(cineTunnel.position[0] - car.x, cineTunnel.position[2] - car.z)).toBeLessThan(COACH_SPECS.T2.length * 0.35);

    const store = useCompactRegionStore.getState();
    const initialSky = store.timeOfDay;
    store.cycleTimeOfDay();
    expect(useCompactRegionStore.getState().timeOfDay).not.toBe(initialSky);
    const initialMute = useCompactRegionStore.getState().audioMuted;
    store.toggleAudioMuted();
    expect(useCompactRegionStore.getState().audioMuted).toBe(!initialMute);

    const [mx, my] = projectToMiniMap(plan.bounds.minX, plan.bounds.maxZ, plan.bounds, 200, 120, 10);
    expect(mx).toBeCloseTo(10, 3);
    expect(my).toBeCloseTo(110, 3);
  });
});
