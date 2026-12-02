import { useGameStore } from './useGameStore';
import { resolveSafeStorage } from './safeStorage';

export const WALLET_KEY = 'open-city-wallet';

export interface WalletSnapshot {
  playerCash: number;
  bankBalance: number;
}

const isMoney = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1e9;

export function readWalletSnapshot(storage: Storage): WalletSnapshot | null {
  try {
    const raw = storage.getItem(WALLET_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WalletSnapshot>;
    if (!isMoney(parsed.playerCash) || !isMoney(parsed.bankBalance)) return null;
    return { playerCash: parsed.playerCash, bankBalance: parsed.bankBalance };
  } catch {
    return null;
  }
}

export function writeWalletSnapshot(storage: Storage, snap: WalletSnapshot): void {
  storage.setItem(WALLET_KEY, JSON.stringify({ version: 1, ...snap }));
}

let started = false;

export function startWalletPersistence(storage: Storage = resolveSafeStorage('__open-city-wallet-probe')): void {
  if (started) return;
  started = true;
  const saved = readWalletSnapshot(storage);
  if (saved) useGameStore.setState(saved);
  const current = useGameStore.getState();
  writeWalletSnapshot(storage, { playerCash: current.playerCash, bankBalance: current.bankBalance });
  useGameStore.subscribe((s, prev) => {
    if (s.playerCash !== prev.playerCash || s.bankBalance !== prev.bankBalance) {
      writeWalletSnapshot(storage, { playerCash: s.playerCash, bankBalance: s.bankBalance });
    }
  });
}
