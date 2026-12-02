import { beforeEach, describe, expect, it } from 'vitest';
import { livePedestrians } from '../vehicles/liveMotion';
import { activeConversationCount, getActiveConversationGroupSizes, getConversationSnapshot, resetConversations, updateConversations, } from '../social/conversationDirector';
import { advanceNpcDialogue, createNpcDialogue, } from '../social/npcDialogue';
import { computeNpcApproachPlayer, getCuriosityQuestion, getNpcMemory, getNpcNeeds, getSchedulePhase, markNpcApproached, resetNpcMemoryForTests, updateNpcNeedsAndSchedules, } from '../social/npcState';
import { replyToNpcInteraction, startNpcInteraction } from '../social/npcSession';
import { useGameStore } from '../store/useGameStore';
describe('free NPC group chats, needs, schedules, curiosity & memory', () => {
    beforeEach(() => {
        resetConversations();
        resetNpcMemoryForTests();
        useGameStore.setState({
            activeNpcDialogue: null,
            currentDistrict: 'downtown',
            timeOfDay: 13.0,
            weather: 'clear',
        });
        for (let i = 0; i < 6; i++) {
            livePedestrians.x[i] = 0;
            livePedestrians.z[i] = 0;
            livePedestrians.knockTimer[i] = 0;
        }
    });
    it('forms 3+ NPC group conversations when additional idle NPCs stand nearby', () => {
        livePedestrians.x[0] = 0;
        livePedestrians.z[0] = 0;
        livePedestrians.x[1] = 2.0;
        livePedestrians.z[1] = 0;
        livePedestrians.x[2] = 1.0;
        livePedestrians.z[2] = 2.2;
        livePedestrians.x[3] = -1.2;
        livePedestrians.z[3] = 2.0;
        updateConversations(1.0, 4, 0, 0, () => 0.1);
        expect(activeConversationCount()).toBe(1);
        expect(getActiveConversationGroupSizes()[0]).toBeGreaterThanOrEqual(3);
        expect(livePedestrians.talking[0]).toBe(1);
        expect(livePedestrians.talking[1]).toBe(1);
        expect(livePedestrians.talking[2]).toBe(1);
        const snaps = getConversationSnapshot();
        expect(snaps[0].partnerName).toContain('+');
    });
    it('tracks per-NPC occupation, hourly schedules, needs drift, and social approach-to-player steering', () => {
        const lunchSched = getSchedulePhase(0, 12.25);
        expect(lunchSched.phase).toBe('lunch');
        const restSched = getSchedulePhase(1, 2.0);
        expect(restSched.phase).toBe('rest');
        const before = getNpcNeeds(0);
        updateNpcNeedsAndSchedules(4, 15.0, 20, (idx) => idx === 0);
        const after = getNpcNeeds(0);
        expect(after.social).toBeGreaterThanOrEqual(before.social);
        const steer = computeNpcApproachPlayer(0, 2.5, 0, 0, 0, 0.2, false, 'downtown', 14.0, 'clear');
        expect(steer.shouldApproach).toBe(true);
        expect(steer.vx).toBeLessThan(0);
        expect(steer.curiosityQuestion).toBeTruthy();
        markNpcApproached(0, 30);
        const cooling = computeNpcApproachPlayer(0, 2.5, 0, 0, 0, 0.2, false, 'downtown', 14.0, 'clear');
        expect(cooling.shouldApproach).toBe(false);
    });
    it('persists NPC conversation memory across restarts and supports curiosity & routine replies', () => {
        startNpcInteraction(4);
        replyToNpcInteraction('curiosity');
        replyToNpcInteraction('needs');
        const stateAfter = useGameStore.getState().activeNpcDialogue!;
        expect(stateAfter.text).toContain('appetite');
        expect(stateAfter.meetings).toBe(1);
        const mem = getNpcMemory(4);
        expect(mem.meetings).toBe(1);
        expect(mem.answeredCuriosity).toBe(true);
        expect(mem.notes.length).toBeGreaterThanOrEqual(1);
        const nextMeeting = createNpcDialogue(4, {
            district: 'waterfront',
            timeOfDay: 18.0,
            weather: 'clear',
            visitedCount: 2,
            tokenCount: 1,
            random: () => 0.5,
        });
        expect(nextMeeting.text.toLowerCase()).toContain('again');
        expect(nextMeeting.curiosityPrompt).toBe(getCuriosityQuestion(4, 'waterfront', 18.0, 'clear'));
        const cur = advanceNpcDialogue(nextMeeting, 'curiosity', {
            district: 'waterfront',
            timeOfDay: 18.0,
            weather: 'rain',
            visitedCount: 2,
            tokenCount: 1,
        });
        expect(cur.text.toLowerCase()).toContain('rain');
    });
});
