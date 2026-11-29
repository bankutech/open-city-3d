// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  ALL_CITY_PLACES,
  computePlaceExitPose,
  distanceToFacilityEntrance,
  getCityPlaceById,
} from '../config/cityPlaces';
import { canEnterPlaceInterior } from '../config/placeActions';
import { getFacilityInteriorTheme } from '../interiors/facilityInteriorTheme';
import { getBuildingSeats } from '../utils/seating';
import { useGameStore } from '../store/useGameStore';
import { PlaceDetailsPanel } from '../ui/PlaceDetailsPanel';

vi.mock('../audio/AudioEngine', () => ({
  audioEngine: { playUiConfirm: () => {}, playSirenPulse: () => {}, playDoorTransition: () => {} },
}));

beforeEach(() => {
  vi.useFakeTimers();
  useGameStore.setState({
    introPlaying: false,
    isMapOpen: false,
    isPaused: false,
    activeInteriorId: null,
    selectedPlaceId: null,
    transitionLabel: null,
    teleportTarget: null,
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Enterable facility & civic building interiors', () => {
  it('allows entering Meridian Fitness & Gym Club from PlaceDetailsPanel and exiting back safely to sidewalk', () => {
    const gym = getCityPlaceById('fac-meridian-gym')!;
    expect(gym).toBeDefined();
    expect(canEnterPlaceInterior(gym)).toBe(true);
    expect(getFacilityInteriorTheme(gym)).toBe('gym');

    useGameStore.setState({ selectedPlaceId: 'fac-meridian-gym' });
    render(<PlaceDetailsPanel />);

    const enterBtn = screen.getByRole('button', { name: /Enter Meridian Fitness & Gym Club/i });
    fireEvent.click(enterBtn);
    expect(useGameStore.getState().transitionLabel).toContain('MERIDIAN FITNESS');

    vi.advanceTimersByTime(500);
    expect(useGameStore.getState().activeInteriorId).toBe('fac-meridian-gym');
    expect(useGameStore.getState().selectedPlaceId).toBeNull();

    // Opening the workout desk while inside shows Exit to Open City instead of redundant outdoor route buttons
    useGameStore.setState({ selectedPlaceId: 'fac-meridian-gym' });
    cleanup();
    render(<PlaceDetailsPanel />);
    expect(screen.queryByRole('button', { name: /Set GPS Route/i })).toBeNull();
    expect(screen.getByRole('button', { name: /Weights session/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Exit to Open City/i }));
    vi.advanceTimersByTime(450);

    const exited = useGameStore.getState();
    expect(exited.activeInteriorId).toBeNull();
    expect(exited.teleportTarget).not.toBeNull();
    // Spawned safely south of the south-facing building walls (z = 141 + 16 = 157)
    expect(exited.teleportTarget!.pos[2]).toBeGreaterThan(158);
  });

  it('triggers doorway proximity on civic buildings such as City Grocery and banks', () => {
    const grocery = getCityPlaceById('city-grocery')!;
    expect(canEnterPlaceInterior(grocery)).toBe(true);
    expect(distanceToFacilityEntrance(grocery.entrance[0] + 4, grocery.entrance[1], grocery)).toBeLessThan(5.2);

    const bank = getCityPlaceById('fac-downtown-reserve-bank')!;
    expect(canEnterPlaceInterior(bank)).toBe(true);
    expect(getFacilityInteriorTheme(bank)).toBe('bank');
  });

  it('produces safe exterior exit poses outside building footprints and valid seating spots for every enterable place', () => {
    const enterableNonLandmarks = ALL_CITY_PLACES.filter((p) => p.source !== 'landmark' && canEnterPlaceInterior(p));
    expect(enterableNonLandmarks.length).toBeGreaterThan(130);

    for (const p of enterableNonLandmarks) {
      const pose = computePlaceExitPose(p);
      expect(Number.isFinite(pose.pos[0])).toBe(true);
      expect(Number.isFinite(pose.pos[2])).toBe(true);
      expect(Number.isFinite(pose.yaw)).toBe(true);
      // Spawn point must sit outside the building's rectangular wall extents
      const insideX = Math.abs(pose.pos[0] - p.position[0]) < p.size[0] * 0.5;
      const insideZ = Math.abs(pose.pos[2] - p.position[2]) < p.size[2] * 0.5;
      expect(insideX && insideZ, `${p.id} exit spawned inside building footprint`).toBe(false);

      const seats = getBuildingSeats(p.id, 1);
      expect(seats.length, `${p.id} should have sittable interior seats`).toBeGreaterThan(0);
    }
  });

  it('tracks live 3D gym workout sessions across treadmill, squat rack, dumbbells, and heavy bag', () => {
    useGameStore.setState({ workoutSetsCompleted: 0, activeWorkout: null });
    useGameStore.getState().enterBuilding('fac-meridian-gym');
    vi.advanceTimersByTime(500);
    expect(useGameStore.getState().activeInteriorId).toBe('fac-meridian-gym');

    useGameStore.getState().startWorkout('squat', 'fac-meridian-gym-squat-0', [-6.85, 0, -5.2]);
    expect(useGameStore.getState().activeWorkout?.kind).toBe('squat');
    useGameStore.getState().completeWorkoutSet();
    expect(useGameStore.getState().workoutSetsCompleted).toBe(1);
    expect(useGameStore.getState().rewardToast).toContain('BARBELL SQUAT SET');

    useGameStore.getState().stopWorkout();
    expect(useGameStore.getState().activeWorkout).toBeNull();

    useGameStore.getState().startWorkout('boxing', 'fac-meridian-gym-boxing', [9.5, 0, -10.4]);
    expect(useGameStore.getState().activeWorkout?.kind).toBe('boxing');
    useGameStore.getState().exitBuilding();
    vi.advanceTimersByTime(450);
    expect(useGameStore.getState().activeWorkout).toBeNull();
  });
});
