import * as THREE from 'three';
import type { DropInAssetEntry } from './dropInManifest';

export interface AssetValidationReport {
    assetId: string;
    valid: boolean;
    triangles: number;
    meshCount: number;
    materialCount: number;
    missingClips: string[];
    errors: string[];
    warnings: string[];
    boundsSize: [number, number, number];
}

export function validateAssetEntry(entry: DropInAssetEntry): string[] {
    const errors: string[] = [];
    if (!entry.id.trim()) errors.push('Missing asset ID.');
    if (!entry.url.startsWith('/')) errors.push(`Asset URL must be root-relative: "${entry.url}"`);
    if (!entry.license.trim()) errors.push(`Missing license information for "${entry.id}".`);
    if (!(entry.expectedHeightMeters > 0) || !Number.isFinite(entry.expectedHeightMeters)) {
        errors.push(`Invalid expectedHeightMeters for "${entry.id}".`);
    }
    if (!(entry.lod.near > 0 && entry.lod.mid >= entry.lod.near && entry.lod.far >= entry.lod.mid)) {
        errors.push(`LOD distances must satisfy 0 < near <= mid <= far for "${entry.id}".`);
    }
    if (!(entry.lod.maxTriangles > 0)) {
        errors.push(`Invalid maxTriangles budget for "${entry.id}".`);
    }
    return errors;
}

export function validateLoadedModel(
    entry: DropInAssetEntry,
    root: THREE.Object3D,
    clipNames: readonly string[] = [],
): AssetValidationReport {
    const errors: string[] = [...validateAssetEntry(entry)];
    const warnings: string[] = [];
    let triangles = 0;
    let meshCount = 0;
    const materials = new Set<THREE.Material>();

    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        meshCount += 1;
        const geo = obj.geometry;
        if (geo?.index) {
            triangles += Math.floor(geo.index.count / 3);
        }
        else if (geo?.attributes?.position) {
            triangles += Math.floor(geo.attributes.position.count / 3);
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
            if (m) materials.add(m);
        }
    });

    if (meshCount === 0) {
        errors.push(`Model "${entry.id}" contains zero meshes.`);
    }
    if (materials.size === 0) {
        warnings.push(`Model "${entry.id}" has no assigned materials.`);
    }
    if (triangles > entry.lod.maxTriangles) {
        warnings.push(
            `Model "${entry.id}" triangle count (${triangles}) exceeds budget (${entry.lod.maxTriangles}).`,
        );
    }

    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const boundsSize: [number, number, number] = [size.x, size.y, size.z];
    if (!Number.isFinite(size.y) || size.y <= 0.01) {
        errors.push(`Model "${entry.id}" has degenerate bounding height (${size.y}).`);
    }
    else if (size.y > entry.expectedHeightMeters * 5 || size.y < entry.expectedHeightMeters * 0.15) {
        warnings.push(
            `Model "${entry.id}" raw height (${size.y.toFixed(2)} m) differs widely from expected (${entry.expectedHeightMeters} m); auto-normalization will rescale it.`,
        );
    }

    const lowerClips = clipNames.map((n) => n.toLowerCase());
    const missingClips: string[] = [];
    for (const req of entry.requiredClips ?? []) {
        if (!lowerClips.some((c) => c.includes(req.toLowerCase()))) {
            missingClips.push(req);
        }
    }
    if (missingClips.length > 0) {
        warnings.push(`Model "${entry.id}" is missing animation clips: ${missingClips.join(', ')}.`);
    }

    return {
        assetId: entry.id,
        valid: errors.length === 0,
        triangles,
        meshCount,
        materialCount: materials.size,
        missingClips,
        errors,
        warnings,
        boundsSize,
    };
}
