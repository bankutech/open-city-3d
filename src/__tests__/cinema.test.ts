import { describe, expect, it, vi } from 'vitest';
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
import * as THREE from 'three';
import { CINEMA_FOOTPRINT, CINEMA_OCCUPIED_PATRONS, CINEMA_QUICK_SPOTS, CINEMA_ROWS, CINEMA_SCREEN_CENTER_Y, CINEMA_SCREEN_HEIGHT, CINEMA_SCREEN_WIDTH, CINEMA_SCREEN_Z, computeCinemaScreenPitch, getCinemaFloorY, } from '../interiors/cinemaLayout';
import { computeSeatedCinemaPose } from '../interiors/cinemaCamera';
import { computeContainFitScale } from '../interiors/CinemaScreen';
import { getCinemaQualityConfig } from '../interiors/cinemaQuality';
import { getBuildingSeats } from '../utils/seating';
import { isCityAudioMutedForVideo, useGameStore } from '../store/useGameStore';
describe('Grand Cinema real auditorium layout, seating & controls', () => {
    it('provides 106 stadium-raked seats with center & side aisles and exact 16:9 screen proportions', () => {
        const totalSeats = CINEMA_ROWS.reduce((acc, r) => acc + r.seatXs.length, 0);
        expect(totalSeats).toBe(106);
        expect(totalSeats).toBeGreaterThanOrEqual(80);
        expect(totalSeats).toBeLessThanOrEqual(120);
        expect(CINEMA_SCREEN_WIDTH / CINEMA_SCREEN_HEIGHT).toBeCloseTo(16 / 9, 4);
        expect(CINEMA_FOOTPRINT.height).toBeGreaterThanOrEqual(12);
        expect(CINEMA_FOOTPRINT.depth).toBeGreaterThanOrEqual(40);
    });
    it('rises smoothly across stadium rows, stepped center/side aisles, and rear grand stairs', () => {
        expect(getCinemaFloorY(0, 18.2)).toBe(0);
        expect(getCinemaFloorY(-15.0, 0)).toBe(0);
        expect(getCinemaFloorY(15.0, 0)).toBe(0);
        let prevY = -1;
        for (const row of CINEMA_ROWS) {
            const tierY = getCinemaFloorY(row.seatXs[2], row.standZ);
            expect(tierY).toBeCloseTo(row.y, 4);
            expect(tierY).toBeGreaterThan(prevY);
            prevY = tierY;
        }
        for (const aisleX of [0, -8.2, 8.2]) {
            const frontY = getCinemaFloorY(aisleX, -11.4);
            const midY = getCinemaFloorY(aisleX, -1.2);
            const backY = getCinemaFloorY(aisleX, 9.0);
            expect(frontY).toBe(0);
            expect(midY).toBeGreaterThan(0.9);
            expect(backY).toBeCloseTo(2.56, 3);
        }
        expect(getCinemaFloorY(0, 9.4)).toBeCloseTo(2.56, 3);
        expect(getCinemaFloorY(0, 11.5)).toBeCloseTo(1.28, 3);
        expect(getCinemaFloorY(0, 13.6)).toBe(0);
    });
    it('excludes patron-occupied seats from interactive player seating and matches tier elevations', () => {
        const seats = getBuildingSeats('grand-cinema', 1);
        const cinemaSeats = seats.filter((s) => s.id.startsWith('cinema-') && !s.id.startsWith('cinema-foyer'));
        expect(cinemaSeats).toHaveLength(106 - CINEMA_OCCUPIED_PATRONS.length);
        for (const s of cinemaSeats) {
            const rowIdx = Number(s.id.split('-')[1]);
            const expectedRow = CINEMA_ROWS[rowIdx];
            expect(s.y).toBeCloseTo(expectedRow.y, 4);
            expect(getCinemaFloorY(s.x, s.standZ)).toBeCloseTo(expectedRow.y, 4);
        }
    });
    it('computes upward viewing pitch toward screen center and updates theater store controls cleanly', () => {
        const frontPitch = computeCinemaScreenPitch(1.26, -9.85);
        const vipPitch = computeCinemaScreenPitch(3.78, 7.7);
        expect(frontPitch).toBeLessThan(vipPitch);
        expect(frontPitch).toBeLessThan(0);
        const store = useGameStore.getState();
        store.setCinemaLightingMode('intermission');
        expect(useGameStore.getState().cinemaLightingMode).toBe('intermission');
        store.toggleCinemaCurtains();
        expect(useGameStore.getState().cinemaCurtainsOpen).toBe(false);
        store.setCinemaScreenMode('dusk-reel');
        expect(useGameStore.getState().cinemaScreenMode).toBe('dusk-reel');
        store.toggleCinemaSnacks();
        expect(useGameStore.getState().cinemaHasSnacks).toBe(true);
        const vipSpot = CINEMA_QUICK_SPOTS.find((q) => q.id === 'vip')!;
        store.navigateCinemaSpot(vipSpot.pos, vipSpot.yaw, vipSpot.seatId);
        expect(useGameStore.getState().interiorWaypoint?.seatId).toBe(vipSpot.seatId);
    });
    it('aligns seated VIP Row J-6 camera centered on screen midpoint above headrests with up=(0,1,0) and FOV in 50..60', () => {
        const seats = getBuildingSeats('grand-cinema', 1);
        const vipJ6 = seats.find((s) => s.id === 'cinema-8-5')!;
        expect(vipJ6).toBeDefined();
        const screenPos = new THREE.Vector3(0, CINEMA_SCREEN_CENTER_Y, CINEMA_SCREEN_Z);
        const screenNorm = new THREE.Vector3(0, 0, 1);
        const thirdPerson = computeSeatedCinemaPose({
            seat: vipJ6,
            perspective: 'third-person',
            screenPosition: screenPos,
            screenNormal: screenNorm,
        });
        const firstPerson = computeSeatedCinemaPose({
            seat: vipJ6,
            perspective: 'first-person',
            screenPosition: screenPos,
            screenNormal: screenNorm,
        });
        expect(thirdPerson.position.x).toBeCloseTo(0, 4);
        expect(firstPerson.position.x).toBeCloseTo(0, 4);
        expect(thirdPerson.target.distanceTo(screenPos)).toBeLessThan(0.01);
        expect(firstPerson.target.distanceTo(screenPos)).toBeLessThan(0.01);
        expect(thirdPerson.position.y).toBeGreaterThan(vipJ6.y + 1.36);
        expect(firstPerson.position.y).toBeGreaterThan(vipJ6.y + 1.36);
        expect(thirdPerson.position.z).toBeLessThan(9.1);
        expect(firstPerson.position.z).toBeLessThan(vipJ6.z);
        expect(thirdPerson.up.toArray()).toEqual([0, 1, 0]);
        expect(thirdPerson.fov).toBeGreaterThanOrEqual(50);
        expect(thirdPerson.fov).toBeLessThanOrEqual(60);
    });
    it('uses contain-style aspect fitting without stretching or cropping and scales quality tiers properly', () => {
        expect(computeContainFitScale(1920, 1080)).toEqual([1, 1, 1]);
        const pillarbox = computeContainFitScale(1024, 768);
        expect(pillarbox[0]).toBeCloseTo((4 / 3) / (16 / 9), 4);
        expect(pillarbox[1]).toBe(1);
        const scope = computeContainFitScale(2390, 1000);
        expect(scope[0]).toBe(1);
        expect(scope[1]).toBeCloseTo((16 / 9) / 2.39, 4);
        const low = getCinemaQualityConfig('LOW');
        const med = getCinemaQualityConfig('MEDIUM');
        const high = getCinemaQualityConfig('HIGH');
        expect(low.shadowMapSize).toBe(512);
        expect(med.shadowMapSize).toBe(1024);
        expect(high.shadowMapSize).toBe(2048);
        expect(low.enableAreaLight).toBe(false);
        expect(med.enableAreaLight).toBe(true);
        expect(low.maxHouseLights).toBeLessThan(med.maxHouseLights);
        expect(med.maxHouseLights).toBeLessThan(high.maxHouseLights);
        expect(low.glowIntensity).toBeLessThan(high.glowIntensity);
    });
    it('keeps YouTube video audio enabled by default while silencing background city audio', () => {
        vi.useFakeTimers();
        try {
            useGameStore.setState({ activeInteriorId: null, transitionLabel: null, cinemaMuted: true });
            const state = useGameStore.getState();
            state.enterBuilding('grand-cinema');
            vi.advanceTimersByTime(500);
            expect(useGameStore.getState().activeInteriorId).toBe('grand-cinema');
            expect(useGameStore.getState().cinemaMuted).toBe(false);
            expect(isCityAudioMutedForVideo(useGameStore.getState())).toBe(true);
        }
        finally {
            vi.useRealTimers();
        }
    });
});
