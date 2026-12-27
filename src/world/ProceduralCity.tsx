import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ROAD_COORDS, SIDEWALK_HEIGHT } from '../config/cityLayout';
import { getTrafficSignalPhase } from '../cityLife/trafficSignals';
import { useGameStore } from '../store/useGameStore';
import { createArchitecturalBoxGeometry, createBenchGeometry, createForkedTrunkGeometry, createGableRoofGeometry, createHydrantGeometry, createPalmCanopyGeometry, createStreetLampPoleGeometry, createTrashBinGeometry, paintAndTransformGeometry, } from './architectureGeo';
import { createOakLeafCardCanopyGeometry, getBotanicalLeafCardTexture } from './botanicalFoliage';
import { applyVegetationShader } from '../rendering/vegetationShader';
import { liveAtmosphere } from './AtmosphereSystem';
import { TreeGltfInstancer, type TreeTransform } from '../assets/TreeGltfInstancer';
import { getDropInAsset } from '../assets/dropInManifest';
import { getCityBlueprint, getSuburbanFenceSegments, type BuildingFacadeStyle, } from './cityData';
import { getCityTextures } from './textures';
import { SignBoard } from './SignBoard';
import { heroBox, heroCylinder, heroStandard } from './heroKit';
import { FittedBuildingGltfModel, ModernBusShelterModel } from './CityGltfModels';
const STYLE_ORDER: BuildingFacadeStyle[] = [
    'glass-tower',
    'travertine-office',
    'tech-modern',
    'brick-residential',
    'art-deco-pastel',
    'suburban-home',
    'industrial-warehouse',
    'waterfront-hotel',
    'university-hall',
];
const STYLE_TILE_METERS: Record<BuildingFacadeStyle, [
    number,
    number
]> = {
    'glass-tower': [30, 54],
    'tech-modern': [28, 48],
    'travertine-office': [26, 44],
    'university-hall': [24, 38],
    'art-deco-pastel': [22, 32],
    'waterfront-hotel': [24, 34],
    'brick-residential': [20, 30],
    'suburban-home': [16, 12],
    'industrial-warehouse': [24, 16],
};
export function ProceduralCity() {
    const blueprint = useMemo(() => getCityBlueprint(), []);
    const textures = useMemo(() => getCityTextures(), []);
    const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
    const lastNightRef = useRef(-1);
    const lastSigXRef = useRef<string>('');
    const lastSigZRef = useRef<string>('');
    const facadeMatRefs = useRef<Record<string, THREE.MeshStandardMaterial | null>>({});
    const storefrontMatRef = useRef<THREE.MeshStandardMaterial>(null);
    const beaconMatRef = useRef<THREE.MeshBasicMaterial>(null);
    const rooftopRef = useRef<THREE.InstancedMesh>(null);
    const helipadRef = useRef<THREE.InstancedMesh>(null);
    const lampPoleRef = useRef<THREE.InstancedMesh>(null);
    const lampHeadRef = useRef<THREE.InstancedMesh>(null);
    const lampHeadMatRef = useRef<THREE.MeshStandardMaterial>(null);
    const lampConeRef = useRef<THREE.InstancedMesh>(null);
    const lampConeMatRef = useRef<THREE.MeshBasicMaterial>(null);
    const palmTrunkRef = useRef<THREE.InstancedMesh>(null);
    const palmCrownRef = useRef<THREE.InstancedMesh>(null);
    const oakTrunkRef = useRef<THREE.InstancedMesh>(null);
    const oakCrownRef = useRef<THREE.InstancedMesh>(null);
    const hydrantRef = useRef<THREE.InstancedMesh>(null);
    const planterRef = useRef<THREE.InstancedMesh>(null);
    const shrubRef = useRef<THREE.InstancedMesh>(null);
    const containerRef = useRef<THREE.InstancedMesh>(null);
    const subLawnRef = useRef<THREE.InstancedMesh>(null);
    const subDrivewayRef = useRef<THREE.InstancedMesh>(null);
    const resYardRef = useRef<THREE.InstancedMesh>(null);
    const trashBinRef = useRef<THREE.InstancedMesh>(null);
    const bollardRef = useRef<THREE.InstancedMesh>(null);
    const sigXRed = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ef4444' }), []);
    const sigXAmber = useMemo(() => new THREE.MeshBasicMaterial({ color: '#2b2416' }), []);
    const sigXGreen = useMemo(() => new THREE.MeshBasicMaterial({ color: '#14291b' }), []);
    const sigZRed = useMemo(() => new THREE.MeshBasicMaterial({ color: '#2d1212' }), []);
    const sigZAmber = useMemo(() => new THREE.MeshBasicMaterial({ color: '#2b2416' }), []);
    const sigZGreen = useMemo(() => new THREE.MeshBasicMaterial({ color: '#22c55e' }), []);
    const lampPoleGeo = useMemo(() => createStreetLampPoleGeometry(), []);
    const hydrantGeo = useMemo(() => createHydrantGeometry(), []);
    const trashBinGeo = useMemo(() => createTrashBinGeometry(), []);
    const benchGeo = useMemo(() => createBenchGeometry(), []);
    useEffect(() => {
        return () => {
            [sigXRed, sigXAmber, sigXGreen, sigZRed, sigZAmber, sigZGreen].forEach((m) => m.dispose());
        };
    }, [sigXRed, sigXAmber, sigXGreen, sigZRed, sigZAmber, sigZGreen]);
    useEffect(() => {
        return () => {
            lampPoleGeo.dispose();
            hydrantGeo.dispose();
            trashBinGeo.dispose();
            benchGeo.dispose();
        };
    }, [lampPoleGeo, hydrantGeo, trashBinGeo, benchGeo]);
    const { mergedFacades, mergedStorefrontGeo, mergedTrimGeo, mergedGableGeo, rooftops, helipads, aviationBeacons, } = useMemo(() => {
        const facadeParts: Record<string, THREE.BufferGeometry[]> = {};
        for (const s of STYLE_ORDER)
            facadeParts[s] = [];
        const storefrontParts: THREE.BufferGeometry[] = [];
        const trimParts: THREE.BufferGeometry[] = [];
        const gableParts: THREE.BufferGeometry[] = [];
        const rtList: {
            x: number;
            y: number;
            z: number;
            w: number;
            h: number;
            d: number;
        }[] = [];
        const hpList: {
            x: number;
            y: number;
            z: number;
            s: number;
        }[] = [];
        const beaconList: {
            x: number;
            y: number;
            z: number;
        }[] = [];
        blueprint.buildings.forEach((b, bIdx) => {
            if (b.h <= 55)
                return;
            const [tw, th] = STYLE_TILE_METERS[b.style];
            const hasCommercialBase = b.hasStorefront && b.h >= 14;
            const baseH = hasCommercialBase ? 5.2 : 0;
            const shaftH = Math.max(4, b.h - baseH);
            if (hasCommercialBase) {
                const sfGeo = createArchitecturalBoxGeometry(b.w, baseH, b.d, 22, baseH);
                storefrontParts.push(paintAndTransformGeometry(sfGeo, b.x, SIDEWALK_HEIGHT + baseH * 0.5, b.z, '#ffffff'));
                trimParts.push(paintAndTransformGeometry(new THREE.BoxGeometry(b.w + 1.4, 0.5, b.d + 1.4), b.x, SIDEWALK_HEIGHT + baseH, b.z, b.trimColor));
            }
            const shaftW = hasCommercialBase ? b.w * 0.94 : b.w;
            const shaftD = hasCommercialBase ? b.d * 0.94 : b.d;
            const variant = bIdx % 3;
            if (b.h >= 80 && variant === 1) {
                const midH = shaftH * 0.52;
                const upH = shaftH - midH;
                const g1 = createArchitecturalBoxGeometry(shaftW, midH, shaftD, tw, th);
                facadeParts[b.style].push(paintAndTransformGeometry(g1, b.x, SIDEWALK_HEIGHT + baseH + midH * 0.5, b.z, b.baseColor));
                trimParts.push(paintAndTransformGeometry(new THREE.BoxGeometry(shaftW + 0.8, 0.7, shaftD + 0.8), b.x, SIDEWALK_HEIGHT + baseH + midH, b.z, b.trimColor));
                const upW = shaftW * 0.84;
                const upD = shaftD * 0.84;
                const g2 = createArchitecturalBoxGeometry(upW, upH, upD, tw, th);
                facadeParts[b.style].push(paintAndTransformGeometry(g2, b.x, SIDEWALK_HEIGHT + baseH + midH + upH * 0.5, b.z, b.baseColor));
            }
            else {
                const shaftGeo = createArchitecturalBoxGeometry(shaftW, shaftH, shaftD, tw, th);
                facadeParts[b.style].push(paintAndTransformGeometry(shaftGeo, b.x, SIDEWALK_HEIGHT + baseH + shaftH * 0.5, b.z, b.baseColor));
            }
            if (b.style === 'glass-tower' || b.style === 'tech-modern' || b.style === 'travertine-office') {
                const finSize = Math.min(1.4, shaftW * 0.048);
                const colH = b.h >= 80 && variant === 1 ? shaftH * 0.52 : shaftH;
                for (const [sx, sz] of [
                    [-1, -1],
                    [1, -1],
                    [-1, 1],
                    [1, 1],
                ]) {
                    trimParts.push(paintAndTransformGeometry(new THREE.BoxGeometry(finSize, colH + 0.5, finSize), b.x + sx * (shaftW * 0.5), SIDEWALK_HEIGHT + baseH + colH * 0.5, b.z + sz * (shaftD * 0.5), b.trimColor));
                }
            }
            if (b.balconySides && !b.pitchedRoof) {
                for (let fy = baseH + 4.5; fy < b.h - 2.2; fy += 6.2) {
                    trimParts.push(paintAndTransformGeometry(new THREE.BoxGeometry(shaftW + 1.0, 0.3, shaftD + 1.0), b.x, SIDEWALK_HEIGHT + fy, b.z, b.trimColor));
                }
            }
            let topY = SIDEWALK_HEIGHT + b.h;
            if (b.hasSetback) {
                const crownH = Math.max(9, b.h * 0.2);
                const crownW = shaftW * (variant === 1 ? 0.58 : 0.7);
                const crownD = shaftD * (variant === 1 ? 0.58 : 0.7);
                const crownGeo = createArchitecturalBoxGeometry(crownW, crownH, crownD, tw, th);
                facadeParts[b.style].push(paintAndTransformGeometry(crownGeo, b.x, topY + crownH * 0.5, b.z, b.baseColor));
                trimParts.push(paintAndTransformGeometry(new THREE.BoxGeometry(crownW + 0.9, 0.8, crownD + 0.9), b.x, topY + crownH, b.z, b.trimColor));
                topY += crownH;
                if (b.h > 130 && variant === 2) {
                    trimParts.push(paintAndTransformGeometry(new THREE.CylinderGeometry(0.18, 0.65, 22, 6), b.x, topY + 11, b.z, '#cbd5e1'));
                }
            }
            else if (!b.pitchedRoof) {
                trimParts.push(paintAndTransformGeometry(new THREE.BoxGeometry(shaftW + 0.7, 0.65, shaftD + 0.7), b.x, topY + 0.25, b.z, b.trimColor));
            }
            if (b.pitchedRoof || b.style === 'industrial-warehouse') {
                const roofH = b.style === 'suburban-home' ? 3.8 : b.style === 'university-hall' ? 5.2 : 2.6;
                const roofCol = b.style === 'industrial-warehouse'
                    ? '#475569'
                    : b.style === 'university-hall'
                        ? '#5c3c31'
                        : '#694437';
                const roofGeo = createGableRoofGeometry(b.w, roofH, b.d);
                gableParts.push(paintAndTransformGeometry(roofGeo, b.x, topY, b.z, roofCol));
            }
            if (b.h > 125) {
                beaconList.push({ x: b.x, y: topY + (variant === 2 ? 22 : 2.2), z: b.z });
            }
            if (b.hasRooftopUnit && !b.pitchedRoof) {
                rtList.push({
                    x: b.x - shaftW * 0.16,
                    y: topY + 1.3,
                    z: b.z - shaftD * 0.14,
                    w: Math.max(3, shaftW * 0.24),
                    h: 2.6,
                    d: Math.max(3, shaftD * 0.2),
                });
            }
            if (b.hasHelipad) {
                hpList.push({
                    x: b.x,
                    y: topY + 0.16,
                    z: b.z,
                    s: Math.min(shaftW, shaftD) * 0.56,
                });
            }
        });
        const mergedMap: Partial<Record<BuildingFacadeStyle, THREE.BufferGeometry>> = {};
        for (const style of STYLE_ORDER) {
            if (facadeParts[style].length > 0) {
                mergedMap[style] = mergeGeometries(facadeParts[style], false);
                facadeParts[style].forEach((g) => g.dispose());
            }
        }
        const sfMerged = storefrontParts.length > 0 ? mergeGeometries(storefrontParts, false) : null;
        storefrontParts.forEach((g) => g.dispose());
        const trimMerged = trimParts.length > 0 ? mergeGeometries(trimParts, false) : null;
        trimParts.forEach((g) => g.dispose());
        const gableMerged = gableParts.length > 0 ? mergeGeometries(gableParts, false) : null;
        gableParts.forEach((g) => g.dispose());
        return {
            mergedFacades: mergedMap,
            mergedStorefrontGeo: sfMerged,
            mergedTrimGeo: trimMerged,
            mergedGableGeo: gableMerged,
            rooftops: rtList,
            helipads: hpList,
            aviationBeacons: beaconList,
        };
    }, [blueprint]);
    const palmCanopyGeo = useMemo(() => createPalmCanopyGeometry(), []);
    const oakCanopyGeo = useMemo(() => createOakLeafCardCanopyGeometry(), []);
    const oakLeafTex = useMemo(() => getBotanicalLeafCardTexture(), []);
    const oakLeafMatPack = useMemo(() => {
        const mat = new THREE.MeshStandardMaterial({
            map: oakLeafTex ?? undefined,
            vertexColors: true,
            alphaTest: 0.42,
            roughness: 0.82,
            metalness: 0.02,
            side: THREE.DoubleSide,
        });
        const uniforms = applyVegetationShader(mat, {
            windStrength: 0.14,
            translucency: 0.4,
            enableSway: true,
            enableTranslucency: true,
        });
        return { mat, uniforms };
    }, [oakLeafTex]);
    useEffect(() => () => oakLeafMatPack.mat.dispose(), [oakLeafMatPack]);
    const oakTrunkGeo = useMemo(() => createForkedTrunkGeometry(), []);
    const oakGlbEntry = useMemo(() => getDropInAsset('tree-oak'), []);
    const palmGlbEntry = useMemo(() => getDropInAsset('tree-palm'), []);
    const pineGlbEntry = useMemo(() => getDropInAsset('tree-pine'), []);
    const heroPineInstances = useMemo<TreeTransform[]>(() => {
        const coords: [number, number, number][] = [
            [-28, 34, 0.95], [28, 34, 1.05], [-34, -34, 1.0], [34, -34, 0.9],
            [-84, 38, 1.05], [84, 38, 0.98], [-84, -38, 0.92], [84, -38, 1.08],
            [-144, 62, 1.0], [144, 62, 0.95], [-144, -62, 1.02], [144, -62, 0.96],
        ];
        return coords.map(([x, z, scale], i) => ({ x, y: SIDEWALK_HEIGHT, z, rotY: i * 1.17, scale }));
    }, []);
    const { mergedFenceGeo, mergedHedgeGeo } = useMemo(() => {
        const fenceParts: THREE.BufferGeometry[] = [];
        const hedgeParts: THREE.BufferGeometry[] = [];
        for (const plot of blueprint.suburbanPlots) {
            const y0 = SIDEWALK_HEIGHT;
            const segs = getSuburbanFenceSegments(plot);
            for (const seg of segs) {
                const horizX = seg.lenX >= seg.lenZ;
                const span = horizX ? seg.lenX : seg.lenZ;
                for (const ry of [0.36, 0.88]) {
                    const rail = new THREE.BoxGeometry(horizX ? span : 0.1, 0.09, horizX ? 0.1 : span);
                    fenceParts.push(paintAndTransformGeometry(rail, seg.x, y0 + ry, seg.z, '#f1f5f9'));
                    rail.dispose();
                }
                const step = 2.4;
                const count = Math.max(2, Math.floor(span / step) + 1);
                for (let k = 0; k < count; k++) {
                    const frac = count === 1 ? 0 : k / (count - 1) - 0.5;
                    const px = seg.x + (horizX ? frac * span : 0);
                    const pz = seg.z + (horizX ? 0 : frac * span);
                    const post = new THREE.BoxGeometry(0.14, 1.06, 0.14);
                    fenceParts.push(paintAndTransformGeometry(post, px, y0 + 0.53, pz, '#e2e8f0'));
                    post.dispose();
                }
            }
            const half = plot.size * 0.5;
            const gateZ = plot.gateSide === 'north' ? plot.z - half : plot.z + half;
            const outDir = plot.gateSide === 'north' ? -1 : 1;
            for (const side of [-3.5, 3.5]) {
                const pillarX = Math.max(plot.x - half + 1.5, Math.min(plot.x + half - 1.5, plot.houseX + side));
                const pillar = new THREE.BoxGeometry(0.3, 1.24, 0.3);
                fenceParts.push(paintAndTransformGeometry(pillar, pillarX, y0 + 0.62, gateZ, '#cbd5e1'));
                pillar.dispose();
            }
            const mbX = Math.min(plot.x + half - 1.2, plot.houseX + 4.3);
            const mbZ = gateZ + outDir * 0.85;
            const mbPost = new THREE.BoxGeometry(0.12, 1.0, 0.12);
            fenceParts.push(paintAndTransformGeometry(mbPost, mbX, y0 + 0.5, mbZ, '#334155'));
            mbPost.dispose();
            const mbBox = new THREE.BoxGeometry(0.3, 0.24, 0.45);
            fenceParts.push(paintAndTransformGeometry(mbBox, mbX, y0 + 1.05, mbZ, '#1d4ed8'));
            mbBox.dispose();
            const frontDoorZ = plot.houseZ + outDir * (plot.houseD * 0.5 + 0.9);
            const wallFaceZ = plot.houseZ + outDir * (plot.houseD * 0.5);
            const doorColors = ['#7c2d12', '#1e3a5f', '#14532d', '#475569'];
            const doorHue = doorColors[Math.abs(Math.round(plot.houseX + plot.houseZ)) % doorColors.length];
            const stoopGeo = new THREE.BoxGeometry(2.6, 0.22, 1.35);
            fenceParts.push(paintAndTransformGeometry(stoopGeo, plot.houseX, y0 + 0.11, wallFaceZ + outDir * 0.65, '#cbd5e1'));
            stoopGeo.dispose();
            const frameGeo = new THREE.BoxGeometry(1.95, 2.55, 0.16);
            fenceParts.push(paintAndTransformGeometry(frameGeo, plot.houseX, y0 + 1.38, wallFaceZ + outDir * 0.04, '#f8fafc'));
            frameGeo.dispose();
            const leafGeo = new THREE.BoxGeometry(1.5, 2.32, 0.2);
            fenceParts.push(paintAndTransformGeometry(leafGeo, plot.houseX, y0 + 1.32, wallFaceZ + outDir * 0.08, doorHue));
            leafGeo.dispose();
            const handleGeo = new THREE.BoxGeometry(0.09, 0.3, 0.12);
            fenceParts.push(paintAndTransformGeometry(handleGeo, plot.houseX + 0.52, y0 + 1.24, wallFaceZ + outDir * 0.18, '#facc15'));
            handleGeo.dispose();
            const porchRoofGeo = new THREE.BoxGeometry(3.0, 0.18, 1.45);
            fenceParts.push(paintAndTransformGeometry(porchRoofGeo, plot.houseX, y0 + 2.86, wallFaceZ + outDir * 0.68, '#334155'));
            porchRoofGeo.dispose();
            const porchLightGeo = new THREE.BoxGeometry(0.22, 0.34, 0.18);
            fenceParts.push(paintAndTransformGeometry(porchLightGeo, plot.houseX - 1.15, y0 + 2.15, wallFaceZ + outDir * 0.14, '#fef08a'));
            porchLightGeo.dispose();
            for (const sSide of [-4.2, 4.2]) {
                const shrub = new THREE.BoxGeometry(1.5, 0.72, 1.1);
                hedgeParts.push(paintAndTransformGeometry(shrub, plot.houseX + sSide, y0 + 0.36, frontDoorZ, '#2d5c32'));
                shrub.dispose();
            }
        }
        for (const yard of blueprint.residentialYards) {
            const y0 = SIDEWALK_HEIGHT;
            const half = yard.size * 0.5;
            const hedgeColor = '#2f5e32';
            for (const side of [-1, 1]) {
                for (const end of [-1, 1]) {
                    const hX = new THREE.BoxGeometry(11, 0.65, 0.7);
                    hedgeParts.push(paintAndTransformGeometry(hX, yard.x + end * 13.5, y0 + 0.32, yard.z + side * half, hedgeColor));
                    hX.dispose();
                    const hZ = new THREE.BoxGeometry(0.7, 0.65, 11);
                    hedgeParts.push(paintAndTransformGeometry(hZ, yard.x + side * half, y0 + 0.32, yard.z + end * 13.5, hedgeColor));
                    hZ.dispose();
                }
            }
        }
        const fGeo = fenceParts.length > 0 ? mergeGeometries(fenceParts, false) : null;
        fenceParts.forEach((g) => g.dispose());
        const hGeo = hedgeParts.length > 0 ? mergeGeometries(hedgeParts, false) : null;
        hedgeParts.forEach((g) => g.dispose());
        return { mergedFenceGeo: fGeo, mergedHedgeGeo: hGeo };
    }, [blueprint]);
    useEffect(() => {
        return () => {
            Object.values(mergedFacades).forEach((g) => g?.dispose());
            mergedStorefrontGeo?.dispose();
            mergedTrimGeo?.dispose();
            mergedGableGeo?.dispose();
            mergedFenceGeo?.dispose();
            mergedHedgeGeo?.dispose();
            palmCanopyGeo.dispose();
            oakCanopyGeo.dispose();
            oakTrunkGeo.dispose();
        };
    }, [
        mergedFacades,
        mergedStorefrontGeo,
        mergedTrimGeo,
        mergedGableGeo,
        mergedFenceGeo,
        mergedHedgeGeo,
        palmCanopyGeo,
        oakCanopyGeo,
        oakTrunkGeo,
    ]);
    const streetLamps = useMemo(() => {
        const arr: {
            x: number;
            z: number;
            rotY: number;
        }[] = [];
        for (const rx of ROAD_COORDS) {
            for (const rz of ROAD_COORDS) {
                if (rz > 430)
                    continue;
                arr.push({ x: rx + 9.2, z: rz - 9.2, rotY: -Math.PI * 0.25 });
                if (rx % 240 === 0 || rz % 240 === 0) {
                    arr.push({ x: rx - 9.2, z: rz + 9.2, rotY: Math.PI * 0.75 });
                }
            }
        }
        return arr;
    }, []);
    const palms = useMemo(() => blueprint.props.filter((p) => p.kind === 'palm'), [blueprint]);
    const oaks = useMemo(() => blueprint.props.filter((p) => p.kind === 'oak'), [blueprint]);
    const heroOakInstances = useMemo<TreeTransform[]>(() => {
        return oaks
            .slice()
            .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))
            .slice(0, 16)
            .map((o) => ({ x: o.x, y: SIDEWALK_HEIGHT, z: o.z, rotY: o.rotY, scale: o.scale * 0.95 }));
    }, [oaks]);
    const heroPalmInstances = useMemo<TreeTransform[]>(() => {
        return palms
            .slice()
            .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))
            .slice(0, 12)
            .map((p) => ({ x: p.x, y: SIDEWALK_HEIGHT, z: p.z, rotY: p.rotY, scale: p.scale * 0.95 }));
    }, [palms]);
    const containers = useMemo(() => blueprint.props.filter((p) => p.kind === 'container'), [blueprint]);
    const heroProps = useMemo(() => blueprint.props.filter((p) => [
        'gas-station',
        'construction',
        'park-fountain',
        'park-pond',
        'stadium-field',
        'cargo-ship',
        'crane',
        'billboard',
        'bus-shelter',
        'boat',
        'park-bench',
        'cafe-patio',
    ].includes(p.kind)), [blueprint]);
    useEffect(() => {
        const dummy = new THREE.Object3D();
        const color = new THREE.Color();
        if (rooftopRef.current) {
            rooftops.forEach((r, i) => {
                dummy.position.set(r.x, r.y, r.z);
                dummy.rotation.set(0, 0, 0);
                dummy.scale.set(r.w, r.h, r.d);
                dummy.updateMatrix();
                rooftopRef.current!.setMatrixAt(i, dummy.matrix);
            });
            rooftopRef.current.instanceMatrix.needsUpdate = true;
        }
        if (helipadRef.current) {
            helipads.forEach((h, i) => {
                dummy.position.set(h.x, h.y, h.z);
                dummy.rotation.set(-Math.PI / 2, 0, 0);
                dummy.scale.set(h.s, h.s, 1);
                dummy.updateMatrix();
                helipadRef.current!.setMatrixAt(i, dummy.matrix);
            });
            helipadRef.current.instanceMatrix.needsUpdate = true;
        }
        if (lampPoleRef.current && lampHeadRef.current) {
            streetLamps.forEach((l, i) => {
                dummy.position.set(l.x, SIDEWALK_HEIGHT, l.z);
                dummy.rotation.set(0, l.rotY, 0);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                lampPoleRef.current!.setMatrixAt(i, dummy.matrix);
                dummy.position.set(l.x + Math.sin(l.rotY) * 1.18, SIDEWALK_HEIGHT + 7.04, l.z + Math.cos(l.rotY) * 1.18);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                lampHeadRef.current!.setMatrixAt(i, dummy.matrix);
                if (lampConeRef.current) {
                    dummy.position.set(l.x + Math.sin(l.rotY) * 1.45, SIDEWALK_HEIGHT + 3.05, l.z + Math.cos(l.rotY) * 1.45);
                    dummy.rotation.set(0, 0, 0);
                    dummy.scale.set(1, 1, 1);
                    dummy.updateMatrix();
                    lampConeRef.current.setMatrixAt(i, dummy.matrix);
                }
            });
            lampPoleRef.current.instanceMatrix.needsUpdate = true;
            lampHeadRef.current.instanceMatrix.needsUpdate = true;
            if (lampConeRef.current) {
                lampConeRef.current.instanceMatrix.needsUpdate = true;
            }
        }
        if (hydrantRef.current) {
            streetLamps.forEach((l, i) => {
                if (i % 2 !== 0)
                    return;
                const idx = Math.floor(i / 2);
                dummy.position.set(l.x - Math.sin(l.rotY) * 0.85, SIDEWALK_HEIGHT, l.z - Math.cos(l.rotY) * 0.85);
                dummy.rotation.set(0, 0, 0);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                hydrantRef.current!.setMatrixAt(idx, dummy.matrix);
            });
            hydrantRef.current.instanceMatrix.needsUpdate = true;
        }
        if (trashBinRef.current) {
            streetLamps.forEach((l, i) => {
                if (i % 2 !== 1)
                    return;
                const idx = Math.floor(i / 2);
                dummy.position.set(l.x + Math.sin(l.rotY) * 0.95, SIDEWALK_HEIGHT, l.z + Math.cos(l.rotY) * 0.95);
                dummy.rotation.set(0, l.rotY, 0);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                trashBinRef.current!.setMatrixAt(idx, dummy.matrix);
            });
            trashBinRef.current.instanceMatrix.needsUpdate = true;
        }
        if (bollardRef.current) {
            let bIdx = 0;
            for (const rx of [-60, 60, 180]) {
                for (const rz of [-60, 60, 180, 300]) {
                    for (const [ox, oz] of [
                        [-8.0, -10.8],
                        [-10.8, -8.0],
                        [8.0, 10.8],
                        [10.8, 8.0],
                    ]) {
                        dummy.position.set(rx + ox, SIDEWALK_HEIGHT + 0.45, rz + oz);
                        dummy.rotation.set(0, 0, 0);
                        dummy.scale.set(1, 1, 1);
                        dummy.updateMatrix();
                        bollardRef.current!.setMatrixAt(bIdx++, dummy.matrix);
                    }
                }
            }
            bollardRef.current.count = bIdx;
            bollardRef.current.instanceMatrix.needsUpdate = true;
        }
        if (subLawnRef.current && subDrivewayRef.current) {
            blueprint.suburbanPlots.forEach((plot, i) => {
                dummy.position.set(plot.x, SIDEWALK_HEIGHT + 0.02, plot.z);
                dummy.rotation.set(-Math.PI / 2, 0, 0);
                dummy.scale.set(plot.size, plot.size, 1);
                dummy.updateMatrix();
                subLawnRef.current!.setMatrixAt(i, dummy.matrix);
                color.set(plot.lawnColor);
                subLawnRef.current!.setColorAt(i, color);
                const houseEdgeZ = plot.gateSide === 'north' ? plot.houseZ - plot.houseD * 0.5 : plot.houseZ + plot.houseD * 0.5;
                const streetEdgeZ = plot.gateSide === 'north' ? plot.z - plot.size * 0.5 - 5.5 : plot.z + plot.size * 0.5 + 5.5;
                const driveCenterZ = (houseEdgeZ + streetEdgeZ) * 0.5;
                const driveLen = Math.abs(streetEdgeZ - houseEdgeZ);
                dummy.position.set(plot.houseX, SIDEWALK_HEIGHT + 0.032, driveCenterZ);
                dummy.rotation.set(-Math.PI / 2, 0, 0);
                dummy.scale.set(4.6, driveLen, 1);
                dummy.updateMatrix();
                subDrivewayRef.current!.setMatrixAt(i, dummy.matrix);
            });
            subLawnRef.current.instanceMatrix.needsUpdate = true;
            if (subLawnRef.current.instanceColor)
                subLawnRef.current.instanceColor.needsUpdate = true;
            subDrivewayRef.current.instanceMatrix.needsUpdate = true;
        }
        if (resYardRef.current) {
            blueprint.residentialYards.forEach((yard, i) => {
                dummy.position.set(yard.x, SIDEWALK_HEIGHT + 0.018, yard.z);
                dummy.rotation.set(-Math.PI / 2, 0, 0);
                dummy.scale.set(yard.size, yard.size, 1);
                dummy.updateMatrix();
                resYardRef.current!.setMatrixAt(i, dummy.matrix);
            });
            resYardRef.current.instanceMatrix.needsUpdate = true;
        }
        if (palmTrunkRef.current && palmCrownRef.current) {
            palms.forEach((p, i) => {
                const yBase = p.z > 430 ? 0.16 : SIDEWALK_HEIGHT;
                const trunkH = 7.6 * p.scale;
                dummy.position.set(p.x, yBase + trunkH * 0.5, p.z);
                dummy.rotation.set(0.06, p.rotY, 0.04);
                dummy.scale.set(p.scale, p.scale, p.scale);
                dummy.updateMatrix();
                palmTrunkRef.current!.setMatrixAt(i, dummy.matrix);
                dummy.position.set(p.x + Math.sin(p.rotY) * 0.35, yBase + trunkH + 0.15, p.z);
                dummy.rotation.set(0, p.rotY, 0);
                dummy.scale.set(p.scale, p.scale, p.scale);
                dummy.updateMatrix();
                palmCrownRef.current!.setMatrixAt(i, dummy.matrix);
            });
            palmTrunkRef.current.instanceMatrix.needsUpdate = true;
            palmCrownRef.current.instanceMatrix.needsUpdate = true;
        }
        if (oakTrunkRef.current && oakCrownRef.current && planterRef.current && shrubRef.current) {
            oaks.forEach((o, i) => {
                const isLawnTree = o.id.startsWith('sub-tree-');
                dummy.position.set(o.x, SIDEWALK_HEIGHT, o.z);
                dummy.rotation.set(0, o.rotY, 0);
                dummy.scale.set(o.scale, o.scale, o.scale);
                dummy.updateMatrix();
                oakTrunkRef.current!.setMatrixAt(i, dummy.matrix);
                dummy.position.set(o.x, SIDEWALK_HEIGHT + 4.4 * o.scale, o.z);
                dummy.rotation.set(0, o.rotY, 0);
                dummy.scale.set(o.scale, o.scale, o.scale);
                dummy.updateMatrix();
                oakCrownRef.current!.setMatrixAt(i, dummy.matrix);
                if (isLawnTree) {
                    dummy.position.set(o.x, SIDEWALK_HEIGHT - 1, o.z);
                    dummy.rotation.set(0, 0, 0);
                    dummy.scale.set(0.001, 0.001, 0.001);
                }
                else {
                    dummy.position.set(o.x, SIDEWALK_HEIGHT + 0.25, o.z);
                    dummy.rotation.set(0, 0, 0);
                    dummy.scale.set(2.4, 0.5, 2.4);
                }
                dummy.updateMatrix();
                planterRef.current!.setMatrixAt(i, dummy.matrix);
                if (isLawnTree) {
                    dummy.position.set(o.x, SIDEWALK_HEIGHT - 1, o.z);
                    dummy.scale.set(0.001, 0.001, 0.001);
                }
                else {
                    dummy.position.set(o.x, SIDEWALK_HEIGHT + 0.55, o.z);
                    dummy.scale.set(1.8, 0.35, 1.8);
                }
                dummy.updateMatrix();
                shrubRef.current!.setMatrixAt(i, dummy.matrix);
            });
            oakTrunkRef.current.instanceMatrix.needsUpdate = true;
            oakCrownRef.current.instanceMatrix.needsUpdate = true;
            planterRef.current.instanceMatrix.needsUpdate = true;
            shrubRef.current.instanceMatrix.needsUpdate = true;
        }
        if (containerRef.current) {
            containers.forEach((c, i) => {
                const level = Math.round(c.rotY);
                dummy.position.set(c.x, SIDEWALK_HEIGHT + 1.45 + level * 2.9, c.z);
                dummy.rotation.set(0, 0, 0);
                dummy.scale.set(12.2, 2.85, 3.0);
                dummy.updateMatrix();
                containerRef.current!.setMatrixAt(i, dummy.matrix);
                color.set(c.color ?? '#c2410c');
                containerRef.current!.setColorAt(i, color);
            });
            containerRef.current.instanceMatrix.needsUpdate = true;
            if (containerRef.current.instanceColor)
                containerRef.current.instanceColor.needsUpdate = true;
        }
    }, [blueprint, rooftops, helipads, streetLamps, palms, oaks, containers]);
    useFrame((state) => {
        const { timeOfDay } = useGameStore.getState();
        const h = ((timeOfDay % 24) + 24) % 24;
        const nightWeight = h >= 18.2 ? Math.min(1, (h - 18.2) / 1.8) : h <= 6.2 ? Math.max(0, 1 - (h - 4.8) / 1.4) : 0;
        if (Math.abs(nightWeight - lastNightRef.current) > 0.002) {
            lastNightRef.current = nightWeight;
            for (const style of STYLE_ORDER) {
                const mat = facadeMatRefs.current[style];
                if (!mat)
                    continue;
                if (style === 'industrial-warehouse') {
                    mat.emissiveIntensity = 0;
                }
                else {
                    mat.emissiveIntensity = 0.06 + nightWeight * 1.15;
                }
            }
            if (storefrontMatRef.current) {
                storefrontMatRef.current.emissiveIntensity = 0.25 + nightWeight * 0.95;
            }
            if (lampHeadMatRef.current) {
                lampHeadMatRef.current.emissiveIntensity = 0.12 + nightWeight * 3.0;
            }
        }
        oakLeafMatPack.uniforms.uTime.value = state.clock.elapsedTime;
        oakLeafMatPack.uniforms.uSunDir.value.copy(liveAtmosphere.sunDir);
        oakLeafMatPack.uniforms.uSunColor.value.copy(liveAtmosphere.sunColor);
        if (lampConeMatRef.current && lampConeRef.current) {
            const st = useGameStore.getState();
            const showCones = st.quality !== 'LOW' && nightWeight > 0.25;
            lampConeRef.current.visible = showCones;
            if (showCones) {
                const rainBoost = st.wetness * 0.06;
                lampConeMatRef.current.opacity = Math.min(0.16, (nightWeight - 0.25) * 0.12 + rainBoost);
            }
        }
        if (beaconMatRef.current) {
            const pulse = Math.sin(state.clock.elapsedTime * 3.5) > 0.15 ? 1 : 0.15;
            beaconMatRef.current.color.setRGB(pulse, 0.08 * pulse, 0.08 * pulse);
        }
        const t = state.clock.elapsedTime;
        const px = getTrafficSignalPhase(t, 'x');
        const pz = getTrafficSignalPhase(t, 'z');
        if (px !== lastSigXRef.current) {
            lastSigXRef.current = px;
            sigXRed.color.set(px === 'red' ? '#ef4444' : '#2d1212');
            sigXAmber.color.set(px === 'yellow' ? '#f59e0b' : '#2b2416');
            sigXGreen.color.set(px === 'green' ? '#22c55e' : '#14291b');
        }
        if (pz !== lastSigZRef.current) {
            lastSigZRef.current = pz;
            sigZRed.color.set(pz === 'red' ? '#ef4444' : '#2d1212');
            sigZAmber.color.set(pz === 'yellow' ? '#f59e0b' : '#2b2416');
            sigZGreen.color.set(pz === 'green' ? '#22c55e' : '#14291b');
        }
    });
    const stylePropsMap = useMemo(() => {
        const glassProps = {
            map: textures.glassTowerMap,
            normalMap: textures.glassTowerNormalMap,
            normalScale: new THREE.Vector2(0.45, 0.45),
            emissiveMap: textures.glassTowerEmissive,
            roughnessMap: textures.glassTowerRoughness,
            emissive: new THREE.Color('#ffe4b8'),
            roughness: 0.18,
            metalness: 0.55,
            envMapIntensity: 1.35,
            vertexColors: true,
        };
        const travertineProps = {
            map: textures.travertineMap,
            normalMap: textures.travertineNormalMap,
            normalScale: new THREE.Vector2(0.75, 0.75),
            emissiveMap: textures.travertineEmissive,
            emissive: new THREE.Color('#ffd9a0'),
            roughness: 0.6,
            metalness: 0.1,
            envMapIntensity: 0.65,
            vertexColors: true,
        };
        const artDecoProps = {
            map: textures.artDecoMap,
            emissiveMap: textures.artDecoEmissive,
            emissive: new THREE.Color('#ffe0b8'),
            roughness: 0.48,
            metalness: 0.12,
            vertexColors: true,
        };
        const industrialProps = {
            map: textures.industrialMap,
            normalMap: textures.industrialNormalMap,
            normalScale: new THREE.Vector2(0.7, 0.7),
            roughness: 0.72,
            metalness: 0.38,
            vertexColors: true,
        };
        const brickProps = {
            map: textures.brickMap,
            normalMap: textures.brickNormalMap,
            normalScale: new THREE.Vector2(0.9, 0.9),
            emissiveMap: textures.brickEmissive,
            emissive: new THREE.Color('#ffd196'),
            roughness: 0.74,
            metalness: 0.06,
            vertexColors: true,
        };
        return {
            'glass-tower': glassProps,
            'tech-modern': glassProps,
            'travertine-office': travertineProps,
            'university-hall': travertineProps,
            'art-deco-pastel': artDecoProps,
            'waterfront-hotel': artDecoProps,
            'industrial-warehouse': industrialProps,
            'brick-residential': brickProps,
            'suburban-home': brickProps,
        } satisfies Record<BuildingFacadeStyle, object>;
    }, [textures]);
    const getStyleMaterialProps = (style: BuildingFacadeStyle) => stylePropsMap[style];
    const sigXRedRef = useRef<THREE.InstancedMesh>(null);
    const sigXAmberRef = useRef<THREE.InstancedMesh>(null);
    const sigXGreenRef = useRef<THREE.InstancedMesh>(null);
    const sigZRedRef = useRef<THREE.InstancedMesh>(null);
    const sigZAmberRef = useRef<THREE.InstancedMesh>(null);
    const sigZGreenRef = useRef<THREE.InstancedMesh>(null);
    const signalIntersections = useMemo(() => {
        const out: [
            number,
            number
        ][] = [];
        for (const rx of [-180, -60, 60, 180, 300]) {
            for (const rz of [-60, 60, 180, 300]) {
                out.push([rx, rz]);
            }
        }
        return out;
    }, []);
    const signalFrameGeo = useMemo(() => {
        const parts: THREE.BufferGeometry[] = [];
        for (const [ix, iz] of signalIntersections) {
            const y0 = SIDEWALK_HEIGHT;
            const pole1 = new THREE.CylinderGeometry(0.16, 0.2, 5.6, 8);
            parts.push(paintAndTransformGeometry(pole1, ix - 8.8, y0 + 2.8, iz - 8.8, '#1e242d'));
            pole1.dispose();
            const arm1 = new THREE.BoxGeometry(0.26, 0.26, 6.2);
            parts.push(paintAndTransformGeometry(arm1, ix - 8.8, y0 + 5.4, iz - 5.8, '#1e242d'));
            arm1.dispose();
            const box1 = new THREE.BoxGeometry(0.52, 1.38, 0.52);
            parts.push(paintAndTransformGeometry(box1, ix - 8.8, y0 + 4.95, iz - 3.6, '#18181b'));
            box1.dispose();
            const pole2 = new THREE.CylinderGeometry(0.16, 0.2, 5.6, 8);
            parts.push(paintAndTransformGeometry(pole2, ix + 8.8, y0 + 2.8, iz + 8.8, '#1e242d'));
            pole2.dispose();
            const arm2 = new THREE.BoxGeometry(6.2, 0.26, 0.26);
            parts.push(paintAndTransformGeometry(arm2, ix + 5.8, y0 + 5.4, iz + 8.8, '#1e242d'));
            arm2.dispose();
            const box2 = new THREE.BoxGeometry(0.52, 1.38, 0.52);
            parts.push(paintAndTransformGeometry(box2, ix + 3.6, y0 + 4.95, iz + 8.8, '#18181b'));
            box2.dispose();
        }
        const merged = mergeGeometries(parts, false);
        parts.forEach((p) => p.dispose());
        return merged;
    }, [signalIntersections]);
    useEffect(() => {
        return () => {
            signalFrameGeo?.dispose();
        };
    }, [signalFrameGeo]);
    useEffect(() => {
        const dummy = new THREE.Object3D();
        const applyBulbMatrices = (mesh: THREE.InstancedMesh | null, offsetX: number, offsetY: number, offsetZ: number) => {
            if (!mesh)
                return;
            signalIntersections.forEach(([ix, iz], idx) => {
                dummy.position.set(ix + offsetX, SIDEWALK_HEIGHT + 4.95 + offsetY, iz + offsetZ);
                dummy.rotation.set(0, 0, 0);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                mesh.setMatrixAt(idx, dummy.matrix);
            });
            mesh.instanceMatrix.needsUpdate = true;
        };
        applyBulbMatrices(sigXRedRef.current, -8.8, 0.42, -3.6);
        applyBulbMatrices(sigXAmberRef.current, -8.8, 0, -3.6);
        applyBulbMatrices(sigXGreenRef.current, -8.8, -0.42, -3.6);
        applyBulbMatrices(sigZRedRef.current, 3.6, 0.42, 8.8);
        applyBulbMatrices(sigZAmberRef.current, 3.6, 0, 8.8);
        applyBulbMatrices(sigZGreenRef.current, 3.6, -0.42, 8.8);
    }, [signalIntersections]);
    return (<group>

      {STYLE_ORDER.map((style) => {
            const geo = mergedFacades[style];
            if (!geo)
                return null;
            const props = getStyleMaterialProps(style);
            return (<mesh key={style} geometry={geo} castShadow={shadowsEnabled} receiveShadow>
            <meshStandardMaterial ref={(el) => {
                    facadeMatRefs.current[style] = el;
                }} {...props}/>
          </mesh>);
        })}

      {mergedStorefrontGeo && (<mesh geometry={mergedStorefrontGeo} castShadow={shadowsEnabled} receiveShadow>
          <meshStandardMaterial ref={storefrontMatRef} map={textures.storefrontMap} emissiveMap={textures.storefrontEmissive} emissive="#ffd699" emissiveIntensity={0.32} roughness={0.28} metalness={0.32} vertexColors/>
        </mesh>)}

      {mergedTrimGeo && (<mesh geometry={mergedTrimGeo} castShadow={shadowsEnabled} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.45} metalness={0.42}/>
        </mesh>)}

      {mergedGableGeo && (<mesh geometry={mergedGableGeo} castShadow={shadowsEnabled} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.82} metalness={0.08}/>
        </mesh>)}

      {rooftops.length > 0 && (<instancedMesh ref={rooftopRef} args={[undefined, undefined, rooftops.length]} frustumCulled={false}>
          <boxGeometry args={[1, 1, 1]}/>
          <meshStandardMaterial color="#4b5563" roughness={0.7} metalness={0.35}/>
        </instancedMesh>)}

      {helipads.length > 0 && (<instancedMesh ref={helipadRef} args={[undefined, undefined, helipads.length]} frustumCulled={false}>
          <planeGeometry args={[1, 1]}/>
          <meshStandardMaterial map={textures.helipadMap} roughness={0.65} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2}/>
        </instancedMesh>)}

      {aviationBeacons.map((b, idx) => (<mesh key={`av-${idx}`} position={[b.x, b.y, b.z]}>
          <sphereGeometry args={[0.55, 8, 8]}/>
          <meshBasicMaterial ref={idx === 0 ? beaconMatRef : undefined} color="#ef4444"/>
        </mesh>))}

      {streetLamps.length > 1 && (<>
          <instancedMesh ref={hydrantRef} args={[hydrantGeo, undefined, Math.ceil(streetLamps.length / 2)]} frustumCulled={false}>
            <meshStandardMaterial vertexColors roughness={0.4} metalness={0.3}/>
          </instancedMesh>
          <instancedMesh ref={trashBinRef} args={[trashBinGeo, undefined, Math.floor(streetLamps.length / 2)]} frustumCulled={false}>
            <meshStandardMaterial vertexColors roughness={0.45} metalness={0.55}/>
          </instancedMesh>
        </>)}

      <instancedMesh ref={bollardRef} args={[undefined, undefined, 48]} frustumCulled={false}>
        <cylinderGeometry args={[0.11, 0.12, 0.9, 8]}/>
        <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.75}/>
      </instancedMesh>

      
      {blueprint.suburbanPlots.length > 0 && (<>
          <instancedMesh ref={subLawnRef} args={[undefined, undefined, blueprint.suburbanPlots.length]} receiveShadow frustumCulled={false}>
            <planeGeometry args={[1, 1]}/>
            <meshStandardMaterial map={textures.grassMap} normalMap={textures.grassNormalMap} normalScale={[0.45, 0.45] as unknown as THREE.Vector2} roughness={0.93}/>
          </instancedMesh>
          <instancedMesh ref={subDrivewayRef} args={[undefined, undefined, blueprint.suburbanPlots.length]} receiveShadow frustumCulled={false}>
            <planeGeometry args={[1, 1]}/>
            <meshStandardMaterial map={textures.sidewalkMap} normalMap={textures.sidewalkNormalMap} normalScale={[0.45, 0.45] as unknown as THREE.Vector2} color="#b8bec5" roughness={0.85}/>
          </instancedMesh>
        </>)}

      {mergedFenceGeo && (<mesh geometry={mergedFenceGeo} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.72}/>
        </mesh>)}

      
      {blueprint.residentialYards.length > 0 && (<instancedMesh ref={resYardRef} args={[undefined, undefined, blueprint.residentialYards.length]} receiveShadow frustumCulled={false}>
          <planeGeometry args={[1, 1]}/>
          <meshStandardMaterial map={textures.grassMap} normalMap={textures.grassNormalMap} normalScale={[0.45, 0.45] as unknown as THREE.Vector2} color="#3d6b3e" roughness={0.93}/>
        </instancedMesh>)}

      {mergedHedgeGeo && (<mesh geometry={mergedHedgeGeo} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.9}/>
        </mesh>)}

      
      {blueprint.campusQuads.map((q) => (<mesh key={`quad-${q.x}-${q.z}`} rotation={[-Math.PI / 2, 0, 0]} position={[q.x, SIDEWALK_HEIGHT + 0.025, q.z]} receiveShadow>
          <planeGeometry args={[86, 86]}/>
          <meshStandardMaterial map={textures.grassMap} normalMap={textures.grassNormalMap} normalScale={[0.45, 0.45] as unknown as THREE.Vector2} color="#467343" roughness={0.92}/>
        </mesh>))}

      {blueprint.parkBlocks.map((p) => (<mesh key={`park-${p.x}-${p.z}`} rotation={[-Math.PI / 2, 0, 0]} position={[p.x, SIDEWALK_HEIGHT + 0.05, p.z]} receiveShadow>
          <planeGeometry args={[86, 86]}/>
          <meshStandardMaterial map={textures.grassMap} normalMap={textures.grassNormalMap} normalScale={[0.45, 0.45] as unknown as THREE.Vector2} roughness={0.92} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2}/>
        </mesh>))}

      <instancedMesh ref={lampPoleRef} args={[lampPoleGeo, undefined, streetLamps.length]} frustumCulled={false}>
        <meshStandardMaterial vertexColors metalness={0.65} roughness={0.4}/>
      </instancedMesh>
      <instancedMesh ref={lampHeadRef} args={[undefined, undefined, streetLamps.length]} frustumCulled={false}>
        <boxGeometry args={[0.42, 0.1, 0.78]}/>
        <meshStandardMaterial ref={lampHeadMatRef} color="#fff1d0" emissive="#ffcf7d" emissiveIntensity={0.4} roughness={0.2}/>
      </instancedMesh>
      <instancedMesh ref={lampConeRef} args={[undefined, undefined, streetLamps.length]} frustumCulled={false} visible={false}>
        <coneGeometry args={[3.4, 6.2, 12, 1, true]}/>
        <meshBasicMaterial ref={lampConeMatRef} color="#ffdfa0" transparent opacity={0.08} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide}/>
      </instancedMesh>

      {signalFrameGeo && (<mesh geometry={signalFrameGeo}>
          <meshStandardMaterial vertexColors metalness={0.6} roughness={0.4}/>
        </mesh>)}
      <instancedMesh ref={sigXRedRef} args={[undefined, undefined, signalIntersections.length]} material={sigXRed} frustumCulled={false}>
        <boxGeometry args={[0.56, 0.28, 0.28]}/>
      </instancedMesh>
      <instancedMesh ref={sigXAmberRef} args={[undefined, undefined, signalIntersections.length]} material={sigXAmber} frustumCulled={false}>
        <boxGeometry args={[0.56, 0.28, 0.28]}/>
      </instancedMesh>
      <instancedMesh ref={sigXGreenRef} args={[undefined, undefined, signalIntersections.length]} material={sigXGreen} frustumCulled={false}>
        <boxGeometry args={[0.56, 0.28, 0.28]}/>
      </instancedMesh>
      <instancedMesh ref={sigZRedRef} args={[undefined, undefined, signalIntersections.length]} material={sigZRed} frustumCulled={false}>
        <boxGeometry args={[0.28, 0.28, 0.56]}/>
      </instancedMesh>
      <instancedMesh ref={sigZAmberRef} args={[undefined, undefined, signalIntersections.length]} material={sigZAmber} frustumCulled={false}>
        <boxGeometry args={[0.28, 0.28, 0.56]}/>
      </instancedMesh>
      <instancedMesh ref={sigZGreenRef} args={[undefined, undefined, signalIntersections.length]} material={sigZGreen} frustumCulled={false}>
        <boxGeometry args={[0.28, 0.28, 0.56]}/>
      </instancedMesh>

      {palms.length > 0 && (<>
          <instancedMesh ref={palmTrunkRef} args={[undefined, undefined, palms.length]} frustumCulled={false}>
            <cylinderGeometry args={[0.19, 0.4, 7.6, 7]}/>
            <meshStandardMaterial color="#6b5642" roughness={0.9}/>
          </instancedMesh>
          <instancedMesh ref={palmCrownRef} args={[palmCanopyGeo, undefined, palms.length]} frustumCulled={false}>
            <meshStandardMaterial color="#3c7340" roughness={0.76} side={THREE.DoubleSide}/>
          </instancedMesh>
        </>)}

      {oaks.length > 0 && (<>
          <instancedMesh ref={oakTrunkRef} args={[oakTrunkGeo, undefined, oaks.length]} castShadow={shadowsEnabled} receiveShadow frustumCulled={false}>
            <meshStandardMaterial vertexColors roughness={0.9}/>
          </instancedMesh>
          <instancedMesh ref={oakCrownRef} args={[oakCanopyGeo, oakLeafMatPack.mat, oaks.length]} castShadow={shadowsEnabled} receiveShadow frustumCulled={false}/>
          <instancedMesh ref={planterRef} args={[undefined, undefined, oaks.length]} receiveShadow frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]}/>
            <meshStandardMaterial color="#64748b" roughness={0.82}/>
          </instancedMesh>
          <instancedMesh ref={shrubRef} args={[undefined, undefined, oaks.length]} frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]}/>
            <meshStandardMaterial color="#2f5e32" roughness={0.9}/>
          </instancedMesh>
        </>)}

      {oakGlbEntry && heroOakInstances.length > 0 && (
        <TreeGltfInstancer entry={oakGlbEntry} instances={heroOakInstances} />
      )}
      {palmGlbEntry && heroPalmInstances.length > 0 && (
        <TreeGltfInstancer entry={palmGlbEntry} instances={heroPalmInstances} />
      )}
      {pineGlbEntry && heroPineInstances.length > 0 && (
        <TreeGltfInstancer entry={pineGlbEntry} instances={heroPineInstances} />
      )}

      {containers.length > 0 && (<instancedMesh ref={containerRef} args={[undefined, undefined, containers.length]} receiveShadow frustumCulled={false}>
          <boxGeometry args={[1, 1, 1]}/>
          <meshStandardMaterial map={textures.industrialMap} roughness={0.62} metalness={0.35}/>
        </instancedMesh>)}

      {heroProps.map((p) => {
            if (p.kind === 'gas-station') {
                return (<group key={p.id} position={[p.x, SIDEWALK_HEIGHT, p.z]}>
              <mesh position={[0, 5.4, 0]} castShadow geometry={heroBox([28, 1.1, 18])} material={heroStandard({ color: "#f8fafc", roughness: 0.4 })}/>
              <mesh position={[0, 5.5, 9.1]} geometry={heroBox([28, 0.6, 0.3])} material={heroStandard({ color: "#e11d48", emissive: "#e11d48", emissiveIntensity: 0.7 })}/>
              {[-9, 9].map((px) => (<group key={px}>
                  <mesh position={[px, 2.7, -5]} castShadow geometry={heroCylinder([0.4, 0.4, 5.4, 8])} material={heroStandard({ color: "#cbd5e1", metalness: 0.5 })}/>
                  <mesh position={[px, 2.7, 5]} castShadow geometry={heroCylinder([0.4, 0.4, 5.4, 8])} material={heroStandard({ color: "#cbd5e1", metalness: 0.5 })}/>
                  <mesh position={[px * 0.45, 1.2, 0]} castShadow geometry={heroBox([1.4, 2.2, 1.0])} material={heroStandard({ color: "#334155", roughness: 0.4 })}/>
                </group>))}
              <mesh position={[0, 3.2, -18]} castShadow geometry={heroBox([26, 6.4, 12])} material={heroStandard({ color: "#475569", roughness: 0.6 })}/>
            </group>);
            }
            if (p.kind === 'construction') {
                return (<group key={p.id} position={[p.x, SIDEWALK_HEIGHT, p.z]}>
              <mesh position={[-6, 18, 0]} castShadow receiveShadow geometry={heroBox([28, 36, 28])} material={heroStandard({ color: "#6b7280", roughness: 0.9 })}/>
              <mesh position={[16, 26, -8]} castShadow geometry={heroBox([2.4, 52, 2.4])} material={heroStandard({ color: "#eab308", roughness: 0.5, metalness: 0.4 })}/>
              <mesh position={[4, 51, -8]} castShadow geometry={heroBox([42, 2.0, 2.0])} material={heroStandard({ color: "#eab308", roughness: 0.5, metalness: 0.4 })}/>
              <mesh position={[0, 0.7, 36]} geometry={heroBox([68, 1.4, 0.8])} material={heroStandard({ color: "#ea580c", roughness: 0.7 })}/>
            </group>);
            }
            if (p.kind === 'crane') {
                return (<group key={p.id} position={[p.x, SIDEWALK_HEIGHT, p.z]} rotation={[0, p.rotY, 0]}>
              <mesh position={[0, 14, -12]} castShadow geometry={heroBox([1.8, 28, 1.8])} material={heroStandard({ color: "#d97706", metalness: 0.4, roughness: 0.5 })}/>
              <mesh position={[0, 14, 12]} castShadow geometry={heroBox([1.8, 28, 1.8])} material={heroStandard({ color: "#d97706", metalness: 0.4, roughness: 0.5 })}/>
              <mesh position={[0, 27.5, 0]} castShadow geometry={heroBox([2.2, 2.2, 30])} material={heroStandard({ color: "#d97706", metalness: 0.4, roughness: 0.5 })}/>
            </group>);
            }
            if (p.kind === 'park-fountain') {
                return (<group key={p.id} position={[p.x, SIDEWALK_HEIGHT, p.z]}>
              <mesh position={[0, 0.4, 0]} receiveShadow geometry={heroCylinder([8.5, 9, 0.8, 24])} material={heroStandard({ color: "#94a3b8", roughness: 0.6 })}/>
              <mesh position={[0, 0.65, 0]} geometry={heroCylinder([7.4, 7.4, 0.3, 24])} material={heroStandard({ color: "#1d748f", roughness: 0.1, metalness: 0.2 })}/>
              <mesh position={[0, 2.2, 0]} castShadow geometry={heroCylinder([0.9, 1.4, 3.6, 12])} material={heroStandard({ color: "#cbd5e1", roughness: 0.5 })}/>
              <mesh position={[0, 4.1, 0]} geometry={heroCylinder([2.6, 0.7, 0.4, 16])} material={heroStandard({ color: "#e2e8f0", roughness: 0.4 })}/>
              
              <group position={[18, 0, -16]}>
                <mesh position={[0, 0.15, 0]} receiveShadow geometry={heroCylinder([4.2, 4.4, 0.3, 8])} material={heroStandard({ color: "#785338", roughness: 0.8 })}/>
                {[0, 1.57, 3.14, 4.71].map((a) => (<mesh key={a} position={[Math.cos(a) * 3.1, 2.1, Math.sin(a) * 3.1]} castShadow geometry={heroCylinder([0.14, 0.16, 4.0, 8])} material={heroStandard({ color: "#1e293b", metalness: 0.5 })}/>))}
                <mesh position={[0, 4.6, 0]} castShadow>
                  <coneGeometry args={[4.6, 1.6, 8]}/>
                  <meshStandardMaterial color="#0f766e" roughness={0.65}/>
                </mesh>
              </group>
            </group>);
            }
            if (p.kind === 'park-pond') {
                return (<group key={p.id} position={[p.x, SIDEWALK_HEIGHT, p.z]}>
              <mesh position={[0, 0.12, 0]} scale={[1.35, 1, 0.92]} receiveShadow geometry={heroCylinder([21, 22, 0.24, 32])} material={heroStandard({ color: "#8c8478", roughness: 0.82 })}/>
              <mesh position={[0, 0.2, 0]} scale={[1.3, 1, 0.88]} geometry={heroCylinder([19.2, 19.2, 0.18, 32])} material={heroStandard({ color: "#146c86", roughness: 0.08, metalness: 0.3 })}/>
              <mesh position={[-12, 0.32, 15]} rotation={[0, 0.3, 0]} castShadow geometry={heroBox([4.8, 0.22, 9.5])} material={heroStandard({ color: "#785338", roughness: 0.85 })}/>
            </group>);
            }
            if (p.kind === 'stadium-field') {
                return (<group key={p.id} position={[p.x, SIDEWALK_HEIGHT, p.z]}>
              
              <mesh position={[0, 0.14, 0]} scale={[1.05, 1, 1.25]} receiveShadow geometry={heroCylinder([31, 31.5, 0.18, 40])} material={heroStandard({ color: "#9a4732", roughness: 0.88 })}/>
              <mesh position={[0, 0.21, 0]} scale={[0.92, 1, 1.18]} receiveShadow geometry={heroCylinder([24, 24, 0.16, 36])} material={heroStandard({ color: "#2d6a3e", roughness: 0.92 })}/>
              
              <mesh position={[0, 0.31, 0]} geometry={heroBox([36, 0.03, 0.45])} material={heroStandard({ color: "#f8fafc", roughness: 0.7 })}/>
              <mesh position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]} material={heroStandard({ color: "#f8fafc", roughness: 0.7 })}>
                <ringGeometry args={[5.8, 6.25, 28]}/>
              </mesh>
              
              {[-36.5, 36.5].map((bx) => (<mesh key={bx} position={[bx, 2.2, 0]} castShadow receiveShadow geometry={heroBox([5.5, 4.4, 52])} material={heroStandard({ color: "#64748b", roughness: 0.78 })}/>))}
              
              {[
                        [-35, -34],
                        [35, -34],
                        [-35, 34],
                        [35, 34],
                    ].map(([fx, fz], idx) => (<group key={idx} position={[fx, 0, fz]}>
                  <mesh position={[0, 9.5, 0]} castShadow geometry={heroCylinder([0.35, 0.55, 19, 8])} material={heroStandard({ color: "#475569", metalness: 0.5 })}/>
                  <mesh position={[0, 19, 0]} geometry={heroBox([3.4, 1.2, 1.2])} material={heroStandard({ color: "#fff7ed", emissive: "#ffe4b5", emissiveIntensity: 0.95 })}/>
                </group>))}
            </group>);
            }
            if (p.kind === 'cargo-ship') {
                return (<group key={p.id} position={[p.x, 0.4, p.z]} rotation={[0, p.rotY, 0]} scale={p.scale}>
              <mesh position={[0, 1.8, 0]} castShadow geometry={heroBox([14, 4.8, 56])} material={heroStandard({ color: p.color ?? '#1e3a8a', roughness: 0.58, metalness: 0.25 })}/>
              <mesh position={[0, 1.8, -32]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} scale={[1, 0.55, 1]} castShadow>
                <coneGeometry args={[9.9, 13, 4]}/>
                <meshStandardMaterial color={p.color ?? '#1e3a8a'} roughness={0.58} metalness={0.25}/>
              </mesh>
              <mesh position={[0, 7.6, 20]} castShadow geometry={heroBox([11.5, 7.2, 9.5])} material={heroStandard({ color: '#f1f5f9', roughness: 0.4 })}/>
              <mesh position={[0, 12.2, 22]} castShadow geometry={heroCylinder([1.2, 1.4, 3.6, 10])} material={heroStandard({ color: '#334155', roughness: 0.5 })}/>
              {[-3.2, 3.2].map((cx) => [-14, -4, 6].map((cz, ci) => (<mesh key={`${cx}-${cz}`} position={[cx, 5.4, cz]} castShadow geometry={heroBox([5.2, 2.8, 8.6])} material={heroStandard({ color: ci % 2 === 0 ? '#c2410c' : '#15803d', roughness: 0.6 })}/>)))}
            </group>);
            }
            if (p.kind === 'billboard') {
                return (<group key={p.id} position={[p.x, SIDEWALK_HEIGHT, p.z]} rotation={[0, p.rotY, 0]}>
              <mesh position={[0, 7, 0]} castShadow geometry={heroCylinder([0.4, 0.5, 14, 8])} material={heroStandard({ color: "#334155", metalness: 0.6 })}/>
              <mesh position={[0, 14, 0]} castShadow geometry={heroBox([14, 6.5, 0.8])} material={heroStandard({ color: "#0f172a", roughness: 0.4 })}/>
              <SignBoard text="FREECITY NEON MILE" subtext="APEX GT · AI LAB · BAYVIEW MARINA" position={[0, 14, 0.45]} width={13.2} height={5.7} color="#ffc23a" bgColor="#0b111b" emissiveIntensity={0.65}/>
            </group>);
            }
            if (p.kind === 'bus-shelter') {
                return (<ModernBusShelterModel key={p.id} position={[p.x, SIDEWALK_HEIGHT, p.z]} rotation={[0, p.rotY, 0]} scale={1}/>);
            }
            if (p.kind === 'boat') {
                return (<group key={p.id} position={[p.x, 0.22, p.z]} rotation={[0, p.rotY, 0]} scale={p.scale}>
              <mesh position={[0, 0.48, 0.8]} castShadow geometry={heroBox([3.8, 1.35, 10.6])} material={heroStandard({ color: p.color ?? '#f8fafc', roughness: 0.25, metalness: 0.14 })}/>
              <mesh position={[0, 0.48, -6.4]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} scale={[1, 0.356, 1]} castShadow>
                <coneGeometry args={[2.68, 3.8, 4]}/>
                <meshStandardMaterial color={p.color ?? '#f8fafc'} roughness={0.25} metalness={0.14}/>
              </mesh>
              <mesh position={[0, 1.48, -0.6]} castShadow geometry={heroBox([2.9, 0.95, 5.4])} material={heroStandard({ color: '#1e293b', roughness: 0.22, metalness: 0.35 })}/>
              <mesh position={[0, 2.02, -0.2]} geometry={heroBox([2.4, 0.22, 3.8])} material={heroStandard({ color: '#e2e8f0', roughness: 0.32 })}/>
              <mesh position={[0, 1.18, 3.8]} geometry={heroBox([3.1, 0.16, 3.8])} material={heroStandard({ color: '#9c7248', roughness: 0.75 })}/>
            </group>);
            }
            if (p.kind === 'park-bench') {
                return (<group key={p.id} position={[p.x, SIDEWALK_HEIGHT, p.z]} rotation={[0, p.rotY, 0]}>
              <mesh geometry={benchGeo} castShadow receiveShadow>
                <meshStandardMaterial vertexColors roughness={0.68} metalness={0.18}/>
              </mesh>
            </group>);
            }
            if (p.kind === 'cafe-patio') {
                const y0 = p.z > 500 ? 0.205 : 0;
                return (<group key={p.id} position={[p.x, SIDEWALK_HEIGHT + y0, p.z]} rotation={[0, p.rotY, 0]}>
              {[-1.5, 1.5].map((tx) => (<group key={tx} position={[tx, 0, 0]}>
                  <mesh position={[0, 0.38, 0]} geometry={heroCylinder([0.06, 0.16, 0.76, 8])} material={heroStandard({ color: "#1f2937", metalness: 0.65 })}/>
                  <mesh position={[0, 0.77, 0]} castShadow geometry={heroCylinder([0.65, 0.65, 0.06, 14])} material={heroStandard({ color: "#f8fafc", roughness: 0.35 })}/>
                  <mesh position={[0, 1.55, 0]} geometry={heroCylinder([0.04, 0.04, 2.35, 6])} material={heroStandard({ color: "#cbd5e1", metalness: 0.6 })}/>
                  <mesh position={[0, 2.68, 0]} castShadow>
                    <coneGeometry args={[1.45, 0.55, 8]}/>
                    <meshStandardMaterial color={p.color ?? '#dc2626'} roughness={0.6} side={THREE.DoubleSide}/>
                  </mesh>
                  {[-0.85, 0.85].map((cx) => (<mesh key={cx} position={[cx, 0.26, 0]} castShadow geometry={heroBox([0.42, 0.52, 0.42])} material={heroStandard({ color: "#475569", roughness: 0.6 })}/>))}
                </group>))}
            </group>);
            }
            return null;
        })}
      {blueprint.buildings
            .filter((b) => !b.id.startsWith('fac-') && !b.id.startsWith('suburban-house--480--360-') && b.h <= 55)
            .map((b) => (<FittedBuildingGltfModel key={b.id} modelKey={b.id === 'bayview-lighthouse-villa' ? 'waterfront-observatory' : 'suburban-villa'} targetW={b.w - 0.5} targetH={b.h} targetD={b.d - 0.5} position={[b.x, SIDEWALK_HEIGHT, b.z]} rotationY={0}/>))}
    </group>);
}
