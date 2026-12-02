export const POLICE_DOOR_LOCAL = { x: 0, z: -17 } as const;

export const POLICE_COMPOUND_WALL = {
    height: 2.1,
    thickness: 0.3,
    frontZ: -17.7,
    gateHalfWidth: 2.4,
    clearZone: 3.0,
} as const;

export const POLICE_GROUND_OBJECTS: readonly { id: string; x: number; z: number; r: number }[] = [
    { id: 'planter-west', x: -10, z: -20.5, r: 1.7 },
    { id: 'planter-east', x: 10, z: -20.5, r: 1.7 },
    { id: 'lamp-west', x: -12, z: -19.5, r: 0.3 },
    { id: 'lamp-east', x: 12, z: -19.5, r: 0.3 },
    { id: 'flagpole', x: 9, z: -19, r: 0.3 },
    { id: 'security-booth', x: -7.6, z: -19.6, r: 1.3 },
    { id: 'police-car-a', x: -22, z: -21, r: 2.4 },
    { id: 'police-car-b', x: -14, z: -21, r: 2.4 },
];

export function clearanceFromPoint(px: number, pz: number, o: { x: number; z: number; r: number }): number {
    return Math.max(0, Math.hypot(px - o.x, pz - o.z) - o.r);
}
