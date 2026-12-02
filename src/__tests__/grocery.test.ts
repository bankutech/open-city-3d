import { walletBalanceCents } from '../economy/wallet';
import { useGameStore } from '../store/useGameStore';
import { beforeEach, describe, expect, it } from 'vitest';
import { GROCERY_CATALOG, GROCERY_START_CASH_CENTS, GROCERY_TAX_RATE, formatCents, findGroceryProduct } from '../economy/groceryCatalog';
import { addToBasket, buildReceipt, checkout, setBasketQuantity } from '../economy/groceryCart';
import { useGroceryStore } from '../store/useGroceryStore';
describe('grocery catalog', () => {
    it('has unique product ids and positive integer-cent prices', () => {
        const ids = GROCERY_CATALOG.map((p) => p.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const p of GROCERY_CATALOG) {
            expect(Number.isInteger(p.priceCents)).toBe(true);
            expect(p.priceCents).toBeGreaterThan(0);
        }
    });
    it('formats cents as dollars', () => {
        expect(formatCents(1250)).toBe('$12.50');
        expect(formatCents(5)).toBe('$0.05');
        expect(formatCents(-300)).toBe('-$3.00');
    });
});
describe('basket', () => {
    it('adds, clamps, and removes quantities', () => {
        let b = addToBasket({}, 'milk-1l');
        b = addToBasket(b, 'milk-1l', 2);
        expect(b['milk-1l']).toBe(3);
        b = setBasketQuantity(b, 'milk-1l', 0);
        expect(b['milk-1l']).toBeUndefined();
        expect(setBasketQuantity({}, 'milk-1l', 999)['milk-1l']).toBe(20);
    });
    it('ignores unknown product ids', () => {
        expect(addToBasket({}, 'not-a-product')).toEqual({});
    });
});
describe('receipt and checkout', () => {
    it('computes subtotal, tax, and total in whole cents', () => {
        const r = buildReceipt({ 'rice-5kg': 2, 'milk-1l': 1 }, 0, 'T1');
        expect(r).not.toBeNull();
        expect(r!.subtotalCents).toBe(1250 * 2 + 180);
        expect(r!.taxCents).toBe(Math.round(2680 * GROCERY_TAX_RATE));
        expect(r!.totalCents).toBe(r!.subtotalCents + r!.taxCents);
    });
    it('returns null for an empty basket', () => {
        expect(buildReceipt({}, 0, 'x')).toBeNull();
        expect(checkout({}, 9999, {}, 0, 'x')).toEqual({ ok: false, reason: 'empty-basket' });
    });
    it('rejects checkout when cash is short and reports the shortfall', () => {
        const r = checkout({ 'rice-5kg': 1 }, 100, {}, 0, 'x');
        expect(r.ok).toBe(false);
        if (!r.ok) {
            expect(r.reason).toBe('insufficient-funds');
            expect(r.shortfallCents).toBeGreaterThan(0);
        }
    });
    it('deducts exactly the total and moves items into inventory', () => {
        const basket = { 'bread-loaf': 2, 'eggs-dozen': 1 };
        const result = checkout(basket, GROCERY_START_CASH_CENTS, { 'bread-loaf': 1 }, 0, 'R1');
        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.cashCents).toBe(GROCERY_START_CASH_CENTS - result.receipt.totalCents);
            expect(result.inventory['bread-loaf']).toBe(3);
            expect(result.inventory['eggs-dozen']).toBe(1);
            expect(result.receipt.lines).toHaveLength(2);
        }
    });
    it('does not mutate the previous inventory object', () => {
        const before = { 'milk-1l': 1 };
        checkout({ 'milk-1l': 1 }, 10000, before, 0, 'R2');
        expect(before).toEqual({ 'milk-1l': 1 });
    });
    it('keeps every catalog product resolvable', () => {
        for (const p of GROCERY_CATALOG)
            expect(findGroceryProduct(p.id)).toBe(p);
    });
});
describe('grocery store', () => {
    beforeEach(() => {
        useGameStore.setState({ playerCash: (GROCERY_START_CASH_CENTS) / 100 });
        useGroceryStore.setState({ basket: {},
            inventory: {},
            receipts: [],
            panelOpen: false,
            lastError: null,
        });
    });
    it('starts with cash, an empty basket, and no inventory', () => {
        const s = useGroceryStore.getState();
        expect(walletBalanceCents()).toBe(GROCERY_START_CASH_CENTS);
        expect(s.basket).toEqual({});
        expect(s.inventory).toEqual({});
    });
    it('a full purchase changes cash, inventory, basket, and receipts', () => {
        const store = useGroceryStore.getState();
        store.addItem('milk-1l');
        store.addItem('milk-1l');
        store.addItem('bread-loaf');
        const receipt = useGroceryStore.getState().checkoutBasket();
        const after = useGroceryStore.getState();
        expect(receipt).not.toBeNull();
        expect(walletBalanceCents()).toBe(GROCERY_START_CASH_CENTS - receipt!.totalCents);
        expect(after.inventory['milk-1l']).toBe(2);
        expect(after.inventory['bread-loaf']).toBe(1);
        expect(after.basket).toEqual({});
        expect(after.receipts[0].id).toBe(receipt!.id);
    });
    it('shows an error and changes nothing when the basket is empty', () => {
        const receipt = useGroceryStore.getState().checkoutBasket();
        expect(receipt).toBeNull();
        expect(useGroceryStore.getState().lastError).toBe('Your basket is empty.');
        expect(walletBalanceCents()).toBe(GROCERY_START_CASH_CENTS);
    });
    it('refuses checkout with insufficient cash and keeps the basket intact', () => {
        useGameStore.setState({ playerCash: (50) / 100});
        useGroceryStore.getState().addItem('detergent-1kg');
        const receipt = useGroceryStore.getState().checkoutBasket();
        const after = useGroceryStore.getState();
        expect(receipt).toBeNull();
        expect(walletBalanceCents()).toBe(50);
        expect(after.basket['detergent-1kg']).toBe(1);
        expect(after.lastError).toContain('short');
    });
});
