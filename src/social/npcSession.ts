import { audioEngine } from '../audio/AudioEngine';
import { useGameStore } from '../store/useGameStore';
import { setPinnedDialogueSpeaker, speakToPlayer } from './conversationDirector';
import { advanceNpcDialogue, createNpcDialogue, getNpcFarewell, type NpcDialogueChoice, type NpcDialogueContext, } from './npcDialogue';
import { recordNpcMemory } from './npcState';
function readContext(): NpcDialogueContext {
    const s = useGameStore.getState();
    return {
        district: s.currentDistrict,
        timeOfDay: s.timeOfDay,
        weather: s.weather,
        visitedCount: s.visitedLandmarks.length,
        tokenCount: s.collectedTokens.length,
    };
}
export function startNpcInteraction(npcIndex: number): void {
    const ctx = readContext();
    const dialogue = createNpcDialogue(npcIndex, ctx);
    const mem = recordNpcMemory(npcIndex, {
        hour: ctx.timeOfDay,
        incrementMeeting: true,
        note: `Met around ${ctx.district} (${ctx.weather})`,
    });
    setPinnedDialogueSpeaker(npcIndex);
    speakToPlayer(npcIndex, dialogue.text, 14);
    useGameStore.getState().setActiveNpcDialogue({
        ...dialogue,
        meetings: mem.meetings,
        rememberedNote: mem.notes[mem.notes.length - 1],
    });
    audioEngine.playUiConfirm();
}
export function replyToNpcInteraction(choice: NpcDialogueChoice): void {
    const store = useGameStore.getState();
    const curr = store.activeNpcDialogue;
    if (!curr)
        return;
    if (choice === 'bye') {
        closeNpcInteraction(true);
        audioEngine.playUiConfirm();
        return;
    }
    const ctx = readContext();
    const next = advanceNpcDialogue(curr, choice, ctx);
    const topicLabel = choice === 'curiosity'
        ? `city curiosity in ${ctx.district}`
        : choice === 'needs'
            ? 'daily routine'
            : choice === 'area'
                ? `${ctx.district} spots`
                : 'street life';
    const mem = recordNpcMemory(curr.npcIndex, {
        hour: ctx.timeOfDay,
        topic: topicLabel,
        answeredCuriosity: choice === 'curiosity',
        note: choice === 'curiosity'
            ? `Discussed ${ctx.district} highlight`
            : `Talked about ${topicLabel}`,
    });
    setPinnedDialogueSpeaker(curr.npcIndex);
    speakToPlayer(curr.npcIndex, next.text, 14);
    store.setActiveNpcDialogue({
        ...next,
        meetings: mem.meetings,
        rememberedNote: mem.notes[mem.notes.length - 1],
    });
    audioEngine.playUiConfirm();
}
export function closeNpcInteraction(showFarewell = false): void {
    const store = useGameStore.getState();
    const curr = store.activeNpcDialogue;
    setPinnedDialogueSpeaker(null);
    if (curr && showFarewell) {
        speakToPlayer(curr.npcIndex, getNpcFarewell(curr.npcIndex), 2.6);
    }
    store.setActiveNpcDialogue(null);
}
