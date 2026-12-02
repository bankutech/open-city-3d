import type { BuildingDestination } from '../../config/destinations';
export type SignatureRoomArchetype = 'reception' | 'studio' | 'lab' | 'server' | 'arena' | 'gallery' | 'lounge' | 'office' | 'cafe' | 'control' | 'booth';
export interface SignatureRoom {
    id: string;
    name: string;
    archetype: SignatureRoomArchetype;
    roles: [
        string,
        string
    ];
    interaction: {
        label: string;
        result: string;
    };
}
export interface LandmarkProgram {
    title: string;
    tagline: string;
    palette: {
        wall: string;
        floor: 'concrete' | 'walnut' | 'dark-tile' | 'oak' | 'marble';
        ceiling: string;
        accent: string;
    };
    rooms: SignatureRoom[];
}
export const POD_HALF_Z = 3.35;
export const POD_INNER_X = 4.35;
export const POD_BACK_X = 13.75;
export function podWallSpan(side: 'left' | 'right'): {
    innerX: number;
    backX: number;
    span: number;
} {
    const sign = side === 'left' ? -1 : 1;
    return {
        innerX: sign * POD_INNER_X,
        backX: sign * POD_BACK_X,
        span: Math.abs(POD_BACK_X - POD_INNER_X),
    };
}
export type LandmarkFloor = 1 | 2 | 3 | 4;
export const LANDMARK_FLOOR_SLOTS: Record<LandmarkFloor, number[]> = {
    1: [],
    2: [0, 3],
    3: [1, 4],
    4: [2, 5],
};
export const LANDMARK_FLOOR_INFO: Record<LandmarkFloor, {
    name: string;
    short: string;
}> = {
    1: { name: 'Arrival Atrium', short: 'LOBBY' },
    2: { name: 'Operations Wing', short: 'OPS' },
    3: { name: 'Production Wing', short: 'PROD' },
    4: { name: 'Executive & Terrace', short: 'EXEC' },
};
export const LANDMARK_FLOOR_SPAWNS: Record<LandmarkFloor, {
    pos: [
        number,
        number,
        number
    ];
    yaw: number;
}> = {
    1: { pos: [0, 0, 10.6], yaw: Math.PI },
    2: { pos: [0, 0, 6.4], yaw: Math.PI },
    3: { pos: [0, 0, 6.4], yaw: Math.PI },
    4: { pos: [0, 0, 6.4], yaw: Math.PI },
};
export function roomsOnFloor(program: LandmarkProgram, floor: LandmarkFloor): {
    slotIndex: number;
    room: SignatureRoom;
}[] {
    return LANDMARK_FLOOR_SLOTS[floor]
        .map((slotIndex) => ({ slotIndex, room: program.rooms[slotIndex] }))
        .filter((entry): entry is {
        slotIndex: number;
        room: SignatureRoom;
    } => Boolean(entry.room));
}
export const ROOM_SLOTS = [
    { x: -8.95, z: -9.15, side: 'left' as const },
    { x: -8.95, z: -1.65, side: 'left' as const },
    { x: -8.95, z: 5.85, side: 'left' as const },
    { x: 8.95, z: -9.15, side: 'right' as const },
    { x: 8.95, z: -1.65, side: 'right' as const },
    { x: 8.95, z: 5.85, side: 'right' as const },
];
export function roomDoorPoint(index: number): [
    number,
    number,
    number
] {
    const slot = ROOM_SLOTS[index];
    return [slot.side === 'left' ? -2.9 : 2.9, 0, slot.z];
}
export const LANDMARK_PROGRAMS: Record<string, LandmarkProgram> = {
    'youtube-studio': {
        title: 'YOUTUBE STUDIO',
        tagline: 'Creator Campus · Six Production Rooms',
        palette: { wall: '#1c1917', floor: 'concrete', ceiling: '#121212', accent: '#ef4444' },
        rooms: [
            {
                id: 'creator-reception',
                name: 'CREATOR RECEPTION',
                archetype: 'reception',
                roles: ['CREATOR MANAGER', 'VISITING CREATOR'],
                interaction: { label: 'CHECK IN AS CREATOR', result: 'CREATOR CHECKED IN · BADGE ISSUED' },
            },
            {
                id: 'recording-a',
                name: 'RECORDING STUDIO A',
                archetype: 'studio',
                roles: ['CAMERA OPERATOR', 'PRESENTER'],
                interaction: { label: 'ROLL CAMERA · STUDIO A', result: 'TAKE 1 RECORDING · STUDIO A' },
            },
            {
                id: 'livestream',
                name: 'GAMING LIVESTREAM ROOM',
                archetype: 'arena',
                roles: ['STREAM ENGINEER', 'GUEST PLAYER'],
                interaction: { label: 'START LIVESTREAM', result: 'LIVESTREAM LIVE · 2.4K VIEWERS' },
            },
            {
                id: 'podcast',
                name: 'PODCAST BOOTH',
                archetype: 'booth',
                roles: ['PODCAST HOST', 'PRODUCER'],
                interaction: { label: 'RECORD PODCAST', result: 'PODCAST EPISODE SAVED' },
            },
            {
                id: 'edit-suite',
                name: 'VIDEO EDITING SUITE',
                archetype: 'control',
                roles: ['EDITOR', 'ASSISTANT EDITOR'],
                interaction: { label: 'EDIT TIMELINE', result: 'TIMELINE RENDERED · 4K EXPORT' },
            },
            {
                id: 'green-screen',
                name: 'GREEN SCREEN STUDIO',
                archetype: 'gallery',
                roles: ['VFX ARTIST', 'STAGE HAND'],
                interaction: { label: 'RUN VFX PREVIEW', result: 'VFX PREVIEW RENDERED' },
            },
        ],
    },
    'project-lab': {
        title: 'PROJECT LAB',
        tagline: 'Hardware, Software & Prototyping',
        palette: { wall: '#e5e7eb', floor: 'oak', ceiling: '#f3f4f6', accent: '#3b82f6' },
        rooms: [
            {
                id: 'collab-floor',
                name: 'COLLABORATIVE WORKSPACE',
                archetype: 'office',
                roles: ['PRODUCT LEAD', 'DESIGNER'],
                interaction: { label: 'JOIN SPRINT BOARD', result: 'SPRINT BOARD UPDATED' },
            },
            {
                id: 'hardware',
                name: 'HARDWARE LAB',
                archetype: 'lab',
                roles: ['HARDWARE ENGINEER', 'TECHNICIAN'],
                interaction: { label: 'BENCH TEST BOARD', result: 'BENCH TEST PASSED · 3.3V RAIL STABLE' },
            },
            {
                id: 'print-bay',
                name: '3D PRINTING ROOM',
                archetype: 'lab',
                roles: ['FAB LAB TECH', 'INTERN'],
                interaction: { label: 'QUEUE 3D PRINT', result: 'PRINT QUEUED · 4 H 12 M' },
            },
            {
                id: 'software',
                name: 'SOFTWARE FLOOR',
                archetype: 'office',
                roles: ['BACKEND DEV', 'FRONTEND DEV'],
                interaction: { label: 'RUN TEST SUITE', result: 'TEST SUITE GREEN · 282 PASSED' },
            },
            {
                id: 'prototype-gallery',
                name: 'PROTOTYPE GALLERY',
                archetype: 'gallery',
                roles: ['LAB CURATOR', 'VISITOR'],
                interaction: { label: 'INSPECT PROTOTYPE', result: 'PROTOTYPE SPEC SHEET LOADED' },
            },
            {
                id: 'electronics',
                name: 'ELECTRONICS LAB',
                archetype: 'lab',
                roles: ['CIRCUIT DESIGNER', 'QA ENGINEER'],
                interaction: { label: 'PROBE CIRCUIT', result: 'CIRCUIT TRACED · NO FAULTS' },
            },
        ],
    },
    'ai-research-center': {
        title: 'AI RESEARCH CENTER',
        tagline: 'Robotics, Models & Simulation',
        palette: { wall: '#0b1220', floor: 'dark-tile', ceiling: '#0a1020', accent: '#22d3ee' },
        rooms: [
            {
                id: 'ai-labs',
                name: 'AI RESEARCH LABS',
                archetype: 'lab',
                roles: ['RESEARCH SCIENTIST', 'ML ENGINEER'],
                interaction: { label: 'TRAIN MODEL', result: 'TRAINING RUN STARTED · EPOCH 1/40' },
            },
            {
                id: 'robotics',
                name: 'ROBOTICS TEST AREA',
                archetype: 'arena',
                roles: ['ROBOTICS ENGINEER', 'SAFETY OFFICER'],
                interaction: { label: 'RUN ROBOT DRILL', result: 'ROBOT DRILL COMPLETE · 0 COLLISIONS' },
            },
            {
                id: 'ml-workstations',
                name: 'ML WORKSTATIONS',
                archetype: 'office',
                roles: ['DATA SCIENTIST', 'RESEARCH INTERN'],
                interaction: { label: 'EVALUATE CHECKPOINT', result: 'EVAL SCORE 0.941 · CHECKPOINT SAVED' },
            },
            {
                id: 'neural-viz',
                name: 'NEURAL NETWORK VIZ',
                archetype: 'control',
                roles: ['VISUALISATION LEAD', 'RESEARCHER'],
                interaction: { label: 'RENDER ATTENTION MAP', result: 'ATTENTION MAP RENDERED' },
            },
            {
                id: 'data-centre',
                name: 'DATA CENTRE',
                archetype: 'server',
                roles: ['SYSADMIN', 'NOC OPERATOR'],
                interaction: { label: 'CHECK GPU CLUSTER', result: 'CLUSTER HEALTHY · 64/64 GPUs' },
            },
            {
                id: 'demo-auditorium',
                name: 'DEMO AUDITORIUM',
                archetype: 'gallery',
                roles: ['DEMO HOST', 'GUEST'],
                interaction: { label: 'START AI DEMO', result: 'DEMO RUNNING · AUDIENCE LIVE' },
            },
        ],
    },
    'tech-campus': {
        title: 'TECH INNOVATION CAMPUS',
        tagline: 'Atrium, Incubator & Technology Museum',
        palette: { wall: '#243041', floor: 'concrete', ceiling: '#1b2431', accent: '#14b8a6' },
        rooms: [
            {
                id: 'atrium',
                name: 'CENTRAL ATRIUM',
                archetype: 'reception',
                roles: ['CAMPUS HOST', 'VISITOR'],
                interaction: { label: 'SIGN IN AT ATRIUM', result: 'VISITOR PASS ISSUED' },
            },
            {
                id: 'incubation',
                name: 'STARTUP INCUBATOR',
                archetype: 'office',
                roles: ['INCUBATOR MENTOR', 'FOUNDER'],
                interaction: { label: 'PITCH TO MENTOR', result: 'PITCH SLOT BOOKED · 15 MIN' },
            },
            {
                id: 'robotics-dev',
                name: 'ROBOTICS DEV CENTRE',
                archetype: 'lab',
                roles: ['ROBOTICS LEAD', 'STUDENT'],
                interaction: { label: 'CALIBRATE ARM', result: 'ARM CALIBRATED · ±0.2 MM' },
            },
            {
                id: 'cloud-lab',
                name: 'CLOUD COMPUTING LAB',
                archetype: 'server',
                roles: ['CLOUD ARCHITECT', 'DEVOPS'],
                interaction: { label: 'DEPLOY CLUSTER', result: 'CLUSTER DEPLOYED · 12 NODES' },
            },
            {
                id: 'tech-museum',
                name: 'TECHNOLOGY MUSEUM',
                archetype: 'gallery',
                roles: ['CURATOR', 'TOUR GROUP'],
                interaction: { label: 'PLAY EXHIBIT', result: 'EXHIBIT AUDIO GUIDE PLAYING' },
            },
            {
                id: 'conference',
                name: 'CONFERENCE ROOMS',
                archetype: 'control',
                roles: ['EVENT MANAGER', 'SPEAKER'],
                interaction: { label: 'JOIN KEYNOTE', result: 'KEYNOTE STREAM JOINED' },
            },
        ],
    },
    'social-hub': {
        title: 'SOCIAL MEDIA HUB',
        tagline: 'Studios, Moderation & Analytics',
        palette: { wall: '#2a1f1a', floor: 'walnut', ceiling: '#1a1310', accent: '#f97316' },
        rooms: [
            {
                id: 'hq-reception',
                name: 'HQ RECEPTION',
                archetype: 'reception',
                roles: ['FRONT DESK', 'SECURITY'],
                interaction: { label: 'REQUEST VISITOR PASS', result: 'PASS PRINTED · LEVEL 1' },
            },
            {
                id: 'moderation',
                name: 'CONTENT MODERATION',
                archetype: 'control',
                roles: ['MODERATOR', 'TRUST & SAFETY'],
                interaction: { label: 'REVIEW REPORT QUEUE', result: 'QUEUE CLEARED · 0 ESCALATIONS' },
            },
            {
                id: 'influencer-studio',
                name: 'INFLUENCER STUDIO',
                archetype: 'studio',
                roles: ['TALENT', 'PRODUCER'],
                interaction: { label: 'SHOOT CAMPAIGN', result: 'CAMPAIGN SHOT · 48 ASSETS' },
            },
            {
                id: 'analytics',
                name: 'SOCIAL ANALYTICS',
                archetype: 'control',
                roles: ['ANALYST', 'DATA ENGINEER'],
                interaction: { label: 'PULL ENGAGEMENT', result: 'ENGAGEMENT +18% WEEK ON WEEK' },
            },
            {
                id: 'marketing',
                name: 'MARKETING OFFICES',
                archetype: 'office',
                roles: ['BRAND MANAGER', 'COPYWRITER'],
                interaction: { label: 'LAUNCH AD SET', result: 'AD SET LIVE · 3 CREATIVES' },
            },
            {
                id: 'creator-lounge',
                name: 'CREATOR LOUNGE',
                archetype: 'lounge',
                roles: ['CREATOR', 'COMMUNITY LEAD'],
                interaction: { label: 'NETWORK WITH CREATORS', result: '2 NEW COLLABORATIONS' },
            },
        ],
    },
    'gaming-center': {
        title: 'GAMING CENTER',
        tagline: 'Esports Arena & Simulator Bays',
        palette: { wall: '#09090f', floor: 'dark-tile', ceiling: '#07070c', accent: '#a78bfa' },
        rooms: [
            {
                id: 'esports-arena',
                name: 'ESPORTS ARENA',
                archetype: 'arena',
                roles: ['TOURNAMENT REF', 'TEAM CAPTAIN'],
                interaction: { label: 'START TOURNAMENT', result: 'TOURNAMENT BRACKET LIVE' },
            },
            {
                id: 'pc-zone',
                name: 'PRO GAMING PC ZONE',
                archetype: 'office',
                roles: ['PRO PLAYER', 'COACH'],
                interaction: { label: 'BENCHMARK RIG', result: 'BENCHMARK 240 FPS STABLE' },
            },
            {
                id: 'console-room',
                name: 'CONSOLE ROOM',
                archetype: 'lounge',
                roles: ['HOST', 'PLAYER 2'],
                interaction: { label: 'START MATCH', result: 'MATCH FOUND · RANKED' },
            },
            {
                id: 'vr-zone',
                name: 'VR GAMING AREA',
                archetype: 'lab',
                roles: ['VR ATTENDANT', 'PLAYER'],
                interaction: { label: 'ENTER VR SESSION', result: 'VR SESSION STARTED · 20 MIN' },
            },
            {
                id: 'racing',
                name: 'RACING SIMULATORS',
                archetype: 'control',
                roles: ['SIM TECH', 'DRIVER'],
                interaction: { label: 'RUN LAP', result: 'LAP RECORD 1:42.318' },
            },
            {
                id: 'merch-cafe',
                name: 'MERCH & GAMING CAFE',
                archetype: 'cafe',
                roles: ['BARTENDER', 'CUSTOMER'],
                interaction: { label: 'BUY MERCH', result: 'TEAM JERSEY PURCHASED · -$45' },
            },
        ],
    },
    soundstage: {
        title: 'AUDIO SOUNDSTAGE',
        tagline: 'Recording, Mixing & Dubbing',
        palette: { wall: '#161f1a', floor: 'walnut', ceiling: '#0d1310', accent: '#34d399' },
        rooms: [
            {
                id: 'main-studio',
                name: 'MAIN RECORDING STUDIO',
                archetype: 'studio',
                roles: ['STUDIO ENGINEER', 'ARTIST'],
                interaction: { label: 'ARM TRACKS', result: 'TRACKS ARMED · 24 CH' },
            },
            {
                id: 'vocal-booth',
                name: 'VOCAL BOOTHS',
                archetype: 'booth',
                roles: ['VOCALIST', 'ENGINEER'],
                interaction: { label: 'RECORD VOCALS', result: 'VOCAL TAKE 3 KEPT' },
            },
            {
                id: 'mixing',
                name: 'MIXING & MASTERING',
                archetype: 'control',
                roles: ['MIX ENGINEER', 'MASTERING ENGINEER'],
                interaction: { label: 'BOUNCE MIX', result: 'MIX BOUNCED · -14 LUFS' },
            },
            {
                id: 'foley',
                name: 'SOUND EFFECTS ROOM',
                archetype: 'lab',
                roles: ['FOLEY ARTIST', 'SOUND DESIGNER'],
                interaction: { label: 'RECORD FOLEY', result: 'FOLEY LIBRARY +12 SOUNDS' },
            },
            {
                id: 'dubbing',
                name: 'FILM DUBBING STAGE',
                archetype: 'gallery',
                roles: ['DUBBING DIRECTOR', 'VOICE ACTOR'],
                interaction: { label: 'RUN DUBBING TAKE', result: 'DUBBING TAKE APPROVED' },
            },
            {
                id: 'orchestra',
                name: 'ORCHESTRA HALL',
                archetype: 'arena',
                roles: ['CONDUCTOR', 'SECTION LEAD'],
                interaction: { label: 'CUE ORCHESTRA', result: 'ORCHESTRA CUE · 46 PLAYERS' },
            },
        ],
    },
    'harbor-commerce': {
        title: 'HARBOR COMMERCE CENTER',
        tagline: 'Trade Desks, Cargo & Logistics',
        palette: { wall: '#1a2230', floor: 'concrete', ceiling: '#0f1520', accent: '#f59e0b' },
        rooms: [
            {
                id: 'commercial-lobby',
                name: 'GRAND COMMERCIAL LOBBY',
                archetype: 'reception',
                roles: ['LOBBY CONCIERGE', 'PORT SECURITY'],
                interaction: { label: 'REGISTER CARGO VISIT', result: 'CARGO VISIT LOGGED' },
            },
            {
                id: 'trading',
                name: 'INTERNATIONAL TRADING',
                archetype: 'office',
                roles: ['TRADE BROKER', 'MARKET ANALYST'],
                interaction: { label: 'OPEN TRADE DESK', result: 'TRADE DESK OPEN · 3 CONTRACTS' },
            },
            {
                id: 'shipping',
                name: 'SHIPPING ADMINISTRATION',
                archetype: 'office',
                roles: ['SHIPPING CLERK', 'CUSTOMS OFFICER'],
                interaction: { label: 'CLEAR MANIFEST', result: 'MANIFEST CLEARED · 18 CRATES' },
            },
            {
                id: 'logistics',
                name: 'LOGISTICS CONTROL',
                archetype: 'control',
                roles: ['LOGISTICS MANAGER', 'DISPATCHER'],
                interaction: { label: 'DISPATCH TRUCK', result: 'TRUCK DISPATCHED · BAY 4' },
            },
            {
                id: 'conference',
                name: 'BUSINESS CONFERENCE',
                archetype: 'gallery',
                roles: ['ACCOUNT DIRECTOR', 'CLIENT'],
                interaction: { label: 'SIGN CONTRACT', result: 'CONTRACT SIGNED · 12 MONTHS' },
            },
            {
                id: 'waterfront-restaurant',
                name: 'WATERFRONT RESTAURANT',
                archetype: 'cafe',
                roles: ['MAITRE D', 'GUEST'],
                interaction: { label: 'BOOK A TABLE', result: 'TABLE BOOKED · 20:30' },
            },
        ],
    },
};
export const SIGNATURE_LANDMARK_IDS: ReadonlySet<string> = new Set(Object.keys(LANDMARK_PROGRAMS));
export function getLandmarkProgram(dest: Pick<BuildingDestination, 'id'> | string): LandmarkProgram | null {
    const id = typeof dest === 'string' ? dest : dest.id;
    return LANDMARK_PROGRAMS[id] ?? null;
}
