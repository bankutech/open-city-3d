import type { DistrictId } from '../config/destinations';
import type { WeatherType } from '../store/useGameStore';
import { personaFor, RESIDENT_INDEX, type Mood, type Role } from './persona';
import { getCuriosityQuestion, getNpcMemory, getNpcNeeds, getSchedulePhase, summarizeTopNeed, } from './npcState';
export type NpcDialogueChoice = 'area' | 'smalltalk' | 'curiosity' | 'needs' | 'bye';
export interface NpcDialogueContext {
    district: DistrictId;
    timeOfDay: number;
    weather: WeatherType;
    visitedCount: number;
    tokenCount: number;
    random?: () => number;
}
export interface NpcDialogueState {
    npcIndex: number;
    name: string;
    role: Role;
    mood: Mood;
    isResident: boolean;
    text: string;
    turn: number;
    occupation?: string;
    scheduleLabel?: string;
    needSummary?: string;
    meetings?: number;
    rememberedNote?: string;
    curiosityPrompt?: string;
}
const DISTRICT_TIPS: Record<DistrictId, string[]> = {
    downtown: [
        'Personal HQ right on Plaza Grand has an express elevator to Floor 25 and the Floor 30 helipad skydeck.',
        'Keep an eye out near the downtown plaza corners — there are glowing Dev Tokens hidden around the city.',
    ],
    technology: [
        'The AI Research Center and Project Lab sit along Innovation Way — you can step inside and test the terminals.',
        'Tech Innovation Campus has cloud workstations inside, and sports cars often park near the tech boulevard.',
    ],
    entertainment: [
        'Neon Mile lights up after sunset — Grand Cinema, YouTube Studio, Gaming Center, and Soundstage are all open inside.',
        'Check out the Audio Soundstage synth deck or try the Gaming Center arcade right off Marquee Blvd.',
    ],
    university: [
        'Open University is just south of Academic Row, with lecture workstations inside and the campus stadium next door.',
        'There is a Dev Token tucked near the campus quad if you are collecting all eight for Turbo.',
    ],
    waterfront: [
        'Walk down to the boardwalk for the Bayview Ferris Wheel, or press F by the marina pier to steer the speedboat.',
        'Follow Bayview Causeway across the water to reach Bayview Island and the coastal lighthouse overlook.',
    ],
    residential: [
        'Midtown Park has a fountain promenade and shaded benches where you can sit and watch the city go by.',
        'Plaza Grand is just east of here if you want to catch Maya at the downtown coffee corner.',
    ],
    suburbs: [
        'Palmwood Suburbs is quiet and leafy — each yard opens onto Cypress Ave and the northwest pond park.',
        'Keep a lookout along the northern avenue edge; there is a collectible token near the suburban arch.',
    ],
    industrial: [
        'Harbor Commerce Center sits right beside the container yard and cranes along the northern freight docks.',
        'Watch for heavy cargo trucks turning onto Foundry Blvd near the shipping yards.',
    ],
};
const ROLE_SMALLTALK: Record<Role, string[]> = {
    barista: [
        'Just pulled a fresh batch of espresso — the plaza stays lively all day long.',
        'People drop by before heading up to Personal HQ or down toward the boardwalk.',
        'Best part of working outdoors is seeing every sunrise and sunset roll across the towers.',
    ],
    student: [
        'Heading over toward Open University later — trying to wrap up my ML project notes.',
        'The computer lab workstations inside Open University are super handy between lectures.',
        'A bunch of us usually meet up on the boardwalk after classes wrap up.',
    ],
    shopkeeper: [
        'Foot traffic has been great today along the sidewalks — always nice seeing new faces.',
        'Grab a seat at one of the cafe patio umbrellas whenever you need a breather.',
        'If you check the tactical map with M, you can jump straight to any district landmark.',
    ],
    office: [
        'Stepped out from the downtown towers for some fresh air between standups.',
        'Half the team works out of Personal HQ and the other half over in Tech Corridor.',
        'Thinking about taking the highway cruiser out toward the coast once work wraps.',
    ],
    retiree: [
        'I take this same loop every day — the parks look even better with fresh trees along the street.',
        'Wait for the crosswalk signal before stepping onto the avenue; drivers actually stop for red lights.',
        'Evening light on the waterfront Ferris wheel is my favorite view in town.',
    ],
    jogger: [
        'Getting my laps in around the blocks — holding Shift gives you a solid sprint burst too.',
        'The ocean boardwalk breeze makes running along the southern coast unbeatable.',
        'Trying to pace between intersections without getting caught at the lights.',
    ],
};
const FAREWELLS = [
    'Catch you around FreeCity. Enjoy exploring!',
    'Nice chatting with you — see you on the avenue!',
    'Take care out there, and watch the crossings!',
];
function applyMood(text: string, mood: Mood): string {
    if (mood === 'cheerful' && text.endsWith('.'))
        return `${text.slice(0, -1)}!`;
    if (mood === 'tired' && !/[?!]$/.test(text))
        return `${text}...`;
    return text;
}
function pickLine(pool: string[], seedIndex: number, random: () => number): string {
    const idx = (seedIndex + Math.floor(random() * pool.length)) % pool.length;
    return pool[idx];
}
function weatherComment(weather: WeatherType, hour: number): string | null {
    if (weather === 'rain' || weather === 'heavy-rain' || weather === 'storm') {
        return 'Quite the downpour out here — duck inside any building lobby if you want shelter.';
    }
    if (weather === 'fog') {
        return 'Thick coastal mist rolling in from the bay today.';
    }
    if (hour >= 17.5 && hour < 20) {
        return 'Sunset looks incredible reflecting off the downtown glass right now.';
    }
    if (hour >= 20 || hour < 5.5) {
        return 'City lights really come alive at night — Neon Mile is glowing right now.';
    }
    return null;
}
export function createNpcDialogue(npcIndex: number, ctx: NpcDialogueContext): NpcDialogueState {
    const persona = personaFor(npcIndex);
    const isResident = npcIndex === RESIDENT_INDEX;
    const rnd = ctx.random ?? Math.random;
    const h = ((ctx.timeOfDay % 24) + 24) % 24;
    const mem = getNpcMemory(npcIndex);
    const schedule = getSchedulePhase(npcIndex, h);
    const needs = getNpcNeeds(npcIndex);
    const needSummary = summarizeTopNeed(needs, schedule);
    const curiosityPrompt = getCuriosityQuestion(npcIndex, ctx.district, h, ctx.weather);
    let text: string;
    if (isResident) {
        if (ctx.tokenCount >= 8) {
            text = "Hey! You actually tracked down all 8 Dev Tokens — how's that executive turbo feeling?";
        }
        else if (ctx.visitedCount >= 4) {
            text = `Hey again! Looks like you've already checked out ${ctx.visitedCount} of the 11 landmarks around town.`;
        }
        else if (h < 10) {
            text = "Morning! I'm Maya — coffee's fresh if you're heading into Personal HQ or exploring the plaza.";
        }
        else if (h >= 18) {
            text = "Evening! I'm Maya. Long walk around FreeCity? Pull up a patio chair or ask about the neighborhood.";
        }
        else if (mem.meetings > 0 && mem.lastTopic) {
            text = `Welcome back! Still remember our chat about ${mem.lastTopic} — coffee's on if you want another plaza tip.`;
        }
        else {
            text = "Hey there! I'm Maya, the plaza barista. Need tips on what to explore around FreeCity?";
        }
    }
    else {
        const greetings: Record<Role, string> = {
            barista: `Hey! I'm ${persona.name}. Always happy to chat while on break from the cafe.`,
            student: `Hi! I'm ${persona.name}, heading between classes around here.`,
            shopkeeper: `Hello! Name's ${persona.name}. Good to see folks walking the avenue.`,
            office: `Hey, I'm ${persona.name}. Just stepping out from the office block for a minute.`,
            retiree: `Good to see you! I'm ${persona.name}, out for my daily stroll.`,
            jogger: `Hey! I'm ${persona.name} — catching my breath for a second.`,
        };
        const wNote = rnd() < 0.35 ? weatherComment(ctx.weather, h) : null;
        const memNote = mem.meetings > 0 && mem.lastTopic ? ` Good seeing you again since we talked about ${mem.lastTopic}!` : '';
        text = (wNote ? `${greetings[persona.role]} ${wNote}` : greetings[persona.role]) + memNote;
    }
    return {
        npcIndex,
        name: persona.name,
        role: persona.role,
        mood: persona.mood,
        isResident,
        text: applyMood(text, persona.mood),
        turn: 0,
        occupation: schedule.occupation,
        scheduleLabel: schedule.goalLabel,
        needSummary,
        meetings: mem.meetings,
        rememberedNote: mem.notes[mem.notes.length - 1],
        curiosityPrompt,
    };
}
export function advanceNpcDialogue(current: NpcDialogueState, choice: Exclude<NpcDialogueChoice, 'bye'>, ctx: NpcDialogueContext): NpcDialogueState {
    const rnd = ctx.random ?? Math.random;
    const h = ((ctx.timeOfDay % 24) + 24) % 24;
    const schedule = getSchedulePhase(current.npcIndex, h);
    const needs = getNpcNeeds(current.npcIndex);
    const needSummary = summarizeTopNeed(needs, schedule);
    const curiosityPrompt = getCuriosityQuestion(current.npcIndex, ctx.district, h, ctx.weather);
    let line: string;
    if (choice === 'area') {
        if (current.isResident && current.turn % 2 === 1) {
            line =
                ctx.tokenCount < 8
                    ? `You have ${ctx.tokenCount}/8 Dev Tokens and ${ctx.visitedCount}/11 landmarks so far. Try the Ferris wheel or Open University next.`
                    : 'You found all 8 Dev Tokens! Ride the Personal HQ elevator up to Floor 144 Skydeck for the best view.';
        }
        else {
            line = pickLine(DISTRICT_TIPS[ctx.district] ?? DISTRICT_TIPS.downtown, current.turn, rnd);
        }
    }
    else if (choice === 'curiosity') {
        line = `${curiosityPrompt} Always fun hearing what routes visitors take across town.`;
    }
    else if (choice === 'needs') {
        line = `I work as ${schedule.occupation}. Right now (${schedule.phase} block) I'm focused on: ${schedule.goalLabel.toLowerCase()} — appetite ${needs.hunger}%, energy ${needs.energy}%, social battery ${needs.social}%.`;
    }
    else {
        const wNote = current.turn % 3 === 1 ? weatherComment(ctx.weather, h) : null;
        line = wNote ?? pickLine(ROLE_SMALLTALK[current.role], current.turn, rnd);
    }
    return {
        ...current,
        text: applyMood(line, current.mood),
        turn: current.turn + 1,
        occupation: schedule.occupation,
        scheduleLabel: schedule.goalLabel,
        needSummary,
        curiosityPrompt,
    };
}
export function getNpcFarewell(npcIndex: number, random: () => number = Math.random): string {
    const persona = personaFor(npcIndex);
    const line = npcIndex === RESIDENT_INDEX
        ? 'Catch you later! Swing back by the plaza anytime.'
        : pickLine(FAREWELLS, npcIndex, random);
    return applyMood(line, persona.mood);
}
