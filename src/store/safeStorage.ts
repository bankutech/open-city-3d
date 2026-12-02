export function resolveSafeStorage(probeKey = '__open-city-storage-probe'): Storage {
    const candidates: Storage[] = [];
    if (typeof window !== 'undefined' && window.localStorage) {
        candidates.push(window.localStorage);
    }
    if (typeof localStorage !== 'undefined' && !candidates.includes(localStorage)) {
        candidates.push(localStorage);
    }
    for (const candidate of candidates) {
        try {
            candidate.setItem(probeKey, '1');
            candidate.removeItem(probeKey);
            return candidate;
        }
        catch {
            // Unavailable, disabled, or quota-blocked storage
        }
    }
    const mem = new Map<string, string>();
    return {
        get length() {
            return mem.size;
        },
        clear: () => mem.clear(),
        getItem: (k: string) => mem.get(k) ?? null,
        key: (i: number) => Array.from(mem.keys())[i] ?? null,
        removeItem: (k: string) => {
            mem.delete(k);
        },
        setItem: (k: string, v: string) => {
            mem.set(k, v);
        },
    };
}
