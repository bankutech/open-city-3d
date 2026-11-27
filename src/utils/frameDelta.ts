/**
 * Clamps a frame delta in seconds to a safe non-negative range so clock resets
 * or non-finite values cannot explode damping exponentials or produce NaN poses.
 */
export function clampDelta(rawDelta: number, maxDelta = 0.05): number {
  if (!Number.isFinite(rawDelta) || rawDelta <= 0) return 0;
  return rawDelta < maxDelta ? rawDelta : maxDelta;
}
