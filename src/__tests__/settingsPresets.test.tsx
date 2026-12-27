import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
vi.mock('zustand', async (importOriginal) => {
    const actual = await importOriginal<typeof import('zustand')>();
    return {
        ...actual,
        create: ((...args: unknown[]) => {
            const created = (actual.create as (...a: unknown[]) => unknown)(...args);
            if (typeof created === 'function' && !('getState' in created)) {
                return (fn: unknown) => {
                    const store = (created as (f: unknown) => ((s?: (st: unknown) => unknown) => unknown) & {
                        getState: () => unknown;
                    })(fn);
                    const hook = (sel?: (st: unknown) => unknown) => typeof sel === 'function' ? sel(store.getState()) : store.getState();
                    return Object.assign(hook, store);
                };
            }
            const store = created as ((s?: (st: unknown) => unknown) => unknown) & {
                getState: () => unknown;
            };
            const hook = (sel?: (st: unknown) => unknown) => typeof sel === 'function' ? sel(store.getState()) : store.getState();
            return Object.assign(hook, store);
        }) as typeof actual.create,
    };
});
import {
    DEFAULT_SETTINGS_STATE,
    QUALITY_PRESETS,
    migratePersistedGameState,
    sanitizePersistedSettings,
} from '../store/slices/settingsSlice';
import { useGameStore } from '../store/useGameStore';
import { SettingsMenu } from '../ui/SettingsMenu';

describe('graphics quality presets and persistence', () => {
    afterEach(() => {
        useGameStore.setState({
            ...DEFAULT_SETTINGS_STATE,
            isPaused: false,
        });
    });

    it('applies LOW, MEDIUM, HIGH, and ULTRA presets with distinct settings', () => {
        const store = useGameStore.getState();

        store.applyQualityPreset('LOW');
        let s = useGameStore.getState();
        expect(s.quality).toBe('LOW');
        expect(s.shadowsEnabled).toBe(false);
        expect(s.antiAliasing).toBe(false);
        expect(s.renderScale).toBe(QUALITY_PRESETS.LOW.renderScale);
        expect(s.renderDistance).toBe(QUALITY_PRESETS.LOW.renderDistance);
        expect(s.fpsLimit).toBe(30);
        expect(s.autoQuality).toBe(false);

        store.applyQualityPreset('MEDIUM');
        s = useGameStore.getState();
        expect(s.quality).toBe('MEDIUM');
        expect(s.shadowsEnabled).toBe(true);
        expect(s.renderScale).toBe(QUALITY_PRESETS.MEDIUM.renderScale);

        store.applyQualityPreset('ULTRA');
        s = useGameStore.getState();
        expect(s.quality).toBe('ULTRA');
        expect(s.reflectionsEnabled).toBe(true);
        expect(s.motionBlur).toBe(true);
        expect(s.renderScale).toBe(QUALITY_PRESETS.ULTRA.renderScale);
        expect(s.renderDistance).toBe(QUALITY_PRESETS.ULTRA.renderDistance);

        store.applyQualityPreset('HIGH');
        s = useGameStore.getState();
        expect(s.quality).toBe('HIGH');
        expect(s.renderScale).toBe(1.0);
        expect(s.reflectionsEnabled).toBe(false);
    });

    it('preserves autoQuality when preset is triggered automatically', () => {
        useGameStore.getState().updateSettings({ autoQuality: true });
        useGameStore.getState().applyQualityPreset('LOW', true);
        expect(useGameStore.getState().quality).toBe('LOW');
        expect(useGameStore.getState().autoQuality).toBe(true);

        useGameStore.getState().applyQualityPreset('MEDIUM', false);
        expect(useGameStore.getState().quality).toBe('MEDIUM');
        expect(useGameStore.getState().autoQuality).toBe(false);
    });

    it('preserves valid quality tiers during migration and sanitization', () => {
        for (const tier of ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'] as const) {
            const migrated = migratePersistedGameState(
                { quality: tier, renderScale: 0.75, autoQuality: true, shadowsEnabled: false, antiAliasing: false },
                2,
            );
            expect(migrated.quality).toBe(tier);
            expect(migrated.renderScale).toBe(0.75);
            expect(migrated.autoQuality).toBe(true);
            expect(migrated.shadowsEnabled).toBe(false);
            expect(migrated.antiAliasing).toBe(false);

            const sanitized = sanitizePersistedSettings(
                { quality: tier, renderScale: 0.75, autoQuality: true, shadowsEnabled: false, antiAliasing: false },
                useGameStore.getState(),
            );
            expect(sanitized.quality).toBe(tier);
            expect(sanitized.renderScale).toBe(0.75);
            expect(sanitized.autoQuality).toBe(true);
            expect(sanitized.shadowsEnabled).toBe(false);
            expect(sanitized.antiAliasing).toBe(false);
        }

        const invalidMigrated = migratePersistedGameState({ quality: 'INVALID', renderScale: 0.1 }, 1);
        expect(invalidMigrated.quality).toBe('HIGH');
        expect(invalidMigrated.renderScale).toBe(0.5);
        expect(invalidMigrated.tutorialDismissed).toBe(false);
    });

    it('renders selectable LOW/MEDIUM/HIGH/ULTRA preset buttons in SettingsMenu', () => {
        useGameStore.setState({ isPaused: true, quality: 'LOW', renderScale: 0.75, autoQuality: true });
        const html = renderToStaticMarkup(<SettingsMenu />);
        expect(html).not.toContain('High Quality Mode (Locked)');
        expect(html).toContain('aria-label="Graphics quality presets"');
        expect(html).toContain('>LOW<');
        expect(html).toContain('>MEDIUM<');
        expect(html).toContain('>HIGH<');
        expect(html).toContain('>ULTRA<');
        expect(html).toContain('Adaptive Auto-Quality');
        expect(html).toContain('75%');
    });
});
