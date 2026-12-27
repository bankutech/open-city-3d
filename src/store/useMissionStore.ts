import { create } from 'zustand';

export interface MissionCheckpoint {
    label: string;
    x: number;
    z: number;
    radius: number;
}

export interface CityContract {
    id: string;
    title: string;
    district: string;
    rewardCash: number;
    rewardXp: number;
    timeLimitSec: number;
    checkpoints: readonly MissionCheckpoint[];
}

export const CITY_CONTRACTS: readonly CityContract[] = [
    {
        id: 'downtown-express',
        title: 'Downtown Express Run',
        district: 'Downtown Core',
        rewardCash: 750,
        rewardXp: 150,
        timeLimitSec: 95,
        checkpoints: [
            { label: 'Plaza North Gate', x: 0, z: -60, radius: 9 },
            { label: 'East Meridian Corner', x: 180, z: -60, radius: 10 },
            { label: 'Grand Cinema Avenue', x: 180, z: 180, radius: 10 },
            { label: 'Central Plaza Finish', x: 0, z: 60, radius: 10 },
        ],
    },
    {
        id: 'harbor-supply',
        title: 'Harbor Supply Dash',
        district: 'Harbor & Industrial',
        rewardCash: 900,
        rewardXp: 200,
        timeLimitSec: 120,
        checkpoints: [
            { label: 'North Boulevard', x: -60, z: -180, radius: 10 },
            { label: 'Harbor Commerce Dock', x: 120, z: -360, radius: 12 },
            { label: 'Logistics Depot', x: 0, z: -360, radius: 12 },
        ],
    },
    {
        id: 'tech-sprint',
        title: 'Tech Corridor Sprint',
        district: 'Technology District',
        rewardCash: 1100,
        rewardXp: 240,
        timeLimitSec: 110,
        checkpoints: [
            { label: 'AI Research Center', x: 360, z: 0, radius: 12 },
            { label: 'Project Lab Turn', x: 360, z: -120, radius: 12 },
            { label: 'Tech Campus Plaza', x: 480, z: 0, radius: 12 },
        ],
    },
    {
        id: 'campus-tour',
        title: 'University Campus Tour',
        district: 'University Quarter',
        rewardCash: 850,
        rewardXp: 180,
        timeLimitSec: 115,
        checkpoints: [
            { label: 'Grand Cinema Drop', x: 0, z: 240, radius: 12 },
            { label: 'South Arcade', x: 180, z: 300, radius: 10 },
            { label: 'Open University Gate', x: 360, z: 360, radius: 12 },
        ],
    },
    {
        id: 'midnight-coast',
        title: 'Coastal Velocity Run',
        district: 'Waterfront',
        rewardCash: 1500,
        rewardXp: 320,
        timeLimitSec: 130,
        checkpoints: [
            { label: 'Marina Approach', x: -120, z: 300, radius: 11 },
            { label: 'Skywatch Overlook', x: -120, z: 450, radius: 12 },
            { label: 'Bayview Causeway', x: 180, z: 450, radius: 12 },
            { label: 'Harbor Helipad Finish', x: 240, z: 474, radius: 12 },
        ],
    },
];

export function getPlayerRankTitle(xp: number): { level: number; title: string; nextLevelXp: number } {
    const level = Math.floor(xp / 400) + 1;
    const titles = ['ROOKIE', 'COURIER', 'RUNNER', 'STREET ACE', 'NIGHT PRO', 'CITY ICON'] as const;
    const title = titles[Math.min(titles.length - 1, level - 1)];
    return { level, title, nextLevelXp: level * 400 };
}

export function distanceToCheckpoint(px: number, pz: number, cp: MissionCheckpoint): number {
    return Math.hypot(cp.x - px, cp.z - pz);
}

export interface MissionCompletionResult {
    completed: boolean;
    rewardCash: number;
    rewardXp: number;
    checkpointLabel: string;
    nextCheckpoint: MissionCheckpoint | null;
    leveledUp: boolean;
    newLevel: number;
}

export interface MissionState {
    activeContractId: string | null;
    checkpointIndex: number;
    remainingSec: number;
    xp: number;
    completedCount: number;
    completedIds: string[];
    startContract: (contractId?: string) => CityContract;
    abortContract: () => void;
    tickTimer: (dt: number) => 'active' | 'expired' | 'idle';
    advanceCheckpoint: () => MissionCompletionResult | null;
    getActiveContract: () => CityContract | null;
    getActiveCheckpoint: () => MissionCheckpoint | null;
    resetMissions: () => void;
}

export const useMissionStore = create<MissionState>()((set, get) => ({
    activeContractId: null,
    checkpointIndex: 0,
    remainingSec: 0,
    xp: 0,
    completedCount: 0,
    completedIds: [],

    startContract: (contractId) => {
        const state = get();
        const chosen = contractId
            ? CITY_CONTRACTS.find((c) => c.id === contractId) ?? CITY_CONTRACTS[0]
            : CITY_CONTRACTS.find((c) => !state.completedIds.includes(c.id)) ??
              CITY_CONTRACTS[state.completedCount % CITY_CONTRACTS.length];

        set({
            activeContractId: chosen.id,
            checkpointIndex: 0,
            remainingSec: chosen.timeLimitSec,
        });
        return chosen;
    },

    abortContract: () => {
        set({
            activeContractId: null,
            checkpointIndex: 0,
            remainingSec: 0,
        });
    },

    tickTimer: (dt) => {
        const { activeContractId, remainingSec } = get();
        if (!activeContractId) return 'idle';
        const next = Math.max(0, remainingSec - Math.max(0, dt));
        if (next <= 0) {
            set({ activeContractId: null, checkpointIndex: 0, remainingSec: 0 });
            return 'expired';
        }
        set({ remainingSec: next });
        return 'active';
    },

    advanceCheckpoint: () => {
        const state = get();
        const contract = CITY_CONTRACTS.find((c) => c.id === state.activeContractId);
        if (!contract) return null;
        const currentCp = contract.checkpoints[state.checkpointIndex];
        if (!currentCp) return null;

        const nextIdx = state.checkpointIndex + 1;
        if (nextIdx >= contract.checkpoints.length) {
            const oldLevel = getPlayerRankTitle(state.xp).level;
            const nextXp = state.xp + contract.rewardXp;
            const newLevel = getPlayerRankTitle(nextXp).level;
            set({
                activeContractId: null,
                checkpointIndex: 0,
                remainingSec: 0,
                xp: nextXp,
                completedCount: state.completedCount + 1,
                completedIds: Array.from(new Set([...state.completedIds, contract.id])),
            });
            return {
                completed: true,
                rewardCash: contract.rewardCash,
                rewardXp: contract.rewardXp,
                checkpointLabel: currentCp.label,
                nextCheckpoint: null,
                leveledUp: newLevel > oldLevel,
                newLevel,
            };
        }

        set({ checkpointIndex: nextIdx });
        return {
            completed: false,
            rewardCash: 0,
            rewardXp: 0,
            checkpointLabel: currentCp.label,
            nextCheckpoint: contract.checkpoints[nextIdx],
            leveledUp: false,
            newLevel: getPlayerRankTitle(state.xp).level,
        };
    },

    getActiveContract: () => {
        const id = get().activeContractId;
        return id ? CITY_CONTRACTS.find((c) => c.id === id) ?? null : null;
    },

    getActiveCheckpoint: () => {
        const s = get();
        const c = s.activeContractId ? CITY_CONTRACTS.find((ct) => ct.id === s.activeContractId) : null;
        return c ? c.checkpoints[s.checkpointIndex] ?? null : null;
    },

    resetMissions: () => {
        set({
            activeContractId: null,
            checkpointIndex: 0,
            remainingSec: 0,
            xp: 0,
            completedCount: 0,
            completedIds: [],
        });
    },
}));
