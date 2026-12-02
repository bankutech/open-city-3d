import { beforeEach, describe, expect, it } from 'vitest';
import { livePedestrians } from '../vehicles/liveMotion';
import { activeConversationCount, getConversationSnapshot, resetConversations, updateConversations, } from '../social/conversationDirector';
const fixed = () => 0.1;
const near = (dt: number, count: number) => updateConversations(dt, count, 0, 0, fixed);
function place(a: [
    number,
    number
], b: [
    number,
    number
]) {
    livePedestrians.x[0] = a[0];
    livePedestrians.z[0] = a[1];
    livePedestrians.x[1] = b[0];
    livePedestrians.z[1] = b[1];
    livePedestrians.knockTimer[0] = 0;
    livePedestrians.knockTimer[1] = 0;
}
describe('conversation director', () => {
    beforeEach(() => {
        resetConversations();
        place([0, 0], [2, 0]);
    });
    it('pairs two nearby pedestrians and faces them toward each other', () => {
        near(1.3, 2);
        expect(activeConversationCount()).toBe(1);
        expect(livePedestrians.talking[0]).toBe(1);
        expect(livePedestrians.talking[1]).toBe(1);
        expect(livePedestrians.faceYaw[0]).toBeCloseTo(Math.PI / 2, 5);
        expect(livePedestrians.faceYaw[1]).toBeCloseTo(-Math.PI / 2, 5);
    });
    it('does not pair pedestrians that are far apart', () => {
        place([0, 0], [40, 0]);
        near(1.3, 2);
        expect(activeConversationCount()).toBe(0);
    });
    it('speaks a turn, then ends after its stages and frees both pedestrians', () => {
        near(1.3, 2);
        const seen = new Set<string>();
        for (let t = 0; t < 120 && activeConversationCount() > 0; t += 0.1) {
            near(0.1, 2);
            for (const v of getConversationSnapshot())
                seen.add(v.text);
        }
        expect(activeConversationCount()).toBe(0);
        expect(seen.size).toBeGreaterThanOrEqual(3);
        expect(livePedestrians.talking[0]).toBe(0);
        expect(livePedestrians.talking[1]).toBe(0);
    });
    it('remembers the encounter and greets the same person as familiar next time', () => {
        near(1.3, 2);
        for (let t = 0; t < 120 && activeConversationCount() > 0; t += 0.1)
            near(0.1, 2);
        for (let t = 0; t < 24; t += 0.1)
            near(0.1, 2);
        near(1.3, 2);
        const opening = getConversationSnapshot()[0];
        expect(opening).toBeDefined();
        expect(opening.text.toLowerCase()).toContain('again');
    });
    it('ends a conversation immediately when one participant is knocked down', () => {
        near(1.3, 2);
        expect(activeConversationCount()).toBe(1);
        livePedestrians.knockTimer[0] = 0.5;
        near(0.05, 2);
        expect(activeConversationCount()).toBe(0);
        livePedestrians.knockTimer[0] = 0;
    });
    it('ends a conversation when a participant leaves the active population', () => {
        updateConversations(1.3, 2, 0, 0, fixed);
        expect(activeConversationCount()).toBe(1);
        updateConversations(0.05, 1, 0, 0, fixed);
        expect(activeConversationCount()).toBe(0);
    });
    it('pairs multiple nearby NPC duos simultaneously and tags bubbles with the partner name', () => {
        livePedestrians.x[2] = 10;
        livePedestrians.z[2] = 0;
        livePedestrians.x[3] = 13.5;
        livePedestrians.z[3] = 0;
        livePedestrians.knockTimer[2] = 0;
        livePedestrians.knockTimer[3] = 0;
        updateConversations(0.8, 4, 0, 0, fixed);
        expect(activeConversationCount()).toBe(2);
        const bubbles = getConversationSnapshot();
        expect(bubbles.length).toBe(2);
        expect(bubbles.every((b) => typeof b.partnerName === 'string' && b.partnerName.length > 0)).toBe(true);
    });
});
