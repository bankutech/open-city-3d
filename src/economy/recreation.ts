// Timed recreation activities at parks, gyms, pools and sports venues.
// Costs are whole dollars, matching the player's pocket cash. Durations are real seconds.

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
};

export function activitiesForSubType(subType: string): RecreationActivity[] {
  return ACTIVITIES_BY_SUBTYPE[subType] ?? [];
}

export function findActivity(id: string): RecreationActivity | undefined {
  for (const list of Object.values(ACTIVITIES_BY_SUBTYPE)) {
    const found = list.find((a) => a.id === id);
    if (found) return found;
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

/** Apply a finished activity to the player's progress. Pure. */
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
  if (total <= 0) return 1;
  return Math.min(1, Math.max(0, (now - session.startedAt) / total));
}
