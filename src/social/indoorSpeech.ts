export interface IndoorSpeechEntry {
    key: string;
    speakerName: string;
    role: string;
    text: string;
    x: number;
    y: number;
    z: number;
}

let activePlaceKey = '';
let entries: IndoorSpeechEntry[] = [];
const listeners = new Set<() => void>();

export function setIndoorSpeechEntries(placeKey: string, next: IndoorSpeechEntry[]): void {
    activePlaceKey = placeKey;
    entries = next;
    for (const l of listeners) l();
}

export function clearIndoorSpeech(placeKey?: string): void {
    if (placeKey && placeKey !== activePlaceKey) return;
    if (entries.length === 0 && activePlaceKey === '') return;
    activePlaceKey = '';
    entries = [];
    for (const l of listeners) l();
}

export function getIndoorSpeechSnapshot(): IndoorSpeechEntry[] {
    return entries;
}

export function subscribeIndoorSpeech(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
