export type RecreationStat = 'fitness' | 'wellbeing' | 'skill';
export interface RecreationActivity {
    id: string;
    label: string;
    durationSec: number;
    costDollars: number;
    stat: RecreationStat;
    gain: number;
}
export const RECREATION_SUBTYPES: ReadonlySet<string> = new Set([
    'gym', 'sports-complex', 'swimming-pool', 'race-track', 'stadium',
    'playground', 'park', 'garden',
    'heritage-quarter', 'botanical-garden', 'promenade', 'lighthouse', 'festival-grounds',
    'reservoir-dam', 'art-gallery', 'museum', 'heritage-site', 'monument', 'viewpoint',
    'tourist-attraction',
]);
const ACTIVITIES_BY_SUBTYPE: Record<string, RecreationActivity[]> = {
    gym: [
        { id: 'weights', label: 'Weights session', durationSec: 60, costDollars: 12, stat: 'fitness', gain: 2 },
        { id: 'cardio', label: 'Cardio run', durationSec: 45, costDollars: 8, stat: 'fitness', gain: 1 },
    ],
    'sports-complex': [
        { id: 'court-game', label: 'Pick-up game', durationSec: 90, costDollars: 10, stat: 'fitness', gain: 2 },
    ],
    'swimming-pool': [
        { id: 'lap-swim', label: 'Lap swim', durationSec: 60, costDollars: 6, stat: 'fitness', gain: 2 },
    ],
    'race-track': [
        { id: 'drift-laps', label: 'Drift laps', durationSec: 60, costDollars: 25, stat: 'skill', gain: 1 },
    ],
    stadium: [
        { id: 'stadium-tour', label: 'Stadium tour', durationSec: 60, costDollars: 15, stat: 'wellbeing', gain: 1 },
    ],
    playground: [
        { id: 'play', label: 'Play on the slides', durationSec: 30, costDollars: 0, stat: 'wellbeing', gain: 1 },
    ],
    park: [
        { id: 'trail-walk', label: 'Walk the trail', durationSec: 40, costDollars: 0, stat: 'wellbeing', gain: 1 },
        { id: 'bench-rest', label: 'Rest on a bench', durationSec: 30, costDollars: 0, stat: 'wellbeing', gain: 1 },
    ],
    garden: [
        { id: 'garden-walk', label: 'Stroll the gardens', durationSec: 40, costDollars: 0, stat: 'wellbeing', gain: 1 },
    ],
    'heritage-quarter': [
        { id: 'heritage-guided-tour', label: 'Guided heritage walking tour', durationSec: 90, costDollars: 12, stat: 'skill', gain: 1 },
        { id: 'heritage-self-walk', label: 'Self-guided heritage walk', durationSec: 45, costDollars: 0, stat: 'wellbeing', gain: 1 },
    ],
    'botanical-garden': [
        { id: 'garden-guided-tour', label: 'Guided botanical tour', durationSec: 60, costDollars: 8, stat: 'wellbeing', gain: 2 },
        { id: 'fountain-show', label: 'Night fountain show', durationSec: 30, costDollars: 6, stat: 'wellbeing', gain: 2 },
    ],
    promenade: [
        { id: 'sunset-stroll', label: 'Sunset promenade stroll', durationSec: 40, costDollars: 0, stat: 'wellbeing', gain: 1 },
        { id: 'harbor-sightseeing-tour', label: 'Harbor sightseeing boat tour', durationSec: 60, costDollars: 18, stat: 'wellbeing', gain: 2 },
    ],
    lighthouse: [
        { id: 'lighthouse-climb', label: 'Climb the lighthouse', durationSec: 45, costDollars: 5, stat: 'wellbeing', gain: 1 },
    ],
    'festival-grounds': [
        { id: 'festival-entry', label: 'Cultural festival entry', durationSec: 120, costDollars: 15, stat: 'wellbeing', gain: 2 },
    ],
    'reservoir-dam': [
        { id: 'dam-viewpoint-walk', label: 'Walk the dam observation deck', durationSec: 40, costDollars: 0, stat: 'wellbeing', gain: 1 },
    ],
    'art-gallery': [
        { id: 'gallery-tour', label: 'Curated gallery tour', durationSec: 60, costDollars: 10, stat: 'skill', gain: 1 },
    ],
    museum: [
        { id: 'exhibit-tour', label: 'Guided exhibit tour', durationSec: 60, costDollars: 10, stat: 'skill', gain: 1 },
    ],
    'heritage-site': [
        { id: 'heritage-site-tour', label: 'Heritage site tour', durationSec: 60, costDollars: 8, stat: 'skill', gain: 1 },
    ],
    monument: [
        { id: 'monument-climb', label: 'Climb the tower', durationSec: 30, costDollars: 4, stat: 'wellbeing', gain: 1 },
    ],
    viewpoint: [
        { id: 'observatory-talk', label: 'Observatory & tide talk', durationSec: 30, costDollars: 5, stat: 'skill', gain: 1 },
    ],
    'tourist-attraction': [
        { id: 'pavilion-exhibition', label: 'International exhibition entry', durationSec: 60, costDollars: 12, stat: 'skill', gain: 1 },
    ],
};
export function activitiesForSubType(subType: string): RecreationActivity[] {
    return ACTIVITIES_BY_SUBTYPE[subType] ?? [];
}
export function findActivity(id: string): RecreationActivity | undefined {
    for (const list of Object.values(ACTIVITIES_BY_SUBTYPE)) {
        const found = list.find((a) => a.id === id);
        if (found)
            return found;
    }
    return undefined;
}
export interface RecreationProgress {
    fitness: number;
    wellbeing: number;
    skill: number;
    sessions: number;
}
export const EMPTY_PROGRESS: RecreationProgress = { fitness: 0, wellbeing: 0, skill: 0, sessions: 0 };
export interface ActiveSession {
    placeId: string;
    activityId: string;
    startedAt: number;
    endsAt: number;
}
export function applyActivity(progress: RecreationProgress, activity: RecreationActivity): RecreationProgress {
    return {
        ...progress,
        [activity.stat]: progress[activity.stat] + activity.gain,
        sessions: progress.sessions + 1,
    };
}
export function sessionRemainingSec(session: ActiveSession, now: number): number {
    return Math.max(0, Math.ceil((session.endsAt - now) / 1000));
}
export function sessionProgress(session: ActiveSession, now: number): number {
    const total = session.endsAt - session.startedAt;
    if (total <= 0)
        return 1;
    return Math.min(1, Math.max(0, (now - session.startedAt) / total));
}
