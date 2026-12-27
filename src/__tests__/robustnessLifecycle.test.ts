import { describe, expect, it } from 'vitest';
import { RefCountedTemplateCache } from '../world/BlenderCityReplacement';
import { registerExternalColliders } from '../physics/cityCollision';
import { useGameStore } from '../store/useGameStore';

describe('FREECITY 09/10 — Robustness & resource lifecycle', () => {
    it('maintains zero leaked templates across two full stream-in/stream-out cycles and protects live meshes', () => {
        const disposed: string[] = [];
        const cache = new RefCountedTemplateCache<string>(2, (v) => disposed.push(v));

        for (let cycle = 0; cycle < 2; cycle++) {
            const t = cycle * 1000;
            cache.acquire('/a.glb', 'A', t + 1);
            cache.acquire('/b.glb', 'B', t + 2);
            // Overflow cache while A and B are active — neither may be disposed
            cache.acquire('/c.glb', 'C', t + 3);
            expect(cache.getRefCount('/a.glb')).toBe(1);
            expect(cache.getRefCount('/b.glb')).toBe(1);
            expect(cache.getRefCount('/c.glb')).toBe(1);

            cache.release('/a.glb', t + 4);
            cache.release('/b.glb', t + 5);
            cache.release('/c.glb', t + 6);
            expect(cache.getSize()).toBeLessThanOrEqual(2);
        }

        cache.clear();
        expect(cache.getSize()).toBe(0);
        expect(disposed.length).toBeGreaterThanOrEqual(2);
    });

    it('enforces bounded retry cooldown after simulated network failures', () => {
        const cache = new RefCountedTemplateCache<string>(4, () => {});
        const url = '/missing-asset.glb';
        expect(cache.canAttempt(url, 0)).toBe(true);
        cache.markInflight(url);
        expect(cache.isInflight(url)).toBe(true);
        expect(cache.canAttempt(url, 100)).toBe(false);
        cache.markFailed(url, 10_000, 100);
        expect(cache.isInflight(url)).toBe(false);
        expect(cache.canAttempt(url, 5_000)).toBe(false);
        expect(cache.canAttempt(url, 10_200)).toBe(true);
    });

    it('keeps registerExternalColliders strictly idempotent across repeat calls', () => {
        const sample = [
            { id: 'robust-test-proxy-1', minX: -900, maxX: -898, minZ: -900, maxZ: -898, maxY: 4 },
            { id: 'robust-test-proxy-2', minX: -895, maxX: -893, minZ: -900, maxZ: -898, maxY: 4 },
        ];
        const first = registerExternalColliders(sample);
        const second = registerExternalColliders(sample);
        expect(first).toBe(2);
        expect(second).toBe(0);
    });

    it('toggles WebGL context-loss recovery state cleanly', () => {
        useGameStore.getState().setWebglContextLost(true);
        expect(useGameStore.getState().webglContextLost).toBe(true);
        useGameStore.getState().setWebglContextLost(false);
        expect(useGameStore.getState().webglContextLost).toBe(false);
    });
});
