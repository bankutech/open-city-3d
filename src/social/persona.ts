export type Role = 'student' | 'shopkeeper' | 'office' | 'retiree' | 'jogger' | 'barista';
export type Mood = 'cheerful' | 'calm' | 'tired';
export type Topic = 'study' | 'work' | 'food' | 'weather' | 'weekend' | 'traffic';
export type Relation = 'stranger' | 'acquaintance' | 'friend';
export interface Persona {
    index: number;
    name: string;
    role: Role;
    mood: Mood;
}
const NAMES = [
    'Maya', 'Leo', 'Priya', 'Sam', 'Ruth', 'Omar', 'Jun', 'Chloe', 'Dev', 'Elena',
    'Marcus', 'Aisha', 'Tom', 'Lina', 'Ravi', 'Hana', 'Felix', 'Nora', 'Eli', 'Sofia',
    'Kofi', 'Ines', 'Ben', 'Yara', 'Theo', 'Mei', 'Luca', 'Amara', 'Jonah', 'Zara',
    'Ivan', 'Hugo', 'Lola', 'Kai', 'Rosa', 'Dani', 'Noor', 'Pablo', 'Ada', 'Sami',
    'Iris', 'Caleb', 'Mira', 'Gus',
];
const ROLES: Role[] = ['student', 'shopkeeper', 'office', 'retiree', 'jogger', 'barista'];
const MOODS: Mood[] = ['cheerful', 'calm', 'tired'];
const ROLE_TOPICS: Record<Role, Topic[]> = {
    student: ['study', 'weekend'],
    shopkeeper: ['food', 'traffic'],
    office: ['work', 'food'],
    retiree: ['weather', 'traffic'],
    jogger: ['weekend', 'weather'],
    barista: ['food', 'weekend'],
};
const TOPIC_LABEL: Record<Topic, string> = {
    study: 'college',
    work: 'work',
    food: 'food',
    weather: 'the weather',
    weekend: 'weekend plans',
    traffic: 'the traffic',
};
const GREET: Record<Relation, string[]> = {
    stranger: ['Hi there, how is your day going?', 'Hey, busy morning?'],
    acquaintance: ['Hey {L}! Good to see you again.', 'Oh hi {L}, how have you been?'],
    friend: ['{L}! I was literally just thinking about you.', 'Hey you! Long time, how is life?'],
};
const GREET_REPLY = ['Pretty good, thanks. You?', 'Not bad, just tired today.', 'Oh hey! All good here.'];
const TOPICS: Record<Topic, {
    open: string[];
    reply: string[];
    follow: string[];
}> = {
    study: {
        open: ['Did you get through the reading for tomorrow?', 'How is college going? Exams are close, right?'],
        reply: ['It\'s going alright, lots of revision though.', 'Honestly I\'m stressed. Exams start next week.'],
        follow: ['Want to study together after? I\'ll bring snacks.', 'Oof, that\'s rough. Let\'s grab coffee after.'],
    },
    work: {
        open: ['How has the office been? Still swamped?', 'Did the client meeting go okay this morning?'],
        reply: ['Busy as always. Far too many meetings.', 'It went fine, they want changes by Friday.'],
        follow: ['We should take a proper lunch break this week.', 'I hope the rest of the week is calmer.'],
    },
    food: {
        open: ['Have you tried that new place down the street?', 'I\'m starving. Where should we eat?'],
        reply: ['Yeah, the noodles there are amazing.', 'Same, I could eat a whole pizza right now.'],
        follow: ['Let\'s go, my treat this time.', 'Okay, I\'m in. Let\'s go before the lunch crowd.'],
    },
    weather: {
        open: ['This weather is unreal today, huh?', 'Do you think it will rain later?'],
        reply: ['It\'s lovely, honestly. Perfect for a walk.', 'I hope not, I left my umbrella at home.'],
        follow: ['Good call, I\'ll keep an eye on the sky.', 'Let\'s hope it holds until the evening.'],
    },
    weekend: {
        open: ['Any plans for the weekend?', 'Did you catch that show everyone is talking about?'],
        reply: ['Maybe a hike if the weather holds.', 'Not yet, I\'m still catching up on it.'],
        follow: ['You should come along, it would be fun.', 'Okay, you have to tell me what happens next.'],
    },
    traffic: {
        open: ['That junction is a nightmare at this time.', 'Did you see the crowd near the square?'],
        reply: ['Tell me about it, I was stuck for ages.', 'Yeah, something happened over there earlier.'],
        follow: ['I\'ll take the back streets next time.', 'Let\'s walk, it\'s faster than the bus today.'],
    },
};
const CLOSE = ['Anyway, I should get going. Catch you later.', 'I\'m late for something, see you around.', 'Okay, I\'m heading off. Take care.'];
const CLOSE_REPLY = ['See you! Good talking to you.', 'Bye, take care.'];
const cache: Persona[] = [];
function seeded(seed: number) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}
export const RESIDENT_INDEX = 0;
export function personaFor(index: number): Persona {
    const cached = cache[index];
    if (cached)
        return cached;
    const rnd = seeded(7000 + index * 131);
    const resident = index === RESIDENT_INDEX;
    const persona: Persona = {
        index,
        name: resident ? 'Maya' : NAMES[index % NAMES.length],
        role: resident ? 'barista' : ROLES[Math.floor(rnd() * ROLES.length)],
        mood: MOODS[Math.floor(rnd() * MOODS.length)],
    };
    cache[index] = persona;
    return persona;
}
export function pairKey(a: number, b: number): string {
    return a < b ? `${a}:${b}` : `${b}:${a}`;
}
export function topicFor(a: Persona, b: Persona, random: () => number): Topic {
    const pool = [...ROLE_TOPICS[a.role], ...ROLE_TOPICS[b.role]];
    return pool[Math.floor(random() * pool.length) % pool.length];
}
export interface TurnContext {
    speaker: Persona;
    listener: Persona;
    stage: number;
    turn: number;
    topic: Topic;
    priorTopic: Topic | null;
    relation: Relation;
    random: () => number;
}
const pick = (list: string[], r: number) => list[Math.floor(r * list.length) % list.length];
export function composeTurn(ctx: TurnContext): string {
    const r = ctx.random();
    let text: string;
    if (ctx.stage === 0) {
        text = ctx.turn === 0 ? pick(GREET[ctx.relation], r) : pick(GREET_REPLY, r);
    }
    else if (ctx.stage === 1) {
        const lines = TOPICS[ctx.topic];
        if (ctx.turn === 0) {
            text =
                ctx.priorTopic && ctx.relation !== 'stranger' && r < 0.5
                    ? `Hey, last time we talked about ${TOPIC_LABEL[ctx.priorTopic]}. Any news?`
                    : pick(lines.open, r);
        }
        else {
            text = ctx.turn === 1 ? pick(lines.reply, r) : pick(lines.follow, r);
        }
    }
    else {
        text = ctx.turn === 0 ? pick(CLOSE, r) : pick(CLOSE_REPLY, r);
    }
    text = text.replace(/\{L\}/g, ctx.listener.name);
    if (ctx.speaker.mood === 'cheerful' && text.endsWith('.'))
        text = `${text.slice(0, -1)}!`;
    if (ctx.speaker.mood === 'tired' && !/[?!]$/.test(text))
        text = `${text}...`;
    return text;
}
