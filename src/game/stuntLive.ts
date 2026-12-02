import { createStuntState, flushStunt, stepStunt, type StuntEvent, type StuntState, type StuntInput } from './stuntScoring';

export const STUNT_CALLOUT_MS = 2400;

export interface StuntCallout {
  event: StuntEvent;
  raisedAt: number;
  id: number;
}

export const liveStunt: {
  state: StuntState;
  callout: StuntCallout | null;
  nextCalloutId: number;
} = {
  state: createStuntState(),
  callout: null,
  nextCalloutId: 1,
};

function raise(events: StuntEvent[]): void {
  const now = performance.now();
  for (const event of events) {
    liveStunt.callout = { event, raisedAt: now, id: liveStunt.nextCalloutId++ };
  }
}

export function tickStunt(input: StuntInput): void {
  const { events } = stepStunt(liveStunt.state, input);
  raise(events);
}

export function endStuntRun(): void {
  if (liveStunt.state.chainSec <= 0) return;
  raise(flushStunt(liveStunt.state));
}

export function visibleCallout(now: number): StuntCallout | null {
  const c = liveStunt.callout;
  if (!c || now - c.raisedAt >= STUNT_CALLOUT_MS) return null;
  return c;
}
