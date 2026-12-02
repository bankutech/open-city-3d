import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as ts from 'typescript';
import { SUBTYPE_META } from '../config/cityCatalog';
import { CITY_FACILITIES } from '../config/cityPlacesData';
import { ensureCollisionGrid, queryNearbyColliders, resolveWorldMovement } from '../physics/cityCollision';
import { createPropSim } from '../physics/propSim';
import {
    ALL_CITY_GLB_SPECS,
    BUILDING_GLB_SPECS,
    HERO_BUILDING_GLB_SPECS,
    getFittedBuildingMetrics,
    resolveFacilityBuildingModelKey,
} from '../world/CityGltfModels';
import { getHeroGlbFacilityFootprint } from '../world/glbFootprints';

interface GlbStats {
    magic: number;
    version: number;
    meshes: number;
    textures: number;
    triangles: number;
    minY: number;
    maxY: number;
}

function inspectGlbBinary(filePath: string): GlbStats {
    const buf = readFileSync(filePath);
    const magic = buf.readUInt32LE(0);
    const version = buf.readUInt32LE(4);
    const jsonLen = buf.readUInt32LE(12);
    const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
        meshes?: Array<{
            primitives: Array<{
                mode?: number;
                indices?: number;
                attributes: Record<string, number>;
            }>;
        }>;
        textures?: unknown[];
        accessors?: Array<{
            count: number;
            bufferView?: number;
            byteOffset?: number;
            type: string;
        }>;
        bufferViews?: Array<{
            byteOffset?: number;
            byteStride?: number;
        }>;
        nodes?: Array<{
            mesh?: number;
            children?: number[];
            matrix?: number[];
            translation?: [number, number, number];
            rotation?: [number, number, number, number];
            scale?: [number, number, number];
        }>;
        scenes?: Array<{
            nodes?: number[];
        }>;
    };
    const binStart = 20 + jsonLen + 8;
    const binBuf = buf.subarray(binStart);
    const accessors = json.accessors ?? [];
    const bufferViews = json.bufferViews ?? [];
    const nodes = json.nodes ?? [];
    const meshes = json.meshes ?? [];

    let triangles = 0;
    for (const mesh of meshes) {
        for (const prim of mesh.primitives) {
            if (prim.mode !== undefined && prim.mode !== 4)
                continue;
            const count = prim.indices !== undefined
                ? accessors[prim.indices]?.count ?? 0
                : accessors[prim.attributes.POSITION]?.count ?? 0;
            triangles += Math.floor(count / 3);
        }
    }

    const box = new THREE.Box3();
    const mat4 = new THREE.Matrix4();
    const localMat = new THREE.Matrix4();
    const posVec = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const tVec = new THREE.Vector3();
    const sVec = new THREE.Vector3();

    function walkNode(nodeIdx: number, parentMat: THREE.Matrix4) {
        const node = nodes[nodeIdx];
        if (!node)
            return;
        if (node.matrix) {
            localMat.fromArray(node.matrix);
        }
        else {
            tVec.fromArray(node.translation ?? [0, 0, 0]);
            q.fromArray(node.rotation ?? [0, 0, 0, 1]);
            sVec.fromArray(node.scale ?? [1, 1, 1]);
            localMat.compose(tVec, q, sVec);
        }
        const worldMat = parentMat.clone().multiply(localMat);
        if (node.mesh !== undefined) {
            const mesh = meshes[node.mesh];
            for (const prim of mesh?.primitives ?? []) {
                const posAcc = accessors[prim.attributes.POSITION];
                if (!posAcc || posAcc.bufferView === undefined)
                    continue;
                const bv = bufferViews[posAcc.bufferView];
                const stride = bv?.byteStride ?? 12;
                const base = (bv?.byteOffset ?? 0) + (posAcc.byteOffset ?? 0);
                for (let i = 0; i < posAcc.count; i++) {
                    const off = base + i * stride;
                    posVec.set(binBuf.readFloatLE(off), binBuf.readFloatLE(off + 4), binBuf.readFloatLE(off + 8));
                    posVec.applyMatrix4(worldMat);
                    box.expandByPoint(posVec);
                }
            }
        }
        for (const ch of node.children ?? []) {
            walkNode(ch, worldMat);
        }
    }

    for (const rootIdx of json.scenes?.[0]?.nodes ?? []) {
        walkNode(rootIdx, mat4);
    }

    return {
        magic,
        version,
        meshes: meshes.length,
        textures: json.textures?.length ?? 0,
        triangles,
        minY: box.min.y,
        maxY: box.max.y,
    };
}

function glbDiskPath(url: string): string {
    const rel = url.startsWith('/') ? url.slice(1) : url;
    return join(process.cwd(), 'public', rel);
}

describe('Blender GLB city assets', () => {
    it('covers all 14 building GLBs and 2 streetscape GLBs with valid glTF 2.0 geometry on Y=0', () => {
        expect(HERO_BUILDING_GLB_SPECS).toHaveLength(14);
        expect(ALL_CITY_GLB_SPECS).toHaveLength(16);
        for (const spec of ALL_CITY_GLB_SPECS) {
            const fullPath = glbDiskPath(spec.url);
            expect(existsSync(fullPath), `${fullPath} missing`).toBe(true);
            const stats = inspectGlbBinary(fullPath);
            expect(stats.magic).toBe(0x46546c67);
            expect(stats.version).toBe(2);
            expect(stats.meshes).toBeGreaterThan(0);
            expect(stats.textures).toBeGreaterThan(0);
            expect(stats.triangles).toBeGreaterThan(100);
            expect(stats.triangles).toBeLessThanOrEqual(spec.maxTris);
            expect(Math.abs(stats.minY)).toBeLessThan(0.01);
            expect(stats.maxY).toBeGreaterThan(2.0);
        }
    });

    it('parse cleanly through Three.js GLTFLoader without structural errors', async () => {
        const loader = new GLTFLoader();
        const g = globalThis as Record<string, unknown>;
        const prevSelf = g.self;
        const prevBitmap = g.createImageBitmap;
        if (prevSelf === undefined) {
            g.self = globalThis;
        }
        if (typeof prevBitmap !== 'function') {
            g.createImageBitmap = async () => ({
                width: 64,
                height: 64,
                close() {},
            });
        }
        try {
            for (const spec of ALL_CITY_GLB_SPECS) {
                const buf = readFileSync(glbDiskPath(spec.url));
                const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
                const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
                    loader.parse(ab, '', (parsed) => resolve(parsed), (err) => reject(err));
                });
                let meshCount = 0;
                gltf.scene.traverse((obj) => {
                    if (obj instanceof THREE.Mesh)
                        meshCount += 1;
                });
                expect(meshCount).toBeGreaterThan(0);
            }
        }
        finally {
            if (prevSelf === undefined)
                delete g.self;
            else
                g.self = prevSelf;
            if (prevBitmap === undefined)
                delete g.createImageBitmap;
            else
                g.createImageBitmap = prevBitmap;
        }
    });

    it('maps enclosed facilities across architectural kinds to Blender GLBs fitted strictly inside parcel margins', () => {
        let mappedCount = 0;
        for (const fac of CITY_FACILITIES) {
            const arch = SUBTYPE_META[fac.subType]?.archKind;
            if (!arch || fac.subType === 'air-traffic-control' || fac.id === 'fac-driving-test-centre' || fac.id === 'fac-freecity-intl-airport' || fac.id === 'fac-eclipse-vip-plaza')
                continue;
            const key = resolveFacilityBuildingModelKey(arch, fac.subType, fac.w, fac.h);
            if (!key)
                continue;
            mappedCount += 1;
            const fitW = Math.max(4, fac.w - 2.2);
            const fitD = Math.max(4, fac.d - 2.2);
            const metrics = getFittedBuildingMetrics(key, fitW, Math.max(4.5, fac.h), fitD);
            const spec = BUILDING_GLB_SPECS[key];
            expect(spec.minZ * metrics.scale[2] + metrics.offsetZ).toBeGreaterThanOrEqual(-fitD * 0.5 - 0.01);
            expect(spec.maxZ * metrics.scale[2] + metrics.offsetZ).toBeLessThanOrEqual(fitD * 0.5 + 0.01);
        }
        expect(mappedCount).toBeGreaterThan(180);
    });

    it('register tight physical collision bounds and cannon-es static bodies inside their facility lots', () => {
        ensureCollisionGrid();
        const cowork = CITY_FACILITIES.find((f) => f.id === 'fac-midtown-creator-cowork');
        const observatory = CITY_FACILITIES.find((f) => f.id === 'fac-marine-observatory');
        expect(cowork).toBeDefined();
        expect(observatory).toBeDefined();

        for (const fac of [cowork!, observatory!]) {
            const fp = getHeroGlbFacilityFootprint(fac);
            expect(fp).not.toBeNull();
            expect(fp!.minX).toBeGreaterThan(fac.x - fac.w * 0.5);
            expect(fp!.maxX).toBeLessThan(fac.x + fac.w * 0.5);
            expect(fp!.minZ).toBeGreaterThan(fac.z - fac.d * 0.5);
            expect(fp!.maxZ).toBeLessThan(fac.z + fac.d * 0.5);

            const nearby = queryNearbyColliders(fac.x, fac.z, 25);
            const matched = nearby.find((b) => b.id === fac.id);
            expect(matched).toBeDefined();
            expect(matched!.maxY).toBeCloseTo(fp!.maxY, 3);

            const cx = (fp!.minX + fp!.maxX) * 0.5;
            const cz = (fp!.minZ + fp!.maxZ) * 0.5;
            const [nx, nz, collided] = resolveWorldMovement(cx, cz, 0.45, 0.25);
            expect(collided).toBe(true);
            expect(Math.hypot(nx - cx, nz - cz)).toBeGreaterThan(5);
        }

        const sim = createPropSim();
        expect(sim.world.bodies.length).toBeGreaterThan(20);
    });

    it('contain zero comments across authored and updated TypeScript files', () => {
        const files = [
            'src/world/CityGltfModels.tsx',
            'src/world/glbFootprints.ts',
            'src/__tests__/blenderModels.test.ts',
            'src/world/CityFacilities.tsx',
            'src/world/CivicBuildings.tsx',
            'src/world/CivicKinds.tsx',
            'src/world/ProceduralCity.tsx',
            'src/physics/cityCollision.ts',
            'src/physics/propSim.ts',
        ];
        for (const rel of files) {
            const text = readFileSync(join(process.cwd(), rel), 'utf8');
            const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.JSX, text);
            const commentStarts: number[] = [];
            let token = scanner.scan();
            while (token !== ts.SyntaxKind.EndOfFileToken) {
                if (token === ts.SyntaxKind.SingleLineCommentTrivia || token === ts.SyntaxKind.MultiLineCommentTrivia) {
                    commentStarts.push(scanner.getTokenStart());
                }
                if (token === ts.SyntaxKind.SlashToken || token === ts.SyntaxKind.SlashEqualsToken) {
                    const prevChar = text[scanner.getTokenStart() - 1];
                    if (prevChar === '(' || prevChar === '=' || prevChar === ',') {
                        token = scanner.reScanSlashToken();
                    }
                }
                token = scanner.scan();
            }
            expect(commentStarts, `${rel} contains comments`).toEqual([]);
        }
    });
});
