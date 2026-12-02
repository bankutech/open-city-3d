import { creditAccount } from './wallet';
import { resolveSafeStorage } from '../store/safeStorage';

const FLAG_KEY = 'open-city-migrations';
const GROCERY_KEY = 'open-city-grocery';
export const GROCERY_CASH_MIGRATION = 'grocery-cash-v1';

function readDone(storage: Storage): string[] {
  try {
    const raw = storage.getItem(FLAG_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function readLegacyGroceryCents(storage: Storage): number {
  try {
    const raw = storage.getItem(GROCERY_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { state?: { cashCents?: unknown } };
    const v = parsed?.state?.cashCents;
    return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0;
  } catch {
    return 0;
  }
}

export function runEconomyMigrations(storage: Storage = resolveSafeStorage('__open-city-migrations-probe')): number {
  const done = readDone(storage);
  if (done.includes(GROCERY_CASH_MIGRATION)) return 0;

  const cents = readLegacyGroceryCents(storage);
  let moved = 0;
  if (cents > 0) {
    const txn = creditAccount({ kind: 'player' }, {
      businessId: 'migration:grocery-cash',
      businessName: 'Save migration',
      description: 'Leftover grocery cash moved to your wallet',
      amountCents: cents,
      idempotencyKey: `migration:${GROCERY_CASH_MIGRATION}`,
    });
    if (txn.status === 'ok') moved = cents;
  }
  storage.setItem(FLAG_KEY, JSON.stringify([...done, GROCERY_CASH_MIGRATION]));
  return moved;
}
