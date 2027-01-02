// Collision strength is the normal component of speed normalized to 22 m/s.
export function conditionAfterImpact(condition: number, strength: number) {
    if (!Number.isFinite(strength) || strength <= 0.18) return condition;
    return Math.max(0, condition - Math.round(36 * Math.min(1, strength) ** 2));
}

export function tractionFactor(weather: string, condition: number) {
    const surface = weather === 'storm' || weather === 'heavy-rain' ? 0.73
        : weather === 'rain' ? 0.86 : 1;
    const damage = Math.max(0, 60 - condition) / 60;
    return surface * (1 - 0.18 * damage);
}
