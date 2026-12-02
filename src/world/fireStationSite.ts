export const FIRE_DOOR_POINT = { x: 0, z: -19 } as const;

export const FIRE_CLEAR_ZONE = 3.0;

export const FIRE_CLEAR_OBJECTS: readonly { id: string; x: number; z: number; r: number }[] = [
    { id: 'appliance-bay-west', x: -14, z: -17.1, r: 4.5 },
    { id: 'appliance-bay-east', x: 14, z: -17.1, r: 4.5 },
    { id: 'hydrant', x: -6, z: -21, r: 0.4 },
    { id: 'lamp-west', x: -10, z: -21, r: 0.3 },
    { id: 'lamp-east', x: 10, z: -21, r: 0.3 },
];

export function fireClearance(px: number, pz: number, o: { x: number; z: number; r: number }): number {
    return Math.max(0, Math.hypot(px - o.x, pz - o.z) - o.r);
}
