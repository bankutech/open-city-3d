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
import { CITY_TOKENS } from '../world/CityCollectibles';
import { clampHarborWaterPos } from '../world/HarborSpeedboat';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { WATER_START_Z } from '../config/cityLayout';
import { HOLOGRAM_MODES, useGameStore } from '../store/useGameStore';
import { computeSunDirection, getAtmospherePalette } from '../world/AtmosphereSystem';
import { formatClock24h } from '../ui/HUD';
import { answerAiLabQuery } from '../ui/InteractiveActivities';
import { WebsiteBrowserModal } from '../ui/WebsiteBrowserModal';
import { FullMapModal } from '../ui/FullMapModal';
import { getCityBlueprint } from '../world/cityData';
import { findNearestSeat, getBuildingSeats, getOutdoorSeats } from '../utils/seating';
import { resolveInteriorCollision } from '../interiors/architecture';
describe('Open City upgrades & progression features', () => {
    afterEach(() => {
        useGameStore.setState({
            introPlaying: true,
            isMapOpen: false,
            websiteOverlay: null,
            hologramMode: 'overview',
            personalHqFloor: 1,
            collectedTokens: [],
            visitedLandmarks: [],
            rewardToast: null,
            ridingFerris: false,
            boatingActive: false,
            photoMode: false,
        });
    });
    it('cycles through all 4 hologram showcase modes cleanly', () => {
        const visited: string[] = [];
        for (let i = 0; i < HOLOGRAM_MODES.length; i++) {
            visited.push(useGameStore.getState().hologramMode);
            useGameStore.getState().cycleHologramMode();
        }
        expect(visited).toEqual(['overview', 'stack', 'projects', 'honors']);
        expect(useGameStore.getState().hologramMode).toBe('overview');
    });
    it('supports Personal HQ Floor 1, Floor 25, and Floor 30 Skydeck transitions', () => {
        const store = useGameStore.getState();
        store.setPersonalHqFloor(25);
        expect(useGameStore.getState().personalHqFloor).toBe(25);
        store.setPersonalHqFloor(30);
        expect(useGameStore.getState().personalHqFloor).toBe(30);
    });
    it('places all 8 collectible Dev Tokens clear of building cores and unlocks Turbo on 8/8', () => {
        expect(CITY_TOKENS).toHaveLength(8);
        for (const tok of CITY_TOKENS) {
            for (const dest of BUILDING_DESTINATIONS) {
                const halfW = dest.size[0] * 0.5;
                const halfD = dest.size[2] * 0.5;
                const insideBuilding = Math.abs(tok.position[0] - dest.position[0]) < halfW &&
                    Math.abs(tok.position[2] - dest.position[2]) < halfD;
                expect(insideBuilding).toBe(false);
            }
            useGameStore.getState().collectToken(tok.id, tok.label);
        }
        const s = useGameStore.getState();
        expect(s.collectedTokens).toHaveLength(8);
        expect(s.rewardToast).toContain('ALL 8 DEV TOKENS COLLECTED');
    });
    it('clamps Harbor Speedboat outside marina piers, shoreline, and Bayview Island seawalls', () => {
        const [, zShore] = clampHarborWaterPos(0, WATER_START_Z - 40);
        expect(zShore).toBeGreaterThanOrEqual(WATER_START_Z + 9);
        const [xPier, zPier] = clampHarborWaterPos(180, 620);
        expect(Math.abs(xPier - 180) >= 7.4 || zPier >= 658).toBe(true);
        const [xBay, zBay] = clampHarborWaterPos(-300, 820);
        expect(Math.hypot(xBay + 300, zBay - 820)).toBeGreaterThanOrEqual(111.5);
    });
    it('answers AI Lab engineering queries using real portfolio & architecture data', () => {
        expect(answerAiLabQuery('Bodha AI pricing')).toContain('Bodha AI');
        expect(answerAiLabQuery('Open City 3D NPC architecture')).toContain('React Three Fiber');
        expect(answerAiLabQuery('Python SQL stack')).toContain('PostgreSQL');
        expect(answerAiLabQuery('Accemberg intern')).toContain('Accemberg');
        expect(answerAiLabQuery('hackathons and awards')).toContain('Make-A-Thon');
    });
    it('renders interactive Gaming Arcade, Soundstage Synth, AI Lab, Cinema, and Passport Map cleanly', () => {
        for (const kind of ['gaming', 'soundstage', 'ai-lab', 'cinema'] as const) {
            useGameStore.setState({
                introPlaying: false,
                websiteOverlay: { title: 'Interactive Venue', subtitle: kind, kind },
            });
            const html = renderToStaticMarkup(<WebsiteBrowserModal />);
            expect(html).toContain('role="dialog"');
        }
        useGameStore.setState({
            introPlaying: false,
            websiteOverlay: null,
            isMapOpen: true,
            visitedLandmarks: ['personal-hq', 'ai-research-center'],
            collectedTokens: ['tok-downtown'],
        });
        const mapHtml = renderToStaticMarkup(<FullMapModal />);
        expect(mapHtml).toContain('PASSPORT: 2/11 LANDMARKS');
        expect(mapHtml).toContain('1/8 TOKENS');
        expect(mapHtml).toContain('Ferris Wheel');
        expect(mapHtml).toContain('Harbor Boat');
        expect(mapHtml).toContain('Suburbs');
    });
    it('computes continuous 24h Sunrise, Daylight, Sunset, and Night atmosphere palettes and clock formatting', () => {
        const sunrise = getAtmospherePalette(6.25, 'clear');
        const noon = getAtmospherePalette(12.5, 'clear');
        const sunset = getAtmospherePalette(18.05, 'clear');
        const night = getAtmospherePalette(23.5, 'clear');
        expect(sunrise.warmthFactor).toBeGreaterThan(0.9);
        expect(sunset.warmthFactor).toBeGreaterThan(0.9);
        expect(noon.warmthFactor).toBeLessThan(0.15);
        expect(night.nightFactor).toBeGreaterThan(0.95);
        expect(sunrise.horizon.r).toBeGreaterThan(sunrise.horizon.b);
        expect(sunset.horizon.r).toBeGreaterThan(sunset.horizon.b);
        const sunEast = computeSunDirection(6.25);
        const sunNoon = computeSunDirection(12.25);
        const sunWest = computeSunDirection(18.25);
        expect(sunEast.x).toBeGreaterThan(0.5);
        expect(sunNoon.y).toBeGreaterThan(0.75);
        expect(sunWest.x).toBeLessThan(-0.5);
        useGameStore.getState().setTimeOfDay(-2);
        expect(useGameStore.getState().timeOfDay).toBe(22);
        useGameStore.getState().setTimeOfDay(26.5);
        expect(useGameStore.getState().timeOfDay).toBeCloseTo(2.5, 5);
        expect(formatClock24h(6.25)).toMatchObject({ clock: '06:15', label: 'SUNRISE' });
        expect(formatClock24h(18.05)).toMatchObject({ clock: '18:03', label: 'SUNSET' });
        expect(formatClock24h(23.5)).toMatchObject({ clock: '23:30', label: 'NIGHT' });
    });
    it('provides reachable indoor/outdoor seats, safe stand-up coordinates, crouch state, and outward building exit yaw', () => {
        const hq1Seats = getBuildingSeats('personal-hq', 1);
        const hq25Seats = getBuildingSeats('personal-hq', 25);
        const hq30Seats = getBuildingSeats('personal-hq', 30);
        expect(hq1Seats.length).toBeGreaterThanOrEqual(4);
        expect(hq25Seats.length).toBeGreaterThanOrEqual(3);
        expect(hq30Seats.length).toBeGreaterThanOrEqual(3);
        const sofaHit = findNearestSeat(-8.0, 2.0, hq1Seats, 2.35);
        expect(sofaHit).not.toBeNull();
        expect(sofaHit?.label).toBe('SOFA');
        const [sx, sz] = resolveInteriorCollision(sofaHit!.standX, sofaHit!.standZ, 0.38);
        expect(Math.hypot(sx - sofaHit!.x, sz - sofaHit!.z)).toBeGreaterThan(0.5);
        const outdoorSeats = getOutdoorSeats(getCityBlueprint().props);
        expect(outdoorSeats.some((s) => s.label === 'PARK BENCH')).toBe(true);
        expect(outdoorSeats.some((s) => s.label === 'CAFE CHAIR')).toBe(true);
        const store = useGameStore.getState();
        store.toggleCrouch();
        expect(useGameStore.getState().isCrouching).toBe(true);
        store.setSeatedLabel('SOFA');
        expect(useGameStore.getState().seatedLabel).toBe('SOFA');
        vi.useFakeTimers();
        try {
            store.enterBuilding('personal-hq');
            vi.advanceTimersByTime(500);
            expect(useGameStore.getState().activeInteriorId).toBe('personal-hq');
            expect(useGameStore.getState().isCrouching).toBe(false);
            expect(useGameStore.getState().seatedLabel).toBeNull();
            useGameStore.getState().exitBuilding();
            vi.advanceTimersByTime(500);
            const afterExit = useGameStore.getState();
            const dest = BUILDING_DESTINATIONS.find((d) => d.id === 'personal-hq')!;
            const expectedYaw = Math.atan2(dest.entranceOffset[0] * 1.32, dest.entranceOffset[1] * 1.32);
            expect(afterExit.activeInteriorId).toBeNull();
            expect(afterExit.activePrompt).toBeNull();
            expect(afterExit.teleportTarget?.cameraYaw).toBeCloseTo(expectedYaw, 5);
        }
        finally {
            vi.useRealTimers();
        }
    });
});
