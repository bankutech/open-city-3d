import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { computeCityRoute } from '../navigation/pathfinder';
import { addStandaloneLine, getConversationHistory, resetConversations, setSpeakCueListener, updateConversations, } from '../social/conversationDirector';
import { RESIDENT_INDEX } from '../social/persona';
import { livePedestrians } from '../vehicles/liveMotion';
describe('navigation pathfinder & conversation comms log', () => {
    beforeEach(() => {
        resetConversations();
        setSpeakCueListener(null);
    });
    it('computes finite routes across districts and across Bayview causeway bridge', () => {
        const hq = BUILDING_DESTINATIONS.find((d) => d.id === 'personal-hq') ?? BUILDING_DESTINATIONS[0];
        const farDest = BUILDING_DESTINATIONS.find((d) => d.district !== hq.district) ?? BUILDING_DESTINATIONS[1];
        const ride = computeCityRoute(240, 240, farDest, true);
        expect(ride.points.length).toBeGreaterThanOrEqual(2);
        expect(ride.distanceMeters).toBeGreaterThan(20);
        expect(ride.points[0]).toEqual([240, 240]);
        for (const [x, z] of ride.points) {
            expect(Number.isFinite(x)).toBe(true);
            expect(Number.isFinite(z)).toBe(true);
        }
        const islandDest = {
            ...hq,
            id: 'island-probe',
            position: [-300, 1.5, 810] as [
                number,
                number,
                number
            ],
            entranceOffset: [0, -10] as [
                number,
                number
            ],
        };
        const toIsland = computeCityRoute(0, 60, islandDest, true);
        expect(toIsland.points.length).toBeGreaterThanOrEqual(3);
        expect(toIsland.distanceMeters).toBeGreaterThan(700);
        const hasBridgeApproach = toIsland.points.some(([x, z]) => Math.abs(x - -300) < 1 && z >= 400);
        expect(hasBridgeApproach).toBe(true);
    });
    it('records nearby NPC & Maya dialogue in bounded history and fires speak cue within earshot', () => {
        const cueSpy = vi.fn();
        setSpeakCueListener(cueSpy);
        livePedestrians.x[RESIDENT_INDEX] = 5;
        livePedestrians.z[RESIDENT_INDEX] = 5;
        livePedestrians.x[1] = 7;
        livePedestrians.z[1] = 5;
        livePedestrians.x[2] = 9.5;
        livePedestrians.z[2] = 5;
        livePedestrians.x[3] = 200;
        livePedestrians.z[3] = 200;
        updateConversations(0.1, 4, 6, 5, () => 0.1);
        addStandaloneLine(RESIDENT_INDEX, 'Espresso bar is open.', 4);
        addStandaloneLine(3, 'Too far away to hear', 4);
        const history = getConversationHistory();
        expect(history.some((h) => h.isResident && h.text === 'Espresso bar is open.')).toBe(true);
        expect(history.some((h) => h.speaker === 3)).toBe(false);
        expect(cueSpy).toHaveBeenCalled();
        for (let i = 0; i < 30; i++) {
            resetConversations();
            addStandaloneLine(RESIDENT_INDEX, `Turn ${i}`, 4);
        }
        expect(getConversationHistory().length).toBeLessThanOrEqual(24);
    });
});
