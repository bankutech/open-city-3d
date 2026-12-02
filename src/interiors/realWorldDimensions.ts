export const ARCHITECTURAL_STANDARDS = {
    internalDoor: {
        minWidth: 0.8,
        maxWidth: 0.9,
        minHeight: 2.0,
        maxHeight: 2.1,
        width: 0.88,
        height: 2.08,
    },
    mainEntranceDoor: {
        minWidth: 1.0,
        maxWidth: 1.2,
        height: 2.1,
        width: 1.15,
    },
    corridor: {
        minWidth: 1.2,
        preferredWidth: 1.5,
        width: 1.5,
    },
    stair: {
        minRise: 0.15,
        maxRise: 0.19,
        rise: 0.17,
        minTread: 0.25,
        maxTread: 0.28,
        tread: 0.27,
        handrailHeight: 0.9,
    },
    liftCar: {
        width: 1.1,
        depth: 1.4,
        height: 2.1,
    },
    diningTable: {
        height: 0.75,
        width: 0.8,
        depth: 0.8,
    },
    chair: {
        seatHeight: 0.45,
        width: 0.5,
        depth: 0.5,
    },
    desk: {
        height: 0.75,
        minWidth: 1.2,
        maxWidth: 1.6,
        width: 1.4,
        depth: 0.75,
    },
    doubleBed: {
        minWidth: 1.4,
        maxWidth: 1.6,
        width: 1.55,
        minLength: 1.9,
        maxLength: 2.0,
        length: 1.95,
    },
    counter: {
        height: 1.0,
        depth: 0.6,
    },
    atm: {
        width: 0.7,
        height: 1.4,
        depth: 0.6,
    },
    shelf: {
        height: 2.0,
        minDepth: 0.3,
        maxDepth: 0.4,
        depth: 0.36,
    },
    toiletCubicle: {
        minLength: 1.5,
        minWidth: 1.0,
        accessibleLength: 1.5,
        accessibleWidth: 1.7,
        doorWidth: 0.85,
    },
    parkingBay: {
        minWidth: 2.4,
        maxWidth: 2.5,
        width: 2.45,
        minLength: 4.8,
        maxLength: 5.0,
        length: 4.9,
    },
} as const;
export function isWithinRange(value: number, min: number, max: number, eps = 1e-6): boolean {
    return Number.isFinite(value) && value >= min - eps && value <= max + eps;
}
