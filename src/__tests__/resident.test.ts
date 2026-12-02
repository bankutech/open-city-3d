import { beforeEach, describe, expect, it } from 'vitest';
import { livePedestrians } from '../vehicles/liveMotion';
import { getConversationSnapshot, resetConversations, updateConversations } from '../social/conversationDirector';
import { greetingFor, resetResidentForTests, updateResident } from '../social/resident';
import { RESIDENT_INDEX, personaFor } from '../social/persona';
const first = () => 0;
describe('resident Maya', () => {
    beforeEach(() => {
        resetConversations();
        resetResidentForTests();
        livePedestrians.x[RESIDENT_INDEX] = 10;
        livePedestrians.z[RESIDENT_INDEX] = 10;
        livePedestrians.knockTimer[RESIDENT_INDEX] = 0;
    });
    it('has a fixed identity as the barista', () => {
        expect(personaFor(RESIDENT_INDEX).name).toBe('Maya');
        expect(personaFor(RESIDENT_INDEX).role).toBe('barista');
    });
    it('greets a nearby player once, then waits out the cooldown', () => {
        updateResident(0.1, 11, 10, 14, first);
        const snap = getConversationSnapshot();
        expect(snap.length).toBe(1);
        expect(snap[0].speaker).toBe(RESIDENT_INDEX);
        expect(snap[0].text).toContain('coffee');
        expect(livePedestrians.talking[RESIDENT_INDEX]).toBe(1);
        resetConversations();
        updateResident(0.1, 11, 10, 14, first);
        expect(getConversationSnapshot().length).toBe(0);
    });
    it('does not greet when the player is far away', () => {
        updateResident(0.1, 60, 10, 14, first);
        expect(getConversationSnapshot().length).toBe(0);
    });
    it('greets by time of day and familiarity', () => {
        expect(greetingFor({ meetings: 1, lastHour: -1 }, 8, 0)).toContain('Morning');
        expect(greetingFor({ meetings: 1, lastHour: -1 }, 19, 0)).toContain('Long day');
        expect(greetingFor({ meetings: 5, lastHour: -1 }, 14, 0)).toContain('regular');
    });
    it('frees her from the greeting after it expires and leaves the pair logic untouched', () => {
        updateResident(0.1, 11, 10, 14, first);
        for (let t = 0; t < 8; t += 0.1)
            updateConversations(0.1, 2, 0, 0, () => 0.99);
        expect(getConversationSnapshot().length).toBe(0);
        expect(livePedestrians.talking[RESIDENT_INDEX]).toBe(0);
    });
});
