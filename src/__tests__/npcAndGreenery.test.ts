import { beforeEach, describe, expect, it } from 'vitest';
import { BUILDING_DESTINATIONS, type DistrictId } from '../config/destinations';
import { getDistrictAt } from '../config/cityLayout';
import { ensureCollisionGrid, queryNearbyColliders } from '../physics/cityCollision';
import { activeConversationCount, getConversationHistory, getConversationSnapshot, resetConversations, setPinnedDialogueSpeaker, speakToPlayer, updateConversations, } from '../social/conversationDirector';
import { advanceNpcDialogue, createNpcDialogue, getNpcFarewell } from '../social/npcDialogue';
import { closeNpcInteraction, replyToNpcInteraction, startNpcInteraction } from '../social/npcSession';
import { RESIDENT_INDEX } from '../social/persona';
import { useGameStore } from '../store/useGameStore';
import { livePedestrians } from '../vehicles/liveMotion';
import { CITY_TOKENS } from '../world/CityCollectibles';
import { getCityBlueprint } from '../world/cityData';
describe('interactive NPC dialogue', () => {
    beforeEach(() => {
        resetConversations();
        useGameStore.setState({
            activeNpcDialogue: null,
            currentDistrict: 'downtown',
            timeOfDay: 14,
            weather: 'clear',
            visitedLandmarks: [],
            collectedTokens: [],
        });
        livePedestrians.count = 3;
        livePedestrians.x[0] = 2;
        livePedestrians.z[0] = 0;
        livePedestrians.x[1] = 4;
        livePedestrians.z[1] = 0;
        livePedestrians.x[2] = 6;
        livePedestrians.z[2] = 0;
        livePedestrians.knockTimer.fill(0);
    });
    it('builds district-aware and role-aware dialogue for Maya and other NPCs', () => {
        const districts: DistrictId[] = [
            'downtown',
            'technology',
            'entertainment',
            'university',
            'waterfront',
            'residential',
            'suburbs',
            'industrial',
        ];
        const maya = createNpcDialogue(RESIDENT_INDEX, {
            district: 'downtown',
            timeOfDay: 8.5,
            weather: 'clear',
            visitedCount: 1,
            tokenCount: 2,
            random: () => 0.1,
        });
        expect(maya.isResident).toBe(true);
        expect(maya.name).toBe('Maya');
        expect(maya.text.toLowerCase()).toContain('coffee');
        for (const district of districts) {
            const npc = createNpcDialogue(2, {
                district,
                timeOfDay: 18.2,
                weather: 'clear',
                visitedCount: 2,
                tokenCount: 3,
                random: () => 0.5,
            });
            const tip = advanceNpcDialogue(npc, 'area', {
                district,
                timeOfDay: 18.2,
                weather: 'clear',
                visitedCount: 2,
                tokenCount: 3,
                random: () => 0,
            });
            expect(tip.text.length).toBeGreaterThan(20);
            expect(tip.turn).toBe(1);
            const chat = advanceNpcDialogue(tip, 'smalltalk', {
                district,
                timeOfDay: 18.2,
                weather: 'rain',
                visitedCount: 2,
                tokenCount: 3,
                random: () => 0.2,
            });
            expect(chat.text.length).toBeGreaterThan(15);
            expect(chat.turn).toBe(2);
        }
        expect(getNpcFarewell(RESIDENT_INDEX).length).toBeGreaterThan(10);
    });
    it('interrupts pair chatter, pins the NPC facing the player, and updates bubbles & store state', () => {
        updateConversations(1.3, 3, 0, 0, () => 0.1);
        expect(activeConversationCount()).toBe(1);
        startNpcInteraction(1);
        const active = useGameStore.getState().activeNpcDialogue;
        expect(active).not.toBeNull();
        expect(active?.npcIndex).toBe(1);
        expect(activeConversationCount()).toBe(0);
        expect(livePedestrians.talking[1]).toBe(1);
        updateConversations(0.5, 3, 0, 0, () => 0.9);
        expect(livePedestrians.talking[1]).toBe(1);
        expect(livePedestrians.faceYaw[1]).toBeCloseTo(-Math.PI / 2, 5);
        const firstLine = active!.text;
        replyToNpcInteraction('area');
        const afterArea = useGameStore.getState().activeNpcDialogue;
        expect(afterArea?.turn).toBe(1);
        expect(afterArea?.text).not.toBe(firstLine);
        expect(getConversationSnapshot().some((b) => b.speaker === 1 && b.text === afterArea!.text)).toBe(true);
        expect(getConversationHistory()[0]?.text).toBe(afterArea!.text);
        replyToNpcInteraction('bye');
        expect(useGameStore.getState().activeNpcDialogue).toBeNull();
        setPinnedDialogueSpeaker(null);
        speakToPlayer(2, 'Quick test', 0.2);
        updateConversations(0.3, 3, 0, 0, () => 0.9);
        expect(livePedestrians.talking[2]).toBe(0);
    });
    it('closes NPC dialogue cleanly on dismiss', () => {
        startNpcInteraction(0);
        expect(useGameStore.getState().activeNpcDialogue?.npcIndex).toBe(0);
        closeNpcInteraction(false);
        expect(useGameStore.getState().activeNpcDialogue).toBeNull();
    });
});
describe('city greenery and tree placement safety', () => {
    const blueprint = getCityBlueprint();
    const trees = blueprint.props.filter((p) => p.kind === 'oak' || p.kind === 'palm');
    it('populates trees across residential, downtown, tech, campus, park, and coastal districts', () => {
        expect(trees.length).toBeGreaterThan(350);
        const coveredDistricts = new Set(trees.map((t) => getDistrictAt(t.x, t.z)));
        expect(coveredDistricts.has('downtown')).toBe(true);
        expect(coveredDistricts.has('technology')).toBe(true);
        expect(coveredDistricts.has('residential')).toBe(true);
        expect(coveredDistricts.has('university')).toBe(true);
        expect(coveredDistricts.has('waterfront')).toBe(true);
        expect(coveredDistricts.has('suburbs')).toBe(true);
    });
    it('keeps newly added avenue & plaza trees clear of buildings, entrances, patios, and tokens', () => {
        const addedTrees = trees.filter((t) => t.id.startsWith('blvd-') ||
            t.id.startsWith('res-courtyard-') ||
            t.id.startsWith('sub-corner-') ||
            t.id.startsWith('prom-palm-') ||
            t.id.startsWith('bayview-palm-'));
        expect(addedTrees.length).toBeGreaterThan(150);
        const patios = blueprint.props.filter((p) => p.kind === 'cafe-patio');
        const shelters = blueprint.props.filter((p) => p.kind === 'bus-shelter');
        const violations: string[] = [];
        for (const tree of addedTrees) {
            for (const b of blueprint.buildings) {
                if (Math.abs(tree.x - b.x) < b.w * 0.5 + 1.5 && Math.abs(tree.z - b.z) < b.d * 0.5 + 1.5) {
                    violations.push(`${tree.id} inside ${b.id}`);
                }
            }
            for (const d of BUILDING_DESTINATIONS) {
                if (Math.abs(tree.x - d.position[0]) < d.size[0] * 0.5 + 1.5 &&
                    Math.abs(tree.z - d.position[2]) < d.size[2] * 0.5 + 1.5) {
                    violations.push(`${tree.id} inside landmark ${d.id}`);
                }
                const ex = d.position[0] + d.entranceOffset[0];
                const ez = d.position[2] + d.entranceOffset[1];
                if (Math.hypot(tree.x - ex, tree.z - ez) < 10) {
                    violations.push(`${tree.id} near entrance ${d.id}`);
                }
            }
            for (const patio of patios) {
                if (Math.hypot(tree.x - patio.x, tree.z - patio.z) < 7) {
                    violations.push(`${tree.id} near patio ${patio.id}`);
                }
            }
            for (const shelter of shelters) {
                if (Math.hypot(tree.x - shelter.x, tree.z - shelter.z) < 5) {
                    violations.push(`${tree.id} near shelter ${shelter.id}`);
                }
            }
            for (const tok of CITY_TOKENS) {
                if (Math.hypot(tree.x - tok.position[0], tree.z - tok.position[2]) < 4) {
                    violations.push(`${tree.id} near token ${tok.id}`);
                }
            }
        }
        expect(violations).toEqual([]);
        ensureCollisionGrid();
        const nearbyIds = queryNearbyColliders(0, 0, 200).map((c) => c.id);
        expect(new Set(nearbyIds).size).toBe(nearbyIds.length);
    });
});
