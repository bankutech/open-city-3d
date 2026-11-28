// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  AIRPORT_GATES,
  createInitialAirportDirector,
  INITIAL_ANNOUNCE_DELAY_SEC,
  isPlayerNearAirport,
  stepAirportDirector,
} from '../cityLife/airportSimulation';
import { ensureCollisionGrid, resolveWorldMovement } from '../physics/cityCollision';
import { buildIntroPath, getIntroShotCue } from '../ui/introPath';
import { ProceduralAudioEngine } from '../audio/AudioEngine';

describe('Airport passenger lifecycle, PA announcer & big jet spacing', () => {
  it('progresses passengers through ticket purchase, waiting lounge, PA announcement, and jetbridge boarding', () => {
    const director = createInitialAirportDirector();
    expect(director.passengers.some((p) => p.stage === 'arriving')).toBe(true);
    expect(director.passengers.some((p) => p.stage === 'buying-ticket')).toBe(true);
    expect(director.passengers.some((p) => p.stage === 'waiting-at-gate')).toBe(true);

    // Step up to the initial PA boarding announcement
    let emitted = null;
    for (let s = 0; s < Math.ceil((INITIAL_ANNOUNCE_DELAY_SEC + 0.5) / 0.1); s++) {
      const ev = stepAirportDirector(director, 0.1);
      if (ev) emitted = ev;
    }

    expect(emitted).not.toBeNull();
    expect(emitted!.gate.gateLabel).toBe('GATE 3');
    expect(emitted!.message).toContain('FreeCity Airlines');
    expect(emitted!.message).toContain('GATE 3');

    // Waiting passengers for Gate 3 should switch into boarding-plane
    const boardingGate3 = director.passengers.filter(
      (p) => p.gateId === 'gate-3' && p.stage === 'boarding-plane',
    );
    expect(boardingGate3.length).toBeGreaterThan(0);

    // Advance enough simulation seconds for passengers to climb jetbridge and enter the airplane cabin
    for (let s = 0; s < 350; s++) {
      stepAirportDirector(director, 0.1);
    }
    expect(director.boardedTotal).toBeGreaterThan(0);
  });

  it('keeps Mega-Airport main check-in doorway and jetway gates walkable while hangars remain solid', () => {
    ensureCollisionGrid();
    // Main terminal doorway at (-676, -60) into central concourse (-688, -60) should be walkable
    const [cx, cz, hitConcourse] = resolveWorldMovement(-684, -60, 0.55, 0.2);
    expect(hitConcourse).toBe(false);
    expect(cx).toBeCloseTo(-684, 4);
    expect(cz).toBeCloseTo(-60, 4);

    // Gate 3 portal (-746, -75) -> jetbridge should allow passenger/player walk-out
    const [gx, gz, hitGate] = resolveWorldMovement(-746, -75, 0.55, 0.2);
    expect(hitGate).toBe(false);
    expect(gx).toBeCloseTo(-746, 4);
    expect(gz).toBeCloseTo(-75, 4);

    // Hangars stay solid
    const [, , hitHangar] = resolveWorldMovement(-725, -420, 0.55, 0.2);
    expect(hitHangar).toBe(true);
  });

  it('keeps parked jumbo jets spaced with non-overlapping wingspans across 45m gates', () => {
    const sortedGz = AIRPORT_GATES.map((g) => g.gz).sort((a, b) => a - b);
    const maxScale = 1.84;
    const baseHalfWing = 11.4; // matches AirplaneModel widebody winglet tip span
    const maxWingspan = baseHalfWing * 2 * maxScale;
    for (let i = 1; i < sortedGz.length; i++) {
      const gateSpacing = sortedGz[i] - sortedGz[i - 1];
      expect(gateSpacing).toBeGreaterThan(maxWingspan);
    }
  });

  it('detects player proximity near Mega-Airport, Coastal Airport exterior, and airport interior', () => {
    expect(isPlayerNearAirport(-650, -60, null)).toBe(true);
    expect(isPlayerNearAirport(240, -240, null)).toBe(true);
    expect(isPlayerNearAirport(0, 0, 'airport-terminal-240--240')).toBe(true);
    expect(isPlayerNearAirport(0, 56, null)).toBe(false);
  });

  it('covers Mega-Airport aeroplanes through East Drift Raceway in the landing intro flyover', () => {
    const path = buildIntroPath();
    let minX = Infinity;
    let maxX = -Infinity;
    for (let i = 0; i < path.count; i++) {
      const x = path.position[i * 3];
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
    }
    expect(minX).toBeLessThan(-900); // covers Mega-Airport runways & jets
    expect(maxX).toBeGreaterThan(580); // covers East Drift Raceway
    expect(getIntroShotCue(0.05).label).toContain('MEGA-AIRPORT');
    expect(getIntroShotCue(0.65).label).toContain('RACEWAY');
  });

  it('respects muted state and invokes SpeechSynthesis when announcing flights unmuted', () => {
    const engine = new ProceduralAudioEngine();
    const speakMock = vi.fn();
    const cancelMock = vi.fn();
    class FakeUtterance {
      text: string;
      rate = 1;
      pitch = 1;
      volume = 1;
      voice: unknown = null;
      constructor(t: string) {
        this.text = t;
      }
    }
    const origSynth = (window as unknown as { speechSynthesis?: unknown }).speechSynthesis;
    const origUtt = (window as unknown as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: { speak: speakMock, cancel: cancelMock, getVoices: () => [] },
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: FakeUtterance,
    });

    vi.useFakeTimers();
    engine.playAirportAnnouncement('Flight FC-402 now boarding at Gate 3', 0.8);
    vi.advanceTimersByTime(600);
    expect(cancelMock).toHaveBeenCalled();
    expect(speakMock).toHaveBeenCalledTimes(1);
    expect(speakMock.mock.calls[0][0].text).toContain('FC-402');

    // Muted engine does not announce over PA
    engine.updateFrame({
      muted: true,
      masterVolume: 0.7,
      musicVolume: 0.5,
      musicStation: 'off',
      ambienceVolume: 0.5,
      sfxVolume: 0.8,
      playerZ: -60,
      inInterior: false,
      weather: 'clear',
      driving: false,
      vehicleSpeed: 0,
      timeSec: 1,
    });
    engine.setVideoSilenced(true);
    engine.playAirportAnnouncement('Should be silenced', 0.8);
    vi.advanceTimersByTime(600);
    expect(speakMock).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
    engine.dispose();
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: origSynth });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: origUtt });
  });
});
