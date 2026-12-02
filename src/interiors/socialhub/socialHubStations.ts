import { audioEngine } from '../../audio/AudioEngine';
import { useGameStore } from '../../store/useGameStore';
import type { InteriorStation } from '../PersonalHQInterior';
import { SOCIAL_HUB_DEPARTMENTS, SOCIAL_HUB_FLOOR_INFO, type SocialHubFloor } from './socialHubConfig';
function use(label: string, sublabel: string, position: [
    number,
    number,
    number
], result: string, radius = 2.2): InteriorStation {
    return {
        id: `social-hub-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${position[0]}-${position[2]}`,
        position,
        key: 'E',
        label,
        sublabel,
        interactRadius: radius,
        onActivate: () => {
            audioEngine.playUiConfirm();
            useGameStore.getState().setRewardToast(result);
        },
    };
}
function lift(floor: SocialHubFloor, position: [
    number,
    number,
    number
]): InteriorStation {
    const info = SOCIAL_HUB_FLOOR_INFO[floor];
    return {
        id: `social-lift-${floor}-${position[0]}`,
        position,
        key: 'E',
        label: `LIFT · L${floor} ${info.short}`,
        sublabel: `${info.name} · press E to ride`,
        interactRadius: 1.75,
        onActivate: () => {
            audioEngine.playElevatorChime();
            useGameStore.getState().rideSocialHubFloor(floor, 'elevator');
        },
    };
}
function stairs(target: SocialHubFloor, position: [
    number,
    number,
    number
]): InteriorStation {
    return {
        id: `social-stairs-${target}`,
        position,
        key: 'E',
        label: `STAIRS · L${target} ${SOCIAL_HUB_FLOOR_INFO[target].short}`,
        sublabel: 'Step-free lift also available',
        interactRadius: 2.0,
        onActivate: () => {
            audioEngine.playUiConfirm();
            useGameStore.getState().rideSocialHubFloor(target, 'stairs');
        },
    };
}
const ROOM_PLACEMENT: Record<string, {
    side: 'north' | 'south';
    span: [
        number,
        number
    ];
}> = {
    'Creator Studios': { side: 'north', span: [-13, -1.2] },
    'Video Production': { side: 'north', span: [1.2, 13] },
    'Photography Studios': { side: 'south', span: [-13, -1.2] },
    'Podcast Studios': { side: 'south', span: [1.2, 13] },
    'Social Media Operations': { side: 'north', span: [-13, -1.2] },
    'Marketing Department': { side: 'north', span: [1.2, 13] },
    'Analytics Department': { side: 'south', span: [-13, -1.2] },
    'Conference Rooms': { side: 'south', span: [1.2, 13] },
    'Executive Offices': { side: 'north', span: [-13, 13] },
    'Rooftop Creator Lounge': { side: 'south', span: [-13, 13] },
};
const ROOM_ACTIONS: Record<string, {
    label: string;
    sublabel: string;
    result: string;
    at: [
        number,
        number
    ];
}> = {
    'Creator Studios': {
        label: 'BOOK CREATOR BAY',
        sublabel: 'Cyclorama bay A · press E to reserve',
        result: 'CREATOR BAY A RESERVED · 90 MINUTES · STUDIO L2-01',
        at: [0.4, -1.2],
    },
    'Video Production': {
        label: 'OPEN EDIT TIMELINE',
        sublabel: 'Colour-grading suite · press E',
        result: 'TIMELINE LOADED · 4K MASTER · EXPORT QUEUED',
        at: [-2.2, 0.4],
    },
    'Photography Studios': {
        label: 'CAPTURE PRODUCT SHOT',
        sublabel: 'Tethered camera · press E',
        result: 'PRODUCT SHOT CAPTURED · ISO 100 · F/2.8 · 1/160',
        at: [0.4, 1.4],
    },
    'Podcast Studios': {
        label: 'START PODCAST RECORDING',
        sublabel: 'Booth 1 · press E',
        result: 'RECORDING ARMED · BOOTH 1 · 48 kHz / 24-bit',
        at: [-1.4, 2.6],
    },
    'Social Media Operations': {
        label: 'OPEN COMMUNITY DESK',
        sublabel: 'Moderation queue · press E',
        result: 'COMMUNITY DESK LIVE · 128 COMMENTS QUEUED',
        at: [0.2, -1.4],
    },
    'Marketing Department': {
        label: 'REVIEW CAMPAIGN BOARD',
        sublabel: 'Brand wall · press E',
        result: 'CAMPAIGN REVIEW OPENED · Q4 LAUNCH TRACK',
        at: [3.4, -3.0],
    },
    'Analytics Department': {
        label: 'READ LIVE ANALYTICS',
        sublabel: 'Audience dashboard · press E',
        result: 'ANALYTICS · 1.2M REACH · 6.4% ENGAGEMENT · LIVE',
        at: [0, 0.8],
    },
    'Conference Rooms': {
        label: 'BOOK CONFERENCE ROOM',
        sublabel: 'Boardroom L3-04 · press E',
        result: 'BOARDROOM BOOKED · 14:00–15:00 · L3-04',
        at: [0, 2.1],
    },
    'Executive Offices': {
        label: 'VIEW EXECUTIVE DASHBOARD',
        sublabel: 'Leadership suite · press E',
        result: 'EXEC DASHBOARD · SUBSCRIBER GROWTH +18% MoM',
        at: [0, -3.0],
    },
    'Rooftop Creator Lounge': {
        label: 'ORDER ROOFTOP COFFEE',
        sublabel: 'Terrace bar · press E',
        result: 'ROOFTOP COFFEE ORDERED · SKYLINE TABLE HELD',
        at: [-4.4, -1.6],
    },
};
export function getSocialHubStations(floor: SocialHubFloor): InteriorStation[] {
    const stations: InteriorStation[] = [];
    if (floor === 1) {
        stations.push(use('TALK TO RECEPTIONIST', 'Visitor check-in · press E', [-1.4, 0, -7.4], 'RECEPTION: Welcome to Social Media Hub · visitor badge issued · studios are on L2.'), use('REGISTER AS VISITOR', 'Self check-in terminal · press E', [3.1, 0, -5.9], 'VISITOR REGISTERED · PASS VALID TODAY · LIFT ACCESS ALL FLOORS ENABLED'), use('SCAN VISITOR BADGE', 'Security checkpoint · press E', [6.6, 0, -2.3], 'SECURITY CLEARANCE GRANTED · LOBBY · L2 · L3 · L4'), use('READ FLOOR DIRECTORY', 'Content studios · press E', [-4.9, 0, 7.7], 'DIRECTORY · L2 CONTENT STUDIOS · L3 BRAND & ANALYTICS · L4 EXEC & ROOFTOP'), use('READ DEPARTMENT LIST', 'Executive & rooftop · press E', [4.9, 0, 7.7], 'DIRECTORY · L4 ROOFTOP CREATOR LOUNGE · EXECUTIVE OFFICES · MEMBERS ONLY'), lift(2, [5.7, 0, -11.8]), lift(3, [6.9, 0, -11.8]), lift(4, [8.1, 0, -11.8]), stairs(2, [9.9, 0, 7.9]));
        return stations;
    }
    stations.push(lift(1, [12.4, 0, -1.0]), stairs(1, [-11.3, 0, 1.4]));
    if (floor === 2) {
        stations.push(lift(3, [12.4, 0, 0.6]), lift(4, [12.4, 0, 1.7]), stairs(3, [-11.3, 0, 1.4]));
    }
    else if (floor === 3) {
        stations.push(lift(2, [12.4, 0, 0.6]), lift(4, [12.4, 0, 1.7]), stairs(2, [-11.3, 0, 1.4]));
    }
    else {
        stations.push(lift(3, [12.4, 0, 0.6]), lift(2, [12.4, 0, 1.7]), stairs(3, [-11.3, 0, 1.4]));
    }
    for (const dept of SOCIAL_HUB_DEPARTMENTS.filter((d) => d.floor === floor)) {
        const action = ROOM_ACTIONS[dept.name];
        if (!action)
            continue;
        const placement = ROOM_PLACEMENT[dept.name];
        if (!placement)
            continue;
        const x = (placement.span[0] + placement.span[1]) / 2 + action.at[0];
        const z = placement.side === 'north' ? -7.4 + action.at[1] : 7.4 - action.at[1];
        stations.push(use(action.label, `${action.sublabel} · ${dept.code}`, [x, 0, z], action.result));
    }
    return stations;
}
