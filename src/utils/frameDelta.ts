export function clampDelta(rawDelta: number, maxDelta = 0.05): number {
    if (!Number.isFinite(rawDelta) || rawDelta <= 0)
        return 0;
    return rawDelta < maxDelta ? rawDelta : maxDelta;
}
