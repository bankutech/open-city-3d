import type { DistrictId } from '../config/destinations';
import type { WeatherType } from '../store/useGameStore';
import { resolveSafeStorage } from '../store/safeStorage';
import { personaFor, type Role } from './persona';
export type SchedulePhase = 'commute' | 'work' | 'lunch' | 'errand' | 'evening' | 'rest';
export interface NpcNeeds {
    hunger: number;
    energy: number;
    social: number;
    errand: number;
}
export interface NpcScheduleInfo {
    phase: SchedulePhase;
    occupation: string;
    goalLabel: string;
    targetCategory: string;
}
export interface NpcPersistentMemory {
    meetings: number;
    lastTopic: string;
    lastMetHour: number;
    answeredCuriosity: boolean;
    notes: string[];
}
export interface NpcApproachSteer {
    shouldApproach: boolean;
    vx: number;
    vz: number;
    yaw: number;
    curiosityQuestion: string | null;
}
const MEMORY_STORAGE_KEY = 'freecity.npcMemory.v1';
const OCCUPATIONS: Record<Role, string> = {
    barista: 'Roastery Barista · Plaza Espresso',
    student: 'Systems Student · Open University',
    shopkeeper: 'Storekeeper · Market Arcade',
    office: 'Operations Analyst · Downtown Towers',
    retiree: 'Neighborhood Regular · Midtown Parks',
    jogger: 'Run Club Pacer · Bayfront Track',
};
const CURIOSITY_BY_DISTRICT: Record<DistrictId, string[]> = {
    downtown: [
        'Have you taken the express lift up to Floor 144 of the Dream House skydeck yet?',
        'Do you prefer driving along the waterfront causeway or weaving between the plaza towers?',
    ],
    technology: [
        'Have you tested the cloud workstation consoles inside the AI Research Center?',
        'Think self-driving couriers outnumber regular taxis on Tech Corridor by next year?',
    ],
    entertainment: [
        'Catching an arthouse film at Marquee Theatre or bowling at East Meridian tonight?',
        'Do you hear the live synth stage from Neon Mile every time you pass this block?',
    ],
    university: [
        'Are you auditing a robotics seminar at Open University or just cutting across the quad?',
        'Which building on campus has your favorite rooftop study view?',
    ],
    waterfront: [
        'Have you piloted the speedboat past the lighthouse from the marina dock yet?',
        'Do you think the Ferris wheel looks sharper at sunset or under midnight harbor lights?',
    ],
    residential: [
        'Do you take shortcuts through Midtown Park fountain plaza or stick to the main avenue?',
        'Have you visited the retro-futurist community bakery around this block yet?',
    ],
    suburbs: [
        'Notice how much calmer the traffic sounds out here by Cypress Ave and Palmwood Pond?',
        'Looking for a quiet villa block or heading out toward the West Coast Mega-Airport?',
    ],
    industrial: [
        'On your way toward the FreeCity Mega-Airport cargo terminals or Harbor freight cranes?',
        'Have you seen the airship flying past the cargo cranes and airport concourse?',
    ],
};
const MAX_NPCS = 512;
const hungerArr = new Float32Array(MAX_NPCS);
const energyArr = new Float32Array(MAX_NPCS);
const socialArr = new Float32Array(MAX_NPCS);
const errandArr = new Float32Array(MAX_NPCS);
const approachCooldown = new Float32Array(MAX_NPCS);
let initialized = false;
const memoryCache = new Map<number, NpcPersistentMemory>();
let storageHydrated = false;
function ensureNeedsInitialized() {
    if (initialized)
        return;
    initialized = true;
    for (let i = 0; i < MAX_NPCS; i++) {
        hungerArr[i] = 20 + ((i * 19) % 45);
        energyArr[i] = 58 + ((i * 23) % 38);
        socialArr[i] = 35 + ((i * 17) % 50);
        errandArr[i] = 25 + ((i * 29) % 55);
    }
}
function safeReadStorage(): Record<string, NpcPersistentMemory> {
    try {
        const raw = resolveSafeStorage().getItem(MEMORY_STORAGE_KEY);
        if (!raw)
            return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, NpcPersistentMemory>) : {};
    }
    catch {
        return {};
    }
}
function hydrateMemoryFromStorage() {
    if (storageHydrated)
        return;
    storageHydrated = true;
    const raw = safeReadStorage();
    for (const [k, v] of Object.entries(raw)) {
        const idx = Number(k);
        if (Number.isInteger(idx) && v && typeof v.meetings === 'number') {
            memoryCache.set(idx, {
                meetings: v.meetings,
                lastTopic: typeof v.lastTopic === 'string' ? v.lastTopic : 'city',
                lastMetHour: typeof v.lastMetHour === 'number' ? v.lastMetHour : 12,
                answeredCuriosity: Boolean(v.answeredCuriosity),
                notes: Array.isArray(v.notes) ? v.notes.slice(-6).map(String) : [],
            });
        }
    }
}
function persistMemoryToStorage() {
    try {
        const obj: Record<string, NpcPersistentMemory> = {};
        for (const [k, v] of memoryCache.entries()) {
            obj[String(k)] = v;
        }
        resolveSafeStorage().setItem(MEMORY_STORAGE_KEY, JSON.stringify(obj));
    }
    catch {
    }
}
export function getNpcMemory(npcIndex: number): NpcPersistentMemory {
    hydrateMemoryFromStorage();
    return (memoryCache.get(npcIndex) ?? {
        meetings: 0,
        lastTopic: '',
        lastMetHour: -1,
        answeredCuriosity: false,
        notes: [],
    });
}
export function recordNpcMemory(npcIndex: number, patch: {
    topic?: string;
    hour?: number;
    answeredCuriosity?: boolean;
    note?: string;
    incrementMeeting?: boolean;
}): NpcPersistentMemory {
    const prev = getNpcMemory(npcIndex);
    const nextNotes = patch.note
        ? [...prev.notes.filter((n) => n !== patch.note), patch.note].slice(-6)
        : prev.notes;
    const updated: NpcPersistentMemory = {
        meetings: prev.meetings + (patch.incrementMeeting ? 1 : 0),
        lastTopic: patch.topic ?? prev.lastTopic,
        lastMetHour: patch.hour ?? prev.lastMetHour,
        answeredCuriosity: prev.answeredCuriosity || Boolean(patch.answeredCuriosity),
        notes: nextNotes,
    };
    memoryCache.set(npcIndex, updated);
    persistMemoryToStorage();
    return updated;
}
export function resetNpcMemoryForTests() {
    memoryCache.clear();
    storageHydrated = true;
    initialized = false;
    approachCooldown.fill(0);
    try {
        resolveSafeStorage().removeItem(MEMORY_STORAGE_KEY);
    }
    catch {
    }
}
export function getSchedulePhase(npcIndex: number, timeOfDay: number): NpcScheduleInfo {
    const persona = personaFor(npcIndex);
    const occupation = OCCUPATIONS[persona.role];
    const shiftJitter = ((npcIndex % 5) - 2) * 0.25;
    const h = (((timeOfDay + shiftJitter) % 24) + 24) % 24;
    if (persona.role === 'barista' && h >= 6.5 && h < 14.5) {
        return {
            phase: h >= 11.5 && h < 12.5 ? 'lunch' : 'work',
            occupation,
            goalLabel: h >= 11.5 && h < 12.5 ? 'Coffee & lunch break near plaza' : 'Pulling espresso shifts by Plaza Grand',
            targetCategory: 'food-hospitality',
        };
    }
    if (persona.role === 'jogger' && ((h >= 5.5 && h < 8.5) || (h >= 17.0 && h < 20.0))) {
        return {
            phase: 'commute',
            occupation,
            goalLabel: 'Pacing Bayfront & Midtown Park loop',
            targetCategory: 'parks-recreation',
        };
    }
    if (h >= 7.5 && h < 9.5) {
        return {
            phase: 'commute',
            occupation,
            goalLabel: 'Morning commute toward plaza & transit stops',
            targetCategory: 'transportation',
        };
    }
    if ((h >= 9.5 && h < 12.25) || (h >= 13.75 && h < 17.5)) {
        return {
            phase: 'work',
            occupation,
            goalLabel: persona.role === 'student'
                ? 'Attending lectures & study pods'
                : persona.role === 'shopkeeper'
                    ? 'Tending shop counter & inventory'
                    : persona.role === 'retiree'
                        ? 'Morning reading & park bench stroll'
                        : 'On daytime work shift',
            targetCategory: persona.role === 'student' ? 'education' : 'corporate-business',
        };
    }
    if (h >= 12.25 && h < 13.75) {
        return {
            phase: 'lunch',
            occupation,
            goalLabel: 'Grabbing lunch in nearby dining zone',
            targetCategory: 'food-hospitality',
        };
    }
    if (h >= 17.5 && h < 19.75) {
        return {
            phase: 'errand',
            occupation,
            goalLabel: 'Running grocery, bank, or transit errands',
            targetCategory: 'commercial',
        };
    }
    if (h >= 19.75 && h < 22.5) {
        return {
            phase: 'evening',
            occupation,
            goalLabel: 'Unwinding along waterfront or Neon Mile',
            targetCategory: 'entertainment',
        };
    }
    return {
        phase: 'rest',
        occupation,
        goalLabel: 'Heading home to residential tower',
        targetCategory: 'residential',
    };
}
export function getNpcNeeds(npcIndex: number): NpcNeeds {
    ensureNeedsInitialized();
    const idx = ((npcIndex % MAX_NPCS) + MAX_NPCS) % MAX_NPCS;
    return {
        hunger: Math.round(hungerArr[idx]),
        energy: Math.round(energyArr[idx]),
        social: Math.round(socialArr[idx]),
        errand: Math.round(errandArr[idx]),
    };
}
export function summarizeTopNeed(needs: NpcNeeds, schedule: NpcScheduleInfo): string {
    if (needs.hunger >= 68 || schedule.phase === 'lunch')
        return 'Looking for a quick bite';
    if (needs.energy <= 32 || schedule.phase === 'rest')
        return 'Ready to head home & rest';
    if (needs.social <= 42)
        return 'In the mood to chat';
    if (needs.errand >= 65 || schedule.phase === 'errand')
        return 'Picking up daily supplies';
    return schedule.goalLabel;
}
export function getCuriosityQuestion(npcIndex: number, district: DistrictId, timeOfDay: number, weather: WeatherType): string {
    const pool = CURIOSITY_BY_DISTRICT[district] ?? CURIOSITY_BY_DISTRICT.downtown;
    const h = ((timeOfDay % 24) + 24) % 24;
    if (weather === 'rain' || weather === 'heavy-rain' || weather === 'storm') {
        return 'Caught in this rain too — what indoor spot in FreeCity is your favorite shelter?';
    }
    if (h >= 21 || h < 5) {
        return 'Out late tonight — exploring the FreeCity Mega-Airport red-eyes or Neon Mile lounges?';
    }
    return pool[npcIndex % pool.length];
}
export function satisfyNpcHunger(npcIndex: number, level = 18) {
    ensureNeedsInitialized();
    if (npcIndex < 0 || npcIndex >= MAX_NPCS)
        return;
    hungerArr[npcIndex] = Math.min(hungerArr[npcIndex], level);
}
export function updateNpcNeedsAndSchedules(count: number, timeOfDay: number, dt: number, isTalkingFn: (idx: number) => boolean) {
    ensureNeedsInitialized();
    const n = Math.min(MAX_NPCS, Math.max(0, count));
    for (let i = 0; i < n; i++) {
        if (approachCooldown[i] > 0) {
            approachCooldown[i] = Math.max(0, approachCooldown[i] - dt);
        }
        const sched = getSchedulePhase(i, timeOfDay);
        const talking = isTalkingFn(i);
        hungerArr[i] =
            sched.phase === 'lunch'
                ? Math.max(12, hungerArr[i] - dt * 2.2)
                : Math.min(96, hungerArr[i] + dt * 0.35);
        energyArr[i] =
            sched.phase === 'rest'
                ? Math.min(98, energyArr[i] + dt * 1.6)
                : Math.max(14, energyArr[i] - dt * (sched.phase === 'commute' ? 0.32 : 0.18));
        socialArr[i] = talking
            ? Math.min(98, socialArr[i] + dt * 4.5)
            : Math.max(12, socialArr[i] - dt * 0.25);
        errandArr[i] =
            sched.phase === 'errand'
                ? Math.max(8, errandArr[i] - dt * 2.0)
                : Math.min(95, errandArr[i] + dt * 0.22);
    }
}
export function computeNpcApproachPlayer(npcIndex: number, npcX: number, npcZ: number, playerX: number, playerZ: number, playerSpeed: number, inVehicleOrInterior: boolean, district: DistrictId, timeOfDay: number, weather: WeatherType): NpcApproachSteer {
    if (inVehicleOrInterior || playerSpeed > 2.4) {
        return { shouldApproach: false, vx: 0, vz: 0, yaw: 0, curiosityQuestion: null };
    }
    const dx = playerX - npcX;
    const dz = playerZ - npcZ;
    const dist = Math.hypot(dx, dz);
    if (!Number.isFinite(dist) || dist < 2.2 || dist > 10.5) {
        return { shouldApproach: false, vx: 0, vz: 0, yaw: 0, curiosityQuestion: null };
    }
    ensureNeedsInitialized();
    const idx = ((npcIndex % MAX_NPCS) + MAX_NPCS) % MAX_NPCS;
    if (approachCooldown[idx] > 0) {
        return { shouldApproach: false, vx: 0, vz: 0, yaw: 0, curiosityQuestion: null };
    }
    const wantsToApproach = npcIndex === 0 || socialArr[idx] < 68 || npcIndex % 4 === 0;
    if (!wantsToApproach) {
        return { shouldApproach: false, vx: 0, vz: 0, yaw: 0, curiosityQuestion: null };
    }
    const nx = dx / dist;
    const nz = dz / dist;
    return {
        shouldApproach: true,
        vx: nx * 1.15,
        vz: nz * 1.15,
        yaw: Math.atan2(nx, nz),
        curiosityQuestion: dist < 3.4 ? getCuriosityQuestion(npcIndex, district, timeOfDay, weather) : null,
    };
}
export function markNpcApproached(npcIndex: number, cooldownSec = 26) {
    ensureNeedsInitialized();
    const idx = ((npcIndex % MAX_NPCS) + MAX_NPCS) % MAX_NPCS;
    approachCooldown[idx] = cooldownSec;
}
