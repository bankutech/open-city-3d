import { livePedestrians } from '../vehicles/liveMotion';
import { fetchServerProfile, updateServerProfile } from '../utils/apiClient';
import { RESIDENT_INDEX } from './persona';
import { addStandaloneLine, isTalking } from './conversationDirector';
import { resolveSafeStorage } from '../store/safeStorage';
const STORAGE_KEY = 'open-city-resident-maya-v1';
const GREET_RANGE = 4.2;
const GREET_COOLDOWN = 45;
const LINE_SECONDS = 5.5;
interface ResidentMemory {
    meetings: number;
    lastHour: number;
}
const FIRST = ["Oh! Sorry, I didn't see you there. The coffee's still hot if you want one."];
const RETURNING = ["Oh, hey, it's you again!", "There you are. Didn't expect to see you here."];
const REGULAR = ["You're turning into a regular, you know that?", "Back again? I like that."];
const MORNING = ["Morning already? Impressive."];
const EVENING = ['Long day? Grab a seat if you want.'];
let memory: ResidentMemory | null = null;
let cooldown = 0;
function sanitizeMeetings(value: unknown): number {
    if (typeof value !== 'number' || !Number.isFinite(value))
        return 0;
    return Math.min(999999, Math.max(0, Math.floor(value)));
}
function sanitizeHour(value: unknown): number {
    if (typeof value !== 'number' || !Number.isFinite(value))
        return -1;
    if (value < 0)
        return -1;
    return Math.min(24, value);
}
function readMemory(): ResidentMemory {
    try {
        const raw = resolveSafeStorage().getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw) as Partial<ResidentMemory>;
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                return {
                    meetings: sanitizeMeetings(parsed.meetings),
                    lastHour: sanitizeHour(parsed.lastHour),
                };
            }
        }
    }
    catch {
        return { meetings: 0, lastHour: -1 };
    }
    return { meetings: 0, lastHour: -1 };
}
function writeMemory(m: ResidentMemory) {
    try {
        resolveSafeStorage().setItem(STORAGE_KEY, JSON.stringify(m));
    }
    catch {
        return;
    }
}
function pick(list: string[], r: number) {
    return list[Math.floor(r * list.length) % list.length];
}
export function greetingFor(m: ResidentMemory, hour: number, r: number): string {
    if (m.meetings === 0)
        return FIRST[0];
    if (m.meetings > 3)
        return pick(REGULAR, r);
    if (hour < 10)
        return pick(MORNING, r);
    if (hour >= 18)
        return pick(EVENING, r);
    return pick(RETURNING, r);
}
export function updateResident(dt: number, playerX: number, playerZ: number, hour: number, random: () => number) {
    if (cooldown > 0)
        cooldown = Math.max(0, cooldown - dt);
    if (cooldown > 0 || livePedestrians.knockTimer[RESIDENT_INDEX] > 0 || isTalking(RESIDENT_INDEX))
        return;
    const dx = livePedestrians.x[RESIDENT_INDEX] - playerX;
    const dz = livePedestrians.z[RESIDENT_INDEX] - playerZ;
    if (Math.hypot(dx, dz) > GREET_RANGE)
        return;
    if (!memory)
        memory = readMemory();
    addStandaloneLine(RESIDENT_INDEX, greetingFor(memory, hour, random()), LINE_SECONDS);
    memory = { meetings: memory.meetings + 1, lastHour: hour };
    writeMemory(memory);
    void updateServerProfile({ mayaMeetings: memory.meetings, lastHour: hour });
    cooldown = GREET_COOLDOWN;
}
export async function hydrateResidentMemory(): Promise<void> {
    const remote = await fetchServerProfile();
    if (!remote)
        return;
    const local = memory ?? readMemory();
    if (remote.mayaMeetings > local.meetings) {
        memory = {
            meetings: sanitizeMeetings(remote.mayaMeetings),
            lastHour: sanitizeHour(remote.lastHour),
        };
        writeMemory(memory);
    }
}
export function resetResidentForTests() {
    memory = null;
    cooldown = 0;
}
