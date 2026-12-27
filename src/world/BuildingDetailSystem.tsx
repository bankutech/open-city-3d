import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getSurfaceHeight } from '../config/cityLayout';
import { forecourtPoint, planForecourt } from './forecourtLayout';
import { BUILDING_ASSETS, type BuildingAsset } from '../config/assetRegistry';
import { useGameStore } from '../store/useGameStore';
import { getCityTextures } from './textures';
import { getSurfaceDetail } from './pbrDetail';
import { getRenderingProfile } from '../rendering/renderingConfig';
import { applyParallaxOcclusionShader } from '../rendering/parallaxOcclusionShader';

/**
 * Per-building architectural detail layer.
 *
 * Two jobs:
 *  1. Street presence — every facility receives an authored entrance forecourt
 *     (paving, planters, illuminated bollards, species-specific light pylon) placed
 *     from the building's real entrance coordinate, so nothing floats or z-fights.
 *  2. Silhouette — the nine catalogue towers whose massing is a plain textured shell
 *     are upgraded with an authored facade: podium cornice, vertical mullion fins,
 *     floor string courses, crown ring, rooftop mast and a cantilevered entrance canopy.
 *
 * Geometry is merged per district into three material families (structure / metal /
 * glow) and split into a fine and a coarse tier. Both tiers are distance-gated in
 * `useFrame`, and every chunk is frustum culled by three.js.
 */

type Family = 'structure' | 'metal' | 'glow';

interface Bucket {
    fine: Record<Family, THREE.BufferGeometry[]>;
    coarse: Record<Family, THREE.BufferGeometry[]>;
}

const EMPTY_BUCKET = (): Bucket => ({
    fine: { structure: [], metal: [], glow: [] },
    coarse: { structure: [], metal: [], glow: [] },
});

const _color = new THREE.Color();

function colorize(geo: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const count = g.attributes.position.count;
    _color.set(hex);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        arr[i * 3] = _color.r;
        arr[i * 3 + 1] = _color.g;
        arr[i * 3 + 2] = _color.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
}

function box(
    target: THREE.BufferGeometry[],
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    hex: string,
    rotY = 0,
): void {
    const g = colorize(new THREE.BoxGeometry(w, h, d), hex);
    if (rotY)
        g.rotateY(rotY);
    g.translate(x, y, z);
    target.push(g);
}

function cylinder(
    target: THREE.BufferGeometry[],
    rTop: number,
    rBottom: number,
    h: number,
    x: number,
    y: number,
    z: number,
    hex: string,
    segments = 10,
): void {
    const g = colorize(new THREE.CylinderGeometry(rTop, rBottom, h, segments), hex);
    g.translate(x, y, z);
    target.push(g);
}

function sphere(
    target: THREE.BufferGeometry[],
    r: number,
    x: number,
    y: number,
    z: number,
    hex: string,
    detail = 10,
): void {
    const g = colorize(new THREE.SphereGeometry(r, detail, Math.max(6, detail - 2)), hex);
    g.translate(x, y, z);
    target.push(g);
}

function shade(hex: string, amount: number): string {
    const c = new THREE.Color(hex);
    if (amount >= 0)
        c.lerp(new THREE.Color('#ffffff'), amount);
    else
        c.lerp(new THREE.Color('#000000'), -amount);
    return `#${c.getHexString()}`;
}

/** Facade width along the entrance elevation. */
function localWidth(asset: BuildingAsset): number {
    const sideways = asset.facing === 'east' || asset.facing === 'west';
    return sideways ? asset.size[2] : asset.size[0];
}

/** Author the entrance forecourt shared by every catalogue facility. */
function authorForecourt(asset: BuildingAsset, bucket: Bucket): void {
    const plan = planForecourt(asset);
    if (!plan)
        return;
    const { span, apronOuter, apronDepth, apronMid, pylonAt } = plan;
    const accent = asset.massing.accent;
    const variant = asset.massing.variant;
    const gy = getSurfaceHeight(plan.ex, plan.ez);
    const at = (lx: number, lz: number): [number, number] => forecourtPoint(plan, lx, lz);

    const stone = shade(accent, -0.52);
    const paleStone = '#cfd6de';
    const metalHex = '#2b3340';
    const leaf = '#3f6b3f';

    // Paved arrival apron, 6 cm proud of the sidewalk and clamped to the kerb.
    const [ax, az] = at(0, apronMid);
    box(bucket.fine.structure, span, 0.06, apronDepth, ax, gy + 0.05, az, stone);
    if (apronDepth > 2.4) {
        const [bx, bz] = at(0, apronOuter - 0.3);
        box(bucket.fine.structure, span * 0.86, 0.055, 1.2, bx, gy + 0.045, bz, shade(accent, -0.68));
    }

    // Kerb strip framing the apron.
    for (const side of [-1, 1]) {
        const [kx, kz] = at(side * (span * 0.5 + 0.18), apronMid);
        box(bucket.fine.structure, 0.32, 0.13, apronDepth, kx, gy + 0.08, kz, paleStone);
    }

    // Side-flanking planters & bollards, always keeping the central 4.4 m entry axis clear.
    const planterOffsets = span >= 12 ? [-span * 0.38, -span * 0.24, span * 0.24, span * 0.38] : [-span * 0.34, span * 0.34];
    for (const px of planterOffsets) {
        const planterZ = Math.max(1.5, Math.min(3.5, plan.reach - 0.9));
        const [lx, lz] = at(px, planterZ);
        box(bucket.fine.structure, 1.75, 0.62, 0.95, lx, gy + 0.37, lz, '#b9bfc7');
        sphere(bucket.fine.structure, 0.52, lx, gy + 1.02, lz, leaf, 10);
        if (variant % 2 === 1) {
            const [sx, sz] = at(px, planterZ + 0.72);
            box(bucket.fine.metal, 1.4, 0.08, 0.1, sx, gy + 0.86, sz, metalHex);
        }
    }

    const bollardCount = 4 + (variant % 2) * 2;
    for (let i = 0; i < bollardCount; i++) {
        const side = i < bollardCount / 2 ? -1 : 1;
        const idx = i < bollardCount / 2 ? i : i - bollardCount / 2;
        const px = side * (2.6 + idx * ((span * 0.42 - 2.6) / Math.max(1, bollardCount / 2 - 1)));
        const [bxp, bzp] = at(px, Math.max(1.4, Math.min(5.6, plan.reach)));
        box(bucket.fine.metal, 0.14, 0.86, 0.14, bxp, gy + 0.44, bzp, metalHex);
        box(bucket.fine.glow, 0.17, 0.1, 0.17, bxp, gy + 0.9, bzp, accent);
    }

    // Identity pylon: the building's accent lightbox on the approach.
    if (pylonAt) {
        const [px, pz] = pylonAt;
        box(bucket.coarse.metal, 0.42, 4.0, 0.42, px, gy + 2.0, pz, metalHex);
        box(bucket.coarse.glow, 0.12, 1.5, 2.5, px, gy + 3.05, pz, accent);
        box(bucket.coarse.metal, 0.2, 0.16, 2.9, px, gy + 3.9, pz, shade(accent, -0.5));
        box(bucket.coarse.structure, 1.4, 0.22, 1.4, px, gy + 0.11, pz, paleStone);
        box(bucket.coarse.glow, 0.3, 0.12, 0.3, px, gy + 4.02, pz, '#fef3c7');
    }

    // Night-time wash along the facade base.
    const [wx, wz] = at(0, -1.72);
    box(bucket.coarse.glow, span * 0.8, 0.07, 0.12, wx, gy + 0.32, wz, shade(accent, -0.2));
}

/** Author the full parametric facade for a placeholder shell tower. */
function authorShellTower(asset: BuildingAsset, bucket: Bucket): void {
    const [w, h] = [asset.size[0], asset.size[1]];
    const localW = localWidth(asset);
    const gy = getSurfaceHeight(asset.position[0], asset.position[2]);
    const accent = asset.massing.accent;
    const trim = '#8b97a5';
    const glassHex = shade(accent, -0.18);
    const bays = Math.max(3, Math.min(12, Math.round(localW / asset.massing.finSpacing)));
    const floors = Math.max(2, Math.min(18, Math.floor((h - 8) / asset.massing.bandSpacing)));
    const podiumH = h >= 14 ? 5.2 : 0;
    const shaftHalfW = w * 0.5;
    const shaftHalfD = asset.size[2] * 0.5;

    // Podium cornice ring.
    if (podiumH > 0) {
        box(bucket.coarse.structure, shaftHalfW * 2 + 1.5, 0.55, shaftHalfD * 2 + 1.5, 0, gy + podiumH + 0.2, 0, shade(accent, -0.1));
        box(bucket.coarse.structure, shaftHalfW * 2 + 1.1, 0.28, shaftHalfD * 2 + 1.1, 0, gy + podiumH - 0.12, 0, shade(accent, -0.55));
    }

    // Vertical mullion fins on all four elevations.
    for (let face = 0; face < 4; face++) {
        const alongZ = face >= 2;
        const halfSpan = alongZ ? shaftHalfD : shaftHalfW;
        const n = alongZ ? Math.max(3, Math.round(bays * (shaftHalfD / Math.max(1, shaftHalfW)))) : bays;
        for (let i = 0; i <= n; i++) {
            const t = (i / n) * 2 - 1;
            const offset = t * halfSpan * 0.94;
            const finH = Math.max(2, h - (podiumH || 0) - 2.6);
            const finY = gy + (podiumH || 0) + 1.2 + finH * 0.5;
            if (face === 0) {
                box(bucket.fine.metal, 0.16, finH, 0.34, offset, finY, shaftHalfD + 0.14, trim);
            }
            else if (face === 1) {
                box(bucket.fine.metal, 0.16, finH, 0.34, offset, finY, -shaftHalfD - 0.14, trim);
            }
            else if (face === 2) {
                box(bucket.fine.metal, 0.34, finH, 0.16, shaftHalfW + 0.14, finY, offset, trim);
            }
            else {
                box(bucket.fine.metal, 0.34, finH, 0.16, -shaftHalfW - 0.14, finY, offset, trim);
            }
        }
    }

    // Floor string courses every other storey, kept thin so they read as slab
    // edges rather than projecting shelves.
    for (let f = 2; f <= floors; f += 2) {
        const y = gy + (podiumH || 0) + f * asset.massing.bandSpacing;
        if (y > gy + h - 1.6)
            break;
        box(bucket.fine.structure, shaftHalfW * 2 + 0.26, 0.12, shaftHalfD * 2 + 0.26, 0, y, 0, '#aeb8c2');
    }

    // Spandrel glass bands on the two long faces.
    const bandH = Math.min(1.4, asset.massing.bandSpacing * 0.36);
    for (let f = 0; f < floors; f++) {
        const y = gy + (podiumH || 0) + f * asset.massing.bandSpacing + asset.massing.bandSpacing * 0.55;
        if (y > gy + h - 1.6)
            break;
        box(bucket.fine.structure, shaftHalfW * 1.72, bandH, 0.08, 0, y, shaftHalfD + 0.14, glassHex);
        box(bucket.fine.structure, shaftHalfW * 1.72, bandH, 0.08, 0, y, -shaftHalfD - 0.14, glassHex);
    }

    // Vertical corner chamfer piers for strong raking shadows.
    const pierHex = shade(accent, -0.45);
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            box(bucket.coarse.metal, 0.65, h + 0.35, 0.65, sx * (shaftHalfW - 0.12), gy + h * 0.5, sz * (shaftHalfD - 0.12), pierHex);
        }
    }

    // Crown ring at the top of the massing (plus stepped setback crown on tall towers).
    box(bucket.coarse.structure, shaftHalfW * 2 + 0.85, 0.78, shaftHalfD * 2 + 0.85, 0, gy + h - 0.2, 0, shade(accent, 0.1));
    box(bucket.coarse.structure, shaftHalfW * 2 + 0.42, 0.24, shaftHalfD * 2 + 0.42, 0, gy + h + 0.24, 0, '#7c8794');
    // Subtle architectural perimeter crown light band.
    const crownBandY = gy + h - 0.55;
    box(bucket.coarse.glow, shaftHalfW * 2 + 0.92, 0.14, 0.14, 0, crownBandY, shaftHalfD + 0.44, accent);
    box(bucket.coarse.glow, shaftHalfW * 2 + 0.92, 0.14, 0.14, 0, crownBandY, -shaftHalfD - 0.44, accent);
    box(bucket.coarse.glow, 0.14, 0.14, shaftHalfD * 2 + 0.92, shaftHalfW + 0.44, crownBandY, 0, accent);
    box(bucket.coarse.glow, 0.14, 0.14, shaftHalfD * 2 + 0.92, -shaftHalfW - 0.44, crownBandY, 0, accent);

    if (h >= 34) {
        const capW = shaftHalfW * 1.72;
        const capD = shaftHalfD * 1.72;
        const capH = Math.min(5.2, h * 0.11);
        box(bucket.coarse.structure, capW, capH, capD, 0, gy + h + capH * 0.5 + 0.2, 0, shade(accent, -0.35));
        box(bucket.coarse.metal, capW + 0.5, 0.36, capD + 0.5, 0, gy + h + capH + 0.35, 0, trim);
        if (h >= 50) {
            for (const sx of [-1, 1]) {
                for (const sz of [-1, 1]) {
                    box(bucket.coarse.glow, 0.36, 0.22, 0.36, sx * (capW * 0.46), gy + h + capH + 0.65, sz * (capD * 0.46), '#ef4444');
                }
            }
        }
    }

    // Rooftop signature kept to a rear corner so it never fights the procedural HVAC.
    const sx = -shaftHalfW * 0.56;
    const sz = -shaftHalfD * 0.48;
    switch (asset.massing.roof) {
        case 'mast-antenna': {
            cylinder(bucket.coarse.metal, 0.1, 0.22, 9, sx, gy + h + 4.6, sz, '#cbd5e1', 8);
            box(bucket.coarse.glow, 0.4, 0.2, 0.4, sx, gy + h + 9.2, sz, '#ef4444');
            break;
        }
        case 'water-tank': {
            for (const dx of [-1.5, 1.5])
                for (const dz of [-1.5, 1.5])
                    box(bucket.coarse.metal, 0.16, 2.4, 0.16, sx + dx, gy + h + 1.2, sz + dz, trim);
            cylinder(bucket.coarse.metal, 2.2, 2.2, 2.6, sx, gy + h + 3.6, sz, '#9aa3ad', 12);
            break;
        }
        case 'cooling-bank': {
            for (let i = 0; i < 3; i++) {
                const ox = (i - 1) * 3.2;
                box(bucket.coarse.metal, 2.6, 1.5, 2.2, sx + ox, gy + h + 0.85, sz, '#7b858f');
                cylinder(bucket.coarse.metal, 0.85, 0.85, 0.16, sx + ox, gy + h + 1.62, sz, '#3a4149', 12);
            }
            break;
        }
        case 'solar-array': {
            for (let i = 0; i < 4; i++) {
                const ox = (i - 1.5) * 2.6;
                box(bucket.coarse.metal, 2.3, 0.1, 2.0, sx + ox, gy + h + 0.9, sz, '#1d4ed8');
            }
            break;
        }
        case 'sign-crown': {
            box(bucket.coarse.glow, 6.4, 1.5, 0.25, sx, gy + h + 2.4, sz, accent);
            box(bucket.coarse.metal, 6.8, 0.18, 0.4, sx, gy + h + 3.3, sz, shade(accent, -0.55));
            break;
        }
        default: {
            box(bucket.coarse.metal, 2.4, 1.1, 1.8, sx, gy + h + 0.65, sz, '#76808b');
            break;
        }
    }

    // Cantilevered entrance canopy aligned to the real entrance normal.
    const canopyW = Math.min(localW * 0.5, 12);
    const dx = asset.entrance[0] - asset.position[0];
    const dz = asset.entrance[1] - asset.position[2];
    const len = Math.hypot(dx, dz) || 1;
    const nx = dx / len;
    const nz = dz / len;
    const faceYaw = Math.atan2(nx, nz);
    const reachX = nx * (Math.abs(nx) * shaftHalfW + Math.abs(nz) * shaftHalfD + 1.9);
    const reachZ = nz * (Math.abs(nx) * shaftHalfW + Math.abs(nz) * shaftHalfD + 1.9);
    box(bucket.coarse.metal, canopyW, 0.32, 3.6, reachX, gy + 4.5, reachZ, '#1f2833', faceYaw);
    box(bucket.coarse.glow, canopyW * 0.88, 0.08, 3.0, reachX, gy + 4.3, reachZ, '#fef3c7', faceYaw);
    for (const side of [-1, 1]) {
        const cx = reachX + Math.cos(faceYaw) * side * canopyW * 0.44;
        const cz = reachZ - Math.sin(faceYaw) * side * canopyW * 0.44;
        box(bucket.fine.metal, 0.24, 4.5, 0.24, cx, gy + 2.25, cz, trim);
        box(bucket.fine.glow, 0.3, 0.14, 0.3, cx, gy + 4.05, cz, accent);
    }

    // Vertical corner light blades on the entrance elevation.
    for (const side of [-1, 1]) {
        const bx = reachX + Math.cos(faceYaw) * side * shaftHalfW * 0.86;
        const bz = reachZ - Math.sin(faceYaw) * side * shaftHalfW * 0.86;
        box(bucket.fine.glow, 0.16, Math.min(16, h * 0.5), 0.16, bx, gy + Math.min(16, h * 0.5) * 0.5, bz, accent);
    }
}

interface DetailChunk {
    key: string;
    structures: THREE.BufferGeometry | null;
    metals: THREE.BufferGeometry | null;
    glows: THREE.BufferGeometry | null;
    coarseStructures: THREE.BufferGeometry | null;
    coarseMetals: THREE.BufferGeometry | null;
    coarseGlows: THREE.BufferGeometry | null;
    /** Bounds of the fine tier, used so LOD is gated by the nearest detail, not a centroid. */
    fineBounds: THREE.Box3 | null;
    coarseBounds: THREE.Box3 | null;
}

function boundsOf(geos: Array<THREE.BufferGeometry | null>): THREE.Box3 | null {
    let box: THREE.Box3 | null = null;
    for (const geo of geos) {
        if (!geo)
            continue;
        if (!geo.boundingBox)
            geo.computeBoundingBox();
        if (!geo.boundingBox)
            continue;
        if (!box)
            box = geo.boundingBox.clone();
        else
            box.union(geo.boundingBox);
    }
    return box;
}

function mergeOrNull(list: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
    if (list.length === 0)
        return null;
    const merged = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    return merged ?? null;
}

export function buildBuildingDetailChunks(assets: readonly BuildingAsset[] = BUILDING_ASSETS): DetailChunk[] {
    const buckets = new Map<string, Bucket>();
    const get = (key: string): Bucket => {
        let b = buckets.get(key);
        if (!b) {
            b = EMPTY_BUCKET();
            buckets.set(key, b);
        }
        return b;
    };

    for (const asset of assets) {
        const eligible =
            (asset.assetClass === 'bespoke-facility' || asset.assetClass === 'shell-tower') &&
            asset.size[1] >= 4 &&
            asset.massing.family !== 'landscape' &&
            asset.massing.family !== 'monument' &&
            asset.massing.family !== 'arena-bowl';
        if (!eligible)
            continue;
        const bucket = get(asset.district);
        authorForecourt(asset, bucket);
        if (asset.assetClass === 'shell-tower') {
            // The tower facade is authored in local space; move it onto the site
            // before it joins the district merge, otherwise every facade would
            // stack at the world origin.
            const local = EMPTY_BUCKET();
            authorShellTower(asset, local);
            for (const tier of ['fine', 'coarse'] as const) {
                for (const family of ['structure', 'metal', 'glow'] as const) {
                    for (const geo of local[tier][family]) {
                        geo.translate(asset.position[0], 0, asset.position[2]);
                        bucket[tier][family].push(geo);
                    }
                }
            }
        }
    }

    const chunks: DetailChunk[] = [];
    for (const [key, bucket] of buckets) {
        const structures = mergeOrNull(bucket.fine.structure);
        const metals = mergeOrNull(bucket.fine.metal);
        const glows = mergeOrNull(bucket.fine.glow);
        const coarseStructures = mergeOrNull(bucket.coarse.structure);
        const coarseMetals = mergeOrNull(bucket.coarse.metal);
        const coarseGlows = mergeOrNull(bucket.coarse.glow);
        chunks.push({
            key,
            structures,
            metals,
            glows,
            coarseStructures,
            coarseMetals,
            coarseGlows,
            fineBounds: boundsOf([structures, metals, glows]),
            coarseBounds: boundsOf([coarseStructures, coarseMetals, coarseGlows]),
        });
    }
    return chunks;
}

export function BuildingDetailSystem() {
    const chunks = useMemo(() => buildBuildingDetailChunks(), []);
    const textures = useMemo(() => getCityTextures(), []);
    const quality = useGameStore((s) => s.quality);
    const pomLayers = getRenderingProfile(quality).pomLayers;

    const materials = useMemo(() => {
        const concreteDetail = getSurfaceDetail('concrete');
        const metalDetail = getSurfaceDetail('metal');
        const structure = new THREE.MeshStandardMaterial({
            vertexColors: true,
            map: textures.concreteMap,
            normalMap: textures.concreteNormalMap,
            roughnessMap: textures.concreteRoughness,
            aoMap: concreteDetail?.aoMap,
            aoMapIntensity: concreteDetail?.aoMapIntensity ?? 0.55,
            roughness: 0.82,
            metalness: 0.04,
        });
        structure.name = 'freecity.detail.structure';
        if (pomLayers > 0) {
            applyParallaxOcclusionShader(structure, {
                heightMap: textures.concreteRoughness,
                heightScale: 0.018,
                layers: pomLayers,
                maxDistance: 44,
            });
        }
        const metal = new THREE.MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.34,
            metalness: 0.82,
            normalMap: textures.industrialNormalMap,
            roughnessMap: metalDetail?.roughnessMap,
            aoMap: metalDetail?.aoMap,
            aoMapIntensity: metalDetail?.aoMapIntensity ?? 0.35,
            envMapIntensity: 1.2,
        });
        metal.name = 'freecity.detail.metal';
        const glow = new THREE.MeshBasicMaterial({
            vertexColors: true,
            toneMapped: false,
            // Opaque depth-tested lightboxes: transparent + depthWrite:false let
            // distant signage bleed through the buildings in front of it.
            transparent: false,
            depthWrite: true,
        });
        glow.name = 'freecity.detail.glow';
        return { structure, metal, glow };
    }, [textures, pomLayers]);

    const fineRefs = useRef<Array<THREE.Group | null>>([]);
    const coarseRefs = useRef<Array<THREE.Group | null>>([]);
    const lastRef = useRef(0);

    useFrame((state) => {
        const elapsed = state.clock.elapsedTime;
        if (elapsed - lastRef.current < 0.2)
            return;
        lastRef.current = elapsed;
        const cam = state.camera.position;
        const st = useGameStore.getState();
        const h = ((st.timeOfDay % 24) + 24) % 24;
        const night = h >= 18.2 ? Math.min(1, (h - 18.2) / 1.8) : h <= 6.2 ? Math.max(0, 1 - (h - 4.8) / 1.4) : 0;
        materials.glow.color.setScalar(0.28 + night * 1.28);
        const renderDistance = Math.max(280, Math.min(900, st.renderDistance || 600));
        const fineRange = Math.max(190, Math.min(renderDistance * 0.5, 360));
        const coarseRange = fineRange + 240;
        for (let i = 0; i < chunks.length; i++) {
            const chunk = chunks[i];
            const fine = fineRefs.current[i];
            const coarse = coarseRefs.current[i];
            if (fine && chunk.fineBounds)
                fine.visible = chunk.fineBounds.distanceToPoint(cam) <= fineRange;
            if (coarse && chunk.coarseBounds)
                coarse.visible = chunk.coarseBounds.distanceToPoint(cam) <= coarseRange;
        }
    });

    return (
        <group name="freecity.building-details">
            {chunks.map((chunk, i) => (
                <group key={chunk.key}>
                    <group
                        ref={(el) => {
                            fineRefs.current[i] = el;
                        }}
                    >
                        {chunk.structures && <mesh geometry={chunk.structures} material={materials.structure} receiveShadow frustumCulled />}
                        {chunk.metals && <mesh geometry={chunk.metals} material={materials.metal} castShadow frustumCulled />}
                        {chunk.glows && <mesh geometry={chunk.glows} material={materials.glow} frustumCulled />}
                    </group>
                    <group
                        ref={(el) => {
                            coarseRefs.current[i] = el;
                        }}
                    >
                        {chunk.coarseStructures && (
                            <mesh geometry={chunk.coarseStructures} material={materials.structure} receiveShadow frustumCulled />
                        )}
                        {chunk.coarseMetals && <mesh geometry={chunk.coarseMetals} material={materials.metal} castShadow frustumCulled />}
                        {chunk.coarseGlows && <mesh geometry={chunk.coarseGlows} material={materials.glow} frustumCulled />}
                    </group>
                </group>
            ))}
        </group>
    );
}
