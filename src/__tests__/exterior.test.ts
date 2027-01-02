import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { lookAhead, shadowRange, updateExterior } from '../rendering/exterior';

describe('streamed exteriors', () => {
    it('restores dry materials and keeps authored emission intact', () => {
        const stone = new THREE.MeshStandardMaterial({ name: 'FC_A_paver', roughness: 0.9 });
        const lamp = new THREE.MeshStandardMaterial({ name: 'FC_A_light' });
        const sign = new THREE.MeshStandardMaterial({ name: 'illuminated sign', emissive: 0xff4400 });
        const glass = new THREE.MeshStandardMaterial({ name: 'Tinted glazing' });
        const group = new THREE.Group();
        const wall = new THREE.Mesh(new THREE.BoxGeometry(), [stone, lamp, sign]);
        const window = new THREE.Mesh(new THREE.BoxGeometry(), glass);
        group.add(wall, window);
        updateExterior(group, true, 23, 1);
        updateExterior(group, true, 23, 1);
        expect(stone.color.r).toBeCloseTo(0.68);
        expect(stone.roughness).toBeCloseTo(0.29);
        expect(lamp.emissiveIntensity).toBeGreaterThan(1);
        expect(sign.emissive.getHex()).toBe(0xff4400);
        expect(wall.castShadow).toBe(true);
        expect(window.castShadow).toBe(false);
        expect(glass.roughness).toBeLessThan(0.3);
        updateExterior(group, false, 12, 0);
        expect(stone.color.r).toBe(1);
        expect(stone.roughness).toBe(0.9);
        expect(lamp.emissiveIntensity).toBe(0);
        expect(wall.castShadow).toBe(false);
    });

    it('limits prefetch and respects shadow settings', () => {
        expect(lookAhead(20, 0, 0.5)).toEqual([72, 0]);
        expect(lookAhead(500, 30, 0.5)).toEqual([0, 0]);
        expect(lookAhead(0, 0, 0)).toEqual([0, 0]);
        expect(shadowRange('LOW', true)).toBe(0);
        expect(shadowRange('ULTRA', false)).toBe(0);
        expect(shadowRange('ULTRA', true)).toBeGreaterThan(shadowRange('HIGH', true));
    });
});
