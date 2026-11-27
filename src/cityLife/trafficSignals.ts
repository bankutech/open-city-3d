export type SignalColor = 'green' | 'yellow' | 'red';

const CYCLE_DURATION = 26;

export function getTrafficSignalPhase(timeSec: number, axis: 'x' | 'z'): SignalColor {
  const t = ((timeSec % CYCLE_DURATION) + CYCLE_DURATION) % CYCLE_DURATION;
  if (axis === 'x') {
    if (t < 10.5) return 'green';
    if (t < 12.8) return 'yellow';
    return 'red';
  } else {
    if (t < 13.0) return 'red';
    if (t < 23.5) return 'green';
    return 'yellow';
  }
}
