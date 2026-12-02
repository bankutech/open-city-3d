export const TRACK_IDS = [
    'crown_of_the_apex',
    'everything_under_one_roof',
    'flower_in_the_hurricane',
    'gemini_music',
    'gemini_music__1_',
    'glass_and_velvet',
    'glass_skyline_boulevard',
    'gold_on_the_dash',
    'keys_for_the_open_road__1_',
    'liquid_gold_haze',
    'morning_momentum',
    'nothing_left_to_prove',
    'nowhere_to_arrive',
    'overlooking_the_skyline',
    'pavement_gold__1_',
    'slow_dark_light',
    'stolen_sacred_ground',
    'your_table_is_waiting',
] as const;
export type TrackId = (typeof TRACK_IDS)[number];
export interface TrackMeta {
    id: TrackId;
    title: string;
    file: string;
}
const TITLES: Record<TrackId, string> = {
    crown_of_the_apex: 'Crown of the Apex',
    everything_under_one_roof: 'Everything Under One Roof',
    flower_in_the_hurricane: 'Flower in the Hurricane',
    gemini_music: 'Gemini Music',
    gemini_music__1_: 'Gemini Music (2)',
    glass_and_velvet: 'Glass and Velvet',
    glass_skyline_boulevard: 'Glass Skyline Boulevard',
    gold_on_the_dash: 'Gold on the Dash',
    keys_for_the_open_road__1_: 'Keys for the Open Road',
    liquid_gold_haze: 'Liquid Gold Haze',
    morning_momentum: 'Morning Momentum',
    nothing_left_to_prove: 'Nothing Left to Prove',
    nowhere_to_arrive: 'Nowhere to Arrive',
    overlooking_the_skyline: 'Overlooking the Skyline',
    pavement_gold__1_: 'Pavement Gold',
    slow_dark_light: 'Slow Dark Light',
    stolen_sacred_ground: 'Stolen Sacred Ground',
    your_table_is_waiting: 'Your Table Is Waiting',
};
export const TRACKS: readonly TrackMeta[] = TRACK_IDS.map((id) => ({
    id,
    title: TITLES[id],
    file: `/music/${id}.m4a`,
}));
export type TrackLevel = 'off' | 'low' | 'high';
export const TRACK_LEVELS: readonly TrackLevel[] = ['off', 'low', 'high'];
export const TRACK_LEVEL_GAIN: Record<TrackLevel, number> = {
    off: 0,
    low: 0.34,
    high: 0.85,
};
export function isTrackLevel(value: unknown): value is TrackLevel {
    return value === 'off' || value === 'low' || value === 'high';
}
export type TimeBucket = 'morning' | 'day' | 'dusk' | 'night';
export function timeBucket(hour: number): TimeBucket {
    const h = ((hour % 24) + 24) % 24;
    if (h >= 6 && h < 11)
        return 'morning';
    if (h >= 11 && h < 17)
        return 'day';
    if (h >= 17 && h < 20.5)
        return 'dusk';
    return 'night';
}
export interface TrackContext {
    introPlaying: boolean;
    inCar: boolean;
    inInterior: boolean;
    placeCategory: string | null;
    placeSubType: string | null;
    bucket: TimeBucket;
}
const OPEN_ROAD_SUBTYPES = new Set(['toll-plaza', 'rest-plaza', 'truck-terminal', 'interstate-bus-terminal']);
const RACE_SUBTYPES = new Set(['race-track']);
const ACTIVE_SPORT_SUBTYPES = new Set(['gym', 'sports-complex', 'swimming-pool', 'stadium']);
export const CLUB_PLAYLIST: readonly TrackId[] = [
    'slow_dark_light',
    'liquid_gold_haze',
    'glass_and_velvet',
    'crown_of_the_apex',
];
export function resolveTrackPlaylist(ctx: TrackContext): readonly TrackId[] {
    if (ctx.inInterior && ctx.placeCategory === 'Entertainment')
        return CLUB_PLAYLIST;
    return [resolveTrack(ctx)];
}
export function resolveTrack(ctx: TrackContext): TrackId {
    if (ctx.introPlaying)
        return 'overlooking_the_skyline';
    if (ctx.inCar)
        return 'gold_on_the_dash';
    if (!ctx.inInterior) {
        if (ctx.bucket === 'morning')
            return 'glass_skyline_boulevard';
        if (ctx.bucket === 'dusk')
            return 'pavement_gold__1_';
        if (ctx.bucket === 'night')
            return 'slow_dark_light';
        return 'gemini_music';
    }
    const sub = ctx.placeSubType ?? '';
    switch (ctx.placeCategory) {
        case 'Food & Dining':
            return sub === 'restaurant' ? 'liquid_gold_haze' : 'your_table_is_waiting';
        case 'Shopping & Commercial':
            return 'everything_under_one_roof';
        case 'Accommodation':
            return 'glass_and_velvet';
        case 'Transportation':
            return OPEN_ROAD_SUBTYPES.has(sub) ? 'gemini_music__1_' : 'nowhere_to_arrive';
        case 'Tourism & Heritage':
            return 'stolen_sacred_ground';
        case 'Business & Industry':
            return 'morning_momentum';
        case 'Recreation & Parks':
            if (RACE_SUBTYPES.has(sub))
                return 'flower_in_the_hurricane';
            if (ACTIVE_SPORT_SUBTYPES.has(sub))
                return 'nothing_left_to_prove';
            return 'gemini_music';
        case 'Entertainment':
            return 'slow_dark_light';
        default:
            return 'gemini_music';
    }
}
