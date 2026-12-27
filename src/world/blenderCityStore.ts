import { useSyncExternalStore } from 'react';

/**
 * Tiny reactive registry of runtime building/facility IDs whose Blender GLB
 * replacement is currently loaded and visible in the scene.
 *
 * Legacy shell components (LandmarkBuildings, CivicBuildings, CityFacilities)
 * subscribe via `useIsBlenderReplaced(id)` to hide duplicate visual geometry
 * ONLY once the real Blender GLB is ready — preserving fallbacks, proximity
 * prompts, doorways, and collision boxes 100%.
 */
const activeIds = new Set<string>();
const listeners = new Set<() => void>();

function notify() {
    for (const cb of listeners) cb();
}

export function setBlenderLocationActive(id: string, active: boolean): void {
    const has = activeIds.has(id);
    if (active && !has) {
        activeIds.add(id);
        notify();
    } else if (!active && has) {
        activeIds.delete(id);
        notify();
    }
}

export function isBlenderLocationActive(id: string): boolean {
    return activeIds.has(id);
}

export function getActiveBlenderLocationCount(): number {
    return activeIds.size;
}

export function clearActiveBlenderLocations(): void {
    if (activeIds.size === 0) return;
    activeIds.clear();
    notify();
}

export function useIsBlenderReplaced(id: string): boolean {
    return useSyncExternalStore(
        (cb) => {
            listeners.add(cb);
            return () => {
                listeners.delete(cb);
            };
        },
        () => activeIds.has(id),
        () => false,
    );
}
