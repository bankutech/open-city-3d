
export const STUNT_MIN_SPEED_KMH = 25;
export const DRIFT_POINTS_PER_SEC = 40;
export const CHAIN_STEP_SEC = 1.5;
export const CHAIN_MAX_MULT = 8;
export const COMBO_GRACE_SEC = 2.5;
export const BANK_MIN_SEC = 1.0;
export const CARNAGE_POINTS_PER_HIT = 150;

export interface StuntState {
  chainSec: number;
  unbanked: number;
  multiplier: number;
  graceLeft: number;
  banked: number;
}

export type StuntEvent =
  | { kind: 'bank'; points: number; multiplier: number; title: string }
  | { kind: 'wreck'; lost: number; title: string }
  | { kind: 'carnage'; points: number; hits: number; title: string };

export interface StuntInput {
  dt: number;
  speedKmh: number;
  drifting: boolean;
  pedHits: number;
}

export function createStuntState(): StuntState {
  return { chainSec: 0, unbanked: 0, multiplier: 1, graceLeft: 0, banked: 0 };
}

export function chainMultiplier(chainSec: number): number {
  const steps = Math.floor(chainSec / CHAIN_STEP_SEC);
  return Math.min(CHAIN_MAX_MULT, 1 + steps);
}

export function stuntTitle(multiplier: number): string {
  if (multiplier >= CHAIN_MAX_MULT) return 'UNHINGED';
  if (multiplier >= 6) return 'INSANE';
  if (multiplier >= 4) return 'SIDEWAYS';
  if (multiplier >= 2) return 'SLIDE';
  return 'SCRAPE';
}

function bankChain(state: StuntState, events: StuntEvent[]): void {
  if (state.chainSec >= BANK_MIN_SEC && state.unbanked > 0) {
    const points = Math.round(state.unbanked);
    state.banked += points;
    events.push({ kind: 'bank', points, multiplier: state.multiplier, title: stuntTitle(state.multiplier) });
  }
  state.chainSec = 0;
  state.unbanked = 0;
  state.multiplier = 1;
  state.graceLeft = 0;
}

export function stepStunt(state: StuntState, input: StuntInput): { state: StuntState; events: StuntEvent[] } {
  const events: StuntEvent[] = [];
  const dt = Math.max(0, input.dt);
  const drifting = input.drifting && input.speedKmh >= STUNT_MIN_SPEED_KMH;

  if (input.pedHits > 0) {
    const lost = Math.round(state.unbanked);
    const hadChain = state.chainSec > 0;
    if (hadChain) {
      events.push({ kind: 'wreck', lost, title: stuntTitle(state.multiplier) });
    }
    state.chainSec = 0;
    state.unbanked = 0;
    state.multiplier = 1;
    state.graceLeft = 0;
    const carnage = CARNAGE_POINTS_PER_HIT * input.pedHits;
    state.banked += carnage;
    events.push({ kind: 'carnage', points: carnage, hits: input.pedHits, title: 'CARNAGE' });
  }

  if (drifting) {
    state.chainSec += dt;
    state.multiplier = chainMultiplier(state.chainSec);
    state.unbanked += DRIFT_POINTS_PER_SEC * state.multiplier * dt;
    state.graceLeft = COMBO_GRACE_SEC;
  } else if (state.chainSec > 0) {
    state.graceLeft -= dt;
    if (state.graceLeft <= 0) {
      bankChain(state, events);
    }
  }

  return { state, events };
}

export function flushStunt(state: StuntState): StuntEvent[] {
  const events: StuntEvent[] = [];
  if (state.chainSec > 0) bankChain(state, events);
  return events;
}
