import { beforeEach, describe, expect, it } from 'vitest';
import { MUSIC_STATIONS, MUSIC_STATION_ORDER, getNextStation, getStationMeta, midiToFreq, planStationStep, } from '../audio/MusicComposer';
import { resolveTrack, resolveTrackPlaylist, type TrackContext } from '../audio/trackCatalog';
import { useGameStore } from '../store/useGameStore';
describe('music composer and radio stations', () => {
    beforeEach(() => {
        useGameStore.getState().setMusicStation('skyline-lofi');
        useGameStore.getState().updateSettings({ musicVolume: 0.55, muted: false });
    });
    it('converts MIDI notes to accurate equal-temperament frequencies', () => {
        expect(midiToFreq(69)).toBeCloseTo(440, 5);
        expect(midiToFreq(57)).toBeCloseTo(220, 5);
        expect(midiToFreq(60)).toBeCloseTo(261.6255, 3);
    });
    it('cycles through all stations cleanly back to the default station', () => {
        const visited = [];
        for (let i = 0; i < MUSIC_STATION_ORDER.length; i++) {
            visited.push(useGameStore.getState().musicStation);
            useGameStore.getState().cycleMusicStation();
        }
        expect(visited).toEqual([...MUSIC_STATION_ORDER]);
        expect(useGameStore.getState().musicStation).toBe('skyline-lofi');
        expect(getNextStation('off')).toBe('skyline-lofi');
    });
    it('generates valid positive frequencies, chords, and step timings for every station', () => {
        for (const meta of MUSIC_STATIONS) {
            expect(getStationMeta(meta.id).id).toBe(meta.id);
            let noteCount = 0;
            for (let step = 0; step < 64; step++) {
                const plan = planStationStep(meta.id, step);
                expect(plan.stepDurationSec).toBeGreaterThan(0);
                if (meta.id === 'off') {
                    expect(plan.notes).toHaveLength(0);
                    expect(plan.drums).toEqual({ kick: 0, snare: 0, hat: 0 });
                }
                else {
                    expect(plan.stepDurationSec).toBeCloseTo(60 / meta.bpm / 4, 5);
                    for (const n of plan.notes) {
                        expect(n.freq).toBeGreaterThan(25);
                        expect(n.freq).toBeLessThan(4000);
                        expect(n.gain).toBeGreaterThan(0);
                        expect(n.durationSec).toBeGreaterThan(0);
                        noteCount += 1;
                    }
                    expect(plan.drums.kick).toBeGreaterThanOrEqual(0);
                    expect(plan.drums.snare).toBeGreaterThanOrEqual(0);
                    expect(plan.drums.hat).toBeGreaterThanOrEqual(0);
                }
            }
            if (meta.id !== 'off') {
                expect(noteCount).toBeGreaterThan(16);
            }
        }
    });
    it('rotates a nightlife playlist instead of looping one track in clubs and VIP lounges', () => {
        const club: TrackContext = {
            introPlaying: false,
            inCar: false,
            inInterior: true,
            placeCategory: 'Entertainment',
            placeSubType: 'club',
            bucket: 'night',
        };
        const playlist = resolveTrackPlaylist(club);
        expect(playlist.length).toBeGreaterThan(1);
        expect(new Set(playlist).size).toBe(playlist.length);
        expect(playlist).toContain(resolveTrack(club));

        const restaurant: TrackContext = { ...club, placeCategory: 'Food & Dining', placeSubType: 'restaurant' };
        expect(resolveTrackPlaylist(restaurant)).toEqual([resolveTrack(restaurant)]);
        const street: TrackContext = { ...club, inInterior: false, placeCategory: null };
        expect(resolveTrackPlaylist(street)).toEqual([resolveTrack(street)]);
    });
    it('stores updated station and music volume in game state', () => {
        const store = useGameStore.getState();
        store.setMusicStation('coastal-synth');
        store.updateSettings({ musicVolume: 0.8 });
        expect(useGameStore.getState().musicStation).toBe('coastal-synth');
        expect(useGameStore.getState().musicVolume).toBeCloseTo(0.8, 5);
    });
});
