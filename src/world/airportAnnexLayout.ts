/*
 * Placement of the annex terminal beside the west airport's procedural terminal.
 * Model: public/models/airport/airport-terminal.glb (metres, Y-up, centred on its origin).
 * Its main glass facade is on the model's +Z side, so a rotation of +90° about Y turns the
 * facade to face +X: east, toward the apron and the stands, like the existing terminal's curtain wall.
 */
export const AIRPORT_ANNEX_CENTER = { x: -732, z: -220.5 } as const;
export const AIRPORT_ANNEX_ROTATION_Y = Math.PI / 2;
/** Half-extents of the model's footprint in its own axes (before rotation). */
export const AIRPORT_ANNEX_LOCAL_HALF = { x: 19.95, z: 16.6 } as const;
export const AIRPORT_ANNEX_HEIGHT = 27.2;

/** World-space footprint after the rotation is applied (x and z half-extents swap at 90°). */
export function airportAnnexFootprint(): { minX: number; maxX: number; minZ: number; maxZ: number; maxY: number } {
    const quarterTurn = Math.abs(Math.sin(AIRPORT_ANNEX_ROTATION_Y)) > 0.5;
    const hx = quarterTurn ? AIRPORT_ANNEX_LOCAL_HALF.z : AIRPORT_ANNEX_LOCAL_HALF.x;
    const hz = quarterTurn ? AIRPORT_ANNEX_LOCAL_HALF.x : AIRPORT_ANNEX_LOCAL_HALF.z;
    return {
        minX: AIRPORT_ANNEX_CENTER.x - hx,
        maxX: AIRPORT_ANNEX_CENTER.x + hx,
        minZ: AIRPORT_ANNEX_CENTER.z - hz,
        maxZ: AIRPORT_ANNEX_CENTER.z + hz,
        maxY: AIRPORT_ANNEX_HEIGHT,
    };
}
