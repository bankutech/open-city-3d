import { describe, expect, it } from 'vitest';
import {
    DynamicQueueManager,
    buildInteriorLivingRoster,
    createCarWashBayState,
    createGrocerySimulation,
    createMuseumSimulation,
    getMuseumExhibits,
    resolveMuseumTheme,
    spawnGroceryCustomer,
    startCarWashCycle,
    stepCarWashBay,
    stepGrocerySimulation,
    stepMuseumSimulation,
    type GroceryNpcStage,
} from '../cityLife/worldSimulation';
import { ALL_CITY_PLACES, getCityPlaceById } from '../config/cityPlaces';
import { evaluateAllCityBuildings, summarizeCityAudit } from '../config/buildingQualityAudit';
import { carWashBoxes } from '../world/fuelForecourt';
import { useGroceryStore } from '../store/useGroceryStore';
import { useServicesStore } from '../store/useServicesStore';
import { useGameStore } from '../store/useGameStore';
import { clearIndoorSpeech, getIndoorSpeechSnapshot, setIndoorSpeechEntries } from '../social/indoorSpeech';

describe('DynamicQueueManager & Multi-Lane Balancing', () => {
    it('keeps queued actors strictly separated without overlapping and rebalances shorter lanes', () => {
        const q = new DynamicQueueManager([[-4.2, -8.5], [4.2, -8.5]], 1.42, 6, 1);
        const s0 = q.joinShortestLane('npc-1', 0);
        const s1 = q.joinShortestLane('npc-2', 0);
        const s2 = q.joinShortestLane('npc-3', 0);
        const s3 = q.joinShortestLane('npc-4', 0);
        expect(s0?.laneIndex).toBe(0);
        expect(s1?.laneIndex).toBe(1);
        expect(s2?.laneIndex).toBe(0);
        expect(s3?.laneIndex).toBe(1);

        const coords = [s0!, s1!, s2!, s3!];
        for (let i = 0; i < coords.length; i++) {
            for (let j = i + 1; j < coords.length; j++) {
                const dist = Math.hypot(coords[i].x - coords[j].x, coords[i].z - coords[j].z);
                expect(dist).toBeGreaterThanOrEqual(1.4);
            }
        }

        const q2 = new DynamicQueueManager([[-4.2, -8.5], [4.2, -8.5]], 1.42, 6, 1);
        q2.lanes[0].push('a', 'b', 'c', 'd');
        const moved = q2.rebalanceMember('d');
        expect(moved?.laneIndex).toBe(1);
        expect(q2.lanes[1]).toContain('d');
    });
});

describe('Grocery Store Full Customer Lifecycle & Carry Props', () => {
    it('drives NPC shoppers through aisles, basket pickup, queuing, scanning, payment, bags, and vehicle loading', () => {
        const sim = createGrocerySimulation(() => 0.25);
        sim.customers = [];
        const npc = spawnGroceryCustomer(sim, () => 0.15, 0);
        const observedStages = new Set<GroceryNpcStage>([npc.stage]);

        let completedCount = 0;
        for (let step = 0; step < 520; step++) {
            stepGrocerySimulation(
                sim,
                0.15,
                (_shopper, basket) => {
                    const count = Object.values(basket).reduce((a, b) => a + b, 0);
                    return { ok: true, totalCents: count * 250 };
                },
            );
            for (const c of sim.customers) {
                observedStages.add(c.stage);
            }
            if (sim.completedCheckouts > 0) {
                completedCount = sim.completedCheckouts;
                break;
            }
        }

        expect(completedCount).toBeGreaterThanOrEqual(1);
        expect(observedStages.has('taking-carrier')).toBe(true);
        expect(observedStages.has('picking-item')).toBe(true);
        expect(observedStages.has('moving-to-queue')).toBe(true);
        expect(observedStages.has('waiting-in-queue')).toBe(true);
        expect(observedStages.has('placing-items')).toBe(true);
        expect(observedStages.has('cashier-scanning')).toBe(true);
        expect(observedStages.has('picking-bags')).toBe(true);
        expect(observedStages.has('walking-to-car') || observedStages.has('exiting')).toBe(true);
    });

    it('lets player auto-carry basket on addItem, receive bags on checkout, and stash them in vehicle trunk', () => {
        useGameStore.setState({ timeOfDay: 13 });
        useGroceryStore.setState({
            activeShop: 'grocery',
            activeShopName: 'City Grocery',
            basket: {},
            playerCarrier: 'none',
            playerCarryBags: 0,
            trunkStoredBags: 0,
        });

        useGroceryStore.getState().addItem('milk-1l');
        expect(useGroceryStore.getState().playerCarrier).toBe('basket');
        expect(useGroceryStore.getState().basket['milk-1l']).toBe(1);

        const receipt = useGroceryStore.getState().checkoutBasket();
        expect(receipt).not.toBeNull();
        expect(useGroceryStore.getState().playerCarryBags).toBeGreaterThanOrEqual(1);
        expect(useGroceryStore.getState().playerCarrier).toBe('none');

        const stashed = useGroceryStore.getState().stashBagsInVehicle();
        expect(stashed).toBeGreaterThanOrEqual(1);
        expect(useGroceryStore.getState().playerCarryBags).toBe(0);
        expect(useGroceryStore.getState().trunkStoredBags).toBeGreaterThanOrEqual(1);
    });
});

describe('Interactive Museum System & Guided Tour AI', () => {
    it('supports themed museum collections, admission pass gating, exhibit inspection, and touring curator NPC', () => {
        const seaMuseum = { id: 'fac-maritime-museum', name: 'Bayview Maritime Museum', subType: 'museum' as const };
        const theme = resolveMuseumTheme(seaMuseum);
        expect(theme).toBe('maritime');
        const exhibits = getMuseumExhibits(theme);
        expect(exhibits.length).toBe(4);

        useServicesStore.setState({ museumPasses: [], inspectedExhibits: [], activeTourPlaceId: null });
        expect(useServicesStore.getState().inspectMuseumExhibit(seaMuseum.id, exhibits[0].id, exhibits[0].title)).toBe(false);
        expect(useServicesStore.getState().purchaseMuseumTicket(seaMuseum.id, seaMuseum.name, 15)).toBe(true);
        expect(useServicesStore.getState().inspectMuseumExhibit(seaMuseum.id, exhibits[0].id, exhibits[0].title)).toBe(true);
        expect(useServicesStore.getState().startGuidedMuseumTour(seaMuseum.id, seaMuseum.name, 25)).toBe(true);

        const sim = createMuseumSimulation(seaMuseum);
        const startStop = sim.tourStopIndex;
        for (let i = 0; i < 120; i++) {
            stepMuseumSimulation(sim, 0.2);
        }
        expect(sim.actors.some((a) => a.role === 'curator')).toBe(true);
        expect(sim.actors.some((a) => a.role === 'receptionist')).toBe(true);
        expect(sim.actors.filter((a) => a.role === 'visitor').length).toBeGreaterThanOrEqual(3);
        expect(sim.tourStopIndex).not.toBe(startStop);
    });
});

describe('Drive-Through Car Wash Bay & Live Transformation', () => {
    it('keeps a clear central drive-through vehicle corridor and completes multi-stage cleaning to 0% dirt', () => {
        const carWash = getCityPlaceById('fac-hwy1-car-wash');
        expect(carWash).toBeDefined();
        const boxes = carWashBoxes({
            id: carWash!.id,
            x: carWash!.position[0],
            z: carWash!.position[2],
            w: carWash!.size[0],
            d: carWash!.size[2],
            h: carWash!.size[1],
            facing: 'south',
            subType: 'car-wash',
        });
        expect(boxes).toHaveLength(2);
        const centerX = carWash!.position[0];
        for (const box of boxes) {
            const overlapsLaneCenter = centerX >= box.minX && centerX <= box.maxX;
            expect(overlapsLaneCenter).toBe(false);
        }

        const bay = createCarWashBayState(carWash!.id);
        expect(startCarWashCycle(bay, 'player-sedan', 85, false)).toBe(true);
        let completed = false;
        const stagesSeen = new Set<string>();
        for (let i = 0; i < 160; i++) {
            const res = stepCarWashBay(bay, 0.12);
            stagesSeen.add(bay.stage);
            if (res.finished) {
                completed = true;
                break;
            }
        }
        expect(completed).toBe(true);
        expect(bay.currentDirt).toBe(0);
        expect(stagesSeen.has('foam')).toBe(true);
        expect(stagesSeen.has('brushes')).toBe(true);
        expect(stagesSeen.has('rinse')).toBe(true);
        expect(stagesSeen.has('dry')).toBe(true);
    });
});

describe('Schedule-Driven Indoor NPCs & 300-Building Studio Audit', () => {
    it('shifts indoor NPC populations by daytime vs nighttime operating rules', () => {
        const grocery = getCityPlaceById('city-grocery')!;
        const club = getCityPlaceById('nightclub-240--240')!;
        const hospital = getCityPlaceById('hospital--480--480')!;

        expect(buildInteriorLivingRoster(grocery, 1, 13.0).length).toBeGreaterThan(0);
        expect(buildInteriorLivingRoster(club, 1, 23.0).length).toBeGreaterThan(buildInteriorLivingRoster(club, 1, 13.0).length);
        expect(buildInteriorLivingRoster(hospital, 1, 3.0).length).toBeGreaterThanOrEqual(3);
    });

    it('audits all 300 FreeCity buildings with strict 1-100 scoring and positive uplift over baseline', () => {
        expect(ALL_CITY_PLACES.length).toBe(300);
        const records = evaluateAllCityBuildings();
        expect(records).toHaveLength(300);
        for (const rec of records) {
            expect(rec.score).toBeGreaterThanOrEqual(1);
            expect(rec.score).toBeLessThanOrEqual(100);
            expect(rec.score).toBeGreaterThan(rec.baselineScore);
        }
        const summary = summarizeCityAudit(records);
        expect(summary.totalBuildings).toBe(300);
        expect(summary.averageScore).toBeGreaterThan(summary.averageBaselineScore);
    });

    it('publishes and clears indoor NPC speech bubbles for interior venues', () => {
        clearIndoorSpeech();
        expect(getIndoorSpeechSnapshot()).toHaveLength(0);
        setIndoorSpeechEntries('city-grocery', [
            { key: 'city-grocery-cashier-0', speakerName: 'Cashier Elena', role: 'Lane 1', text: 'Step up to check out!', x: -4.2, y: 0, z: -9.85 },
        ]);
        expect(getIndoorSpeechSnapshot()).toHaveLength(1);
        expect(getIndoorSpeechSnapshot()[0].text).toContain('check out');
        clearIndoorSpeech('city-grocery');
        expect(getIndoorSpeechSnapshot()).toHaveLength(0);
    });
});
