import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { TRACKS, TRACK_IDS, TRACK_LEVEL_GAIN, isTrackLevel, resolveTrack, timeBucket, type TrackContext } from '../audio/trackCatalog';
const base: TrackContext = {
    introPlaying: false,
    inCar: false,
    inInterior: false,
    placeCategory: null,
    placeSubType: null,
    bucket: 'day',
};
const inside = (placeCategory: string, placeSubType: string | null = null): TrackContext => ({
    ...base,
    inInterior: true,
    placeCategory,
    placeSubType,
});
describe('track catalog', () => {
    it('lists all 18 uploaded tracks once each', () => {
        expect(TRACK_IDS).toHaveLength(18);
        expect(new Set(TRACK_IDS).size).toBe(18);
    });
    it('has an audio file in public/music for every track', () => {
        const root = join(__dirname, '..', '..', 'public');
        for (const t of TRACKS) {
            expect(existsSync(join(root, t.file)), `${t.file} missing`).toBe(true);
        }
    });
    it('accepts only the three levels', () => {
        expect(isTrackLevel('off')).toBe(true);
        expect(isTrackLevel('low')).toBe(true);
        expect(isTrackLevel('high')).toBe(true);
        expect(isTrackLevel('loud')).toBe(false);
        expect(TRACK_LEVEL_GAIN.off).toBe(0);
        expect(TRACK_LEVEL_GAIN.low).toBeLessThan(TRACK_LEVEL_GAIN.high);
    });
});
describe('time of day', () => {
    it('splits the day into four buckets', () => {
        expect(timeBucket(7)).toBe('morning');
        expect(timeBucket(13)).toBe('day');
        expect(timeBucket(18)).toBe('dusk');
        expect(timeBucket(23)).toBe('night');
        expect(timeBucket(2)).toBe('night');
    });
});
describe('resolveTrack', () => {
    it('plays the intro track while the intro is showing, before anything else', () => {
        expect(resolveTrack({ ...inside('Food & Dining', 'restaurant'), introPlaying: true })).toBe('overlooking_the_skyline');
    });
    it('plays the car radio track in a car', () => {
        expect(resolveTrack({ ...base, inCar: true })).toBe('gold_on_the_dash');
    });
    it('gives restaurants liquid gold haze and other food venues your table is waiting', () => {
        expect(resolveTrack(inside('Food & Dining', 'restaurant'))).toBe('liquid_gold_haze');
        expect(resolveTrack(inside('Food & Dining', 'cafe'))).toBe('your_table_is_waiting');
    });
    it('gives malls, hotels, transit, heritage and offices their tracks', () => {
        expect(resolveTrack(inside('Shopping & Commercial', 'shopping-mall'))).toBe('everything_under_one_roof');
        expect(resolveTrack(inside('Accommodation', 'hotel'))).toBe('glass_and_velvet');
        expect(resolveTrack(inside('Transportation', 'railway-station'))).toBe('nowhere_to_arrive');
        expect(resolveTrack(inside('Transportation', 'toll-plaza'))).toBe('gemini_music__1_');
        expect(resolveTrack(inside('Tourism & Heritage', 'museum'))).toBe('stolen_sacred_ground');
        expect(resolveTrack(inside('Business & Industry', 'corporate-office'))).toBe('morning_momentum');
    });
    it('gives the race track, gyms and clubs their tracks', () => {
        expect(resolveTrack(inside('Recreation & Parks', 'race-track'))).toBe('flower_in_the_hurricane');
        expect(resolveTrack(inside('Recreation & Parks', 'gym'))).toBe('nothing_left_to_prove');
        expect(resolveTrack(inside('Entertainment', 'club'))).toBe('slow_dark_light');
    });
    it('uses the time of day outdoors', () => {
        expect(resolveTrack({ ...base, bucket: 'morning' })).toBe('glass_skyline_boulevard');
        expect(resolveTrack({ ...base, bucket: 'dusk' })).toBe('pavement_gold__1_');
        expect(resolveTrack({ ...base, bucket: 'night' })).toBe('slow_dark_light');
        expect(resolveTrack({ ...base, bucket: 'day' })).toBe('gemini_music');
    });
    it('always returns a known track', () => {
        const ids = new Set<string>(TRACK_IDS);
        for (const bucket of ['morning', 'day', 'dusk', 'night'] as const) {
            for (const cat of [null, 'Food & Dining', 'Unknown']) {
                expect(ids.has(resolveTrack({ ...base, bucket, inInterior: cat !== null, placeCategory: cat }))).toBe(true);
            }
        }
    });
});
