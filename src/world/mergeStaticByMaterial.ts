import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface MergeStats {
    meshesBefore: number;
    meshesAfter: number;
    mergedBuckets: number;
    keptSeparate: number;
}

/**
 * Safely merges compatible opaque static meshes inside a loaded GLTF scene
 * grouped strictly by `material.uuid` — collapsing thousands of draw calls
 * down to a handful while preserving:
 * - World transforms (baked into each geometry copy)
 * - Exact material PBR maps, polygonOffset, roughness/metalness
 * - Transparent / glass / double-sided-alpha draw ordering (never merged)
 * - Original source geometries untouched (cloned copies disposed after merge)
 */
export function mergeStaticGroupByMaterial(
    root: THREE.Group,
    opts: { castShadow?: boolean; receiveShadow?: boolean } = {},
): { group: THREE.Group; stats: MergeStats } {
    root.updateMatrixWorld(true);
    const buckets = new Map<string, { material: THREE.Material; geos: THREE.BufferGeometry[] }>();
    const keptSeparate: THREE.Mesh[] = [];
    let meshesBefore = 0;

    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
        meshesBefore++;
        const mat = Array.isArray(obj.material) ? null : obj.material;
        const pos = obj.geometry.getAttribute('position');
        const norm = obj.geometry.getAttribute('normal');
        const isTransparent = Boolean(mat && (mat.transparent || (mat as THREE.MeshPhysicalMaterial).transmission > 0));

        // Skip multi-material meshes, transparent glass, skinned/instanced, or missing normals
        if (
            !mat ||
            !pos ||
            !norm ||
            isTransparent ||
            obj instanceof THREE.InstancedMesh ||
            obj instanceof THREE.SkinnedMesh
        ) {
            keptSeparate.push(obj);
            return;
        }

        const key = `${mat.uuid}|${obj.geometry.getAttribute('uv') ? 'uv1' : 'uv0'}`;
        let bucket = buckets.get(key);
        if (!bucket) {
            bucket = { material: mat, geos: [] };
            buckets.set(key, bucket);
        }

        // Convert to non-indexed and strip extra mismatched attributes (tangents/colors/uv1)
        const cloned = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
        cloned.applyMatrix4(obj.matrixWorld);
        for (const attrName of Object.keys(cloned.attributes)) {
            if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
                cloned.deleteAttribute(attrName);
            }
        }
        bucket.geos.push(cloned);
    });

    const out = new THREE.Group();
    out.name = `${root.name || 'static'}.merged`;
    let meshesAfter = 0;
    let mergedBuckets = 0;

    for (const { material, geos } of buckets.values()) {
        if (geos.length === 0) continue;
        if (geos.length === 1) {
            const mesh = new THREE.Mesh(geos[0], material);
            mesh.castShadow = Boolean(opts.castShadow);
            mesh.receiveShadow = opts.receiveShadow ?? true;
            out.add(mesh);
            meshesAfter++;
            continue;
        }

        const merged = mergeGeometries(geos, false);
        for (const g of geos) g.dispose();

        if (merged) {
            merged.computeBoundingSphere();
            const mesh = new THREE.Mesh(merged, material);
            mesh.castShadow = Boolean(opts.castShadow);
            mesh.receiveShadow = opts.receiveShadow ?? true;
            out.add(mesh);
            meshesAfter++;
            mergedBuckets++;
        }
    }

    // Preserve transparent glass / special meshes with their original world matrices
    for (const orig of keptSeparate) {
        const clone = orig.clone(false);
        clone.applyMatrix4(orig.matrixWorld);
        clone.castShadow = false;
        clone.receiveShadow = opts.receiveShadow ?? true;
        out.add(clone);
        meshesAfter++;
    }

    return {
        group: out,
        stats: {
            meshesBefore,
            meshesAfter,
            mergedBuckets,
            keptSeparate: keptSeparate.length,
        },
    };
}
