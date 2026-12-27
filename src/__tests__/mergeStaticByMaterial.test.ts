import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { mergeStaticGroupByMaterial } from '../world/mergeStaticByMaterial';

describe('FREECITY R2 02/10 — Static material-batch merger', () => {
    it('merges opaque meshes sharing a material while preserving transparent glass ordering', () => {
        const root = new THREE.Group();
        const brickMat = new THREE.MeshStandardMaterial({ color: '#9a3412' });
        const glassMat = new THREE.MeshPhysicalMaterial({ color: '#a5f3fc', transparent: true, opacity: 0.35 });

        for (let i = 0; i < 20; i++) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), brickMat);
            m.position.set(i * 2, 0, 0);
            root.add(m);
        }
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), glassMat);
        glass.position.set(0, 1.5, 2);
        root.add(glass);

        const { group, stats } = mergeStaticGroupByMaterial(root);
        expect(stats.meshesBefore).toBe(21);
        expect(stats.meshesAfter).toBe(2); // 1 merged brick + 1 separate glass
        expect(stats.mergedBuckets).toBe(1);
        expect(stats.keptSeparate).toBe(1);
        expect(group.children.length).toBe(2);
    });
});
