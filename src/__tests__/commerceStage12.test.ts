import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isOpenAtHour, isBusinessOpen, SHELF_MAX, SHELF_REORDER_AT, DELIVERY_DELAY_MS, CLOTHING_STORE_NAME } from '../economy/businesses';
import { runCommerceRound } from '../economy/commerce';
import { npcClothingVisit } from '../economy/npcShopping';
import { shopperById } from '../economy/npcShoppers';
import { balanceCentsOf } from '../economy/wallet';
import { useBusinessStore } from '../store/useBusinessStore';
import { useCommerceStore } from '../store/useCommerceStore';
import { useGameStore } from '../store/useGameStore';
import { useGroceryStore } from '../store/useGroceryStore';
import { useWardrobeStore } from '../store/useWardrobeStore';
import { useNpcEconomyStore } from '../store/useNpcEconomyStore';

const CLOTHING_ID = `clothing:${CLOTHING_STORE_NAME}`;
const rng = (seq: number[]) => { let i = 0; return () => seq[i++ % seq.length]; };
const setClock = (h: number) => vi.setSystemTime(new Date(2026, 10, 30, h, 0));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  setClock(12);
  useBusinessStore.setState({ transactions: [], appliedKeys: [], totals: {}, recent: [] });
  useCommerceStore.setState({ balances: {}, orders: [] });
  useNpcEconomyStore.setState({ balances: {}, owned: {}, nextShopAt: {}, nextAllowanceAt: {} });
  useGroceryStore.setState({ shopStock: {}, basket: {}, inventory: {}, receipts: [], lastError: null, activeShop: 'grocery' });
  useGameStore.setState({ playerCash: 1500 });
});
afterEach(() => vi.useRealTimers());

describe('opening hours', () => {
  it('treats a daytime window as open only inside it', () => {
    expect(isOpenAtHour(12, 10, 22)).toBe(true);
    expect(isOpenAtHour(9.5, 10, 22)).toBe(false);
    expect(isOpenAtHour(22, 10, 22)).toBe(false);
  });

  it('handles a window that runs past midnight', () => {
    expect(isOpenAtHour(2, 20, 6)).toBe(true);
    expect(isOpenAtHour(12, 20, 6)).toBe(false);
  });

  it('keeps the grocery open all day and the clothing store closed at night', () => {
    setClock(3);
    expect(isBusinessOpen('shop:grocery')).toBe(true);
    expect(isBusinessOpen(CLOTHING_ID)).toBe(false);
  });
});

describe('closed businesses refuse purchases', () => {
  it('an NPC does not buy clothing while the store is closed, and pays nothing', () => {
    setClock(3);
    const farid = shopperById('npc-farid')!;
    const before = balanceCentsOf({ kind: 'npc', id: farid.id });
    const r = npcClothingVisit(farid, rng([0.1]));
    expect(r).toEqual({ kind: 'skipped', reason: 'closed' });
    expect(balanceCentsOf({ kind: 'npc', id: farid.id })).toBe(before);
  });

  it('the player cannot buy clothes while the store is closed, and nothing is owned or charged', () => {
    setClock(3);
    useWardrobeStore.setState({ owned: [], equipped: useWardrobeStore.getState().equipped, storeName: CLOTHING_STORE_NAME, message: null });
    const cashBefore = useGameStore.getState().playerCash;
    useWardrobeStore.getState().buy('top-ivory-linen');
    expect(useWardrobeStore.getState().owned).not.toContain('top-ivory-linen');
    expect(useWardrobeStore.getState().message).toMatch(/closed/);
    expect(useGameStore.getState().playerCash).toBe(cashBefore);
  });
});

describe('business revenue', () => {
  it('a shop keeps the pre-tax sale in its own account', () => {
    const before = useCommerceStore.getState().balanceCents('shop:grocery');
    const npc = shopperById('npc-dev')!;
    const r = useGroceryStore.getState().npcCheckout('grocery', npc.id, npc.name, { 'milk-1l': 1 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const after = useCommerceStore.getState().balanceCents('shop:grocery');
    expect(after).toBeGreaterThan(before);
    expect(after - before).toBeLessThan(r.totalCents + 1);
  });
});

describe('stock is never free', () => {
  it('a restock request does not add stock', () => {
    useGroceryStore.setState({ shopStock: { grocery: { 'milk-1l': 0 } } });
    useGroceryStore.getState().restockShops(4);
    expect(useGroceryStore.getState().getStockForProduct('milk-1l')).toBe(0);
  });

  it('opening a shop after a long time does not refill its shelves', () => {
    useGroceryStore.setState({ shopStock: { grocery: { 'milk-1l': 1 } }, lastRestockAt: 0 });
    useGroceryStore.getState().openShop('grocery', 'City Grocery');
    expect(useGroceryStore.getState().getStockForProduct('milk-1l')).toBe(1);
  });
});

describe('manager reorders and supplier deliveries', () => {
  it('reorders low stock by paying the supplier from the business account', () => {
    useGroceryStore.setState({ shopStock: { grocery: { 'milk-1l': SHELF_REORDER_AT } } });
    const before = useCommerceStore.getState().balanceCents('shop:grocery');
    const now = Date.now();
    const events = runCommerceRound(now);
    expect(events.placed.length).toBeGreaterThan(0);
    const after = useCommerceStore.getState().balanceCents('shop:grocery');
    expect(after).toBeLessThan(before);
    const order = useCommerceStore.getState().orders.find((o) => o.productId === 'milk-1l')!;
    expect(order.status).toBe('placed');
    expect(order.quantity).toBe(SHELF_MAX - SHELF_REORDER_AT);
    expect(order.deliverAt).toBe(now + DELIVERY_DELAY_MS);
  });

  it('does not add stock before the delivery arrives', () => {
    useGroceryStore.setState({ shopStock: { grocery: { 'milk-1l': 2 } } });
    const now = Date.now();
    runCommerceRound(now);
    runCommerceRound(now + 1000);
    expect(useGroceryStore.getState().getStockForProduct('milk-1l')).toBe(2);
  });

  it('delivers exactly once when due, and never twice', () => {
    useGroceryStore.setState({ shopStock: { grocery: { 'milk-1l': 2 } } });
    const now = Date.now();
    runCommerceRound(now);
    const due = now + DELIVERY_DELAY_MS + 1;
    runCommerceRound(due);
    const afterFirst = useGroceryStore.getState().getStockForProduct('milk-1l');
    expect(afterFirst).toBe(SHELF_MAX);
    runCommerceRound(due + 60_000);
    expect(useGroceryStore.getState().getStockForProduct('milk-1l')).toBe(afterFirst);
  });

  it('places no order the business cannot afford', () => {
    useCommerceStore.setState({ balances: { 'shop:grocery': 0 } });
    useGroceryStore.setState({ shopStock: { grocery: { 'milk-1l': 0 } } });
    runCommerceRound(Date.now());
    expect(useCommerceStore.getState().orders.some((o) => o.productId === 'milk-1l')).toBe(false);
    expect(useGroceryStore.getState().getStockForProduct('milk-1l')).toBe(0);
  });

  it('does not reorder a product that already has an order on the way', () => {
    useGroceryStore.setState({ shopStock: { grocery: { 'milk-1l': 1 } } });
    runCommerceRound(Date.now());
    const count = useCommerceStore.getState().orders.filter((o) => o.productId === 'milk-1l').length;
    runCommerceRound(Date.now() + 1000);
    expect(useCommerceStore.getState().orders.filter((o) => o.productId === 'milk-1l').length).toBe(count);
  });

  it('never delivers more than the shelf can hold', () => {
    useGroceryStore.setState({ shopStock: { grocery: { 'milk-1l': SHELF_REORDER_AT } } });
    const now = Date.now();
    runCommerceRound(now);
    runCommerceRound(now + DELIVERY_DELAY_MS + 1);
    expect(useGroceryStore.getState().getStockForProduct('milk-1l')).toBeLessThanOrEqual(SHELF_MAX);
    expect(useGroceryStore.getState().getStockForProduct('milk-1l')).toBe(SHELF_MAX);
  });

  it('logs the supplier payment in the transaction history', () => {
    useGroceryStore.setState({ shopStock: { grocery: { 'milk-1l': 0 } } });
    runCommerceRound(Date.now());
    const paid = useBusinessStore.getState().transactions.find((t) => t.businessId.startsWith('supplier:') && t.status === 'ok');
    expect(paid).toBeDefined();
    expect(paid?.kind).toBe('debit');
  });
});
