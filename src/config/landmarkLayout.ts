/**
 * Single source of truth for landmark positions.
 *
 * `world` is the game position in metres (x, y, z), as used by roads, collisions,
 * pathfinding and the 3D scene. `atlasPct` is the pin position on the illustrated
 * atlas (`public/open-city-atlas.jpg`) in percent of its width and height.
 *
 * Both values are currently the legacy values. The illustration-first relocation is
 * pending the road-grid regeneration described in the Stage 1.2 audit, so do not
 * edit these numbers without re-running the audit.
 */
export interface LandmarkLayoutEntry {
  world: readonly [number, number, number];
  atlasPct: readonly [number, number];
}

export const LANDMARK_LAYOUT = {
  'personal-hq': { world: [0, 0, 0], atlasPct: [53.2, 39.2] },
  'youtube-studio': { world: [-120, 0, 240], atlasPct: [41.2, 52.8] },
  'ai-research-center': { world: [360, 0, 0], atlasPct: [63.5, 35.5] },
  'project-lab': { world: [360, 0, -120], atlasPct: [65.2, 29.2] },
  'tech-campus': { world: [480, 0, 0], atlasPct: [71.5, 31.8] },
  'gaming-center': { world: [120, 0, 240], atlasPct: [50.2, 57.6] },
  'grand-cinema': { world: [0, 0, 240], atlasPct: [46.2, 56.6] },
  'social-hub': { world: [-240, 0, 240], atlasPct: [38.0, 56.4] },
  soundstage: { world: [240, 0, 240], atlasPct: [55.8, 56.2] },
  'open-university': { world: [360, 0, 360], atlasPct: [78.6, 54.0] },
  'harbor-commerce': { world: [120, 0, -360], atlasPct: [67.8, 16.0] },
} as const satisfies Record<string, LandmarkLayoutEntry>;

export type LandmarkId = keyof typeof LANDMARK_LAYOUT;
