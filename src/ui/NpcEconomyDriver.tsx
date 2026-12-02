import { useEffect } from 'react';
import { runNpcEconomyRound } from '../economy/npcShopping';
import { runEconomyMigrations } from '../economy/migrations';
import { runCommerceRound } from '../economy/commerce';
import { startWalletPersistence } from '../store/walletPersistence';

const ROUND_MS = 15_000;

export function NpcEconomyDriver() {
  useEffect(() => {
    startWalletPersistence();
    runEconomyMigrations();
    const id = window.setInterval(() => {
      runNpcEconomyRound(Date.now());
      runCommerceRound(Date.now());
    }, ROUND_MS);
    return () => window.clearInterval(id);
  }, []);
  return null;
}
