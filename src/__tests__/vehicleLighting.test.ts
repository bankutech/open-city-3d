import { beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { instantiateCarModel } from '../vehicles/carModels';
import { computeAircraftHeadingYaw } from '../cityLife/AmbientLifeSystem';
import {
    computeAiTurnSignal,
    isLeftIndicatorLit,
    isRightIndicatorLit,
    nextTurnSignalAfterSteer,
} from '../vehicles/vehicleLighting';

describe('vehicle night lights and turn indicators', () => {
    beforeEach(() => {
        useGameStore.setState({
            activeVehicleId: null,
            headlightsOn: true,
            turnSignal: 'off',
            timeOfDay: 14,
            weather: 'clear',
        });
    });

    it('turns headlights on automatically when entering a car at night or in rain, and toggles cleanly', () => {
        useGameStore.getState().setTimeOfDay(22.5);
        useGameStore.getState().enterVehicle('car-downtown-apex');
        let s = useGameStore.getState();
        expect(s.activeVehicleId).toBe('car-downtown-apex');
        expect(s.headlightsOn).toBe(true);
        expect(s.vehicles['car-downtown-apex'].headlights).toBe(true);

        useGameStore.getState().toggleHeadlights();
        s = useGameStore.getState();
        expect(s.headlightsOn).toBe(false);
        expect(s.vehicles['car-downtown-apex'].headlights).toBe(false);

        useGameStore.getState().exitVehicle();
        useGameStore.getState().setTimeOfDay(13);
        useGameStore.getState().enterVehicle('car-downtown-viceroy');
        expect(useGameStore.getState().headlightsOn).toBe(false);
    });

    it('toggles left, right, and hazard indicators and resets on exit', () => {
        useGameStore.getState().enterVehicle('car-downtown-apex');
        useGameStore.getState().toggleTurnSignal('left');
        expect(useGameStore.getState().turnSignal).toBe('left');
        useGameStore.getState().toggleTurnSignal('left');
        expect(useGameStore.getState().turnSignal).toBe('off');
        useGameStore.getState().toggleTurnSignal('right');
        expect(useGameStore.getState().turnSignal).toBe('right');
        useGameStore.getState().toggleTurnSignal('hazard');
        expect(useGameStore.getState().turnSignal).toBe('hazard');
        useGameStore.getState().exitVehicle();
        expect(useGameStore.getState().turnSignal).toBe('off');
    });

    it('flashes only the selected indicator side or both sides for hazard', () => {
        const onT = 0.12;
        expect(isLeftIndicatorLit('left', onT)).toBe(true);
        expect(isRightIndicatorLit('left', onT)).toBe(false);
        expect(isLeftIndicatorLit('right', onT)).toBe(false);
        expect(isRightIndicatorLit('right', onT)).toBe(true);
        expect(isLeftIndicatorLit('hazard', onT)).toBe(true);
        expect(isRightIndicatorLit('hazard', onT)).toBe(true);
        expect(isLeftIndicatorLit('off', onT)).toBe(false);
    });

    it('auto-cancels turn indicators after steering out of a turn while preserving hazards', () => {
        const turning = nextTurnSignalAfterSteer('left', 0, 0.35);
        expect(turning.nextSignal).toBe('left');
        expect(turning.nextPeak).toBeCloseTo(0.35);

        const finished = nextTurnSignalAfterSteer('left', turning.nextPeak, 0.02);
        expect(finished.nextSignal).toBe('off');

        const haz = nextTurnSignalAfterSteer('hazard', 0.3, 0);
        expect(haz.nextSignal).toBe('hazard');
    });

    it('computes left vs right intersection indicator side for AI traffic movement axes', () => {
        expect(computeAiTurnSignal('z', 1, 'x', 1)).toBe('left');
        expect(computeAiTurnSignal('z', 1, 'x', -1)).toBe('right');
        expect(computeAiTurnSignal('x', 1, 'z', -1)).toBe('left');
        expect(computeAiTurnSignal('x', 1, 'z', 1)).toBe('right');
        expect(computeAiTurnSignal('x', 1, 'x', 1)).toBe('off');
    });

    it('captures Bulb, Lamp_Red, Lamp_Amber, and bounding extents on GLB car instances', () => {
        const root = new THREE.Group();
        const bulb = new THREE.MeshStandardMaterial({ name: 'Bulb', color: '#ffffff' });
        const lampRed = new THREE.MeshStandardMaterial({ name: 'Lamp_Red', color: '#aa0000' });
        const amber = new THREE.MeshStandardMaterial({ name: 'Lamp_Amber', color: '#ff9900' });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 4.6), [bulb, lampRed, amber]);
        root.add(mesh);

        const inst = instantiateCarModel(root, new THREE.Color('#2563eb'), 0, true);
        expect(inst.headlightMats).toHaveLength(1);
        expect(inst.taillightMats).toHaveLength(1);
        expect(inst.amberMats).toHaveLength(1);
        expect(inst.bounds.maxZ - inst.bounds.minZ).toBeCloseTo(4.6, 2);
        expect(inst.bounds.maxX - inst.bounds.minX).toBeCloseTo(2.1, 2);
    });

    it('orients +X-nose aircraft models nose-first along their velocity vector', () => {
        for (const [vx, vz] of [
            [0, 58],
            [0, -58],
            [42, 15],
            [-35, 22],
        ]) {
            const yaw = computeAircraftHeadingYaw(vx, vz);
            const noseX = Math.cos(yaw);
            const noseZ = -Math.sin(yaw);
            const len = Math.hypot(vx, vz);
            const dot = (noseX * vx + noseZ * vz) / len;
            expect(dot).toBeCloseTo(1, 5);
        }
    });
});
