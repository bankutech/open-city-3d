export type SocialHubFloor = 1 | 2 | 3 | 4;

export interface SocialHubDepartment {
  floor: SocialHubFloor;
  name: string;
  code: string;
  accent: string;
  blurb: string;
}

/** The ten destinations shown on the lobby directory, with the floor each one sits on. */
export const SOCIAL_HUB_DEPARTMENTS: readonly SocialHubDepartment[] = [
  { floor: 2, name: 'Creator Studios', code: 'L2-01', accent: '#e879f9', blurb: 'Three bookable content bays with cycloramas.' },
  { floor: 2, name: 'Video Production', code: 'L2-02', accent: '#38bdf8', blurb: 'Edit suites, colour grading and a review theatre.' },
  { floor: 2, name: 'Photography Studios', code: 'L2-03', accent: '#fbbf24', blurb: 'Product table, softboxes and tethered capture.' },
  { floor: 2, name: 'Podcast Studios', code: 'L2-04', accent: '#f472b6', blurb: 'Two acoustic booths with a shared mixing desk.' },
  { floor: 3, name: 'Social Media Operations', code: 'L3-01', accent: '#22d3ee', blurb: 'Always-on community desk and moderation wall.' },
  { floor: 3, name: 'Marketing Department', code: 'L3-02', accent: '#fb7185', blurb: 'Campaign planning and brand review tables.' },
  { floor: 3, name: 'Analytics Department', code: 'L3-03', accent: '#a3e635', blurb: 'Live audience dashboards and insight pods.' },
  { floor: 3, name: 'Conference Rooms', code: 'L3-04', accent: '#c4b5fd', blurb: 'Boardroom for twelve with video walls.' },
  { floor: 4, name: 'Executive Offices', code: 'L4-01', accent: '#f59e0b', blurb: 'Leadership suites and a private meeting room.' },
  { floor: 4, name: 'Rooftop Creator Lounge', code: 'L4-02', accent: '#34d399', blurb: 'Open-air terrace for creators, above the skyline.' },
];

export const SOCIAL_HUB_FLOOR_INFO: Record<SocialHubFloor, { name: string; short: string; tagline: string }> = {
  1: { name: 'Reception & Security', short: 'LOBBY', tagline: 'Welcome · check in · directory' },
  2: { name: 'Content Studios', short: 'CONTENT', tagline: 'Creator · video · photo · podcast' },
  3: { name: 'Brand & Analytics', short: 'BRAND', tagline: 'Operations · marketing · analytics · conference' },
  4: { name: 'Executive & Rooftop', short: 'EXEC', tagline: 'Leadership suites · rooftop creator lounge' },
};

/** Where the player stands after taking the lift or stairs to each floor. */
export const SOCIAL_HUB_SPAWNS: Record<SocialHubFloor, { pos: [number, number, number]; yaw: number }> = {
  1: { pos: [0, 0, 10.6], yaw: Math.PI },
  2: { pos: [10.4, 0, 0], yaw: -Math.PI / 2 },
  3: { pos: [10.4, 0, 0], yaw: -Math.PI / 2 },
  4: { pos: [10.4, 0, 0], yaw: -Math.PI / 2 },
};

export const SOCIAL_HUB_ACCENT = '#e082a9';

export function getSocialDepartment(floor: SocialHubFloor, name: string): SocialHubDepartment {
  return (
    SOCIAL_HUB_DEPARTMENTS.find((d) => d.floor === floor && d.name === name) ??
    SOCIAL_HUB_DEPARTMENTS[0]
  );
}
