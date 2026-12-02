export type SignalColor = 'green' | 'yellow' | 'red';
export const SIGNAL_CYCLE_DURATION = 28;
export function getTrafficSignalPhase(timeSec: number, axis: 'x' | 'z'): SignalColor {
    const t = ((timeSec % SIGNAL_CYCLE_DURATION) + SIGNAL_CYCLE_DURATION) % SIGNAL_CYCLE_DURATION;
    if (axis === 'x') {
        if (t < 10.5)
            return 'green';
        if (t < 13.0)
            return 'yellow';
        return 'red';
    }
    if (t < 14.0)
        return 'red';
    if (t < 24.5)
        return 'green';
    if (t < 27.0)
        return 'yellow';
    return 'red';
}
