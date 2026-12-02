import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chooseBasket } from '../economy/npcShopping';
import { npcClothingVisit, npcGroceryTrip, runNpcEconomyRound } from '../economy/npcShopping';
import { buildReceipt } from '../economy/groceryCart';
import { SHOPPERS, shopperById } from '../economy/npcShoppers';
import { creditAccount, balanceCentsOf } from '../economy/wallet';
import { getShopProducts } from '../economy/shopStock';
import { useBusinessStore } from '../store/useBusinessStore';
import { useGameStore } from '../store/useGameStore';
import { useGroceryStore } from '../store/useGroceryStore';
import { useNpcEconomyStore } from '../store/useNpcEconomyStore';

const rng = (seq: number[]) => {
  let i = 0;
  return () => seq[i++ % seq.length];
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 30, 12, 0));
  useNpcEconomyStore.setState({ balances: {}, owned: {}, nextShopAt: {}, nextAllowanceAt: {} });
  useBusinessStore.setState({ transactions: [], appliedKeys: [], totals: {}, recent: [] });
  useGroceryStore.setState({ shopStock: {}, basket: {}, inventory: {}, receipts: [], lastError: null, activeShop: 'grocery' });
  useGameStore.setState({ playerCash: 1500 });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('NPC baskets', () => {
  it('never builds a basket the checkout would refuse', () => {
    const products = getShopProducts('grocery').map((p) => ({ productId: p.id, priceCents: p.priceCents }));
    for (let seed = 1; seed <= 40; seed++) {
      const budget = 500 + seed * 97;
      const basket = chooseBasket(budget, products, rng([seed / 41, (seed * 7 % 40) / 41, 0.3, 0.8, 0.1]));
      const receipt = buildReceipt(basket, 0, 'check');
      if (receipt) expect(receipt.totalCents).toBeLessThanOrEqual(budget);
    }
  });

  it('buys nothing when the budget is zero', () => {
    const products = getShopProducts('grocery').map((p) => ({ productId: p.id, priceCents: p.priceCents }));
    expect(chooseBasket(0, products, rng([0.5]))).toEqual({});
  });
});

describe('NPC grocery purchases', () => {
  it('takes the NPC\'s own money, not the player\'s', () => {
    const chloe = shopperById('npc-chloe')!;
    const before = balanceCentsOf({ kind: 'npc', id: chloe.id });
    const playerBefore = useGameStore.getState().playerCash;
    const outcome = npcGroceryTrip(chloe, rng([0.5, 0.2, 0.9, 0.4]));
    expect(outcome.kind).toBe('bought');
    if (outcome.kind === 'bought') {
      expect(balanceCentsOf({ kind: 'npc', id: chloe.id })).toBe(before - outcome.totalCents);
    }
    expect(useGameStore.getState().playerCash).toBe(playerBefore);
  });

  it('reduces the real shelf stock by the quantity bought', () => {
    const basket = { 'milk-1l': 2 };
    const before = useGroceryStore.getState().getStockForProduct('milk-1l', 'grocery');
    const npc = shopperById('npc-dev')!;
    const r = useGroceryStore.getState().npcCheckout('grocery', npc.id, npc.name, basket);
    expect(r.ok).toBe(true);
    expect(useGroceryStore.getState().getStockForProduct('milk-1l', 'grocery')).toBe(before - 2);
  });

  it('refuses a basket the NPC cannot pay for and leaves stock alone', () => {
    const npcId = 'npc-hugo';
    useNpcEconomyStore.getState().setBalanceCents(npcId, 10);
    const before = useGroceryStore.getState().getStockForProduct('milk-1l', 'grocery');
    const r = useGroceryStore.getState().npcCheckout('grocery', npcId, 'Hugo', { 'milk-1l': 1 });
    expect(r.ok).toBe(false);
    expect(useGroceryStore.getState().getStockForProduct('milk-1l', 'grocery')).toBe(before);
    expect(balanceCentsOf({ kind: 'npc', id: npcId })).toBe(10);
  });

  it('logs the sale against the NPC as payer', () => {
    const npc = shopperById('npc-elena')!;
    useGroceryStore.getState().npcCheckout('grocery', npc.id, npc.name, { 'milk-1l': 1 });
    const sale = useBusinessStore.getState().recent.find((e) => e.payerId === npc.id);
    expect(sale).toBeDefined();
  });
});

describe('NPC clothing purchases', () => {
  it('buys a garment in style once, then never again', () => {
    const farid = shopperById('npc-farid')!;
    const rolls = rng([0.1, 0.1, 0.1, 0.1]);
    const first = npcClothingVisit(farid, rolls);
    expect(first.kind).toBe('bought');
    if (first.kind !== 'bought') return;
    expect(useNpcEconomyStore.getState().ownsGarment(farid.id, first.garmentId)).toBe(true);
    const balanceAfterFirst = balanceCentsOf({ kind: 'npc', id: farid.id });
    for (let i = 0; i < 10; i++) npcClothingVisit(farid, rng([0.05 * i + 0.01]));
    const ledgerForItem = useBusinessStore.getState().transactions.filter((t) =>
      t.idempotencyKey === `npc-garment:${farid.id}:${first.garmentId}` && t.status === 'ok');
    expect(ledgerForItem.length).toBe(1);
    expect(balanceCentsOf({ kind: 'npc', id: farid.id })).toBeLessThanOrEqual(balanceAfterFirst);
  });

  it('does not sell a garment outside the NPC\'s style', () => {
    const ben = shopperById('npc-ben')!;
    for (let i = 0; i < 8; i++) {
      const r = npcClothingVisit(ben, rng([i / 8 + 0.01]));
      if (r.kind === 'bought') expect(['casual', 'sport', 'budget']).toEqual(expect.arrayContaining([ben.style]));
    }
    const owned = useNpcEconomyStore.getState().owned[ben.id] ?? [];
    for (const g of owned) expect(['top-cobalt-hoodie', 'bottom-midnight-denim']).toContain(g);
  });

  it('refuses when the NPC cannot afford anything in style', () => {
    const hugo = shopperById('npc-hugo')!;
    useNpcEconomyStore.getState().setBalanceCents(hugo.id, 100);
    const r = npcClothingVisit(hugo, rng([0.5]));
    expect(r.kind).toBe('skipped');
    expect(balanceCentsOf({ kind: 'npc', id: hugo.id })).toBe(100);
  });
});

describe('NPC allowances and schedule', () => {
  it('pays an allowance once per period, however often it is retried', () => {
    const amara = shopperById('npc-amara')!;
    const key = `allowance:${amara.id}:1000`;
    const a = creditAccount({ kind: 'npc', id: amara.id }, { businessId: 'income:allowance', businessName: 'Allowance', description: 'Allowance', amountCents: amara.allowanceCents, idempotencyKey: key });
    const b = creditAccount({ kind: 'npc', id: amara.id }, { businessId: 'income:allowance', businessName: 'Allowance', description: 'Allowance', amountCents: amara.allowanceCents, idempotencyKey: key });
    expect(a.status).toBe('ok');
    expect(b.status).toBe('rejected');
    expect(b.reason).toBe('duplicate');
  });

  it('runs a round without touching the player wallet', () => {
    const playerBefore = useGameStore.getState().playerCash;
    runNpcEconomyRound(Date.now() + 10_000_000, rng([0.4, 0.6, 0.2, 0.9]));
    expect(useGameStore.getState().playerCash).toBe(playerBefore);
    expect(SHOPPERS.length).toBeGreaterThan(0);
  });
});
