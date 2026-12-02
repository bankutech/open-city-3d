import { livePedestrians } from '../vehicles/liveMotion';
import { composeTurn, pairKey, personaFor, RESIDENT_INDEX, topicFor, type Relation, type Topic, } from './persona';
export interface Utterance {
    id: number;
    speaker: number;
    listener: number;
    text: string;
}
export interface ConversationHistoryEntry {
    id: number;
    speaker: number;
    speakerName: string;
    role: string;
    text: string;
    isResident: boolean;
}
interface Conversation {
    id: number;
    a: number;
    b: number;
    members: number[];
    stage: number;
    turnInStage: number;
    topic: Topic;
    priorTopic: Topic | null;
    relation: Relation;
    lines: Utterance[];
    timeLeft: number;
}
export interface BubbleView {
    key: string;
    speaker: number;
    listener?: number;
    text: string;
    partnerName?: string;
}
const STAGE_TURNS = [2, 3, 2];
const PAIR_RADIUS = 7.2;
const GROUP_JOIN_RADIUS = 5.4;
const MAX_GROUP_SIZE = 4;
const PAIR_INTERVAL = 0.5;
const PAIR_CHANCE = 0.86;
const COOLDOWN = 25;
const MAX_CONVERSATIONS = 16;
const MAX_BUBBLES = 14;
const PAIR_ZONE = 150;
let playerX = 0;
let playerZ = 0;
const active: Conversation[] = [];
interface Standalone {
    id: number;
    speaker: number;
    text: string;
    timeLeft: number;
}
const standalone: Standalone[] = [];
const memory = new Map<string, {
    meetings: number;
    topic: Topic;
}>();
const cooldown = new Float32Array(livePedestrians.x.length);
const MAX_HISTORY = 36;
const HEAR_RADIUS_SQ = 45 * 45;
const CUE_RADIUS_SQ = 28 * 28;
let nextConversationId = 1;
let nextUtteranceId = 1;
let pairTimer = 0;
let pinnedSpeaker: number | null = null;
let snapshot: BubbleView[] = [];
let historySnapshot: ConversationHistoryEntry[] = [];
let speakCueListener: ((speakerIndex: number, speakerX: number, speakerZ: number, isResident: boolean) => void) | null = null;
const listeners = new Set<() => void>();
function recordUtterance(id: number, speaker: number, text: string) {
    const sx = livePedestrians.x[speaker];
    const sz = livePedestrians.z[speaker];
    const dx = sx - playerX;
    const dz = sz - playerZ;
    const d2 = dx * dx + dz * dz;
    const isResident = speaker === RESIDENT_INDEX;
    if (!isResident && (!Number.isFinite(d2) || d2 > HEAR_RADIUS_SQ))
        return;
    const persona = personaFor(speaker);
    const entry: ConversationHistoryEntry = {
        id,
        speaker,
        speakerName: persona.name,
        role: persona.role,
        text,
        isResident,
    };
    historySnapshot = [entry, ...historySnapshot].slice(0, MAX_HISTORY);
    if (speakCueListener && (isResident || d2 <= CUE_RADIUS_SQ)) {
        speakCueListener(speaker, sx, sz, isResident);
    }
}
export function setSpeakCueListener(fn: ((speakerIndex: number, speakerX: number, speakerZ: number, isResident: boolean) => void) | null) {
    speakCueListener = fn;
}
export function getConversationHistory(): ConversationHistoryEntry[] {
    return historySnapshot;
}
function distanceToPlayer(c: Conversation) {
    return Math.hypot(livePedestrians.x[c.a] - playerX, livePedestrians.z[c.a] - playerZ);
}
function buildSnapshot(): BubbleView[] {
    const lines: BubbleView[] = standalone.map((s) => ({ key: `s-${s.id}`, speaker: s.speaker, text: s.text }));
    const convs = [...active]
        .sort((p, q) => distanceToPlayer(p) - distanceToPlayer(q))
        .map((c) => {
        const u = c.lines[c.lines.length - 1];
        const basePartner = personaFor(u.listener).name;
        return {
            key: `${c.id}-${u.id}`,
            speaker: u.speaker,
            listener: u.listener,
            text: u.text,
            partnerName: c.members.length > 2 ? `${basePartner} (+${c.members.length - 2})` : basePartner,
        };
    });
    return [...lines, ...convs].slice(0, MAX_BUBBLES);
}
function emit() {
    snapshot = buildSnapshot();
    listeners.forEach((l) => l());
}
export function subscribeConversations(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
export function getConversationSnapshot(): BubbleView[] {
    return snapshot;
}
function duration(text: string) {
    const words = text.split(/\s+/).length;
    return Math.min(6.5, Math.max(2.4, 1.4 + words * 0.4));
}
function say(c: Conversation, speaker: number, listener: number, random: () => number) {
    const text = composeTurn({
        speaker: personaFor(speaker),
        listener: personaFor(listener),
        stage: c.stage,
        turn: c.turnInStage,
        topic: c.topic,
        priorTopic: c.priorTopic,
        relation: c.relation,
        random,
    });
    const utterance: Utterance = { id: nextUtteranceId++, speaker, listener, text };
    c.lines.push(utterance);
    if (c.lines.length > 16)
        c.lines.shift();
    c.timeLeft = duration(text);
    recordUtterance(utterance.id, speaker, text);
}
function endConversation(c: Conversation, interrupted: boolean) {
    const idx = active.indexOf(c);
    if (idx >= 0)
        active.splice(idx, 1);
    for (const m of c.members) {
        cooldown[m] = interrupted ? COOLDOWN / 2 : COOLDOWN;
    }
    for (let i = 0; i < c.members.length - 1; i++) {
        const key = pairKey(c.members[i], c.members[i + 1]);
        const prev = memory.get(key);
        memory.set(key, { meetings: (prev?.meetings ?? 0) + 1, topic: c.topic });
    }
    emit();
}
function advance(c: Conversation, random: () => number) {
    c.turnInStage++;
    if (c.turnInStage >= STAGE_TURNS[c.stage]) {
        c.stage++;
        c.turnInStage = 0;
    }
    if (c.stage >= STAGE_TURNS.length) {
        endConversation(c, false);
        return;
    }
    const last = c.lines[c.lines.length - 1];
    const lastIdx = c.members.indexOf(last.speaker);
    const nextSpeaker = c.members.length > 2 && lastIdx >= 0
        ? c.members[(lastIdx + 1) % c.members.length]
        : last.listener;
    const nextListenerIdx = c.members.indexOf(nextSpeaker);
    const nextListener = c.members.length > 2 && nextListenerIdx >= 0
        ? c.members[(nextListenerIdx + 1) % c.members.length]
        : last.speaker;
    say(c, nextSpeaker, nextListener, random);
    emit();
}
function startConversation(a: number, b: number, random: () => number) {
    const key = pairKey(a, b);
    const prev = memory.get(key);
    const meetings = prev?.meetings ?? 0;
    const relation: Relation = meetings === 0 ? 'stranger' : meetings < 3 ? 'acquaintance' : 'friend';
    const c: Conversation = {
        id: nextConversationId++,
        a,
        b,
        members: [a, b],
        stage: 0,
        turnInStage: 0,
        topic: topicFor(personaFor(a), personaFor(b), random),
        priorTopic: prev?.topic ?? null,
        relation,
        lines: [],
        timeLeft: 0,
    };
    active.push(c);
    const speaker = random() < 0.5 ? a : b;
    say(c, speaker, speaker === a ? b : a, random);
    emit();
}
function tryPairing(count: number, random: () => number) {
    const busy = new Uint8Array(count);
    for (const c of active) {
        for (const m of c.members) {
            if (m < count)
                busy[m] = 1;
        }
    }
    const candidates: number[] = [];
    for (let i = 0; i < count; i++) {
        if (busy[i] || cooldown[i] > 0 || livePedestrians.knockTimer[i] > 0 || livePedestrians.hidden[i] === 1)
            continue;
        const distP = Math.hypot(livePedestrians.x[i] - playerX, livePedestrians.z[i] - playerZ);
        if (!Number.isFinite(distP) || distP >= PAIR_ZONE)
            continue;
        candidates.push(i);
    }
    candidates.sort((a, b) => Math.hypot(livePedestrians.x[a] - playerX, livePedestrians.z[a] - playerZ) -
        Math.hypot(livePedestrians.x[b] - playerX, livePedestrians.z[b] - playerZ));
    let expandedGroup = false;
    for (let ci = 0; ci < candidates.length; ci++) {
        const k = candidates[ci];
        if (busy[k])
            continue;
        for (const c of active) {
            if (c.members.length >= MAX_GROUP_SIZE)
                continue;
            const anchor = c.members[0];
            const d = Math.hypot(livePedestrians.x[k] - livePedestrians.x[anchor], livePedestrians.z[k] - livePedestrians.z[anchor]);
            if (d <= GROUP_JOIN_RADIUS) {
                c.members.push(k);
                busy[k] = 1;
                expandedGroup = true;
                break;
            }
        }
    }
    if (active.length < MAX_CONVERSATIONS) {
        for (let ci = 0; ci < candidates.length; ci++) {
            const i = candidates[ci];
            if (busy[i])
                continue;
            for (let cj = ci + 1; cj < candidates.length; cj++) {
                const j = candidates[cj];
                if (busy[j])
                    continue;
                const d = Math.hypot(livePedestrians.x[i] - livePedestrians.x[j], livePedestrians.z[i] - livePedestrians.z[j]);
                if (d > PAIR_RADIUS || random() >= PAIR_CHANCE)
                    continue;
                startConversation(i, j, random);
                busy[i] = 1;
                busy[j] = 1;
                const formed = active[active.length - 1];
                for (let ck = cj + 1; ck < candidates.length && formed.members.length < MAX_GROUP_SIZE; ck++) {
                    const k = candidates[ck];
                    if (busy[k])
                        continue;
                    const dk = Math.hypot(livePedestrians.x[k] - livePedestrians.x[i], livePedestrians.z[k] - livePedestrians.z[i]);
                    if (dk <= GROUP_JOIN_RADIUS) {
                        formed.members.push(k);
                        busy[k] = 1;
                        expandedGroup = true;
                    }
                }
                if (active.length >= MAX_CONVERSATIONS)
                    break;
                break;
            }
            if (active.length >= MAX_CONVERSATIONS)
                break;
        }
    }
    if (expandedGroup)
        emit();
}
export function addStandaloneLine(speaker: number, text: string, seconds: number) {
    if (standalone.some((s) => s.speaker === speaker))
        return;
    const id = nextUtteranceId++;
    standalone.push({ id, speaker, text, timeLeft: seconds });
    livePedestrians.talking[speaker] = 1;
    recordUtterance(id, speaker, text);
    emit();
}
export function setPinnedDialogueSpeaker(speaker: number | null) {
    pinnedSpeaker = speaker;
}
export function speakToPlayer(speaker: number, text: string, seconds: number) {
    for (let k = active.length - 1; k >= 0; k--) {
        if (active[k].members.includes(speaker)) {
            endConversation(active[k], true);
        }
    }
    for (let k = standalone.length - 1; k >= 0; k--) {
        if (standalone[k].speaker === speaker) {
            standalone.splice(k, 1);
        }
    }
    const id = nextUtteranceId++;
    standalone.push({ id, speaker, text, timeLeft: seconds });
    livePedestrians.talking[speaker] = 1;
    livePedestrians.faceYaw[speaker] = Math.atan2(playerX - livePedestrians.x[speaker], playerZ - livePedestrians.z[speaker]);
    recordUtterance(id, speaker, text);
    emit();
}
export function isTalking(index: number) {
    return (pinnedSpeaker === index ||
        active.some((c) => c.members.includes(index)) ||
        standalone.some((s) => s.speaker === index));
}
function writeFlags(count: number) {
    for (let i = 0; i < count; i++)
        livePedestrians.talking[i] = 0;
    for (const s of standalone) {
        livePedestrians.talking[s.speaker] = 1;
        livePedestrians.faceYaw[s.speaker] = Math.atan2(playerX - livePedestrians.x[s.speaker], playerZ - livePedestrians.z[s.speaker]);
    }
    if (pinnedSpeaker !== null && pinnedSpeaker >= 0 && pinnedSpeaker < count && livePedestrians.knockTimer[pinnedSpeaker] <= 0) {
        livePedestrians.talking[pinnedSpeaker] = 1;
        livePedestrians.faceYaw[pinnedSpeaker] = Math.atan2(playerX - livePedestrians.x[pinnedSpeaker], playerZ - livePedestrians.z[pinnedSpeaker]);
    }
    for (const c of active) {
        if (c.members.length === 2) {
            const a = c.members[0];
            const b = c.members[1];
            const ax = livePedestrians.x[a];
            const az = livePedestrians.z[a];
            const bx = livePedestrians.x[b];
            const bz = livePedestrians.z[b];
            livePedestrians.talking[a] = 1;
            livePedestrians.talking[b] = 1;
            livePedestrians.faceYaw[a] = Math.atan2(bx - ax, bz - az);
            livePedestrians.faceYaw[b] = Math.atan2(ax - bx, az - bz);
        }
        else {
            let cx = 0;
            let cz = 0;
            for (const m of c.members) {
                cx += livePedestrians.x[m];
                cz += livePedestrians.z[m];
            }
            cx /= c.members.length;
            cz /= c.members.length;
            for (const m of c.members) {
                livePedestrians.talking[m] = 1;
                livePedestrians.faceYaw[m] = Math.atan2(cx - livePedestrians.x[m], cz - livePedestrians.z[m]);
            }
        }
    }
}
export function updateConversations(dt: number, count: number, playerPosX: number, playerPosZ: number, random: () => number = Math.random) {
    playerX = playerPosX;
    playerZ = playerPosZ;
    for (let i = 0; i < count; i++) {
        if (cooldown[i] > 0)
            cooldown[i] = Math.max(0, cooldown[i] - dt);
    }
    for (let k = active.length - 1; k >= 0; k--) {
        const c = active[k];
        if (c.members.some((m) => m >= count || livePedestrians.knockTimer[m] > 0)) {
            endConversation(c, true);
            continue;
        }
        c.timeLeft -= dt;
        if (c.timeLeft <= 0)
            advance(c, random);
    }
    let expired = false;
    for (let k = standalone.length - 1; k >= 0; k--) {
        standalone[k].timeLeft -= dt;
        if (standalone[k].timeLeft <= 0) {
            standalone.splice(k, 1);
            expired = true;
        }
    }
    if (expired)
        emit();
    pairTimer -= dt;
    if (pairTimer <= 0) {
        pairTimer = PAIR_INTERVAL;
        tryPairing(count, random);
    }
    writeFlags(count);
}
export function resetConversations() {
    active.length = 0;
    standalone.length = 0;
    memory.clear();
    cooldown.fill(0);
    pairTimer = 0;
    pinnedSpeaker = null;
    livePedestrians.talking.fill(0);
    historySnapshot = [];
    emit();
}
export function activeConversationCount() {
    return active.length;
}
export function getActiveConversationGroupSizes(): number[] {
    return active.map((c) => c.members.length);
}
