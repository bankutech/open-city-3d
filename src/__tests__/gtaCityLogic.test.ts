import { describe, expect, it } from 'vitest';
import {
  SIGNAL_CYCLE_DURATION,
  getTrafficSignalPhase,
} from '../cityLife/trafficSignals';
import {
  computePedestrianHazardOffset,
  computeSafeFollowDist,
  evaluateEmergencyYield,
  isIntersectionOccupied,
  isTrafficHeadlightsActive,
  shouldStopForSignal,
} from '../cityLife/trafficRules';
import { choosePursuitHeading } from '../vehicles/policeSteering';
import { useGameStore } from '../store/useGameStore';

describe('Real-world city traffic & GTA pursuit rules', () => {
  it('enforces all-red clearance intervals so x and z axes are never green or yellow simultaneously', () => {
    for (let t = 0; t < SIGNAL_CYCLE_DURATION; t += 0.25) {
      const px = getTrafficSignalPhase(t, 'x');
      const pz = getTrafficSignalPhase(t, 'z');
      const xGo = px === 'green' || px === 'yellow';
      const zGo = pz === 'green' || pz === 'yellow';
      expect(xGo && zGo).toBe(false);
    }
    // Verify 1.0s all-red clearance windows
    expect(getTrafficSignalPhase(13.5, 'x')).toBe('red');
    expect(getTrafficSignalPhase(13.5, 'z')).toBe('red');
    expect(getTrafficSignalPhase(27.5, 'x')).toBe('red');
    expect(getTrafficSignalPhase(27.5, 'z')).toBe('red');
  });

  it('scales safe following distance by vehicle speed and heavy vehicle class', () => {
    const slowSedan = computeSafeFollowDist(4, 'sedan');
    const fastSedan = computeSafeFollowDist(16, 'sedan');
    const fastBus = computeSafeFollowDist(16, 'bus');
    expect(fastSedan).toBeGreaterThan(slowSedan);
    expect(fastBus).toBeGreaterThan(fastSedan);
  });

  it('stops on red and honors yellow dilemma zone physics', () => {
    expect(shouldStopForSignal(14, 'red', 12)).toBe(true);
    expect(shouldStopForSignal(14, 'green', 12)).toBe(false);
    // Close fast car on yellow passes safely instead of locking up inside crosswalk
    expect(shouldStopForSignal(10.5, 'yellow', 14)).toBe(false);
    // Farther vehicle stops cleanly before stop line
    expect(shouldStopForSignal(20, 'yellow', 12)).toBe(true);
  });

  it('detects perpendicular intersection occupation on the same road level', () => {
    expect(isIntersectionOccupied(0, 0, 2, 3, 0.2, 0.2, 'x', 'z')).toBe(true);
    // Same axis does not trigger perpendicular cross-traffic lock
    expect(isIntersectionOccupied(0, 0, 2, 3, 0.2, 0.2, 'x', 'x')).toBe(false);
    // Elevated overpass does not block ground intersection
    expect(isIntersectionOccupied(0, 0, 2, 3, 8.5, 0.2, 'x', 'z')).toBe(false);
  });

  it('activates vehicle headlights automatically at dusk, night, or inclement weather', () => {
    expect(isTrafficHeadlightsActive(13.0, 'clear')).toBe(false);
    expect(isTrafficHeadlightsActive(18.2, 'clear')).toBe(true);
    expect(isTrafficHeadlightsActive(23.5, 'clear')).toBe(true);
    expect(isTrafficHeadlightsActive(5.5, 'clear')).toBe(true);
    expect(isTrafficHeadlightsActive(13.0, 'rain')).toBe(true);
    expect(isTrafficHeadlightsActive(13.0, 'fog')).toBe(true);
  });

  it('yields civilian vehicles to nearby emergency sirens on same road level', () => {
    const far = evaluateEmergencyYield(0, 0, 0.2, [{ x: 100, y: 0.2, z: 0 }]);
    expect(far.yielding).toBe(false);
    expect(far.extraRightOffset).toBe(0);

    const close = evaluateEmergencyYield(0, 0, 0.2, [{ x: 15, y: 0.2, z: 4 }]);
    expect(close.yielding).toBe(true);
    expect(close.extraRightOffset).toBeGreaterThan(1.5);
    expect(close.speedCap).toBeLessThan(3);

    // Overpass emergency siren should not affect lower road
    const overpass = evaluateEmergencyYield(0, 0, 0.2, [{ x: 10, y: 8.5, z: 0 }]);
    expect(overpass.yielding).toBe(false);
  });

  it('triggers pedestrian evasion away from speeding cars and sirens', () => {
    expect(computePedestrianHazardOffset(5, 0, 0, 0, 2, false, 50)).toBeNull();

    const dodge = computePedestrianHazardOffset(5, 0, 0, 0, 14, false, 50);
    expect(dodge).not.toBeNull();
    expect(dodge?.panic).toBe(true);
    expect(dodge!.dodgeVx).toBeGreaterThan(0);
  });

  it('steers police pursuit cruisers around forward building obstacles via whisker probes', () => {
    const directHeading = Math.atan2(0, 20); // due +Z (yaw = 0)
    const chosen = choosePursuitHeading(
      0,
      0,
      0,
      20,
      0.2,
      0,
      (nx, nz) => nz > 5 && Math.abs(nx) < 2.2,
    );
    expect(Math.abs(chosen - directHeading)).toBeGreaterThan(0.4);
  });

  it('escalates wanted level and activates FreeCity PD pursuit via reportCrime', () => {
    useGameStore.getState().clearWanted(false);
    useGameStore.getState().reportCrime('RECKLESS COLLISION', 1);
    const s1 = useGameStore.getState();
    expect(s1.wantedLevel).toBe(1);
    expect(s1.policePursuitActive).toBe(true);
    expect(s1.pursuitAlert).toContain('RECKLESS COLLISION');

    useGameStore.getState().reportCrime('PEDESTRIAN HIT-AND-RUN', 2);
    const s2 = useGameStore.getState();
    expect(s2.wantedLevel).toBe(2);
    useGameStore.getState().clearWanted(false);
  });
});
