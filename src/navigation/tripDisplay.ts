export function tripSummary(metres: number, seconds: number) {
    const distance = Math.max(0, Math.round(metres));
    const duration = Math.max(0, Math.round(seconds));
    const km = (distance / 1000).toFixed(1);
    const minutes = Math.round(duration / 60);
    const place = distance < 1000 ? distance + ' m' : km + ' km';
    const time = duration < 60 ? duration + ' s' : minutes + ' min';
    return place + ' · ' + time;
}

export function minimapZoom(speedKmh: number) {
    // Preserve the walking scale until the vehicle leaves parking speeds.
    const fraction = Math.min(1, Math.max(0, (Math.abs(speedKmh) - 15) / 105));
    return 0.42 - 0.22 * fraction;
}
