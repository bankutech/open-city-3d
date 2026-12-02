import { walletBalanceCents } from '../economy/wallet';
import { useGameStore } from '../store/useGameStore';
import { beforeEach, describe, expect, it } from 'vitest';
import { FOOD_CATALOG, SHOP_STOCK, findAnyProduct, getShopProducts, shopForSubType, type ShopTypeId } from '../economy/shopStock';
import { GROCERY_CATALOG } from '../economy/groceryCatalog';
import { useGroceryStore } from '../store/useGroceryStore';
const SHOPS = Object.keys(SHOP_STOCK) as ShopTypeId[];
describe('shop stock catalogue', () => {
    it('product ids are unique across grocery and food', () => {
        const ids = [...GROCERY_CATALOG, ...FOOD_CATALOG].map((p) => p.id);
        expect(new Set(ids).size).toBe(ids.length);
    });
    it('every stocked id resolves to a real product', () => {
        for (const shop of SHOPS) {
            for (const id of SHOP_STOCK[shop])
                expect(findAnyProduct(id), `${shop} sells ${id}`).toBeDefined();
            expect(getShopProducts(shop)).toHaveLength(SHOP_STOCK[shop].length);
        }
    });
    it('every product has a positive price and a name', () => {
        for (const p of [...GROCERY_CATALOG, ...FOOD_CATALOG]) {
            expect(p.priceCents).toBeGreaterThan(0);
            expect(p.name.length).toBeGreaterThan(0);
        }
    });
    it('City Grocery keeps its original stock', () => {
        expect(SHOP_STOCK.grocery).toHaveLength(GROCERY_CATALOG.length);
    });
    it('convenience stores sell soda, cafes sell coffee, restaurants sell meals', () => {
        expect(SHOP_STOCK.convenience).toContain('soda-can');
        expect(SHOP_STOCK.cafe).toContain('espresso');
        expect(SHOP_STOCK.restaurant).toContain('burger-meal');
    });
    it('subtype mapping sends food and retail places to the right shop', () => {
        expect(shopForSubType('supermarket')).toBe('grocery');
        expect(shopForSubType('petrol-pump')).toBe('convenience');
        expect(shopForSubType('cafe')).toBe('cafe');
        expect(shopForSubType('fast-food')).toBe('restaurant');
        expect(shopForSubType('hospital')).toBeNull();
        expect(shopForSubType('bank')).toBeNull();
    });
});
describe('buying from a shop', () => {
    beforeEach(() => {
        useGameStore.setState({ playerCash: (5000) / 100 });
        useGroceryStore.setState({ basket: {}, inventory: {}, receipts: [], lastError: null, activeShop: 'grocery', activeShopName: 'Grocery', panelOpen: false });
    });
    it('buys two sodas at a convenience store with 5% tax', () => {
        const s = useGroceryStore.getState();
        s.openShop('convenience', 'Corner Store');
        useGroceryStore.getState().addItem('soda-can');
        useGroceryStore.getState().setItemQuantity('soda-can', 2);
        const receipt = useGroceryStore.getState().checkoutBasket();
        expect(receipt).not.toBeNull();
        expect(receipt!.subtotalCents).toBe(300);
        expect(receipt!.totalCents).toBe(315);
        const after = useGroceryStore.getState();
        expect(walletBalanceCents()).toBe(5000 - 315);
        expect(after.inventory['soda-can']).toBe(2);
        expect(after.basket).toEqual({});
    });
    it('refuses an item the open shop does not sell', () => {
        useGroceryStore.getState().openShop('cafe', 'Cafe');
        useGroceryStore.getState().addItem('rice-5kg');
        const after = useGroceryStore.getState();
        expect(after.basket).toEqual({});
        expect(after.lastError).toMatch(/does not sell/);
    });
    it('empties the basket when the player leaves a shop with items in it', () => {
        useGroceryStore.getState().openShop('convenience', 'Corner Store');
        useGroceryStore.getState().addItem('soda-can');
        useGroceryStore.getState().openShop('bakery', 'Bakery');
        const after = useGroceryStore.getState();
        expect(after.basket).toEqual({});
        expect(after.activeShop).toBe('bakery');
        expect(after.lastError).toMatch(/emptied/);
    });
    it('reports insufficient funds without taking money', () => {
        useGameStore.setState({ playerCash: (100) / 100});
        useGroceryStore.getState().openShop('restaurant', 'Diner');
        useGroceryStore.getState().addItem('burger-meal');
        const receipt = useGroceryStore.getState().checkoutBasket();
        expect(receipt).toBeNull();
        expect(walletBalanceCents()).toBe(100);
        expect(useGroceryStore.getState().lastError).toMatch(/Not enough cash/);
    });
});
