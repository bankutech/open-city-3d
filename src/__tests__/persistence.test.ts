import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INITIAL_PARKED_VEHICLES } from '../config/cityLayout';
import { sanitizePersistedSettings, useGameStore } from '../store/useGameStore';
import {
  clearContactInquiries,
  readContactInquiries,
  saveContactInquiry,
  validateInquiryDraft,
} from '../utils/inquiryStorage';
import { livePedestrians } from '../vehicles/liveMotion';
import { RESIDENT_INDEX } from '../social/persona';
import { greetingFor, resetResidentForTests, updateResident } from '../social/resident';
import { resetConversations } from '../social/conversationDirector';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('persistence, immutability & input sanitization', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sanitizes malformed persisted settings without crashing or trusting invalid bounds', () => {
    const base = useGameStore.getState();

    expect(sanitizePersistedSettings(null, base)).toBe(base);
    expect(sanitizePersistedSettings(['bad'], base)).toBe(base);

    const sanitized = sanitizePersistedSettings(
      {
        quality: 'POTATO_MODE',
        musicStation: 'hacked-fm',
        autoQuality: 'yes',
        shadowsEnabled: false,
        renderScale: 99,
        renderDistance: Number.NaN,
        fpsLimit: 0,
        cameraSensitivity: -10,
        masterVolume: Number.POSITIVE_INFINITY,
        musicVolume: -0.4,
        ambienceVolume: 0.72,
        sfxVolume: 1.8,
        muted: true,
        introPlaying: false,
      },
      base,
    );

    expect(sanitized.quality).toBe(base.quality);
    expect(sanitized.musicStation).toBe(base.musicStation);
    expect(sanitized.autoQuality).toBe(base.autoQuality);
    expect(sanitized.shadowsEnabled).toBe(false);
    expect(sanitized.renderScale).toBe(2.0);
    expect(sanitized.renderDistance).toBe(base.renderDistance);
    expect(sanitized.fpsLimit).toBe(30);
    expect(sanitized.cameraSensitivity).toBe(0.2);
    expect(sanitized.masterVolume).toBe(base.masterVolume);
    expect(sanitized.musicVolume).toBe(0);
    expect(sanitized.ambienceVolume).toBe(0.72);
    expect(sanitized.sfxVolume).toBe(1);
    expect(sanitized.muted).toBe(true);
    expect(sanitized.introPlaying).toBe(base.introPlaying);
  });

  it('updates vehicle poses immutably and rejects non-finite coordinates', () => {
    const firstVehicle = INITIAL_PARKED_VEHICLES[0];
    const beforeObj = useGameStore.getState().vehicles[firstVehicle.id];
    const beforePos = beforeObj.position;

    useGameStore.getState().updateVehiclePose(firstVehicle.id, [Number.NaN, 0, 12], 0.5, 10, 0);
    expect(useGameStore.getState().vehicles[firstVehicle.id]).toBe(beforeObj);

    useGameStore.getState().updateVehiclePose(firstVehicle.id, [120, 0.25, -40], 1.2, 12, 0.1);
    const afterObj = useGameStore.getState().vehicles[firstVehicle.id];
    expect(afterObj).not.toBe(beforeObj);
    expect(afterObj.position).toEqual([120, 0.25, -40]);
    expect(beforeObj.position).toBe(beforePos);
    expect(beforePos).toEqual(firstVehicle.position);
  });

  it('validates and strips unsafe characters from inquiry drafts and local storage', () => {
    const badEmail = validateInquiryDraft('Alex', 'not-an-email', 'Need a WebGL skyline demo');
    expect(badEmail.ok).toBe(false);

    const shortMsg = validateInquiryDraft('Alex', 'alex@example.com', 'hi');
    expect(shortMsg.ok).toBe(false);

    const clean = validateInquiryDraft('<Alex>', 'alex@example.com', 'Hello <script>world</script>!');
    expect(clean.ok).toBe(true);
    expect(clean.cleanName).toBe('Alex');
    expect(clean.cleanMessage).toBe('Hello scriptworld/script!');

    const saved = saveContactInquiry('<Alex>', 'alex@example.com', 'Interested in hiring you for a 3D map.');
    expect(saved.length).toBe(1);
    expect(readContactInquiries()[0].name).toBe('Alex');

    localStorage.setItem('open-city-inquiries-v1', '{broken json');
    expect(readContactInquiries()).toEqual([]);

    clearContactInquiries();
    expect(readContactInquiries()).toEqual([]);
  });

  it('sanitizes tampered resident memory in localStorage', () => {
    resetConversations();
    resetResidentForTests();
    localStorage.setItem('open-city-resident-maya-v1', JSON.stringify({ meetings: -42.7, lastHour: 999 }));
    livePedestrians.x[RESIDENT_INDEX] = 0;
    livePedestrians.z[RESIDENT_INDEX] = 0;
    livePedestrians.knockTimer[RESIDENT_INDEX] = 0;

    updateResident(0.1, 1, 1, 10, () => 0);
    const stored = JSON.parse(localStorage.getItem('open-city-resident-maya-v1') ?? '{}');
    expect(stored.meetings).toBe(1);
    expect(stored.lastHour).toBe(10);
    expect(greetingFor({ meetings: stored.meetings, lastHour: stored.lastHour }, 10, 0).length).toBeGreaterThan(0);
  });

  it('supports switching between slow Game Time and Real Time and sanitizes gameTimeScale bounds', () => {
    const store = useGameStore.getState();
    store.setGameTimeScale(0.25);
    expect(useGameStore.getState().gameTimeScale).toBe(0.25);
    expect(useGameStore.getState().syncRealTime).toBe(false);
    expect(useGameStore.getState().autoTimeCycle).toBe(true);

    store.setSyncRealTime(true);
    expect(useGameStore.getState().syncRealTime).toBe(true);

    store.setTimeOfDay(18.5);
    expect(useGameStore.getState().syncRealTime).toBe(false);
    expect(useGameStore.getState().timeOfDay).toBe(18.5);

    const sanitized = sanitizePersistedSettings(
      { gameTimeScale: 999, syncRealTime: true, autoTimeCycle: false },
      useGameStore.getState(),
    );
    expect(sanitized.gameTimeScale).toBe(20);
    expect(sanitized.syncRealTime).toBe(true);
    expect(sanitized.autoTimeCycle).toBe(false);
  });
});
