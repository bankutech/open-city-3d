import { useGameStore } from '../store/useGameStore';
import { beforeEach, describe, expect, it } from 'vitest';
import { GROCERY_START_CASH_CENTS } from '../economy/groceryCatalog';
import { checkout, DEFAULT_PRODUCT_STOCK } from '../economy/groceryCart';
import { useGroceryStore } from '../store/useGroceryStore';
import { computeCrowdWeatherFactor } from '../config/citySchedule';
import { ARCHITECTURAL_STANDARDS } from '../interiors/realWorldDimensions';
import { getBuildingGuideProfile } from '../config/buildingGuide2060';
describe('City Realism: weather crowds, acoustics, parking bays & shelf sell-out/restock', () => {
    beforeEach(() => {
        useGameStore.setState({ playerCash: (GROCERY_START_CASH_CENTS) / 100 });
        useGroceryStore.setState({ activeShop: 'grocery',
            basket: {},
            inventory: {},
            shopStock: {},
            lastRestockAt: Date.now(),
            receipts: [],
            panelOpen: false,
            lastError: null,
        });
    });
    it('tracks shelf stock, blocks over-ordering and sell-outs, and never restocks for free', () => {
        const store = useGroceryStore.getState();
        expect(store.getStockForProduct('milk-1l')).toBe(DEFAULT_PRODUCT_STOCK);
        const depleted = checkout({ 'milk-1l': DEFAULT_PRODUCT_STOCK }, 50000, {}, 100, 'R-DEP', { 'milk-1l': DEFAULT_PRODUCT_STOCK });
        expect(depleted.ok).toBe(true);
        if (depleted.ok) {
            expect(depleted.remainingStock?.['milk-1l']).toBe(0);
        }
        const denied = checkout({ 'milk-1l': 1 }, 50000, {}, 101, 'R-DENY', { 'milk-1l': 0 });
        expect(denied).toEqual({ ok: false, reason: 'out-of-stock', productName: 'Milk' });
        useGroceryStore.setState({ shopStock: { grocery: { 'milk-1l': 0 } } });
        useGroceryStore.getState().addItem('milk-1l');
        expect(useGroceryStore.getState().basket['milk-1l']).toBeUndefined();
        expect(useGroceryStore.getState().lastError).toContain('Sold out');
        useGroceryStore.getState().restockShops(4);
        expect(useGroceryStore.getState().getStockForProduct('milk-1l')).toBe(0);
        expect(useGroceryStore.getState().lastError).toMatch(/supplier deliveries/);
    });
    it('modulates outdoor pedestrian density & walking hurry speed by time of day and weather', () => {
        const sunnyLunch = computeCrowdWeatherFactor(13.0, 'clear');
        const stormAfternoon = computeCrowdWeatherFactor(15.0, 'storm');
        const midnight = computeCrowdWeatherFactor(2.5, 'clear');
        expect(sunnyLunch.activeRatio).toBeGreaterThan(stormAfternoon.activeRatio);
        expect(stormAfternoon.speedMultiplier).toBeGreaterThan(sunnyLunch.speedMultiplier);
        expect(midnight.activeRatio).toBeLessThan(0.45);
    });
    it('distinguishes venue acoustics and enforces real-world 2.45m x 4.9m car parking standards', () => {
        expect(ARCHITECTURAL_STANDARDS.parkingBay.width).toBe(2.45);
        expect(ARCHITECTURAL_STANDARDS.parkingBay.length).toBe(4.9);
        const club = getBuildingGuideProfile('nightclub-240--240');
        const hospital = getBuildingGuideProfile('hospital--480--480');
        expect(club?.acousticLevel).toBe('loud');
        expect(hospital?.acousticLevel).toBe('quiet');
    });
});
