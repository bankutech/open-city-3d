import { beforeEach, describe, expect, it } from 'vitest';
import { rideTimeline, rideFrameAt, MAX_RIDE_MS, DOOR_MOVE_MS } from '../interiors/elevatorRide';
import { travelTimeS, floorWorldY } from '../interiors/elevatorPhysics';
import { buildReceipt } from '../economy/groceryCart';
import { useCommerceStore } from '../store/useCommerceStore';
import { useGroceryStore } from '../store/useGroceryStore';
import { useGameStore } from '../store/useGameStore';
import { useBusinessStore } from '../store/useBusinessStore';
import { useNpcEconomyStore } from '../store/useNpcEconomyStore';
import { shopperById } from '../economy/npcShoppers';
import { readWalletSnapshot, writeWalletSnapshot, startWalletPersistence, WALLET_KEY } from '../store/walletPersistence';

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k: string) => m.get(k) ?? null,
    key: (i: number) => Array.from(m.keys())[i] ?? null,
    removeItem: (k: string) => { m.delete(k); },
    setItem: (k: string, v: string) => { m.set(k, v); },
  };
}

describe('elevator ride uses the physics motion', () => {
  it('a short ride runs at real time and lands exactly on the floor', () => {
    const tl = rideTimeline(1, 5);
    expect(tl.compress).toBe(1);
    const expected = travelTimeS(floorWorldY(0), floorWorldY(4)) * 1000;
    expect(tl.moveEnd - tl.closeEnd).toBeCloseTo(expected, 6);
    const end = rideFrameAt(tl.moveEnd - 0.001, tl);
    expect(end.phase).toBe('moving');
    expect(end.displayFloat).toBeCloseTo(5, 2);
  });

  it('a long ride is time-compressed to the playable maximum', () => {
    const tl = rideTimeline(1, 144);
    expect(tl.compress).toBeLessThan(1);
    expect(tl.moveEnd - tl.closeEnd).toBeCloseTo(MAX_RIDE_MS, 6);
  });

  it('moves through the phases in order and the floor rises monotonically on an upward ride', () => {
    const tl = rideTimeline(1, 10);
    const phases: string[] = [];
    let last = -Infinity;
    for (let t = 0; t <= tl.openEnd + 100; t += 50) {
      const f = rideFrameAt(t, tl);
      if (phases[phases.length - 1] !== f.phase) phases.push(f.phase);
      if (f.phase === 'moving') {
        expect(f.displayFloat).toBeGreaterThanOrEqual(last - 1e-9);
        last = f.displayFloat;
      }
    }
    expect(phases).toEqual(['closing', 'moving', 'opening', 'done']);
    expect(rideFrameAt(tl.openEnd + 1, tl).phase).toBe('done');
    expect(DOOR_MOVE_MS).toBeGreaterThan(0);
  });

  it('a downward ride reports the down direction', () => {
    const tl = rideTimeline(8, 2);
    expect(rideFrameAt(DOOR_MOVE_MS + 1, tl).direction).toBe('down');
  });
});

describe('sales tax goes to the city', () => {
  beforeEach(() => {
    useCommerceStore.setState({ balances: {}, orders: [] });
    useNpcEconomyStore.setState({ balances: {} });
    useBusinessStore.setState({ transactions: [], appliedKeys: [], totals: {}, recent: [] });
    useGroceryStore.setState({ shopStock: {}, basket: {}, inventory: {}, receipts: [], lastError: null, activeShop: 'grocery' });
  });

  it('a shopper checkout credits the tax amount to the city treasury', () => {
    const npc = shopperById('npc-dev')!;
    const basket = { 'milk-1l': 2 };
    const receipt = buildReceipt(basket, 0, 'preview')!;
    const outcome = useGroceryStore.getState().npcCheckout('grocery', npc.id, npc.name, basket);
    expect(outcome.ok).toBe(true);
    expect(useCommerceStore.getState().balanceCents('city:tax')).toBe(receipt.taxCents);
  });
});

describe('wallet has its own save slot', () => {
  it('reads back what was written and rejects bad data', () => {
    const s = memoryStorage();
    writeWalletSnapshot(s, { playerCash: 42.5, bankBalance: 900 });
    expect(readWalletSnapshot(s)).toEqual({ playerCash: 42.5, bankBalance: 900 });
    s.setItem(WALLET_KEY, '{broken');
    expect(readWalletSnapshot(s)).toBeNull();
    s.setItem(WALLET_KEY, JSON.stringify({ playerCash: -5, bankBalance: 1 }));
    expect(readWalletSnapshot(s)).toBeNull();
  });

  it('keeps the saved slot in step with every balance change', () => {
    const s = memoryStorage();
    useGameStore.setState({ playerCash: 100, bankBalance: 200 });
    startWalletPersistence(s);
    expect(readWalletSnapshot(s)).toEqual({ playerCash: 100, bankBalance: 200 });
    useGameStore.setState({ playerCash: 77 });
    expect(readWalletSnapshot(s)?.playerCash).toBe(77);
  });
});
