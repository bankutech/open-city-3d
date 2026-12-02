import { beforeEach, describe, expect, it } from 'vitest';
import { debitUpTo, creditAccount, transferCash, balanceCentsOf } from '../economy/wallet';
import { runEconomyMigrations, readLegacyGroceryCents, GROCERY_CASH_MIGRATION } from '../economy/migrations';
import { categoryOf, filterTransactions, playerTotals } from '../ui/TransactionHistory';
import { useBusinessStore } from '../store/useBusinessStore';
import { useGameStore } from '../store/useGameStore';

const key = (t: string) => `${t}:${Math.random()}`;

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
let store: Storage = memoryStorage();

beforeEach(() => {
  useBusinessStore.setState({ transactions: [], appliedKeys: [], totals: {}, recent: [] });
  useGameStore.setState({ playerCash: 500, bankBalance: 1000 });
  store = memoryStorage();
});

describe('ATM through the central wallet', () => {
  it('deposit moves cash to the bank and logs both sides', () => {
    const r = transferCash({ kind: 'player' }, { kind: 'bank' }, { businessId: 'bank:atm', businessName: 'ATM', description: 'Deposit', amountCents: 20000, idempotencyKey: key('d') });
    expect(r.ok).toBe(true);
    expect(useGameStore.getState().playerCash).toBe(300);
    expect(useGameStore.getState().bankBalance).toBe(1200);
    const txns = useBusinessStore.getState().transactions;
    expect(txns.filter((t) => t.status === 'ok')).toHaveLength(2);
  });

  it('refuses a withdrawal the bank cannot cover and changes nothing', () => {
    const r = transferCash({ kind: 'bank' }, { kind: 'player' }, { businessId: 'bank:atm', businessName: 'ATM', description: 'Withdraw', amountCents: 999999, idempotencyKey: key('w') });
    expect(r.ok).toBe(false);
    expect(useGameStore.getState().bankBalance).toBe(1000);
    expect(useGameStore.getState().playerCash).toBe(500);
  });

  it('never creates money when the destination credit is refused', () => {
    const r = transferCash({ kind: 'player' }, { kind: 'bank' }, { businessId: 'bank:atm', businessName: 'ATM', description: 'Bad', amountCents: -5, idempotencyKey: key('bad') });
    expect(r.ok).toBe(false);
    expect(useGameStore.getState().playerCash).toBe(500);
    expect(useGameStore.getState().bankBalance).toBe(1000);
  });
});

describe('robbery and bust through the ledger', () => {
  it('a credit is logged with balance before and after', () => {
    creditAccount({ kind: 'player' }, { businessId: 'crime:bank-robbery', businessName: 'Vault', description: 'Loot', amountCents: 250000, idempotencyKey: key('r') });
    const t = useBusinessStore.getState().transactions[0];
    expect(t.kind).toBe('credit');
    expect(t.balanceBeforeCents).toBe(50000);
    expect(t.balanceAfterCents).toBe(300000);
  });

  it('a seizure takes only what the player holds and never goes negative', () => {
    const t = debitUpTo({ kind: 'player' }, { businessId: 'police:seizure', businessName: 'PD', description: 'Seized', amountCents: 900000, idempotencyKey: key('s') });
    expect(t?.amountCents).toBe(50000);
    expect(useGameStore.getState().playerCash).toBe(0);
    expect(balanceCentsOf({ kind: 'player' })).toBe(0);
  });

  it('a seizure with nothing to take logs nothing', () => {
    useGameStore.setState({ playerCash: 0 });
    expect(debitUpTo({ kind: 'player' }, { businessId: 'police:seizure', businessName: 'PD', description: 'Seized', amountCents: 100, idempotencyKey: key('none') })).toBeNull();
  });
});

describe('migration of leftover grocery cash', () => {
  it('moves the legacy balance once and never again', () => {
    store.setItem('open-city-grocery', JSON.stringify({ state: { cashCents: 4321 }, version: 1 }));
    const before = useGameStore.getState().playerCash;
    expect(runEconomyMigrations(store)).toBe(4321);
    expect(useGameStore.getState().playerCash).toBeCloseTo(before + 43.21, 2);
    expect(runEconomyMigrations(store)).toBe(0);
    expect(useGameStore.getState().playerCash).toBeCloseTo(before + 43.21, 2);
    expect(JSON.parse(store.getItem('open-city-migrations')!)).toContain(GROCERY_CASH_MIGRATION);
  });

  it('treats corrupt legacy data as zero without crashing', () => {
    store.setItem('open-city-grocery', '{not json');
    expect(readLegacyGroceryCents(store)).toBe(0);
    expect(() => runEconomyMigrations(store)).not.toThrow();
  });
});

describe('transaction history filters and totals', () => {
  beforeEach(() => {
    creditAccount({ kind: 'player' }, { businessId: 'crime:bank-robbery', businessName: 'Vault', description: 'Loot', amountCents: 1000, idempotencyKey: key('h1') });
    transferCash({ kind: 'player' }, { kind: 'bank' }, { businessId: 'bank:atm', businessName: 'ATM', description: 'Dep', amountCents: 500, idempotencyKey: key('h2') });
    debitWalletLike();
  });
  function debitWalletLike() {
    debitUpTo({ kind: 'player' }, { businessId: 'shop:grocery', businessName: 'Grocery', description: 'Milk', amountCents: 300, idempotencyKey: key('h3') });
  }

  it('maps business ids to readable categories', () => {
    expect(categoryOf('shop:grocery')).toBe('Groceries');
    expect(categoryOf('bank:atm')).toBe('Bank & ATM');
    expect(categoryOf('unknown:x')).toBe('Other');
  });

  it('splits income from expense', () => {
    const all = useBusinessStore.getState().transactions;
    const income = filterTransactions(all, { direction: 'income', account: 'you', category: 'all' });
    const expense = filterTransactions(all, { direction: 'expense', account: 'you', category: 'all' });
    expect(income.every((t) => t.kind === 'credit')).toBe(true);
    expect(expense.every((t) => t.kind === 'debit')).toBe(true);
  });

  it('totals only successful player movements', () => {
    const totals = playerTotals(useBusinessStore.getState().transactions);
    expect(totals.income).toBeGreaterThan(0);
    expect(totals.expense).toBeGreaterThan(0);
  });
});
