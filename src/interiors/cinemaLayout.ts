export const CINEMA_FOOTPRINT = {
  width: 36,
  depth: 44,
  halfW: 18,
  halfD: 22,
  height: 13.2,
} as const;

export interface CinemaTierRow {
  index: number;
  label: string;
  vip: boolean;
  zMin: number;
  zMax: number;
  seatZ: number;
  standZ: number;
  y: number;
  seatXs: readonly number[];
}

// 12 seats per standard row: 2 outer-left + 4 center-left + 4 center-right + 2 outer-right
// Creates a genuine center aisle (|x| <= 1.55) and twin side stepped aisles (7.2 <= |x| <= 9.2)
const STANDARD_SEAT_XS = [
  -11.6, -10.2,
  -6.3, -5.0, -3.7, -2.4,
  2.4, 3.7, 5.0, 6.3,
  10.2, 11.6,
] as const;

// 10 wider luxury VIP recliners in top balcony row
const VIP_SEAT_XS = [
  -11.4, -9.8,
  -6.0, -4.2, -2.4,
  2.4, 4.2, 6.0,
  9.8, 11.4,
] as const;

// 8 standard rows (96 seats) + 1 VIP balcony row (10 seats) = 106 total seats
export const CINEMA_ROWS: readonly CinemaTierRow[] = [
  { index: 0, label: 'ROW A', vip: false, zMin: -11.4, zMax: -9.2, seatZ: -9.85, standZ: -10.8, y: 0.0, seatXs: STANDARD_SEAT_XS },
  { index: 1, label: 'ROW B', vip: false, zMin: -9.2, zMax: -7.0, seatZ: -7.65, standZ: -8.6, y: 0.32, seatXs: STANDARD_SEAT_XS },
  { index: 2, label: 'ROW C', vip: false, zMin: -7.0, zMax: -4.8, seatZ: -5.45, standZ: -6.4, y: 0.64, seatXs: STANDARD_SEAT_XS },
  { index: 3, label: 'ROW D', vip: false, zMin: -4.8, zMax: -2.6, seatZ: -3.25, standZ: -4.2, y: 0.96, seatXs: STANDARD_SEAT_XS },
  { index: 4, label: 'ROW E', vip: false, zMin: -2.6, zMax: -0.4, seatZ: -1.05, standZ: -2.0, y: 1.28, seatXs: STANDARD_SEAT_XS },
  { index: 5, label: 'ROW F', vip: false, zMin: -0.4, zMax: 1.8, seatZ: 1.15, standZ: 0.2, y: 1.6, seatXs: STANDARD_SEAT_XS },
  { index: 6, label: 'ROW G', vip: false, zMin: 1.8, zMax: 4.0, seatZ: 3.35, standZ: 2.4, y: 1.92, seatXs: STANDARD_SEAT_XS },
  { index: 7, label: 'ROW H', vip: false, zMin: 4.0, zMax: 6.2, seatZ: 5.55, standZ: 4.6, y: 2.24, seatXs: STANDARD_SEAT_XS },
  { index: 8, label: 'VIP ROW J', vip: true, zMin: 6.2, zMax: 9.0, seatZ: 7.7, standZ: 6.65, y: 2.56, seatXs: VIP_SEAT_XS },
] as const;

export const CINEMA_BOWL_HALF_W = 12.6;
export const CINEMA_BOWL_Z_MIN = -11.4;
export const CINEMA_BOWL_Z_MAX = 9.0;
export const CINEMA_TOP_TIER_Y = 2.56;

export interface CinemaPatronSpec {
  row: number;
  col: number;
  jacket: string;
  shirt: string;
  hair: string;
  hasPopcorn: boolean;
  headOffset: number;
}

// 14 seated audience patrons scattered naturally across rows while leaving ~92 seats open for the player
export const CINEMA_OCCUPIED_PATRONS: readonly CinemaPatronSpec[] = [
  { row: 0, col: 3, jacket: '#1e3a5f', shirt: '#e2e8f0', hair: '#1c1917', hasPopcorn: false, headOffset: 0.05 },
  { row: 1, col: 7, jacket: '#4c1d95', shirt: '#f8fafc', hair: '#292524', hasPopcorn: true, headOffset: -0.06 },
  { row: 1, col: 8, jacket: '#0f766e', shirt: '#cbd5e1', hair: '#451a03', hasPopcorn: false, headOffset: 0.08 },
  { row: 2, col: 0, jacket: '#334155', shirt: '#fde68a', hair: '#09090b', hasPopcorn: true, headOffset: -0.04 },
  { row: 2, col: 9, jacket: '#7c2d12', shirt: '#f1f5f9', hair: '#27272a', hasPopcorn: false, headOffset: 0.03 },
  { row: 3, col: 4, jacket: '#1e293b', shirt: '#93c5fd', hair: '#1c1917', hasPopcorn: true, headOffset: -0.05 },
  { row: 3, col: 5, jacket: '#701a75', shirt: '#fce7f3', hair: '#3f2e21', hasPopcorn: false, headOffset: 0.07 },
  { row: 4, col: 11, jacket: '#14532d', shirt: '#e2e8f0', hair: '#18181b', hasPopcorn: false, headOffset: -0.03 },
  { row: 5, col: 2, jacket: '#312e81', shirt: '#e0e7ff', hair: '#292524', hasPopcorn: true, headOffset: 0.04 },
  { row: 5, col: 8, jacket: '#78350f', shirt: '#fef3c7', hair: '#09090b', hasPopcorn: false, headOffset: -0.06 },
  { row: 6, col: 1, jacket: '#1e293b', shirt: '#f1f5f9', hair: '#1c1917', hasPopcorn: false, headOffset: 0.05 },
  { row: 6, col: 6, jacket: '#4c1d95', shirt: '#e0e7ff', hair: '#451a03', hasPopcorn: true, headOffset: -0.05 },
  { row: 7, col: 4, jacket: '#0f766e', shirt: '#f8fafc', hair: '#27272a', hasPopcorn: false, headOffset: 0.04 },
  { row: 7, col: 10, jacket: '#334155', shirt: '#fde68a', hair: '#09090b', hasPopcorn: true, headOffset: -0.04 },
];

export function isPatronOccupiedSeat(row: number, col: number): boolean {
  return CINEMA_OCCUPIED_PATRONS.some((p) => p.row === row && p.col === col);
}

// Giant curved 16:9 IMAX screen dimensions (19.2m x 10.8m) centered high on the front wall
export const CINEMA_SCREEN_WIDTH = 19.2;
export const CINEMA_SCREEN_HEIGHT = 10.8;
export const CINEMA_SCREEN_CENTER_Y = 6.2;
export const CINEMA_SCREEN_Z = -21.05;

export const CINEMA_QUICK_SPOTS = [
  { id: 'lobby', label: 'FOYER', pos: [0, 0, 18.2] as [number, number, number], yaw: Math.PI, seatId: undefined },
  { id: 'concessions', label: 'POPCORN', pos: [-11.0, 0, 17.5] as [number, number, number], yaw: Math.PI / 2, seatId: undefined },
  { id: 'front', label: 'ROW A', pos: [2.4, 0, -10.8] as [number, number, number], yaw: Math.PI, seatId: 'cinema-0-6' },
  { id: 'sweetspot', label: 'CENTER E', pos: [-2.4, 1.28, -2.0] as [number, number, number], yaw: Math.PI, seatId: 'cinema-4-5' },
  { id: 'vip', label: 'VIP ROW J', pos: [2.4, 2.56, 6.65] as [number, number, number], yaw: Math.PI, seatId: 'cinema-8-5' },
] as const;

/**
 * Returns the exact floor height in meters at (x, z) inside Grand Cinema so walking along
 * the sloped center/side stepped aisles, flat seating tiers, rear grand stairs, and raised stage is seamless.
 */
export function getCinemaFloorY(x: number, z: number): number {
  const absX = Math.abs(x);

  // Stage platform & front apron steps
  if (z <= -18.8 && absX <= 13.6) {
    return 0.56;
  }
  if (z > -18.8 && z < -17.6 && absX <= 13.6) {
    const t = (-17.6 - z) / 1.2;
    return Math.max(0, Math.min(0.56, t * 0.56));
  }

  // Outer flat side poster galleries stay at ground level y = 0
  if (absX > CINEMA_BOWL_HALF_W) {
    return 0;
  }

  // Grand Entry Lobby & Concessions Promenade
  if (z >= 13.6) {
    return 0;
  }

  // Rear grand entry staircases (z = 9.4..13.6) climbing 0.0 -> 2.56m
  if (z >= 9.4 && z < 13.6) {
    const t = Math.max(0, Math.min(1, (13.6 - z) / (13.6 - 9.4)));
    return t * CINEMA_TOP_TIER_Y;
  }

  // Top rear cross-aisle landing
  if (z >= CINEMA_BOWL_Z_MAX && z < 9.4) {
    return CINEMA_TOP_TIER_Y;
  }

  // Stepped auditorium bowl (-11.4 <= z < 9.0)
  if (z >= CINEMA_BOWL_Z_MIN && z < CINEMA_BOWL_Z_MAX) {
    // Center stepped aisle (|x| <= 1.55) and twin side stepped aisles (7.2 <= |x| <= 9.2)
    if (absX <= 1.55 || (absX >= 7.2 && absX <= 9.2)) {
      const t = Math.max(0, Math.min(1, (z - CINEMA_BOWL_Z_MIN) / (CINEMA_BOWL_Z_MAX - CINEMA_BOWL_Z_MIN)));
      return t * CINEMA_TOP_TIER_Y;
    }
    // Flat seating tier platforms per row
    for (const row of CINEMA_ROWS) {
      if (z >= row.zMin && z < row.zMax) {
        return row.y;
      }
    }
    return CINEMA_TOP_TIER_Y;
  }

  return 0;
}

/** Computes an upward viewing pitch angle (in radians) from a seat eye position toward the cinema screen center. */
export function computeCinemaScreenPitch(eyeY: number, seatZ: number): number {
  const dz = Math.max(2.5, seatZ - CINEMA_SCREEN_Z);
  const dy = CINEMA_SCREEN_CENTER_Y - eyeY;
  const angle = -Math.atan2(dy, dz);
  return Math.max(-0.55, Math.min(0.25, angle));
}
