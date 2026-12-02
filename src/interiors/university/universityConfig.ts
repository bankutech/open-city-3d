import type { GraphicsQuality } from '../../store/useGameStore';
import type { SeatSpot } from '../../utils/seating';
export type UniversityFloorId = 0 | 1 | 2;
export type UniversityRoomType = 'lobby' | 'corridor' | 'lecture-hall' | 'classroom' | 'seminar' | 'library' | 'faculty-office' | 'restroom' | 'cafeteria' | 'core';
export type FloorMaterialKind = 'plaster' | 'linoleum' | 'carpet-tile' | 'concrete' | 'tile' | 'aisle-carpet';
export interface DoorSpec {
    id: string;
    x: number;
    z: number;
    axis: 'x' | 'z';
    width: number;
    height: number;
    doubleDoor?: boolean;
    fireRated?: boolean;
    glassTop?: boolean;
    swingDir?: 1 | -1;
    plaque?: string;
}
export interface WindowWallSide {
    wall: 'north' | 'south' | 'east' | 'west';
    fromOffset: number;
    toOffset: number;
    sillHeight: number;
    headHeight: number;
}
export interface RoomBounds {
    xMin: number;
    xMax: number;
    zMin: number;
    zMax: number;
}
export interface RoomConfig {
    id: string;
    floor: UniversityFloorId;
    type: UniversityRoomType;
    label: string;
    shortCode: string;
    department?: string;
    facultyName?: string;
    bounds: RoomBounds;
    ceilingHeight: number;
    capacity: number;
    wear: number;
    floorKind: FloorMaterialKind;
    doors: DoorSpec[];
    windows: WindowWallSide[];
    adjacentRoomIds: string[];
    quickSpot?: {
        x: number;
        z: number;
        yaw: number;
    };
}
export interface UniversityFloorConfig {
    floor: UniversityFloorId;
    name: string;
    hudFloorLabel: string;
    spawnPos: [
        number,
        number,
        number
    ];
    spawnYaw: number;
    rooms: RoomConfig[];
}
export interface UniversityBoxCollider {
    id: string;
    x: number;
    z: number;
    hw: number;
    hd: number;
    doorId?: string;
}
export const UNI_BUILDING = {
    width: 60,
    depth: 30,
    halfW: 30,
    halfD: 15,
    corridorZMin: -2.2,
    corridorZMax: 2.2,
    wallThickness: 0.24,
    doorHeight: 2.1,
    singleDoorWidth: 1.04,
    doubleDoorWidth: 2.2,
    deskHeight: 0.75,
    chairSeatHeight: 0.45,
    whiteboardBottomY: 0.9,
} as const;
export const LECTURE_HALL_TIERS = {
    xMin: -29.2,
    xMax: -12.4,
    aisleLeftX: -27.2,
    aisleCenterX: -20.8,
    aisleRightX: -14.4,
    stageZMin: -14.2,
    stageZMax: -9.4,
    stageY: 0.42,
    firstRowZ: -6.4,
    rowPitch: 2.1,
    stepRise: 0.32,
    rowCount: 8,
    seatsPerRow: 15,
    walkwayXMin: -12.4,
} as const;
export const LECTURE_ROW_OFFSETS_X: readonly number[] = [
    -7.6, -6.7, -5.8,
    -3.6, -2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.6,
    5.8, 6.7, 7.6,
] as const;
export const UNIVERSITY_FLOORS: Record<UniversityFloorId, UniversityFloorConfig> = {
    0: {
        floor: 0,
        name: 'Ground Floor',
        hudFloorLabel: 'Ground Floor',
        spawnPos: [0, 0, 11.8],
        spawnYaw: Math.PI,
        rooms: [
            {
                id: 'u-f0-lobby',
                floor: 0,
                type: 'lobby',
                label: 'Main Lobby',
                shortCode: 'G-01',
                bounds: { xMin: -10, xMax: 10, zMin: 2.2, zMax: 15 },
                ceilingHeight: 4.5,
                capacity: 40,
                wear: 0.22,
                floorKind: 'concrete',
                doors: [
                    {
                        id: 'door-lobby-south',
                        x: 0,
                        z: 15,
                        axis: 'z',
                        width: 2.6,
                        height: 2.4,
                        doubleDoor: true,
                        glassTop: true,
                        swingDir: 1,
                        plaque: 'MAIN ENTRANCE · FOUNDERS HALL',
                    },
                    {
                        id: 'door-lobby-corridor',
                        x: 0,
                        z: 2.2,
                        axis: 'z',
                        width: 4.2,
                        height: 3.1,
                        doubleDoor: true,
                        glassTop: true,
                        swingDir: -1,
                    },
                ],
                windows: [
                    { wall: 'south', fromOffset: 1.5, toOffset: 7.5, sillHeight: 0.25, headHeight: 3.8 },
                    { wall: 'south', fromOffset: 12.5, toOffset: 18.5, sillHeight: 0.25, headHeight: 3.8 },
                ],
                adjacentRoomIds: ['u-f0-corridor', 'u-f0-lecture', 'u-f0-core'],
                quickSpot: { x: 0, z: 10.5, yaw: Math.PI },
            },
            {
                id: 'u-f0-corridor',
                floor: 0,
                type: 'corridor',
                label: 'Central Corridor',
                shortCode: 'G-HALL',
                bounds: { xMin: -10, xMax: 30, zMin: -2.2, zMax: 2.2 },
                ceilingHeight: 3.3,
                capacity: 60,
                wear: 0.34,
                floorKind: 'concrete',
                doors: [],
                windows: [{ wall: 'east', fromOffset: 0.7, toOffset: 3.7, sillHeight: 0.85, headHeight: 2.7 }],
                adjacentRoomIds: [
                    'u-f0-lobby',
                    'u-f0-lecture',
                    'u-f0-class-101',
                    'u-f0-cafeteria',
                    'u-f0-core',
                    'u-f0-restroom',
                ],
                quickSpot: { x: 4, z: 0, yaw: -Math.PI / 2 },
            },
            {
                id: 'u-f0-lecture',
                floor: 0,
                type: 'lecture-hall',
                label: 'Lecture Hall A',
                shortCode: 'LH-100',
                bounds: { xMin: -30, xMax: -10, zMin: -15, zMax: 15 },
                ceilingHeight: 4.6,
                capacity: 120,
                wear: 0.25,
                floorKind: 'aisle-carpet',
                doors: [
                    {
                        id: 'door-lh-corridor',
                        x: -10,
                        z: 0,
                        axis: 'x',
                        width: 2.2,
                        height: 2.2,
                        doubleDoor: true,
                        swingDir: -1,
                        plaque: 'LH-100 · LECTURE HALL A (120 SEATS)',
                    },
                    {
                        id: 'door-lh-lobby',
                        x: -10,
                        z: 10.8,
                        axis: 'x',
                        width: 1.8,
                        height: 2.15,
                        doubleDoor: true,
                        swingDir: -1,
                        plaque: 'LECTURE HALL REAR ENTRY',
                    },
                ],
                windows: [],
                adjacentRoomIds: ['u-f0-corridor', 'u-f0-lobby'],
                quickSpot: { x: -20.8, z: -8.2, yaw: Math.PI },
            },
            {
                id: 'u-f0-class-101',
                floor: 0,
                type: 'classroom',
                label: 'Classroom 101',
                shortCode: 'RM-101',
                bounds: { xMin: -10, xMax: 10, zMin: -15, zMax: -2.2 },
                ceilingHeight: 3.3,
                capacity: 30,
                wear: 0.29,
                floorKind: 'linoleum',
                doors: [
                    {
                        id: 'door-101-main',
                        x: -1.8,
                        z: -2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        glassTop: true,
                        swingDir: -1,
                        plaque: 'RM 101 · COMPUTER SYSTEMS LECTURE',
                    },
                    {
                        id: 'door-101-east',
                        x: 6.4,
                        z: -2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        glassTop: true,
                        swingDir: -1,
                    },
                ],
                windows: [
                    { wall: 'north', fromOffset: 2.0, toOffset: 8.5, sillHeight: 0.9, headHeight: 2.85 },
                    { wall: 'north', fromOffset: 11.5, toOffset: 18.0, sillHeight: 0.9, headHeight: 2.85 },
                ],
                adjacentRoomIds: ['u-f0-corridor', 'u-f0-cafeteria'],
                quickSpot: { x: -2.4, z: -6.75, yaw: Math.PI },
            },
            {
                id: 'u-f0-cafeteria',
                floor: 0,
                type: 'cafeteria',
                label: 'Campus Commons Cafe',
                shortCode: 'G-CAFE',
                bounds: { xMin: 10, xMax: 30, zMin: -15, zMax: -2.2 },
                ceilingHeight: 3.4,
                capacity: 28,
                wear: 0.36,
                floorKind: 'tile',
                doors: [
                    {
                        id: 'door-cafe-corridor',
                        x: 18.0,
                        z: -2.2,
                        axis: 'z',
                        width: 2.2,
                        height: 2.2,
                        doubleDoor: true,
                        glassTop: true,
                        swingDir: -1,
                        plaque: 'COMMONS CAFE & VENDING',
                    },
                ],
                windows: [
                    { wall: 'north', fromOffset: 2.2, toOffset: 17.8, sillHeight: 0.85, headHeight: 2.9 },
                    { wall: 'east', fromOffset: 2.0, toOffset: 10.8, sillHeight: 0.85, headHeight: 2.9 },
                ],
                adjacentRoomIds: ['u-f0-corridor', 'u-f0-class-101'],
                quickSpot: { x: 18.0, z: -5.8, yaw: Math.PI },
            },
            {
                id: 'u-f0-core',
                floor: 0,
                type: 'core',
                label: 'Stairwell & Elevator',
                shortCode: 'CORE-A',
                bounds: { xMin: 10, xMax: 18, zMin: 2.2, zMax: 15 },
                ceilingHeight: 3.4,
                capacity: 12,
                wear: 0.3,
                floorKind: 'concrete',
                doors: [
                    {
                        id: 'door-core-0',
                        x: 14.0,
                        z: 2.2,
                        axis: 'z',
                        width: 1.6,
                        height: 2.15,
                        doubleDoor: true,
                        fireRated: true,
                        glassTop: true,
                        swingDir: 1,
                        plaque: 'STAIRS & ELEVATOR · FLOORS G–2',
                    },
                ],
                windows: [],
                adjacentRoomIds: ['u-f0-corridor', 'u-f0-lobby', 'u-f0-restroom'],
                quickSpot: { x: 13.8, z: 5.5, yaw: 0 },
            },
            {
                id: 'u-f0-restroom',
                floor: 0,
                type: 'restroom',
                label: 'Restroom G',
                shortCode: 'WC-01',
                bounds: { xMin: 18, xMax: 30, zMin: 2.2, zMax: 15 },
                ceilingHeight: 3.1,
                capacity: 8,
                wear: 0.2,
                floorKind: 'tile',
                doors: [
                    {
                        id: 'door-wc-0',
                        x: 23.0,
                        z: 2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        swingDir: 1,
                        plaque: 'RESTROOMS · ACCESSIBLE',
                    },
                ],
                windows: [],
                adjacentRoomIds: ['u-f0-corridor', 'u-f0-core'],
            },
        ],
    },
    1: {
        floor: 1,
        name: 'First Floor',
        hudFloorLabel: 'Floor 1',
        spawnPos: [13.5, 0, 0],
        spawnYaw: -Math.PI / 2,
        rooms: [
            {
                id: 'u-f1-corridor',
                floor: 1,
                type: 'corridor',
                label: 'Central Corridor',
                shortCode: '1F-HALL',
                bounds: { xMin: -30, xMax: 30, zMin: -2.2, zMax: 2.2 },
                ceilingHeight: 3.3,
                capacity: 70,
                wear: 0.28,
                floorKind: 'concrete',
                doors: [],
                windows: [
                    { wall: 'west', fromOffset: 0.7, toOffset: 3.7, sillHeight: 0.85, headHeight: 2.7 },
                    { wall: 'east', fromOffset: 0.7, toOffset: 3.7, sillHeight: 0.85, headHeight: 2.7 },
                ],
                adjacentRoomIds: [
                    'u-f1-library',
                    'u-f1-seminar-201',
                    'u-f1-class-202',
                    'u-f1-study-annex',
                    'u-f1-seminar-203',
                    'u-f1-core',
                    'u-f1-restroom',
                ],
            },
            {
                id: 'u-f1-library',
                floor: 1,
                type: 'library',
                label: 'University Library',
                shortCode: 'LIB-200',
                bounds: { xMin: -30, xMax: 0, zMin: -15, zMax: -2.2 },
                ceilingHeight: 3.4,
                capacity: 48,
                wear: 0.14,
                floorKind: 'carpet-tile',
                doors: [
                    {
                        id: 'door-lib-west',
                        x: -22.0,
                        z: -2.2,
                        axis: 'z',
                        width: 2.1,
                        height: 2.15,
                        doubleDoor: true,
                        glassTop: true,
                        swingDir: -1,
                        plaque: 'UNIVERSITY LIBRARY · READING ROOM',
                    },
                    {
                        id: 'door-lib-east',
                        x: -6.5,
                        z: -2.2,
                        axis: 'z',
                        width: 1.6,
                        height: 2.15,
                        doubleDoor: true,
                        glassTop: true,
                        swingDir: -1,
                    },
                ],
                windows: [
                    { wall: 'north', fromOffset: 2.0, toOffset: 28.0, sillHeight: 0.85, headHeight: 2.9 },
                    { wall: 'west', fromOffset: 2.0, toOffset: 10.8, sillHeight: 0.85, headHeight: 2.9 },
                ],
                adjacentRoomIds: ['u-f1-corridor', 'u-f1-seminar-201'],
                quickSpot: { x: -16, z: -6.5, yaw: Math.PI },
            },
            {
                id: 'u-f1-seminar-201',
                floor: 1,
                type: 'seminar',
                label: 'Seminar Room 201',
                shortCode: 'SEM-201',
                bounds: { xMin: 0, xMax: 15, zMin: -15, zMax: -2.2 },
                ceilingHeight: 3.25,
                capacity: 12,
                wear: 0.18,
                floorKind: 'carpet-tile',
                doors: [
                    {
                        id: 'door-sem-201',
                        x: 7.5,
                        z: -2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        glassTop: true,
                        swingDir: -1,
                        plaque: 'SEM 201 · COLLOQUIUM SUITE',
                    },
                ],
                windows: [{ wall: 'north', fromOffset: 2.0, toOffset: 13.0, sillHeight: 0.85, headHeight: 2.8 }],
                adjacentRoomIds: ['u-f1-corridor', 'u-f1-library', 'u-f1-class-202'],
                quickSpot: { x: 7.5, z: -6.3, yaw: Math.PI },
            },
            {
                id: 'u-f1-class-202',
                floor: 1,
                type: 'classroom',
                label: 'Classroom 202',
                shortCode: 'RM-202',
                bounds: { xMin: 15, xMax: 30, zMin: -15, zMax: -2.2 },
                ceilingHeight: 3.25,
                capacity: 30,
                wear: 0.31,
                floorKind: 'linoleum',
                doors: [
                    {
                        id: 'door-class-202',
                        x: 22.5,
                        z: -2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        glassTop: true,
                        swingDir: -1,
                        plaque: 'RM 202 · APPLIED MATHEMATICS',
                    },
                ],
                windows: [
                    { wall: 'north', fromOffset: 2.0, toOffset: 13.0, sillHeight: 0.9, headHeight: 2.8 },
                    { wall: 'east', fromOffset: 2.0, toOffset: 10.8, sillHeight: 0.9, headHeight: 2.8 },
                ],
                adjacentRoomIds: ['u-f1-corridor', 'u-f1-seminar-201'],
                quickSpot: { x: 20.6, z: -6.75, yaw: Math.PI },
            },
            {
                id: 'u-f1-study-annex',
                floor: 1,
                type: 'library',
                label: 'Quiet Study Carrels',
                shortCode: 'LIB-204',
                bounds: { xMin: -30, xMax: -10, zMin: 2.2, zMax: 15 },
                ceilingHeight: 3.3,
                capacity: 24,
                wear: 0.12,
                floorKind: 'carpet-tile',
                doors: [
                    {
                        id: 'door-study-annex',
                        x: -20.0,
                        z: 2.2,
                        axis: 'z',
                        width: 1.6,
                        height: 2.15,
                        doubleDoor: true,
                        glassTop: true,
                        swingDir: 1,
                        plaque: 'QUIET STUDY ANNEX',
                    },
                ],
                windows: [
                    { wall: 'south', fromOffset: 2.0, toOffset: 18.0, sillHeight: 0.85, headHeight: 2.85 },
                    { wall: 'west', fromOffset: 2.0, toOffset: 10.8, sillHeight: 0.85, headHeight: 2.85 },
                ],
                adjacentRoomIds: ['u-f1-corridor', 'u-f1-seminar-203'],
            },
            {
                id: 'u-f1-seminar-203',
                floor: 1,
                type: 'seminar',
                label: 'Seminar Room 203',
                shortCode: 'SEM-203',
                bounds: { xMin: -10, xMax: 10, zMin: 2.2, zMax: 15 },
                ceilingHeight: 3.25,
                capacity: 12,
                wear: 0.21,
                floorKind: 'carpet-tile',
                doors: [
                    {
                        id: 'door-sem-203',
                        x: 0,
                        z: 2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        glassTop: true,
                        swingDir: 1,
                        plaque: 'SEM 203 · DATA SYSTEMS WORKSHOP',
                    },
                ],
                windows: [{ wall: 'south', fromOffset: 2.0, toOffset: 18.0, sillHeight: 0.85, headHeight: 2.85 }],
                adjacentRoomIds: ['u-f1-corridor', 'u-f1-study-annex', 'u-f1-core'],
            },
            {
                id: 'u-f1-core',
                floor: 1,
                type: 'core',
                label: 'Stairwell & Elevator',
                shortCode: 'CORE-A',
                bounds: { xMin: 10, xMax: 18, zMin: 2.2, zMax: 15 },
                ceilingHeight: 3.4,
                capacity: 12,
                wear: 0.28,
                floorKind: 'concrete',
                doors: [
                    {
                        id: 'door-core-1',
                        x: 14.0,
                        z: 2.2,
                        axis: 'z',
                        width: 1.6,
                        height: 2.15,
                        doubleDoor: true,
                        fireRated: true,
                        glassTop: true,
                        swingDir: 1,
                        plaque: 'STAIRS & ELEVATOR · FLOOR 1',
                    },
                ],
                windows: [],
                adjacentRoomIds: ['u-f1-corridor', 'u-f1-restroom', 'u-f1-seminar-203'],
            },
            {
                id: 'u-f1-restroom',
                floor: 1,
                type: 'restroom',
                label: 'Restroom 1F',
                shortCode: 'WC-101',
                bounds: { xMin: 18, xMax: 30, zMin: 2.2, zMax: 15 },
                ceilingHeight: 3.1,
                capacity: 8,
                wear: 0.19,
                floorKind: 'tile',
                doors: [
                    {
                        id: 'door-wc-1',
                        x: 23.0,
                        z: 2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        swingDir: 1,
                        plaque: 'RESTROOMS · 1F',
                    },
                ],
                windows: [],
                adjacentRoomIds: ['u-f1-corridor', 'u-f1-core'],
            },
        ],
    },
    2: {
        floor: 2,
        name: 'Second Floor',
        hudFloorLabel: 'Floor 2',
        spawnPos: [13.5, 0, 0],
        spawnYaw: -Math.PI / 2,
        rooms: [
            {
                id: 'u-f2-corridor',
                floor: 2,
                type: 'corridor',
                label: 'Faculty Corridor',
                shortCode: '2F-HALL',
                bounds: { xMin: -30, xMax: 30, zMin: -2.2, zMax: 2.2 },
                ceilingHeight: 3.3,
                capacity: 50,
                wear: 0.22,
                floorKind: 'concrete',
                doors: [],
                windows: [
                    { wall: 'west', fromOffset: 0.7, toOffset: 3.7, sillHeight: 0.85, headHeight: 2.7 },
                    { wall: 'east', fromOffset: 0.7, toOffset: 3.7, sillHeight: 0.85, headHeight: 2.7 },
                ],
                adjacentRoomIds: [
                    'u-f2-office-1',
                    'u-f2-office-2',
                    'u-f2-office-3',
                    'u-f2-office-4',
                    'u-f2-office-5',
                    'u-f2-seminar-302',
                    'u-f2-library-303',
                    'u-f2-class-301',
                    'u-f2-core',
                    'u-f2-restroom',
                ],
            },
            {
                id: 'u-f2-office-1',
                floor: 2,
                type: 'faculty-office',
                label: 'Dr. Nair Office',
                shortCode: 'FAC-301',
                facultyName: 'Dr. Evelyn Nair',
                department: 'Computer Science',
                bounds: { xMin: -30, xMax: -22, zMin: -15, zMax: -2.2 },
                ceilingHeight: 3.15,
                capacity: 3,
                wear: 0.16,
                floorKind: 'carpet-tile',
                doors: [
                    {
                        id: 'door-fac-1',
                        x: -26,
                        z: -2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        swingDir: -1,
                        plaque: 'Dr. E. Nair · Computer Science',
                    },
                ],
                windows: [
                    { wall: 'north', fromOffset: 1.5, toOffset: 6.5, sillHeight: 0.85, headHeight: 2.75 },
                    { wall: 'west', fromOffset: 2.0, toOffset: 10.5, sillHeight: 0.85, headHeight: 2.75 },
                ],
                adjacentRoomIds: ['u-f2-corridor', 'u-f2-office-2'],
                quickSpot: { x: -25.8, z: -6.8, yaw: Math.PI },
            },
            {
                id: 'u-f2-office-2',
                floor: 2,
                type: 'faculty-office',
                label: 'Dr. Vance Office',
                shortCode: 'FAC-302',
                facultyName: 'Dr. Marcus Vance',
                department: 'AI & Robotics',
                bounds: { xMin: -22, xMax: -14, zMin: -15, zMax: -2.2 },
                ceilingHeight: 3.15,
                capacity: 3,
                wear: 0.24,
                floorKind: 'carpet-tile',
                doors: [
                    {
                        id: 'door-fac-2',
                        x: -18,
                        z: -2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        swingDir: -1,
                        plaque: 'Dr. M. Vance · AI & Robotics',
                    },
                ],
                windows: [{ wall: 'north', fromOffset: 1.5, toOffset: 6.5, sillHeight: 0.85, headHeight: 2.75 }],
                adjacentRoomIds: ['u-f2-corridor', 'u-f2-office-1', 'u-f2-office-3'],
            },
            {
                id: 'u-f2-office-3',
                floor: 2,
                type: 'faculty-office',
                label: 'Dr. Subramanian Office',
                shortCode: 'FAC-303',
                facultyName: 'Dr. Priya Subramanian',
                department: 'Applied Mathematics',
                bounds: { xMin: -14, xMax: -6, zMin: -15, zMax: -2.2 },
                ceilingHeight: 3.15,
                capacity: 3,
                wear: 0.12,
                floorKind: 'carpet-tile',
                doors: [
                    {
                        id: 'door-fac-3',
                        x: -10,
                        z: -2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        swingDir: -1,
                        plaque: 'Dr. P. Subramanian · Mathematics',
                    },
                ],
                windows: [{ wall: 'north', fromOffset: 1.5, toOffset: 6.5, sillHeight: 0.85, headHeight: 2.75 }],
                adjacentRoomIds: ['u-f2-corridor', 'u-f2-office-2', 'u-f2-office-4'],
            },
            {
                id: 'u-f2-office-4',
                floor: 2,
                type: 'faculty-office',
                label: 'Dr. Lindqvist Office',
                shortCode: 'FAC-304',
                facultyName: 'Dr. Henrik Lindqvist',
                department: 'Systems Architecture',
                bounds: { xMin: -6, xMax: 2, zMin: -15, zMax: -2.2 },
                ceilingHeight: 3.15,
                capacity: 3,
                wear: 0.19,
                floorKind: 'carpet-tile',
                doors: [
                    {
                        id: 'door-fac-4',
                        x: -2,
                        z: -2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        swingDir: -1,
                        plaque: 'Dr. H. Lindqvist · Architecture',
                    },
                ],
                windows: [{ wall: 'north', fromOffset: 1.5, toOffset: 6.5, sillHeight: 0.85, headHeight: 2.75 }],
                adjacentRoomIds: ['u-f2-corridor', 'u-f2-office-3', 'u-f2-office-5'],
            },
            {
                id: 'u-f2-office-5',
                floor: 2,
                type: 'faculty-office',
                label: 'Dr. Rostova Office',
                shortCode: 'FAC-305',
                facultyName: 'Dr. Elena Rostova',
                department: 'Computational Science',
                bounds: { xMin: 2, xMax: 10, zMin: -15, zMax: -2.2 },
                ceilingHeight: 3.15,
                capacity: 3,
                wear: 0.15,
                floorKind: 'carpet-tile',
                doors: [
                    {
                        id: 'door-fac-5',
                        x: 6,
                        z: -2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        swingDir: -1,
                        plaque: 'Dr. E. Rostova · Comp. Science',
                    },
                ],
                windows: [{ wall: 'north', fromOffset: 1.5, toOffset: 6.5, sillHeight: 0.85, headHeight: 2.75 }],
                adjacentRoomIds: ['u-f2-corridor', 'u-f2-office-4', 'u-f2-seminar-302'],
            },
            {
                id: 'u-f2-seminar-302',
                floor: 2,
                type: 'seminar',
                label: 'Faculty Boardroom 302',
                shortCode: 'SEM-302',
                bounds: { xMin: 10, xMax: 30, zMin: -15, zMax: -2.2 },
                ceilingHeight: 3.3,
                capacity: 14,
                wear: 0.12,
                floorKind: 'carpet-tile',
                doors: [
                    {
                        id: 'door-sem-302',
                        x: 20,
                        z: -2.2,
                        axis: 'z',
                        width: 1.6,
                        height: 2.15,
                        doubleDoor: true,
                        glassTop: true,
                        swingDir: -1,
                        plaque: 'SEM 302 · SENATE CONFERENCE',
                    },
                ],
                windows: [
                    { wall: 'north', fromOffset: 2.5, toOffset: 17.5, sillHeight: 0.85, headHeight: 2.85 },
                    { wall: 'east', fromOffset: 2.0, toOffset: 10.8, sillHeight: 0.85, headHeight: 2.85 },
                ],
                adjacentRoomIds: ['u-f2-corridor', 'u-f2-office-5'],
            },
            {
                id: 'u-f2-library-303',
                floor: 2,
                type: 'library',
                label: 'Graduate Archive',
                shortCode: 'ARC-303',
                bounds: { xMin: -30, xMax: -10, zMin: 2.2, zMax: 15 },
                ceilingHeight: 3.3,
                capacity: 22,
                wear: 0.14,
                floorKind: 'carpet-tile',
                doors: [
                    {
                        id: 'door-arc-303',
                        x: -20,
                        z: 2.2,
                        axis: 'z',
                        width: 1.6,
                        height: 2.15,
                        doubleDoor: true,
                        glassTop: true,
                        swingDir: 1,
                        plaque: 'ARCHIVES & THESIS COLLECTION',
                    },
                ],
                windows: [
                    { wall: 'south', fromOffset: 2.0, toOffset: 18.0, sillHeight: 0.85, headHeight: 2.85 },
                    { wall: 'west', fromOffset: 2.0, toOffset: 10.8, sillHeight: 0.85, headHeight: 2.85 },
                ],
                adjacentRoomIds: ['u-f2-corridor', 'u-f2-class-301'],
            },
            {
                id: 'u-f2-class-301',
                floor: 2,
                type: 'classroom',
                label: 'Classroom 301',
                shortCode: 'RM-301',
                bounds: { xMin: -10, xMax: 10, zMin: 2.2, zMax: 15 },
                ceilingHeight: 3.3,
                capacity: 30,
                wear: 0.23,
                floorKind: 'linoleum',
                doors: [
                    {
                        id: 'door-class-301',
                        x: 0,
                        z: 2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        glassTop: true,
                        swingDir: 1,
                        plaque: 'RM 301 · ALGORITHMS & SEMINARS',
                    },
                ],
                windows: [{ wall: 'south', fromOffset: 2.0, toOffset: 18.0, sillHeight: 0.9, headHeight: 2.8 }],
                adjacentRoomIds: ['u-f2-corridor', 'u-f2-library-303', 'u-f2-core'],
                quickSpot: { x: -2.4, z: 6.75, yaw: 0 },
            },
            {
                id: 'u-f2-core',
                floor: 2,
                type: 'core',
                label: 'Stairwell & Elevator',
                shortCode: 'CORE-A',
                bounds: { xMin: 10, xMax: 18, zMin: 2.2, zMax: 15 },
                ceilingHeight: 3.4,
                capacity: 12,
                wear: 0.25,
                floorKind: 'concrete',
                doors: [
                    {
                        id: 'door-core-2',
                        x: 14.0,
                        z: 2.2,
                        axis: 'z',
                        width: 1.6,
                        height: 2.15,
                        doubleDoor: true,
                        fireRated: true,
                        glassTop: true,
                        swingDir: 1,
                        plaque: 'STAIRS & ELEVATOR · FLOOR 2',
                    },
                ],
                windows: [],
                adjacentRoomIds: ['u-f2-corridor', 'u-f2-class-301', 'u-f2-restroom'],
            },
            {
                id: 'u-f2-restroom',
                floor: 2,
                type: 'restroom',
                label: 'Restroom 2F',
                shortCode: 'WC-201',
                bounds: { xMin: 18, xMax: 30, zMin: 2.2, zMax: 15 },
                ceilingHeight: 3.1,
                capacity: 8,
                wear: 0.18,
                floorKind: 'tile',
                doors: [
                    {
                        id: 'door-wc-2',
                        x: 23.0,
                        z: 2.2,
                        axis: 'z',
                        width: UNI_BUILDING.singleDoorWidth,
                        height: UNI_BUILDING.doorHeight,
                        swingDir: 1,
                        plaque: 'RESTROOMS · 2F',
                    },
                ],
                windows: [],
                adjacentRoomIds: ['u-f2-corridor', 'u-f2-core'],
            },
        ],
    },
};
export interface UniversityQualityProfile {
    shadowMapSize: 512 | 1024 | 2048;
    activeLightCount: number;
    trofferGlowIntensity: number;
    windowBounceIntensity: number;
    detailLodDistance: number;
    cullAdjacentOnly: boolean;
    textureScale: number;
}
export function getUniversityQualityProfile(quality: GraphicsQuality): UniversityQualityProfile {
    switch (quality) {
        case 'LOW':
            return {
                shadowMapSize: 512,
                activeLightCount: 1,
                trofferGlowIntensity: 0.55,
                windowBounceIntensity: 0.35,
                detailLodDistance: 18,
                cullAdjacentOnly: true,
                textureScale: 0.5,
            };
        case 'MEDIUM':
            return {
                shadowMapSize: 1024,
                activeLightCount: 2,
                trofferGlowIntensity: 0.78,
                windowBounceIntensity: 0.6,
                detailLodDistance: 28,
                cullAdjacentOnly: true,
                textureScale: 0.75,
            };
        case 'ULTRA':
            return {
                shadowMapSize: 2048,
                activeLightCount: 4,
                trofferGlowIntensity: 1.0,
                windowBounceIntensity: 0.9,
                detailLodDistance: 46,
                cullAdjacentOnly: false,
                textureScale: 1.0,
            };
        case 'HIGH':
        default:
            return {
                shadowMapSize: 2048,
                activeLightCount: 3,
                trofferGlowIntensity: 0.92,
                windowBounceIntensity: 0.78,
                detailLodDistance: 36,
                cullAdjacentOnly: false,
                textureScale: 1.0,
            };
    }
}
export function getRoomAtPosition(floor: UniversityFloorId, x: number, z: number): {
    room: RoomConfig;
    hudLabel: string;
} {
    const cfg = UNIVERSITY_FLOORS[floor];
    for (const r of cfg.rooms) {
        if (x >= r.bounds.xMin && x <= r.bounds.xMax && z >= r.bounds.zMin && z <= r.bounds.zMax) {
            return { room: r, hudLabel: `${r.label} · ${cfg.hudFloorLabel}` };
        }
    }
    const fallback = cfg.rooms.find((r) => r.type === 'corridor') ?? cfg.rooms[0];
    return { room: fallback, hudLabel: `${fallback.label} · ${cfg.hudFloorLabel}` };
}
export function isUniversityRoomVisible(room: RoomConfig, activeRoom: RoomConfig, quality: GraphicsQuality): boolean {
    if (room.id === activeRoom.id)
        return true;
    if (activeRoom.adjacentRoomIds.includes(room.id) || room.adjacentRoomIds.includes(activeRoom.id)) {
        return true;
    }
    const profile = getUniversityQualityProfile(quality);
    if (profile.cullAdjacentOnly)
        return false;
    const cx = (room.bounds.xMin + room.bounds.xMax) * 0.5;
    const cz = (room.bounds.zMin + room.bounds.zMax) * 0.5;
    const ax = (activeRoom.bounds.xMin + activeRoom.bounds.xMax) * 0.5;
    const az = (activeRoom.bounds.zMin + activeRoom.bounds.zMax) * 0.5;
    return Math.hypot(cx - ax, cz - az) <= profile.detailLodDistance;
}
export function getUniversityFloorY(floor: UniversityFloorId, x: number, z: number): number {
    if (floor === 0 && x >= -30 && x <= LECTURE_HALL_TIERS.xMax && z >= LECTURE_HALL_TIERS.firstRowZ - 0.8 && z <= 12.2) {
        const startZ = LECTURE_HALL_TIERS.firstRowZ - 0.8;
        const totalDepth = LECTURE_HALL_TIERS.rowCount * LECTURE_HALL_TIERS.rowPitch;
        if (z <= startZ + totalDepth) {
            const aisleXMatch = Math.abs(x - LECTURE_HALL_TIERS.aisleCenterX) <= 1.25 ||
                Math.abs(x - LECTURE_HALL_TIERS.aisleLeftX) <= 0.9 ||
                Math.abs(x - LECTURE_HALL_TIERS.aisleRightX) <= 0.9;
            if (aisleXMatch) {
                const t = Math.max(0, Math.min(1, (z - startZ) / totalDepth));
                return t * (LECTURE_HALL_TIERS.rowCount - 1) * LECTURE_HALL_TIERS.stepRise;
            }
            const rowIdx = Math.max(0, Math.min(LECTURE_HALL_TIERS.rowCount - 1, Math.floor((z - startZ) / LECTURE_HALL_TIERS.rowPitch)));
            return rowIdx * LECTURE_HALL_TIERS.stepRise;
        }
    }
    return 0;
}
function splitWallWithDoors(start: number, end: number, doors: DoorSpec[], getCoord: (d: DoorSpec) => number): [
    number,
    number
][] {
    const sorted = [...doors]
        .filter((d) => {
        const c = getCoord(d);
        return c > start && c < end;
    })
        .sort((a, b) => getCoord(a) - getCoord(b));
    const out: [
        number,
        number
    ][] = [];
    let cursor = start;
    for (const d of sorted) {
        const c = getCoord(d);
        const half = d.width * 0.5;
        if (c - half > cursor + 0.05) {
            out.push([cursor, c - half]);
        }
        cursor = Math.max(cursor, c + half);
    }
    if (end > cursor + 0.05) {
        out.push([cursor, end]);
    }
    return out;
}
export interface ClassroomLayoutData {
    facingNorth: boolean;
    frontWallZ: number;
    teacherX: number;
    teacherZ: number;
    tablePositions: {
        x: number;
        z: number;
        paired: boolean;
    }[];
}
export function getClassroomLayout(r: RoomConfig): ClassroomLayoutData {
    const cx = (r.bounds.xMin + r.bounds.xMax) * 0.5;
    const spanW = r.bounds.xMax - r.bounds.xMin;
    const facingNorth = r.bounds.zMin < 0;
    const frontWallZ = facingNorth ? r.bounds.zMin + 0.15 : r.bounds.zMax - 0.15;
    const teacherZ = facingNorth ? r.bounds.zMin + 1.45 : r.bounds.zMax - 1.45;
    const colOffsets = spanW >= 18 ? [-4.8, 0, 4.8] : [-3.8, 0, 3.8];
    const rowZs = facingNorth
        ? [-11.5, -9.6, -7.7, -5.8, -3.9]
        : [3.9, 5.8, 7.7, 9.6, 11.5];
    const tablePositions: {
        x: number;
        z: number;
        paired: boolean;
    }[] = [];
    for (const rz of rowZs) {
        for (const dx of colOffsets) {
            tablePositions.push({ x: cx + dx, z: rz, paired: true });
        }
    }
    return {
        facingNorth,
        frontWallZ,
        teacherX: cx - 2.6,
        teacherZ,
        tablePositions,
    };
}
export function buildUniversityColliders(floor: UniversityFloorId, openDoors: Record<string, boolean>): UniversityBoxCollider[] {
    const cfg = UNIVERSITY_FLOORS[floor];
    const halfT = UNI_BUILDING.wallThickness * 0.5;
    const cols: UniversityBoxCollider[] = [];
    const allDoors = cfg.rooms.flatMap((r) => r.doors);
    const corrStartX = floor === 0 ? -10 : -30;
    const northDoors = allDoors.filter((d) => d.axis === 'z' && Math.abs(d.z + 2.2) < 0.05);
    const southDoors = allDoors.filter((d) => d.axis === 'z' && Math.abs(d.z - 2.2) < 0.05);
    for (const [s, e] of splitWallWithDoors(corrStartX, 30, northDoors, (d) => d.x)) {
        cols.push({ id: `wc-n-${s}`, x: (s + e) * 0.5, z: -2.2, hw: (e - s) * 0.5, hd: halfT });
    }
    for (const [s, e] of splitWallWithDoors(corrStartX, 30, southDoors, (d) => d.x)) {
        cols.push({ id: `wc-s-${s}`, x: (s + e) * 0.5, z: 2.2, hw: (e - s) * 0.5, hd: halfT });
    }
    const xWallsMap = new Map<number, {
        zMin: number;
        zMax: number;
    }[]>();
    for (const r of cfg.rooms) {
        if (r.type === 'corridor')
            continue;
        for (const wx of [r.bounds.xMin, r.bounds.xMax]) {
            if (wx <= -29.9 || wx >= 29.9)
                continue;
            const list = xWallsMap.get(wx) ?? [];
            const dup = list.some((seg) => Math.abs(seg.zMin - r.bounds.zMin) < 0.05 && Math.abs(seg.zMax - r.bounds.zMax) < 0.05);
            if (!dup)
                list.push({ zMin: r.bounds.zMin, zMax: r.bounds.zMax });
            xWallsMap.set(wx, list);
        }
    }
    xWallsMap.forEach((segs, wx) => {
        const xDoors = allDoors.filter((d) => d.axis === 'x' && Math.abs(d.x - wx) < 0.05);
        for (const seg of segs) {
            for (const [s, e] of splitWallWithDoors(seg.zMin, seg.zMax, xDoors, (d) => d.z)) {
                cols.push({ id: `wx-${wx}-${s}`, x: wx, z: (s + e) * 0.5, hw: halfT, hd: (e - s) * 0.5 });
            }
        }
    });
    for (const d of allDoors) {
        if (d.id === 'door-lobby-corridor' || d.id === 'door-lobby-south')
            continue;
        if (openDoors[d.id])
            continue;
        if (d.axis === 'z') {
            cols.push({ id: `closed-${d.id}`, doorId: d.id, x: d.x, z: d.z, hw: d.width * 0.48, hd: 0.1, });
        }
        else {
            cols.push({ id: `closed-${d.id}`, doorId: d.id, x: d.x, z: d.z, hw: 0.1, hd: d.width * 0.48 });
        }
    }
    for (const r of cfg.rooms) {
        const cx = (r.bounds.xMin + r.bounds.xMax) * 0.5;
        const cz = (r.bounds.zMin + r.bounds.zMax) * 0.5;
        if (r.type === 'lobby') {
            cols.push({ id: 'bl-lobby-desk', x: cx + 4.8, z: 7.4, hw: 2.3, hd: 0.65 });
            cols.push({ id: 'bl-lobby-map', x: cx - 5.2, z: 7.4, hw: 0.75, hd: 0.45 });
        }
        else if (r.type === 'lecture-hall') {
            cols.push({ id: 'bl-lh-stage-lectern', x: LECTURE_HALL_TIERS.aisleCenterX, z: -11.4, hw: 0.9, hd: 0.55 });
            for (let row = 0; row < LECTURE_HALL_TIERS.rowCount; row++) {
                const rz = LECTURE_HALL_TIERS.firstRowZ + row * LECTURE_HALL_TIERS.rowPitch;
                cols.push({ id: `bl-lh-l-${row}`, x: -28.05, z: rz, hw: 0.65, hd: 0.42 });
                cols.push({ id: `bl-lh-c-${row}`, x: -20.8, z: rz, hw: 4.1, hd: 0.42 });
                cols.push({ id: `bl-lh-r-${row}`, x: -13.55, z: rz, hw: 0.65, hd: 0.42 });
            }
        }
        else if (r.type === 'classroom') {
            const cl = getClassroomLayout(r);
            cols.push({ id: `${r.id}-teacher`, x: cl.teacherX, z: cl.teacherZ, hw: 0.9, hd: 0.4 });
            cl.tablePositions.forEach((tp, idx) => {
                cols.push({ id: `${r.id}-tbl-${idx}`, x: tp.x, z: tp.z, hw: 0.85, hd: 0.3 });
            });
        }
        else if (r.type === 'seminar') {
            cols.push({ id: `${r.id}-table`, x: cx, z: cz, hw: 2.2, hd: 1.5 });
        }
        else if (r.type === 'library') {
            const spanW = r.bounds.xMax - r.bounds.xMin;
            const shelfXs = spanW > 24 ? [cx - 8, cx - 2, cx + 4] : [cx - 4.5, cx + 4.5];
            for (const sx of shelfXs) {
                cols.push({ id: `${r.id}-shelf-${sx}`, x: sx, z: cz - 1.5, hw: 1.45, hd: 0.3 });
                cols.push({ id: `${r.id}-tbl-${sx}`, x: sx, z: cz + 2.1, hw: 1.4, hd: 0.55 });
            }
        }
        else if (r.type === 'faculty-office') {
            cols.push({ id: `${r.id}-desk`, x: cx, z: cz - 1.5, hw: 0.95, hd: 0.48 });
            cols.push({ id: `${r.id}-shelf`, x: r.bounds.xMin + 0.45, z: cz, hw: 0.32, hd: 1.25 });
        }
        else if (r.type === 'cafeteria') {
            cols.push({ id: `${r.id}-counter`, x: cx + 4.6, z: -12.6, hw: 3.1, hd: 0.65 });
            for (const vx of [-7.5, -5.8, -4.1]) {
                cols.push({ id: `${r.id}-vend-${vx}`, x: cx + vx, z: -13.9, hw: 0.6, hd: 0.55 });
            }
            for (const [tx, tz] of [
                [cx - 4.5, -7.2],
                [cx, -7.2],
                [cx + 4.5, -7.2],
                [cx - 2.2, -10.2],
            ]) {
                cols.push({ id: `${r.id}-tbl-${tx}-${tz}`, x: tx, z: tz, hw: 0.65, hd: 0.65 });
            }
        }
        else if (r.type === 'core') {
            cols.push({ id: `${r.id}-stairs`, x: r.bounds.xMax - 1.7, z: cz + 1.2, hw: 1.5, hd: 3.4 });
        }
    }
    return cols;
}
export function resolveUniversityCollision(x: number, z: number, radius: number, colliders: UniversityBoxCollider[]): [
    number,
    number
] {
    let nx = Math.max(-UNI_BUILDING.halfW + 0.55, Math.min(UNI_BUILDING.halfW - 0.55, x));
    let nz = Math.max(-UNI_BUILDING.halfD + 0.55, Math.min(UNI_BUILDING.halfD - 0.55, z));
    for (let pass = 0; pass < 3; pass++) {
        for (const b of colliders) {
            const ex = b.hw + radius;
            const ez = b.hd + radius;
            const dx = nx - b.x;
            const dz = nz - b.z;
            if (Math.abs(dx) >= ex || Math.abs(dz) >= ez)
                continue;
            const penX = ex - Math.abs(dx);
            const penZ = ez - Math.abs(dz);
            if (penX < penZ)
                nx = b.x + (dx >= 0 ? ex : -ex);
            else
                nz = b.z + (dz >= 0 ? ez : -ez);
        }
    }
    return [nx, nz];
}
export function buildUniversitySeats(floor: UniversityFloorId): SeatSpot[] {
    const cfg = UNIVERSITY_FLOORS[floor];
    const seats: SeatSpot[] = [];
    for (const r of cfg.rooms) {
        const cx = (r.bounds.xMin + r.bounds.xMax) * 0.5;
        const cz = (r.bounds.zMin + r.bounds.zMax) * 0.5;
        if (r.type === 'lecture-hall') {
            for (let row = 0; row < LECTURE_HALL_TIERS.rowCount; row++) {
                const rz = LECTURE_HALL_TIERS.firstRowZ + row * LECTURE_HALL_TIERS.rowPitch;
                const ry = row * LECTURE_HALL_TIERS.stepRise;
                LECTURE_ROW_OFFSETS_X.forEach((ox, col) => {
                    const sx = LECTURE_HALL_TIERS.aisleCenterX + ox;
                    seats.push({
                        id: `uni-lh-r${row + 1}-c${col + 1}`,
                        label: `LECTURE HALL · ROW ${row + 1}-${col + 1}`,
                        x: sx,
                        y: ry,
                        z: rz + 0.25,
                        yaw: Math.PI,
                        seatHeight: UNI_BUILDING.chairSeatHeight,
                        standX: sx,
                        standZ: rz + 0.72,
                    });
                });
            }
        }
        else if (r.type === 'classroom') {
            const cl = getClassroomLayout(r);
            const yaw = cl.facingNorth ? Math.PI : 0;
            const chairSign = cl.facingNorth ? 1 : -1;
            const legacyMap = new Map<string, string>();
            if (r.id === 'u-f0-class-101') {
                const legacyXs = [-6, -2, 2, 6];
                const legacyZs = [-2, 2.5, 7];
                let idx = 0;
                for (const lz of legacyZs) {
                    for (const lx of legacyXs) {
                        legacyMap.set(`k-${idx}`, `uni-${lx}-${lz}`);
                        idx++;
                    }
                }
            }
            let slot = 0;
            for (const tp of cl.tablePositions) {
                for (const ox of [-0.42, 0.42]) {
                    const sx = tp.x + ox;
                    const sz = tp.z + 0.65 * chairSign;
                    const id = legacyMap.get(`k-${slot}`) ?? `${r.id}-chair-${slot}`;
                    seats.push({
                        id,
                        label: `${r.shortCode} · SEAT ${slot + 1}`,
                        x: sx,
                        y: 0,
                        z: sz,
                        yaw,
                        seatHeight: UNI_BUILDING.chairSeatHeight,
                        standX: sx,
                        standZ: sz + 0.48 * chairSign,
                    });
                    slot++;
                }
            }
        }
        else if (r.type === 'seminar') {
            const count = 12;
            for (let i = 0; i < count; i++) {
                const ang = (i / count) * Math.PI * 2;
                const rx = 2.85;
                const rz = 2.05;
                const sx = cx + Math.cos(ang) * rx;
                const sz = cz + Math.sin(ang) * rz;
                const yaw = Math.atan2(cx - sx, cz - sz);
                seats.push({
                    id: `${r.id}-seat-${i + 1}`,
                    label: `${r.shortCode} · SEMINAR ${i + 1}`,
                    x: sx,
                    y: 0,
                    z: sz,
                    yaw,
                    seatHeight: UNI_BUILDING.chairSeatHeight,
                    standX: cx + Math.cos(ang) * (rx + 0.65),
                    standZ: cz + Math.sin(ang) * (rz + 0.65),
                });
            }
        }
        else if (r.type === 'library') {
            const spanW = r.bounds.xMax - r.bounds.xMin;
            const tblXs = spanW > 24 ? [cx - 8, cx - 2, cx + 4] : [cx - 4.5, cx + 4.5];
            tblXs.forEach((tx, idx) => {
                for (const side of [-0.7, 0.7]) {
                    seats.push({
                        id: `${r.id}-study-${idx}-${side}`,
                        label: `${r.shortCode} · STUDY DESK`,
                        x: tx + side,
                        y: 0,
                        z: cz + 2.85,
                        yaw: Math.PI,
                        seatHeight: UNI_BUILDING.chairSeatHeight,
                        standX: tx + side,
                        standZ: cz + 3.45,
                    });
                }
            });
        }
        else if (r.type === 'faculty-office') {
            seats.push({
                id: `${r.id}-chair`,
                label: `${r.facultyName ?? r.shortCode} CHAIR`,
                x: cx,
                y: 0,
                z: cz - 0.62,
                yaw: Math.PI,
                seatHeight: UNI_BUILDING.chairSeatHeight,
                standX: cx + 0.9,
                standZ: cz - 0.35,
            });
        }
        else if (r.type === 'cafeteria') {
            for (const [tx, tz] of [
                [cx - 4.5, -7.2],
                [cx, -7.2],
                [cx + 4.5, -7.2],
            ]) {
                seats.push({
                    id: `${r.id}-stool-${tx}`,
                    label: 'COMMONS CAFE TABLE',
                    x: tx,
                    y: 0,
                    z: tz + 0.95,
                    yaw: Math.PI,
                    seatHeight: 0.48,
                    standX: tx,
                    standZ: tz + 1.48,
                });
            }
        }
        else if (r.type === 'lobby') {
            seats.push({
                id: 'u-lobby-bench-w',
                label: 'LOBBY WAITING BENCH',
                x: -5.2,
                y: 0,
                z: 10.6,
                yaw: Math.PI / 2,
                seatHeight: UNI_BUILDING.chairSeatHeight,
                standX: -4.4,
                standZ: 10.6,
            }, {
                id: 'u-lobby-bench-e',
                label: 'LOBBY WAITING BENCH',
                x: 5.2,
                y: 0,
                z: 10.6,
                yaw: -Math.PI / 2,
                seatHeight: UNI_BUILDING.chairSeatHeight,
                standX: 4.4,
                standZ: 10.6,
            });
        }
    }
    return seats;
}
