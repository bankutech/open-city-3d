import { useBusinessStore } from '../store/useBusinessStore';
import { useGameStore } from '../store/useGameStore';
import { useNpcEconomyStore } from '../store/useNpcEconomyStore';
import { useCommerceStore } from '../store/useCommerceStore';


export type AccountRef = { kind: 'player' } | { kind: 'bank' } | { kind: 'npc'; id: string } | { kind: 'business'; id: string };

export const PLAYER_PAYER_ID = 'player';

export type TxnRejectReason = 'invalid-amount' | 'duplicate' | 'insufficient-funds';

export interface WalletTxn {
  id: string;
  kind: 'debit' | 'credit';
  payerId: string;
  idempotencyKey: string;
  businessId: string;
  businessName: string;
  description: string;
  amountCents: number;
  balanceBeforeCents: number;
  balanceAfterCents: number;
  at: number;
  status: 'ok' | 'rejected';
  reason: TxnRejectReason | null;
}

export interface TxnRequest {
  businessId: string;
  businessName: string;
  description: string;
  amountCents: number;
  idempotencyKey: string;
}

export const toCents = (dollars: number): number => Math.round(dollars * 100);
export const toDollars = (cents: number): number => Math.round(cents) / 100;

export function balanceCentsOf(account: AccountRef): number {
  if (account.kind === 'player') return toCents(useGameStore.getState().playerCash);
  if (account.kind === 'bank') return toCents(useGameStore.getState().bankBalance);
  if (account.kind === 'business') return useCommerceStore.getState().balanceCents(account.id);
  return useNpcEconomyStore.getState().balanceCents(account.id);
}

function writeBalance(account: AccountRef, cents: number): void {
  if (account.kind === 'player') useGameStore.setState({ playerCash: toDollars(cents) });
  else if (account.kind === 'bank') useGameStore.setState({ bankBalance: toDollars(cents) });
  else if (account.kind === 'business') useCommerceStore.getState().setBalanceCents(account.id, cents);
  else useNpcEconomyStore.getState().setBalanceCents(account.id, cents);
}

function payerOf(account: AccountRef): string {
  if (account.kind === 'player') return PLAYER_PAYER_ID;
  if (account.kind === 'bank') return 'player-bank';
  if (account.kind === 'business') return `business:${account.id}`;
  return account.id;
}

export function decideDebit(
  balanceCents: number,
  amountCents: number,
  appliedKeys: readonly string[],
  idempotencyKey: string,
): TxnRejectReason | null {
  if (!Number.isInteger(amountCents) || amountCents <= 0) return 'invalid-amount';
  if (appliedKeys.includes(idempotencyKey)) return 'duplicate';
  if (balanceCents < amountCents) return 'insufficient-funds';
  return null;
}

let txnSeq = 0;

function record(
  account: AccountRef,
  kind: 'debit' | 'credit',
  req: TxnRequest,
  before: number,
  after: number,
  reason: TxnRejectReason | null,
): WalletTxn {
  txnSeq += 1;
  const txn: WalletTxn = {
    id: `T${Date.now().toString(36)}${txnSeq.toString(36)}`,
    kind,
    payerId: payerOf(account),
    idempotencyKey: req.idempotencyKey,
    businessId: req.businessId,
    businessName: req.businessName,
    description: req.description,
    amountCents: req.amountCents,
    balanceBeforeCents: before,
    balanceAfterCents: after,
    at: Date.now(),
    status: reason ? 'rejected' : 'ok',
    reason,
  };
  useBusinessStore.getState().logTransaction(txn);
  return txn;
}

export function debitAccount(account: AccountRef, req: TxnRequest): WalletTxn {
  const before = balanceCentsOf(account);
  const reason = decideDebit(before, req.amountCents, useBusinessStore.getState().appliedKeys, req.idempotencyKey);
  const after = reason ? before : before - req.amountCents;
  if (!reason) writeBalance(account, after);
  return record(account, 'debit', req, before, after, reason);
}

export function creditAccount(account: AccountRef, req: TxnRequest): WalletTxn {
  const before = balanceCentsOf(account);
  const invalid = !Number.isInteger(req.amountCents) || req.amountCents <= 0;
  const duplicate = useBusinessStore.getState().appliedKeys.includes(req.idempotencyKey);
  const reason: TxnRejectReason | null = invalid ? 'invalid-amount' : duplicate ? 'duplicate' : null;
  const after = reason ? before : before + req.amountCents;
  if (!reason) writeBalance(account, after);
  return record(account, 'credit', req, before, after, reason);
}

export function debitWallet(req: TxnRequest): WalletTxn {
  return debitAccount({ kind: 'player' }, req);
}

export function charge(req: TxnRequest): boolean {
  return debitWallet(req).status === 'ok';
}

export function walletBalanceCents(): number {
  return balanceCentsOf({ kind: 'player' });
}

export function describeRejection(reason: TxnRejectReason | null): string {
  switch (reason) {
    case 'insufficient-funds':
      return 'Not enough cash.';
    case 'duplicate':
      return 'This payment was already processed.';
    case 'invalid-amount':
      return 'Invalid amount.';
    default:
      return 'Payment failed.';
  }
}

export function debitUpTo(account: AccountRef, req: TxnRequest): WalletTxn | null {
  const take = Math.min(balanceCentsOf(account), req.amountCents);
  if (!Number.isInteger(take) || take <= 0) return null;
  return debitAccount(account, { ...req, amountCents: take });
}

export type TransferOutcome =
  | { ok: true }
  | { ok: false; reason: TxnRejectReason };

export function transferCash(
  from: AccountRef,
  to: AccountRef,
  req: Omit<TxnRequest, 'idempotencyKey'> & { idempotencyKey: string },
): TransferOutcome {
  const out = debitAccount(from, { ...req, idempotencyKey: `${req.idempotencyKey}:out` });
  if (out.status !== 'ok') return { ok: false, reason: out.reason ?? 'insufficient-funds' };
  const into = creditAccount(to, { ...req, idempotencyKey: `${req.idempotencyKey}:in` });
  if (into.status !== 'ok') return { ok: false, reason: into.reason ?? 'invalid-amount' };
  return { ok: true };
}
