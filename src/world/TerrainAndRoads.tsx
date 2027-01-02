import {streetCrossSection} from './streetHierarchy';
import { RoadMarkings } from './RoadMarkings';
import { TrafficControls } from './TrafficControls';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { airportElementsOfKind, STAND_BAY_X, STAND_BAY_Z } from '../freecity/airportLayout';
import { ExpressRail } from './ExpressRail';
import { ReclaimedPlatform } from './ReclaimedPlatform';
import { BAYVIEW_ISLAND_CENTER, BAYVIEW_ISLAND_RADIUS, BEACH_START_Z, BLOCK_COORDS, BLOCK_STEP, HIGHWAY_HEIGHT, HIGHWAY_Z, OFFSHORE_ISLETS, ROAD_COORDS, ROAD_WIDTH, SIDEWALK_HEIGHT, SIDEWALK_OUTER, STREET_CORRIDOR_WIDTH, WATER_START_Z, getRacewayLoopPoints, getSurfaceHeight, RACEWAY_PENINSULA_BOUNDS, WEST_AIRPORT_BOUNDS, WEST_AIRPORT_BRIDGES, sampleSmoothCoastline, ARCH_CAUSEWAY_START_Z, ARCH_DECK_LAND_Z, } from '../config/cityLayout';
import { AirplaneModel } from './CityFacilities';
import { useGameStore } from '../store/useGameStore';
import { buildMergedVertexColorGeo, paintAndTransformGeometry, type ColoredGeoPart } from './architectureGeo';
import { getCityTextures } from './textures';
import { SignBoard } from './SignBoard';
import { liveFerrisWheel } from '../vehicles/liveMotion';
import { liveAtmosphere } from './AtmosphereSystem';
import { AirportTerminalAnnex } from './AirportTerminalAnnex';
function shorelineCoveZ(x: number): number {
    return Math.sin(x * 0.011) * 7.5 + Math.cos(x * 0.029) * 3.5;
}
export function TerrainAndRoads() {
    const textures = useMemo(() => getCityTextures(), []);
    const oceanMatRef = useRef<THREE.ShaderMaterial>(null);
    const ferrisWheelRef = useRef<THREE.Group>(null);
    const roadNSRef = useRef<THREE.InstancedMesh>(null);
    const roadEWRef = useRef<THREE.InstancedMesh>(null);
    const roadInterRef = useRef<THREE.InstancedMesh>(null);
    const sidewalkStripRef = useRef<THREE.InstancedMesh>(null);
    const curbRef = useRef<THREE.InstancedMesh>(null);
    const dashRef = useRef<THREE.InstancedMesh>(null);
    const crosswalkRef = useRef<THREE.InstancedMesh>(null);
    const blockSlabRef = useRef<THREE.InstancedMesh>(null);
    const boulderRef = useRef<THREE.InstancedMesh>(null);
    const puddleRef = useRef<THREE.InstancedMesh>(null);
    const puddleMatRef = useRef<THREE.MeshStandardMaterial>(null);
    const lastWetnessRef = useRef(-1);
    const puddleMatrices = useMemo(() => {
        const mats: THREE.Matrix4[] = [];
        const dummy = new THREE.Object3D();
        const edgeOffset = ROAD_WIDTH * 0.5 - 2.3;
        const ewRoads = ROAD_COORDS.filter((z) => z <= 420);
        let seed = 17;
        const nextRand = () => {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        };
        for (const rx of ROAD_COORDS) {
            for (let i = 0; i < ewRoads.length - 1; i++) {
                const z0 = ewRoads[i] + 20;
                const z1 = ewRoads[i + 1] - 20;
                if (z1 <= z0)
                    continue;
                for (let k = 0; k < 2; k++) {
                    if (nextRand() < 0.35)
                        continue;
                    const side = nextRand() > 0.5 ? 1 : -1;
                    const z = z0 + nextRand() * (z1 - z0);
                    const sx = 1.6 + nextRand() * 1.9;
                    const sz = 2.8 + nextRand() * 3.8;
                    dummy.position.set(rx + side * edgeOffset, 0.062, z);
                    dummy.rotation.set(-Math.PI / 2, 0, (nextRand() - 0.5) * 0.25);
                    dummy.scale.set(sx, sz, 1);
                    dummy.updateMatrix();
                    mats.push(dummy.matrix.clone());
                }
            }
        }
        return mats;
    }, []);
    const roadMaterial = useMemo(() => {
        const map = textures.asphaltMap.clone();
        map.repeat.set(1.2, 6);
        map.needsUpdate = true;
        const rough = textures.asphaltRoughness.clone();
        rough.repeat.set(1.2, 6);
        rough.needsUpdate = true;
        const nrm = textures.asphaltNormalMap.clone();
        nrm.repeat.set(1.2, 6);
        nrm.needsUpdate = true;
        const ao = textures.asphaltAoMap.clone();
        ao.repeat.set(1.2, 6);
        ao.channel = 0;
        ao.needsUpdate = true;
        return new THREE.MeshStandardMaterial({
            map,
            roughnessMap: rough,
            normalMap: nrm,
            aoMap: ao,
            aoMapIntensity: 0.45,
            normalScale: new THREE.Vector2(0.55, 0.55),
            roughness: 0.86,
            metalness: 0.08,
        });
    }, [textures]);
    const interRoadMaterial = useMemo(() => {
        const map = textures.asphaltMap.clone();
        map.repeat.set(1.2, 1.0);
        map.needsUpdate = true;
        const rough = textures.asphaltRoughness.clone();
        rough.repeat.set(1.2, 1.0);
        rough.needsUpdate = true;
        const nrm = textures.asphaltNormalMap.clone();
        nrm.repeat.set(1.2, 1.0);
        nrm.needsUpdate = true;
        return new THREE.MeshStandardMaterial({
            map,
            roughnessMap: rough,
            normalMap: nrm,
            normalScale: new THREE.Vector2(0.55, 0.55),
            roughness: 0.86,
            metalness: 0.08,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
        });
    }, [textures]);
    useEffect(() => {
        return () => {
            roadMaterial.map?.dispose();
            roadMaterial.aoMap?.dispose();
            roadMaterial.roughnessMap?.dispose();
            roadMaterial.normalMap?.dispose();
            roadMaterial.dispose();
            interRoadMaterial.map?.dispose();
            interRoadMaterial.roughnessMap?.dispose();
            interRoadMaterial.normalMap?.dispose();
            interRoadMaterial.dispose();
        };
    }, [roadMaterial, interRoadMaterial]);
    const oceanShader = useMemo(() => ({
        uniforms: {
            uTime: { value: 0 },
            uSkyHorizon: { value: new THREE.Color('#9ec4db') },
            uFogColor: { value: new THREE.Color('#9ec4db') },
            uFogDensity: { value: 0.00072 },
            uSunColor: { value: new THREE.Color('#fff2d9') },
            uSunDir: { value: new THREE.Vector3(-0.92, 0.16, 0.36).normalize() },
            uNight: { value: 0 },
            uWetness: { value: 0 },
        },
        vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        float islandCoastDist(vec2 p) {
          float cove = sin(p.x * 0.011) * 7.5 + cos(p.x * 0.029) * 3.5;
          float dx = max(max(-550.0 - p.x, p.x - 590.0), 0.0);
          float dzNorth = max(-598.0 - p.y, 0.0);
          float dzSouth = max(p.y - (${WATER_START_Z.toFixed(1)} + cove), 0.0);
          float mainDist = length(vec2(dx, max(dzNorth, dzSouth)));
          float dIsland = length(p - vec2(${BAYVIEW_ISLAND_CENTER[0].toFixed(1)}, ${BAYVIEW_ISLAND_CENTER[1].toFixed(1)})) - ${BAYVIEW_ISLAND_RADIUS.toFixed(1)};
          return min(mainDist, max(dIsland, 0.0));
        }
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float cDist = islandCoastDist(wp.xz);
          float shoreFade = smoothstep(-2.0, 28.0, cDist) * (1.0 - smoothstep(550.0, 1500.0, cDist));
          float w = (sin(wp.x * 0.045 + uTime * 1.4) * 0.14
                  + cos(wp.z * 0.06 - uTime * 1.1) * 0.10) * shoreFade;
          wp.y += w;
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
        fragmentShader: `
        uniform float uTime;
        uniform vec3 uSkyHorizon;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uNight;
        uniform float uWetness;
        varying vec3 vWorldPos;

        float islandCoastDist(vec2 p) {
          float cove = sin(p.x * 0.011) * 7.5 + cos(p.x * 0.029) * 3.5;
          float dx = max(max(-550.0 - p.x, p.x - 590.0), 0.0);
          float dzNorth = max(-598.0 - p.y, 0.0);
          float dzSouth = max(p.y - (${WATER_START_Z.toFixed(1)} + cove), 0.0);
          float mainDist = length(vec2(dx, max(dzNorth, dzSouth)));
          float dIsland = length(p - vec2(${BAYVIEW_ISLAND_CENTER[0].toFixed(1)}, ${BAYVIEW_ISLAND_CENTER[1].toFixed(1)})) - ${BAYVIEW_ISLAND_RADIUS.toFixed(1)};
          return min(mainDist, max(dIsland, 0.0));
        }

        void main() {
          vec3 shallow = mix(vec3(0.06, 0.44, 0.52), vec3(0.025, 0.11, 0.18), uNight);
          vec3 midWater = mix(vec3(0.035, 0.26, 0.40), vec3(0.015, 0.07, 0.13), uNight);
          vec3 deep = mix(vec3(0.02, 0.14, 0.26), vec3(0.01, 0.04, 0.08), uNight);
          float cDist = islandCoastDist(vWorldPos.xz);
          float shoreDist = clamp(cDist / 200.0, 0.0, 1.0);
          vec3 waterCol = shoreDist < 0.42
            ? mix(shallow, midWater, shoreDist / 0.42)
            : mix(midWater, deep, (shoreDist - 0.42) / 0.58);

          float dWx = cos(vWorldPos.x * 0.075 + uTime * 1.3) * 0.06
                    + cos((vWorldPos.x + vWorldPos.z) * 0.13 + uTime * 1.9) * 0.04;
          float dWz = -sin(vWorldPos.z * 0.09 - uTime * 1.1) * 0.05
                    + cos((vWorldPos.x - vWorldPos.z) * 0.11 - uTime * 1.6) * 0.04;
          if (uWetness > 0.25) {
            vec2 rCell = floor(vWorldPos.xz * 0.45);
            vec2 rLocal = fract(vWorldPos.xz * 0.45) - 0.5;
            float rSeed = fract(sin(dot(rCell, vec2(127.1, 311.7))) * 43758.5453);
            float rPhase = fract(uTime * 0.85 + rSeed);
            float rDist = length(rLocal);
            float rRing = sin((rDist - rPhase * 0.48) * 38.0) * exp(-abs(rDist - rPhase * 0.48) * 14.0) * (1.0 - rPhase);
            float rMask = (uWetness - 0.25) * 0.18;
            dWx += rRing * rMask * (rLocal.x / (rDist + 0.001));
            dWz += rRing * rMask * (rLocal.y / (rDist + 0.001));
          }
          float dist = length(cameraPosition - vWorldPos);
          float waveAtten = 1.0 - smoothstep(220.0, 1100.0, dist);
          vec3 normal = normalize(vec3(-dWx * waveAtten, 1.0, -dWz * waveAtten));

          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.4);
          waterCol = mix(waterCol, uSkyHorizon * 0.78, clamp(fresnel * 0.72, 0.0, 0.85));

          vec3 sunDir = normalize(uSunDir);
          vec3 halfVec = normalize(sunDir + viewDir);
          float spec = pow(max(dot(normal, halfVec), 0.0), 86.0);
          float sunPath = pow(max(dot(normal, halfVec), 0.0), 14.0) * 0.24;
          waterCol += uSunColor * (spec * (0.95 - uNight * 0.65) + sunPath * (1.0 - uNight * 0.7)) * waveAtten;

          float foamBand = 1.0 - smoothstep(0.0, 16.0, cDist);
          float foamPulse = 0.5 + 0.5 * sin(vWorldPos.x * 0.08 + vWorldPos.z * 0.05 + uTime * 2.4);
          waterCol = mix(waterCol, vec3(0.84, 0.92, 0.95) * (1.0 - uNight * 0.65), foamBand * foamPulse * 0.52);

          float fogFactor = 1.0 - exp(-(uFogDensity * dist) * (uFogDensity * dist));
          waterCol = mix(waterCol, uFogColor, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(waterCol, 0.96);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }), []);
    const segmentLen = BLOCK_STEP - ROAD_WIDTH;
    const halfRoad = ROAD_WIDTH * 0.5;
    const corridorHalf = STREET_CORRIDOR_WIDTH * 0.5;
    const walkStripWidth = corridorHalf - halfRoad;
    const { roadNSMatrices, roadEWMatrices, roadInterMatrices, blockMatrices, sidewalkStripMatrices, curbMatrices, dashMatrices, crosswalkMatrices, } = useMemo(() => {
        const rNSMats: THREE.Matrix4[] = [];
        const rEWMats: THREE.Matrix4[] = [];
        const rIntMats: THREE.Matrix4[] = [];
        const bMats: THREE.Matrix4[] = [];
        const swMats: THREE.Matrix4[] = [];
        const curbMats: THREE.Matrix4[] = [];
        const dMats: THREE.Matrix4[] = [];
        const cMats: THREE.Matrix4[] = [];
        const dummy = new THREE.Object3D();
        for (const bx of BLOCK_COORDS) {
            for (const bz of BLOCK_COORDS) {
                if (bz > 420) {
                    dummy.position.set(bx, SIDEWALK_HEIGHT * 0.5, 476);
                    dummy.rotation.set(0, 0, 0);
                    dummy.scale.set(SIDEWALK_OUTER * 2, SIDEWALK_HEIGHT, 90);
                }
                else {
                    dummy.position.set(bx, SIDEWALK_HEIGHT * 0.5, bz);
                    dummy.rotation.set(0, 0, 0);
                    dummy.scale.set(SIDEWALK_OUTER * 2, SIDEWALK_HEIGHT, SIDEWALK_OUTER * 2);
                }
                dummy.updateMatrix();
                bMats.push(dummy.matrix.clone());
            }
        }
        const ewRoadCoords = ROAD_COORDS.filter((rz) => rz <= 420);
        for (const rx of ROAD_COORDS) {
            for (let i = 0; i < ewRoadCoords.length - 1; i++) {
                const cz = (ewRoadCoords[i] + ewRoadCoords[i + 1]) * 0.5;
                dummy.position.set(rx, 0.0, cz);
                dummy.rotation.set(0, 0, 0);
                dummy.scale.set(streetCrossSection('north-south',rx).width/ROAD_WIDTH, 1, 1);
                dummy.updateMatrix();
                rNSMats.push(dummy.matrix.clone());
            }
        }
        for (const rz of ewRoadCoords) {
            for (let i = 0; i < ROAD_COORDS.length - 1; i++) {
                const cx = (ROAD_COORDS[i] + ROAD_COORDS[i + 1]) * 0.5;
                dummy.position.set(cx, 0.0, rz);
                dummy.rotation.set(0, Math.PI / 2, 0);
                dummy.scale.set(streetCrossSection('east-west',rz).width/ROAD_WIDTH, 1, 1);
                dummy.updateMatrix();
                rEWMats.push(dummy.matrix.clone());
            }
        }
        for (const rx of ROAD_COORDS) {
            for (const rz of ewRoadCoords) {
                dummy.position.set(rx, 0.0, rz);
                dummy.rotation.set(0, 0, 0);
                dummy.scale.set(streetCrossSection('north-south',rx).width/ROAD_WIDTH, 1, streetCrossSection('east-west',rz).width/ROAD_WIDTH);
                dummy.updateMatrix();
                rIntMats.push(dummy.matrix.clone());
            }
        }
        const curbWidth = 0.3;
        const curbHeight = SIDEWALK_HEIGHT + 0.04;
        const blockSidewalkSpan = SIDEWALK_OUTER * 2;
        for (const rx of ROAD_COORDS) {
            for (const bz of BLOCK_COORDS) {
                if (bz > 420)
                    continue;
                for (const side of [-1, 1]) {
                    const section = streetCrossSection('north-south',rx);
                    dummy.position.set(rx + side * section.walkCenter, SIDEWALK_HEIGHT * 0.5, bz);
                    dummy.rotation.set(0, 0, 0);
                    dummy.scale.set(section.sidewalk, SIDEWALK_HEIGHT, blockSidewalkSpan);
                    dummy.updateMatrix();
                    swMats.push(dummy.matrix.clone());
                    dummy.position.set(rx + side * section.curbCenter, curbHeight * 0.5, bz);
                    dummy.rotation.set(0, 0, 0);
                    dummy.scale.set(curbWidth, curbHeight, blockSidewalkSpan);
                    dummy.updateMatrix();
                    curbMats.push(dummy.matrix.clone());
                }
            }
        }
        for (const rz of ewRoadCoords) {
            for (const bx of BLOCK_COORDS) {
                for (const side of [-1, 1]) {
                    const section = streetCrossSection('east-west',rz);
                    dummy.position.set(bx, SIDEWALK_HEIGHT * 0.5, rz + side * section.walkCenter);
                    dummy.rotation.set(0, 0, 0);
                    dummy.scale.set(blockSidewalkSpan, SIDEWALK_HEIGHT, section.sidewalk);
                    dummy.updateMatrix();
                    swMats.push(dummy.matrix.clone());
                    dummy.position.set(bx, curbHeight * 0.5, rz + side * section.curbCenter);
                    dummy.rotation.set(0, 0, 0);
                    dummy.scale.set(blockSidewalkSpan, curbHeight, curbWidth);
                    dummy.updateMatrix();
                    curbMats.push(dummy.matrix.clone());
                }
            }
        }
        for (const rx of ROAD_COORDS) {
            for (const rz of ewRoadCoords) {
                for (const sx of [-1, 1]) {
                    for (const sz of [-1, 1]) {
                        const ns=streetCrossSection('north-south',rx),ew=streetCrossSection('east-west',rz);
                        dummy.position.set(rx + sx * ns.walkCenter, SIDEWALK_HEIGHT * 0.5, rz + sz * ew.walkCenter);
                        dummy.rotation.set(0, 0, 0);
                        dummy.scale.set(ns.sidewalk, SIDEWALK_HEIGHT, ew.sidewalk);
                        dummy.updateMatrix();
                        swMats.push(dummy.matrix.clone());
                    }
                }
            }
        }
        for (const rx of ROAD_COORDS) {
            if (rx === -300 || Math.abs(rx) > 420)
                continue;
            dummy.position.set(rx, SIDEWALK_HEIGHT * 0.5, 474);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(12, SIDEWALK_HEIGHT, 94);
            dummy.updateMatrix();
            swMats.push(dummy.matrix.clone());
        }
        for (const rx of ROAD_COORDS) {
            for (let i = 0; i < ewRoadCoords.length - 1; i++) {
                const zStart = ewRoadCoords[i] + 15;
                const zEnd = ewRoadCoords[i + 1] - 15;
                for (let pos = zStart; pos <= zEnd; pos += 16) {
                    for (const sep of [-0.22, 0.22]) {
                        dummy.position.set(rx + sep, 0.048, pos);
                        dummy.rotation.set(-Math.PI / 2, 0, 0);
                        dummy.scale.set(0.18, 6.0, 1);
                        dummy.updateMatrix();
                        dMats.push(dummy.matrix.clone());
                    }
                }
            }
        }
        for (const rz of ewRoadCoords) {
            for (let i = 0; i < ROAD_COORDS.length - 1; i++) {
                const xStart = ROAD_COORDS[i] + 15;
                const xEnd = ROAD_COORDS[i + 1] - 15;
                for (let pos = xStart; pos <= xEnd; pos += 16) {
                    for (const sep of [-0.22, 0.22]) {
                        dummy.position.set(pos, 0.05, rz + sep);
                        dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
                        dummy.scale.set(0.18, 6.0, 1);
                        dummy.updateMatrix();
                        dMats.push(dummy.matrix.clone());
                    }
                }
            }
        }
        for (const rx of ROAD_COORDS) {
            for (const rz of ewRoadCoords) {
                const nsDirs = [-1, 1].filter((d) => !(rz === ewRoadCoords[0] && d === -1) && !(rz === ewRoadCoords[ewRoadCoords.length - 1] && d === 1));
                const ewDirs = [-1, 1].filter((d) => !(rx === ROAD_COORDS[0] && d === -1) && !(rx === ROAD_COORDS[ROAD_COORDS.length - 1] && d === 1));
                for (let s = -5.4; s <= 5.4; s += 2.7) {
                    for (const dir of nsDirs) {
                        dummy.position.set(rx + s, 0.052, rz + dir * 9.4);
                        dummy.rotation.set(-Math.PI / 2, 0, 0);
                        dummy.scale.set(1.0, 3.0, 1);
                        dummy.updateMatrix();
                        cMats.push(dummy.matrix.clone());
                    }
                    for (const dir of ewDirs) {
                        dummy.position.set(rx + dir * 9.4, 0.052, rz + s);
                        dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
                        dummy.scale.set(1.0, 3.0, 1);
                        dummy.updateMatrix();
                        cMats.push(dummy.matrix.clone());
                    }
                }
                for (const dir of nsDirs) {
                    dummy.position.set(rx - dir * 3.4, 0.052, rz + dir * 12.2);
                    dummy.rotation.set(-Math.PI / 2, 0, 0);
                    dummy.scale.set(6.2, 0.45, 1);
                    dummy.updateMatrix();
                    cMats.push(dummy.matrix.clone());
                }
                for (const dir of ewDirs) {
                    dummy.position.set(rx + dir * 12.2, 0.052, rz + dir * 3.4);
                    dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
                    dummy.scale.set(6.2, 0.45, 1);
                    dummy.updateMatrix();
                    cMats.push(dummy.matrix.clone());
                }
            }
        }
        for (let hx = -300; hx <= 900; hx += 16) {
            const hy = Math.abs(hx) <= 308 ? HIGHWAY_HEIGHT + 0.03 : hx >= 608 ? 2.68 : -1;
            if (hy < 0)
                continue;
            dummy.position.set(hx, hy, HIGHWAY_Z);
            dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
            dummy.scale.set(0.24, 6.5, 1);
            dummy.updateMatrix();
            dMats.push(dummy.matrix.clone());
        }
        return {
            roadNSMatrices: rNSMats,
            roadEWMatrices: rEWMats,
            roadInterMatrices: rIntMats,
            blockMatrices: bMats,
            sidewalkStripMatrices: swMats,
            curbMatrices: curbMats,
            dashMatrices: dMats,
            crosswalkMatrices: cMats,
        };
    }, [walkStripWidth, halfRoad]);
    useEffect(() => {
        const apply = (mesh: THREE.InstancedMesh | null, mats: THREE.Matrix4[]) => {
            if (!mesh)
                return;
            mats.forEach((m, i) => mesh.setMatrixAt(i, m));
            mesh.instanceMatrix.needsUpdate = true;
        };
        apply(roadNSRef.current, roadNSMatrices);
        apply(roadEWRef.current, roadEWMatrices);
        apply(roadInterRef.current, roadInterMatrices);
        apply(blockSlabRef.current, blockMatrices);
        apply(sidewalkStripRef.current, sidewalkStripMatrices);
        apply(curbRef.current, curbMatrices);
        apply(dashRef.current, dashMatrices);
        apply(crosswalkRef.current, crosswalkMatrices);
        apply(puddleRef.current, puddleMatrices);
    }, [
        roadNSMatrices,
        roadEWMatrices,
        roadInterMatrices,
        blockMatrices,
        sidewalkStripMatrices,
        curbMatrices,
        dashMatrices,
        crosswalkMatrices,
    ]);
    const mergedBridgeGeo = useMemo(() => {
        const parts: THREE.BufferGeometry[] = [];
        const steps = 22;
        const startZ = ARCH_CAUSEWAY_START_Z;
        const endZ = ARCH_DECK_LAND_Z;
        const dz = (endZ - startZ) / steps;
        for (let i = 0; i < steps; i++) {
            const z0 = startZ + i * dz;
            const z1 = z0 + dz;
            const y0 = getSurfaceHeight(-300, z0);
            const y1 = getSurfaceHeight(-300, z1);
            const pitch = Math.atan2(y1 - y0, dz);
            const cy = (y0 + y1) * 0.5;
            const cz = (z0 + z1) * 0.5;
            const len = Math.hypot(dz, y1 - y0) + 0.2;
            const deck = new THREE.BoxGeometry(18, 0.9, len);
            deck.translate(0, -0.45, 0);
            deck.rotateX(-pitch);
            parts.push(paintAndTransformGeometry(deck, -300, cy, cz, '#4a515c'));
            deck.dispose();
            for (const side of [-8.6, 8.6]) {
                const rail = new THREE.BoxGeometry(0.7, 1.1, len);
                rail.translate(side, 0.95, 0);
                rail.rotateX(-pitch);
                parts.push(paintAndTransformGeometry(rail, -300, cy, cz, '#cbd5e1'));
                rail.dispose();
            }
        }
        for (const pz of [485, 540, 595, 650, 705]) {
            const pierH = getSurfaceHeight(-300, pz) + 3.5;
            const pierY = getSurfaceHeight(-300, pz) * 0.5 - 1.5;
            for (const px of [-6.0, 6.0]) {
                const pier = new THREE.CylinderGeometry(1.1, 1.4, pierH, 10);
                parts.push(paintAndTransformGeometry(pier, -300 + px, pierY, pz, '#7f8791'));
                pier.dispose();
            }
        }
        const merged = mergeGeometries(parts, false);
        parts.forEach((p) => p.dispose());
        return merged;
    }, []);
    const sculptedBeachGeo = useMemo(() => {
        const geo = new THREE.PlaneGeometry(1020, 74, 96, 6);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const zLocal = pos.getZ(i);
            const t = (zLocal + 37) / 74;
            const smoothT = Math.min(1, Math.max(0, t * 1.45));
            const endCurve = Math.max(0, (Math.abs(x) - 380) / 130);
            const pullNorth = endCurve * endCurve * 34;
            const coveZ = shorelineCoveZ(x) - pullNorth;
            const unshiftedWorldZ = BEACH_START_Z + 19 + zLocal;
            const shoreDelta = unshiftedWorldZ - WATER_START_Z;
            pos.setZ(i, zLocal + coveZ * smoothT - pullNorth * 0.45);
            const berm = Math.sin(x * 0.032) * 0.14 * Math.exp(-((shoreDelta + 10) * (shoreDelta + 10)) / 130);
            const dip = shoreDelta > -2 ? -Math.min(0.85, (shoreDelta + 2) * 0.045) : 0;
            pos.setY(i, 0.02 + berm + dip);
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
        return geo;
    }, []);
    const sculptedIslandGeo = useMemo(() => {
        const geo = new THREE.CylinderGeometry(BAYVIEW_ISLAND_RADIUS - 8, BAYVIEW_ISLAND_RADIUS + 16, 1.6, 56, 2);
        const pos = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const z = pos.getZ(i);
            const r = Math.hypot(x, z);
            if (r < 25)
                continue;
            const theta = Math.atan2(z, x);
            const dBridge = Math.abs(Math.atan2(Math.sin(theta + Math.PI / 2), Math.cos(theta + Math.PI / 2)));
            const mask = Math.min(1, Math.max(0, (dBridge - 0.35) / 0.45));
            const scale = 1 + (0.055 * Math.sin(theta * 5) + 0.03 * Math.cos(theta * 9)) * mask;
            pos.setX(i, x * scale);
            pos.setZ(i, z * scale);
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
        return geo;
    }, []);
    const boulderMatrices = useMemo(() => {
        const out: THREE.Matrix4[] = [];
        const dummy = new THREE.Object3D();
        for (let i = 0; i < 16; i++) {
            const wx = -470 + i * 62 + Math.sin(i * 2.1) * 12;
            if (Math.abs(wx + 300) < 34 || (wx > 70 && wx < 310))
                continue;
            const endCurve = Math.max(0, (Math.abs(wx) - 380) / 130);
            const wz = WATER_START_Z + shorelineCoveZ(wx) - endCurve * endCurve * 34 - 2.2 + Math.cos(i * 1.7) * 1.2;
            const sx = 2.4 + (i % 4) * 0.85;
            const sy = 0.85 + ((i * 3) % 4) * 0.32;
            const sz = 1.9 + ((i * 5) % 4) * 0.72;
            dummy.position.set(wx, sy * 0.35, wz);
            dummy.rotation.set(Math.sin(i) * 0.25, i * 1.1, Math.cos(i) * 0.2);
            dummy.scale.set(sx, sy, sz);
            dummy.updateMatrix();
            out.push(dummy.matrix.clone());
        }
        for (let i = 0; i < 10; i++) {
            const angle = 0.28 + (i / 10) * (Math.PI * 2 - 0.56) - Math.PI / 2;
            const r = BAYVIEW_ISLAND_RADIUS + 4 + (i % 3) * 2.2;
            const wx = BAYVIEW_ISLAND_CENTER[0] + Math.cos(angle) * r;
            const wz = BAYVIEW_ISLAND_CENTER[1] + Math.sin(angle) * r;
            const sx = 2.2 + (i % 3) * 0.75;
            const sy = 0.8 + (i % 2) * 0.4;
            const sz = 2.0 + ((i * 2) % 3) * 0.65;
            dummy.position.set(wx, 0.25, wz);
            dummy.rotation.set(0.15, angle + i * 0.4, -0.1);
            dummy.scale.set(sx, sy, sz);
            dummy.updateMatrix();
            out.push(dummy.matrix.clone());
        }
        return out;
    }, []);
    useEffect(() => {
        if (boulderRef.current) {
            boulderMatrices.forEach((m, i) => boulderRef.current!.setMatrixAt(i, m));
            boulderRef.current.instanceMatrix.needsUpdate = true;
        }
    }, [boulderMatrices]);
    const { sculptedCoastUplandGeo, sculptedCoastSandGeo } = useMemo(() => {
        const poly = sampleSmoothCoastline();
        const buildShapeGeo = (scaleFactor: number) => {
            const shape = new THREE.Shape();
            poly.forEach(([wx, wz], idx) => {
                const sx = wx * scaleFactor;
                const sy = -wz * scaleFactor;
                if (idx === 0)
                    shape.moveTo(sx, sy);
                else
                    shape.lineTo(sx, sy);
            });
            shape.closePath();
            const geo = new THREE.ShapeGeometry(shape, 4);
            geo.rotateX(-Math.PI / 2);
            const pos = geo.attributes.position as THREE.BufferAttribute;
            const uvs = new Float32Array(pos.count * 2);
            for (let i = 0; i < pos.count; i++) {
                uvs[i * 2] = pos.getX(i) * 0.045;
                uvs[i * 2 + 1] = pos.getZ(i) * 0.045;
            }
            geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
            geo.computeVertexNormals();
            return geo;
        };
        return {
            sculptedCoastUplandGeo: buildShapeGeo(0.99),
            sculptedCoastSandGeo: buildShapeGeo(1.032),
        };
    }, []);
    useEffect(() => {
        return () => {
            mergedBridgeGeo?.dispose();
            sculptedBeachGeo.dispose();
            sculptedIslandGeo.dispose();
            sculptedCoastUplandGeo.dispose();
            sculptedCoastSandGeo.dispose();
        };
    }, [mergedBridgeGeo, sculptedBeachGeo, sculptedIslandGeo, sculptedCoastUplandGeo, sculptedCoastSandGeo]);
    useFrame((state, rawDelta) => {
        const { wetness, timeOfDay } = useGameStore.getState();
        const isNight = timeOfDay >= 19 || timeOfDay <= 5.5 ? 1 : 0;
        if (ferrisWheelRef.current) {
            ferrisWheelRef.current.rotation.z += Math.min(0.05, rawDelta) * 0.16;
            liveFerrisWheel.angle = ferrisWheelRef.current.rotation.z;
        }
        if (Math.abs(wetness - lastWetnessRef.current) > 0.002) {
            lastWetnessRef.current = wetness;
            const shade = 1 - wetness * 0.36;
            for (const mat of [roadMaterial, interRoadMaterial]) {
                mat.roughness = Math.max(0.22, 0.88 - wetness * 0.64);
                // Water films change reflections and roughness, not the conductivity of asphalt.
                mat.metalness = 0;
                mat.normalScale.setScalar(0.55 - wetness * 0.29);
                mat.envMapIntensity = 0.85 + wetness * 1.55;
                mat.color.setRGB(shade, shade, shade);
            }
            if (puddleRef.current && puddleMatRef.current) {
                const showPuddles = wetness > 0.35;
                puddleRef.current.visible = showPuddles;
                if (showPuddles) {
                    puddleMatRef.current.opacity = Math.min(0.52, (wetness - 0.35) * 0.8);
                }
            }
        }
        if (oceanMatRef.current) {
            oceanMatRef.current.uniforms.uTime.value = state.clock.elapsedTime;
            oceanMatRef.current.uniforms.uNight.value = liveAtmosphere.nightFactor;
            oceanMatRef.current.uniforms.uWetness.value = wetness;
            oceanMatRef.current.uniforms.uSkyHorizon.value.copy(liveAtmosphere.horizon);
            oceanMatRef.current.uniforms.uSunColor.value.copy(liveAtmosphere.sunColor);
            oceanMatRef.current.uniforms.uSunDir.value.copy(liveAtmosphere.sunDir);
            if (state.scene.fog instanceof THREE.FogExp2) {
                oceanMatRef.current.uniforms.uFogColor.value.copy(state.scene.fog.color);
                oceanMatRef.current.uniforms.uFogDensity.value = state.scene.fog.density;
            }
        }
        void isNight;
    });
    const marinaSeawallAngles = useMemo(() => Array.from({ length: 14 }, (_, i) => {
        const a = 0.14 + (i / 13) * (Math.PI - 0.28);
        if (Math.abs(a - Math.PI * 0.5) < 0.22)
            return null;
        return a;
    }).filter((v): v is number => v !== null), []);
    return (<group>
      
      <mesh position={[0, -0.02, 0]} geometry={sculptedCoastUplandGeo} receiveShadow>
        <meshStandardMaterial map={textures.grassMap} normalMap={textures.grassNormalMap} normalScale={[0.5, 0.5] as unknown as THREE.Vector2} color="#4d6d47" roughness={0.94}/>
      </mesh>
      <mesh position={[0, -0.1, 0]} geometry={sculptedCoastSandGeo} receiveShadow>
        <meshStandardMaterial map={textures.sandMap} normalMap={textures.sandNormalMap} normalScale={[0.4, 0.4] as unknown as THREE.Vector2} roughness={0.92}/>
      </mesh>

      
      {OFFSHORE_ISLETS.map((isl, idx) => (<group key={`islet-${idx}`} position={[isl.x, 0, isl.z]}>
          <mesh position={[0, -0.08, 0]} receiveShadow>
            <cylinderGeometry args={[isl.r * 0.92, isl.r * 1.12, 0.9, 28]}/>
            <meshStandardMaterial map={textures.sandMap} roughness={0.92}/>
          </mesh>
          <mesh position={[0, 0.46, 0]} receiveShadow>
            <cylinderGeometry args={[isl.r * 0.64, isl.r * 0.74, 0.55, 24]}/>
            <meshStandardMaterial map={textures.grassMap} color="#3b6e3f" roughness={0.9}/>
          </mesh>
        </group>))}

      
      <mesh position={[585, 0.08, -420]} receiveShadow castShadow>
        <boxGeometry args={[95, 0.9, 280]}/>
        <meshStandardMaterial color="#4a5360" normalMap={textures.concreteNormalMap} normalScale={[0.6, 0.6] as unknown as THREE.Vector2} roughnessMap={textures.concreteRoughness} roughness={0.86}/>
      </mesh>
      {[-510, -420, -330].map((pz) => (<mesh key={`ind-quay-${pz}`} position={[652, 0.18, pz]} castShadow receiveShadow>
          <boxGeometry args={[62, 0.7, 14]}/>
          <meshStandardMaterial color="#596270" roughness={0.84}/>
        </mesh>))}

      <mesh position={[0, 0.0, BEACH_START_Z + 19]} geometry={sculptedBeachGeo} receiveShadow>
        <meshStandardMaterial map={textures.sandMap} normalMap={textures.sandNormalMap} normalScale={[0.4, 0.4] as unknown as THREE.Vector2} roughness={0.92} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/>
      </mesh>

      <instancedMesh ref={boulderRef} args={[undefined, undefined, boulderMatrices.length]} receiveShadow frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]}/>
        <meshStandardMaterial color="#676e77" roughness={0.92} metalness={0.05}/>
      </instancedMesh>

      
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.42, 180]}>
        <planeGeometry args={[4800, 4800, 72, 72]}/>
        <shaderMaterial ref={oceanMatRef} args={[oceanShader]} transparent/>
      </mesh>

      <group position={[BAYVIEW_ISLAND_CENTER[0], 0, BAYVIEW_ISLAND_CENTER[1]]}>
        <mesh position={[0, 0.35, 0]} geometry={sculptedIslandGeo} receiveShadow>
          <meshStandardMaterial map={textures.sandMap} roughness={0.9}/>
        </mesh>
        <mesh position={[0, 1.18, 0]} receiveShadow>
          <cylinderGeometry args={[BAYVIEW_ISLAND_RADIUS - 20, BAYVIEW_ISLAND_RADIUS - 14, 0.3, 48]}/>
          <meshStandardMaterial map={textures.grassMap} roughness={0.88}/>
        </mesh>
        <mesh position={[0, 1.35, -38]} receiveShadow>
          <boxGeometry args={[14, 0.14, 62]}/>
          <meshStandardMaterial map={textures.sidewalkMap} roughness={0.86}/>
        </mesh>
        <mesh position={[0, 1.36, -6]} receiveShadow>
          <cylinderGeometry args={[30, 32, 0.16, 36]}/>
          <meshStandardMaterial color="#b8afa0" roughness={0.82}/>
        </mesh>
      </group>

      
      <instancedMesh ref={roadNSRef} args={[undefined, roadMaterial, roadNSMatrices.length]} receiveShadow frustumCulled={false}>
        <boxGeometry args={[ROAD_WIDTH, 0.08, segmentLen]}/>
      </instancedMesh>
      <instancedMesh ref={roadEWRef} args={[undefined, roadMaterial, roadEWMatrices.length]} receiveShadow frustumCulled={false}>
        <boxGeometry args={[ROAD_WIDTH, 0.08, segmentLen]}/>
      </instancedMesh>
      <instancedMesh ref={roadInterRef} args={[undefined, interRoadMaterial, roadInterMatrices.length]} receiveShadow frustumCulled={false}>
        <boxGeometry args={[ROAD_WIDTH, 0.08, ROAD_WIDTH]}/>
      </instancedMesh>

      
      <instancedMesh ref={blockSlabRef} args={[undefined, undefined, blockMatrices.length]} receiveShadow frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]}/>
        <meshStandardMaterial map={textures.sidewalkMap} normalMap={textures.sidewalkNormalMap} normalScale={[0.5, 0.5] as unknown as THREE.Vector2} bumpMap={textures.sidewalkBump} bumpScale={0.03} roughnessMap={textures.sidewalkRoughness} roughness={0.88}/>
      </instancedMesh>

      
      <instancedMesh ref={sidewalkStripRef} args={[undefined, undefined, sidewalkStripMatrices.length]} receiveShadow frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]}/>
        <meshStandardMaterial map={textures.sidewalkMap} normalMap={textures.sidewalkNormalMap} normalScale={[0.45, 0.45] as unknown as THREE.Vector2} bumpMap={textures.sidewalkBump} bumpScale={0.025} color="#b2b8be" roughness={0.86}/>
      </instancedMesh>

      
      <instancedMesh ref={curbRef} args={[undefined, undefined, curbMatrices.length]} receiveShadow frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]}/>
        <meshStandardMaterial color="#7d858f" roughness={0.85}/>
      </instancedMesh>

      
      <instancedMesh ref={dashRef} args={[undefined, undefined, dashMatrices.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]}/>
        <meshStandardMaterial color="#e5b842" roughness={0.65} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4}/>
      </instancedMesh>

      
      <instancedMesh ref={crosswalkRef} args={[undefined, undefined, crosswalkMatrices.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]}/>
        <meshStandardMaterial color="#e2e8f0" roughness={0.7} polygonOffset polygonOffsetFactor={-5} polygonOffsetUnits={-5}/>
      </instancedMesh>

      
      <RoadMarkings/>
      <TrafficControls/>
      <instancedMesh ref={puddleRef} args={[undefined, undefined, puddleMatrices.length]} visible={false} frustumCulled={false}>
        <circleGeometry args={[1, 14]}/>
        <meshStandardMaterial ref={puddleMatRef} color="#1a2433" roughness={0.08} metalness={0} envMapIntensity={2.3} transparent opacity={0} depthWrite={false} polygonOffset polygonOffsetFactor={-8} polygonOffsetUnits={-8}/>
      </instancedMesh>

      <mesh position={[0, 0.28, 526]} receiveShadow>
        <boxGeometry args={[920, 0.25, 10]}/>
        <meshStandardMaterial map={textures.woodMap} normalMap={textures.woodNormalMap} normalScale={[0.5, 0.5] as unknown as THREE.Vector2} roughnessMap={textures.woodRoughness} aoMap={textures.woodAoMap} aoMapIntensity={0.5} roughness={0.82}/>
      </mesh>

      
      <group position={[180, 0.35, 556]}>
        {marinaSeawallAngles.map((a, idx) => {
            const rx = Math.cos(a) * 144;
            const rz = Math.sin(a) * 144;
            return (<mesh key={`seawall-${idx}`} position={[rx, 0, rz]} rotation={[0, -a, 0]} castShadow receiveShadow>
              <boxGeometry args={[11, 2.2, 34]}/>
              <meshStandardMaterial color="#5b6472" roughness={0.86}/>
            </mesh>);
        })}
        <mesh position={[-132, 2.1, 14]} castShadow>
          <cylinderGeometry args={[1.1, 1.4, 3.2, 12]}/>
          <meshStandardMaterial color="#f8fafc" roughness={0.4}/>
        </mesh>
        <mesh position={[132, 2.1, 14]} castShadow>
          <cylinderGeometry args={[1.1, 1.4, 3.2, 12]}/>
          <meshStandardMaterial color="#f8fafc" roughness={0.4}/>
        </mesh>
      </group>

      
      <group position={[14, 0.35, 552]}>
        
        <group position={[0, 0.08, -16]}>
          <mesh position={[0, 1.35, 0]} castShadow>
            <boxGeometry args={[2.6, 2.7, 2.2]}/>
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.3}/>
          </mesh>
          <mesh position={[0, 2.85, 0]}>
            <boxGeometry args={[3.1, 0.26, 2.6]}/>
            <meshStandardMaterial color="#ffc23a" emissive="#ffc23a" emissiveIntensity={0.45}/>
          </mesh>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.0, 2.4, 28]}/>
            <meshBasicMaterial color="#ffc23a" transparent opacity={0.85} side={THREE.DoubleSide}/>
          </mesh>
        </group>
        <mesh position={[0, 0.3, 0]} receiveShadow>
          <boxGeometry args={[24, 0.6, 16]}/>
          <meshStandardMaterial color="#645446" roughness={0.85}/>
        </mesh>
        {[-1, 1].map((side) => [-1, 1].map((zSide) => (<mesh key={`leg-${side}-${zSide}`} position={[side * 5.2, 10.5, zSide * 3.1]} rotation={[zSide * 0.14, 0, side * 0.23]} castShadow>
              <cylinderGeometry args={[0.38, 0.55, 22, 10]}/>
              <meshStandardMaterial color="#e2e8f0" metalness={0.55} roughness={0.35}/>
            </mesh>)))}
        <group ref={ferrisWheelRef} position={[0, 20.5, 0]}>
          {[-2.2, 2.2].map((rz) => (<mesh key={`rim-${rz}`} position={[0, 0, rz]}>
              <torusGeometry args={[16.5, 0.32, 10, 48]}/>
              <meshStandardMaterial color="#f8fafc" emissive="#ffc23a" emissiveIntensity={0.45} metalness={0.6} roughness={0.3}/>
            </mesh>))}
          {Array.from({ length: 12 }, (_, idx) => {
            const ang = (idx / 12) * Math.PI * 2;
            const gx = Math.cos(ang) * 16.5;
            const gy = Math.sin(ang) * 16.5;
            return (<group key={`spoke-${idx}`}>
                <mesh rotation={[0, 0, ang]}>
                  <boxGeometry args={[33, 0.18, 0.22]}/>
                  <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.35}/>
                </mesh>
                <mesh position={[gx, gy, 0]} castShadow>
                  <boxGeometry args={[2.1, 2.3, 3.6]}/>
                  <meshStandardMaterial color={idx % 2 === 0 ? '#ffc23a' : '#ff7b54'} emissive={idx % 2 === 0 ? '#ffc23a' : '#22d3ee'} emissiveIntensity={0.55} roughness={0.3}/>
                </mesh>
              </group>);
        })}
        </group>
      </group>

      
      {[100, 180, 260].map((px) => (<group key={`pier-${px}`} position={[px, 0.52, 591]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[4.8, 0.35, 130]}/>
            <meshStandardMaterial color="#7c5d41" roughness={0.85}/>
          </mesh>
          {[-45, -15, 15, 45].map((pz) => (<mesh key={pz} position={[0, -1.6, pz]}>
              <cylinderGeometry args={[0.35, 0.35, 3.6, 8]}/>
              <meshStandardMaterial color="#423123" roughness={0.9}/>
            </mesh>))}
        </group>))}

      {mergedBridgeGeo && (<mesh geometry={mergedBridgeGeo} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.8} metalness={0.08}/>
        </mesh>)}

      
      <group position={[-300, 1.45, 1180]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[16, 0.9, 560]}/>
          <meshStandardMaterial color="#4b5360" roughness={0.82}/>
        </mesh>
        <mesh position={[0, -0.68, -280]} rotation={[Math.atan2(1.38, 32), 0, 0]} receiveShadow>
          <boxGeometry args={[16, 0.85, 34]}/>
          <meshStandardMaterial color="#4b5360" roughness={0.82}/>
        </mesh>
        {[-7.6, 7.6].map((rx) => (<mesh key={`tc-rail-${rx}`} position={[rx, 0.9, 0]}>
            <boxGeometry args={[0.6, 1.0, 560]}/>
            <meshStandardMaterial color="#cbd5e1" roughness={0.7}/>
          </mesh>))}
        {[-220, -130, -40, 50, 140, 230].map((pz) => (<mesh key={`tc-pier-${pz}`} position={[0, -2.1, pz]} castShadow>
            <boxGeometry args={[12, 3.6, 2.4]}/>
            <meshStandardMaterial color="#7b8492" roughness={0.88}/>
          </mesh>))}
      </group>

      <group>
        
        <group position={[0, 0.1, HIGHWAY_Z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <ringGeometry args={[28, 44, 48]}/>
            <meshStandardMaterial color="#3c434f" roughness={0.82} polygonOffset polygonOffsetFactor={-3}/>
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
            <ringGeometry args={[17, 27, 36]}/>
            <meshStandardMaterial color="#2f593b" roughness={0.92} polygonOffset polygonOffsetFactor={-4}/>
          </mesh>
        </group>

        <mesh position={[0, HIGHWAY_HEIGHT - 0.55, HIGHWAY_Z]} castShadow receiveShadow>
          <boxGeometry args={[620, 1.1, 16.4]}/>
          <meshStandardMaterial color="#3c424d" roughness={0.8}/>
        </mesh>

        <mesh position={[759, 1.75, HIGHWAY_Z]} castShadow receiveShadow>
          <boxGeometry args={[302, 0.9, 16.4]}/>
          <meshStandardMaterial color="#464f5c" roughness={0.82}/>
        </mesh>
        {(() => {
            const eSlope = Math.atan2(2.16, 60);
            const eLen = Math.hypot(60, 2.16) + 0.6;
            return (<group position={[578, 0.67, HIGHWAY_Z]} rotation={[0, 0, eSlope]}>
              <mesh receiveShadow castShadow>
                <boxGeometry args={[eLen, 0.9, 16.4]}/>
                <meshStandardMaterial color="#424954" roughness={0.82}/>
              </mesh>
              <mesh position={[0, 0.85, -7.85]}>
                <boxGeometry args={[eLen, 0.8, 0.6]}/>
                <meshStandardMaterial color="#cbd5e1" roughness={0.7}/>
              </mesh>
              <mesh position={[0, 0.85, 7.85]}>
                <boxGeometry args={[eLen, 0.8, 0.6]}/>
                <meshStandardMaterial color="#cbd5e1" roughness={0.7}/>
              </mesh>
            </group>);
        })()}
        {[610, 710, 810].map((epx) => (<mesh key={`ebridge-pier-${epx}`} position={[epx, 0.0, HIGHWAY_Z]} castShadow>
            <boxGeometry args={[3.2, 4.0, 14.5]}/>
            <meshStandardMaterial color="#7b8492" roughness={0.88}/>
          </mesh>))}

        <mesh position={[0, HIGHWAY_HEIGHT + 0.55, HIGHWAY_Z - 7.85]}>
          <boxGeometry args={[620, 1.0, 0.65]}/>
          <meshStandardMaterial color="#b0b8c4" roughness={0.65}/>
        </mesh>
        <mesh position={[0, HIGHWAY_HEIGHT + 0.55, HIGHWAY_Z + 7.85]}>
          <boxGeometry args={[620, 1.0, 0.65]}/>
          <meshStandardMaterial color="#b0b8c4" roughness={0.65}/>
        </mesh>

        {[-1, 1].map((side) => {
            const rampSlope = Math.atan2(HIGHWAY_HEIGHT - 0.04, 100);
            const rampLen = Math.hypot(100, HIGHWAY_HEIGHT - 0.04) + 0.6;
            return (<group key={`ramp-${side}`} position={[side * 360, (HIGHWAY_HEIGHT + 0.04) * 0.5 - 0.45, HIGHWAY_Z]} rotation={[0, 0, -side * rampSlope]}>
              <mesh receiveShadow castShadow>
                <boxGeometry args={[rampLen, 0.9, 16.4]}/>
                <meshStandardMaterial color="#424954" roughness={0.82}/>
              </mesh>
              <mesh position={[0, 0.88, -7.85]}>
                <boxGeometry args={[rampLen, 0.85, 0.6]}/>
                <meshStandardMaterial color="#cbd5e1" roughness={0.7}/>
              </mesh>
              <mesh position={[0, 0.88, 7.85]}>
                <boxGeometry args={[rampLen, 0.85, 0.6]}/>
                <meshStandardMaterial color="#cbd5e1" roughness={0.7}/>
              </mesh>
            </group>);
        })}

        {[-240, -120, 0, 120, 240].map((px) => (<group key={`viaduct-pier-${px}`} position={[px, 0, HIGHWAY_Z]}>
            <mesh position={[0, HIGHWAY_HEIGHT * 0.5, -13]} castShadow>
              <boxGeometry args={[2.2, HIGHWAY_HEIGHT, 2.2]}/>
              <meshStandardMaterial color="#7c8490" roughness={0.88}/>
            </mesh>
            <mesh position={[0, HIGHWAY_HEIGHT * 0.5, 13]} castShadow>
              <boxGeometry args={[2.2, HIGHWAY_HEIGHT, 2.2]}/>
              <meshStandardMaterial color="#7c8490" roughness={0.88}/>
            </mesh>
            <mesh position={[0, HIGHWAY_HEIGHT - 1.1, 0]} castShadow>
              <boxGeometry args={[2.2, 1.2, 28]}/>
              <meshStandardMaterial color="#7c8490" roughness={0.88}/>
            </mesh>
          </group>))}

        {[-240, 0, 240].map((gx) => (<group key={`gantry-${gx}`} position={[gx, HIGHWAY_HEIGHT + 4.8, HIGHWAY_Z]}>
            <mesh position={[0, 1.5, 0]}>
              <boxGeometry args={[0.5, 0.5, 17]}/>
              <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.4}/>
            </mesh>
            <mesh position={[0, -1.6, -8.3]}>
              <cylinderGeometry args={[0.25, 0.25, 6.6, 8]}/>
              <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.4}/>
            </mesh>
            <mesh position={[0, -1.6, 8.3]}>
              <cylinderGeometry args={[0.25, 0.25, 6.6, 8]}/>
              <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.4}/>
            </mesh>
            <SignBoard text="HWY 1 · COAST LINE" subtext="WEST PALMWOOD · DOWNTOWN ↔ TECH CORRIDOR EAST" position={[0.28, 1.45, 0]} rotation={[0, Math.PI / 2, 0]} width={13.6} height={2.6} color="#ffffff" bgColor="#0f5132" emissiveIntensity={0.45}/>
            <SignBoard text="HWY 1 · COAST LINE" subtext="EAST TECH CORRIDOR ↔ MIDTOWN · PALMWOOD WEST" position={[-0.28, 1.45, 0]} rotation={[0, -Math.PI / 2, 0]} width={13.6} height={2.6} color="#ffffff" bgColor="#0f5132" emissiveIntensity={0.45}/>
          </group>))}
      </group>

      <ReclaimedPlatform />
      <FreeCityRaceway />
      <FreeCityMegaAirport />
      <ExpressRail />
    </group>);
}
function FreeCityRaceway() {
    const { trackGeo, curbGeo } = useMemo(() => {
        const pts = getRacewayLoopPoints(14);
        const n = pts.length;
        const halfW = 11.0;
        const curbOuterW = 12.35;
        const trackPos: number[] = [];
        const trackNorm: number[] = [];
        const trackIdx: number[] = [];
        const curbPos: number[] = [];
        const curbNorm: number[] = [];
        const curbColors: number[] = [];
        const curbIdx: number[] = [];
        const nxList: number[] = [];
        const nzList: number[] = [];
        for (let i = 0; i < n; i++) {
            const prev = pts[(i - 1 + n) % n];
            const next = pts[(i + 1) % n];
            const tx = next[0] - prev[0];
            const tz = next[1] - prev[1];
            const len = Math.hypot(tx, tz) || 1;
            nxList.push(-tz / len);
            nzList.push(tx / len);
        }
        for (let i = 0; i < n; i++) {
            const [px, pz] = pts[i];
            const nx = nxList[i];
            const nz = nzList[i];
            trackPos.push(px - nx * halfW, 0.068, pz - nz * halfW, px + nx * halfW, 0.068, pz + nz * halfW);
            trackNorm.push(0, 1, 0, 0, 1, 0);
        }
        for (let i = 0; i < n; i++) {
            const next = (i + 1) % n;
            const a = i * 2;
            const b = i * 2 + 1;
            const c = next * 2;
            const d = next * 2 + 1;
            trackIdx.push(a, c, b, b, c, d);
            const p0 = pts[i];
            const p1 = pts[next];
            const n0x = nxList[i], n0z = nzList[i];
            const n1x = nxList[next], n1z = nzList[next];
            const isRed = Math.floor(i / 2) % 2 === 0;
            const cr = isRed ? 0.86 : 0.96;
            const cg = isRed ? 0.16 : 0.96;
            const cb = isRed ? 0.16 : 0.98;
            for (const sign of [-1, 1]) {
                const base = curbPos.length / 3;
                curbPos.push(p0[0] + sign * n0x * halfW, 0.084, p0[1] + sign * n0z * halfW, p0[0] + sign * n0x * curbOuterW, 0.084, p0[1] + sign * n0z * curbOuterW, p1[0] + sign * n1x * halfW, 0.084, p1[1] + sign * n1z * halfW, p1[0] + sign * n1x * curbOuterW, 0.084, p1[1] + sign * n1z * curbOuterW);
                for (let k = 0; k < 4; k++) {
                    curbNorm.push(0, 1, 0);
                    curbColors.push(cr, cg, cb);
                }
                curbIdx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
            }
        }
        const tGeo = new THREE.BufferGeometry();
        tGeo.setAttribute('position', new THREE.Float32BufferAttribute(trackPos, 3));
        tGeo.setAttribute('normal', new THREE.Float32BufferAttribute(trackNorm, 3));
        tGeo.setIndex(trackIdx);
        const cGeo = new THREE.BufferGeometry();
        cGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
        cGeo.setAttribute('normal', new THREE.Float32BufferAttribute(curbNorm, 3));
        cGeo.setAttribute('color', new THREE.Float32BufferAttribute(curbColors, 3));
        cGeo.setIndex(curbIdx);
        return { trackGeo: tGeo, curbGeo: cGeo };
    }, []);
    const pw = RACEWAY_PENINSULA_BOUNDS.maxX - RACEWAY_PENINSULA_BOUNDS.minX;
    const pd = RACEWAY_PENINSULA_BOUNDS.maxZ - RACEWAY_PENINSULA_BOUNDS.minZ;
    const pcx = (RACEWAY_PENINSULA_BOUNDS.minX + RACEWAY_PENINSULA_BOUNDS.maxX) * 0.5;
    const pcz = (RACEWAY_PENINSULA_BOUNDS.minZ + RACEWAY_PENINSULA_BOUNDS.maxZ) * 0.5;
    return (<group>
      <mesh position={[578, 0.02, 0]} receiveShadow>
        <boxGeometry args={[76, 0.45, 18]}/>
        <meshStandardMaterial color="#2a313c" roughness={0.86}/>
      </mesh>
      <mesh position={[578, 0.254, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[76, 15]}/>
        <meshStandardMaterial color="#1f252e" roughness={0.92} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/>
      </mesh>
      {[-8.2, 8.2].map((rz) => (<mesh key={rz} position={[578, 0.65, rz]} castShadow>
          <boxGeometry args={[68, 0.9, 0.55]}/>
          <meshStandardMaterial color="#94a3b8" roughness={0.6}/>
        </mesh>))}
      <mesh position={[pcx, -0.39, pcz]} receiveShadow>
        <boxGeometry args={[pw + 14, 0.72, pd + 14]}/>
        <meshStandardMaterial color="#d8c38e" roughness={0.95}/>
      </mesh>
      <mesh position={[pcx, -0.02, pcz]} receiveShadow>
        <boxGeometry args={[pw, 0.08, pd]}/>
        <meshStandardMaterial color="#2d5a34" roughness={0.94}/>
      </mesh>

      <mesh geometry={trackGeo} receiveShadow>
        <meshStandardMaterial color="#1e2430" roughness={0.84} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2}/>
      </mesh>
      <mesh geometry={curbGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.78} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3}/>
      </mesh>

      {Array.from({ length: 8 }, (_, idx) => (<mesh key={idx} position={[628.5 + idx * 2.7, 0.092, -10]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.35, 3.2]}/>
          <meshStandardMaterial color={idx % 2 === 0 ? '#f8fafc' : '#0f172a'} roughness={0.7}/>
        </mesh>))}

      <group position={[638, 0.06, -10]}>
        <mesh position={[-13.5, 4.8, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.42, 9.6, 10]}/>
          <meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.35}/>
        </mesh>
        <mesh position={[13.5, 4.8, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.42, 9.6, 10]}/>
          <meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.35}/>
        </mesh>
        <mesh position={[0, 8.8, 0]} castShadow>
          <boxGeometry args={[28.4, 2.4, 1.1]}/>
          <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.3}/>
        </mesh>
        <SignBoard text="FREECITY DRIFT CIRCUIT" subtext="START · FINISH · OPEN PRACTICE GRID" position={[0, 8.8, -0.62]} rotation={[0, Math.PI, 0]} width={25} height={2.1} color="#ffc23a" bgColor="#0b111b" emissiveIntensity={0.75}/>
        <SignBoard text="FREECITY DRIFT CIRCUIT" subtext="START · FINISH · OPEN PRACTICE GRID" position={[0, 8.8, 0.62]} rotation={[0, 0, 0]} width={25} height={2.1} color="#ffc23a" bgColor="#0b111b" emissiveIntensity={0.75}/>
      </group>

      <group position={[671, 0.06, 28]}>
        {[0, 1, 2, 3].map((tier) => (<mesh key={tier} position={[tier * 2.2, 1.0 + tier * 1.4, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 1.2 + tier * 1.2, 56]}/>
            <meshStandardMaterial color={tier % 2 === 0 ? '#475569' : '#e11d48'} roughness={0.75}/>
          </mesh>))}
        <mesh position={[3.2, 8.2, 0]} castShadow>
          <boxGeometry args={[12, 0.5, 58]}/>
          <meshStandardMaterial color="#1e293b" roughness={0.5}/>
        </mesh>
      </group>

      <group position={[671, 0.06, -14]}>
        <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[14, 5.2, 22]}/>
          <meshStandardMaterial color="#e2e8f0" roughness={0.72}/>
        </mesh>
        <mesh position={[0, 5.4, 0]} castShadow>
          <boxGeometry args={[15, 0.5, 23]}/>
          <meshStandardMaterial color="#f97316" roughness={0.45}/>
        </mesh>
        <SignBoard text="PIT LANE · MEDICAL & DRIFT PADDOCK" position={[-7.08, 3.8, 0]} rotation={[0, -Math.PI / 2, 0]} width={18} height={1.8} color="#ffffff" bgColor="#991b1b" emissiveIntensity={0.5}/>
      </group>

      {[
            [622, -70],
            [622, 60],
            [695, -138],
            [768, -40],
            [768, 120],
            [695, 198],
        ].map(([lx, lz], idx) => (<group key={idx} position={[lx, 0.06, lz]}>
          <mesh position={[0, 7, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.35, 14, 8]}/>
            <meshStandardMaterial color="#475569" metalness={0.6}/>
          </mesh>
          <mesh position={[0, 14.1, 0]}>
            <boxGeometry args={[2.2, 0.7, 0.8]}/>
            <meshBasicMaterial color="#fef9c3"/>
          </mesh>
        </group>))}
    </group>);
}
export function computeJetbridgeSpan(from: readonly [
    number,
    number,
    number
], to: readonly [
    number,
    number,
    number
]) {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const horiz = Math.hypot(dx, dz);
    const length = Math.hypot(horiz, dy);
    return {
        mid: [
            (from[0] + to[0]) * 0.5,
            (from[1] + to[1]) * 0.5,
            (from[2] + to[2]) * 0.5,
        ] as [
            number,
            number,
            number
        ],
        yaw: Math.atan2(-dz, dx),
        pitch: Math.atan2(dy, horiz),
        length,
    };
}
const airportMatCache = new Map<string, THREE.MeshStandardMaterial>();
function apMat(color: string, roughness = 0.65, metalness = 0.15, emissive?: string, emissiveIntensity = 0.5, opacity?: number, polygonOffsetFactor?: number): THREE.MeshStandardMaterial {
    const key = `${color}|${roughness}|${metalness}|${emissive ?? ''}|${emissiveIntensity}|${opacity ?? 1}|${polygonOffsetFactor ?? 0}`;
    let m = airportMatCache.get(key);
    if (!m) {
        m = new THREE.MeshStandardMaterial({
            color,
            roughness,
            metalness,
            emissive: emissive ?? '#000000',
            emissiveIntensity: emissive ? emissiveIntensity : 0,
            transparent: opacity !== undefined && opacity < 1,
            opacity: opacity ?? 1,
            ...(polygonOffsetFactor !== undefined
                ? {
                    polygonOffset: true,
                    polygonOffsetFactor,
                    polygonOffsetUnits: polygonOffsetFactor,
                }
                : {}),
        });
        airportMatCache.set(key, m);
    }
    return m;
}
const _rwMatDummy = new THREE.Object3D();
const MERGED_JETBRIDGE_SOLID_MAT = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.46,
    metalness: 0.35,
});
const jetbridgeGeoCache = new Map<string, {
    solidGeo: THREE.BufferGeometry;
    glassGeo: THREE.BufferGeometry;
}>();
function getJetbridgeGeos(length: number, width: number, livery: string) {
    const key = `${length.toFixed(2)}|${width.toFixed(2)}|${livery}`;
    const cached = jetbridgeGeoCache.get(key);
    if (cached)
        return cached;
    const halfW = width * 0.5;
    const floorGeo = new THREE.BoxGeometry(length + 0.6, 0.34, width);
    const sillGeo = new THREE.BoxGeometry(length + 0.4, 0.78, 0.16);
    const ribGeo = new THREE.BoxGeometry(0.24, 2.75, width + 0.08);
    const roofGeo = new THREE.BoxGeometry(length + 0.6, 0.24, width + 0.18);
    const stripeGeo = new THREE.BoxGeometry(length + 0.4, 0.14, 0.08);
    const paneGeo = new THREE.BoxGeometry(length - 0.4, 1.76, 0.08);
    const solidParts: ColoredGeoPart[] = [
        { geo: floorGeo, y: -0.1, color: '#334155' },
        { geo: sillGeo, y: 0.45, z: -halfW + 0.08, color: '#94a3b8' },
        { geo: sillGeo, y: 0.45, z: halfW - 0.08, color: '#94a3b8' },
        { geo: roofGeo, y: 2.76, color: '#e2e8f0' },
        { geo: stripeGeo, y: 2.66, z: halfW + 0.06, color: livery },
        { geo: stripeGeo, y: 2.66, z: -halfW - 0.06, color: livery },
    ];
    for (let ri = 0; ri < 6; ri++) {
        solidParts.push({
            geo: ribGeo,
            x: -length * 0.42 + (ri * length * 0.84) / 5,
            y: 1.38,
            color: '#1e293b',
        });
    }
    const glassGeo = buildMergedVertexColorGeo([
        { geo: paneGeo, y: 1.72, z: -halfW + 0.08, color: '#7dd3fc' },
        { geo: paneGeo, y: 1.72, z: halfW - 0.08, color: '#7dd3fc' },
    ]);
    const solidGeo = buildMergedVertexColorGeo(solidParts);
    floorGeo.dispose();
    sillGeo.dispose();
    ribGeo.dispose();
    roofGeo.dispose();
    stripeGeo.dispose();
    paneGeo.dispose();
    const built = { solidGeo, glassGeo };
    jetbridgeGeoCache.set(key, built);
    return built;
}
function JetbridgeTunnel({ from, to, width, livery, glassOpaque = false, }: {
    from: readonly [
        number,
        number,
        number
    ];
    to: readonly [
        number,
        number,
        number
    ];
    width: number;
    livery: string;
    glassOpaque?: boolean;
}) {
    const { mid, yaw, pitch, length } = computeJetbridgeSpan(from, to);
    const { solidGeo, glassGeo } = getJetbridgeGeos(length, width, livery);
    const glassMat = glassOpaque
        ? apMat('#94a3b8', 0.42, 0.35)
        : apMat('#7dd3fc', 0.14, 0.2, undefined, 0, 0.32);
    return (<group position={mid} rotation={[0, yaw, 0]}>
      <group rotation={[0, 0, pitch]}>
        <mesh geometry={solidGeo} material={MERGED_JETBRIDGE_SOLID_MAT} castShadow receiveShadow/>
        <mesh geometry={glassGeo} material={glassMat}/>
      </group>
    </group>);
}
function JetbridgeUnit({ gz, livery, active, }: {
    gz: number;
    livery: string;
    active: boolean;
}) {
    const portal: readonly [
        number,
        number,
        number
    ] = [-746, 0.2, gz];
    const rotunda: readonly [
        number,
        number,
        number
    ] = [-771, 2.55, gz - 5.6];
    const l1Door: readonly [
        number,
        number,
        number
    ] = [-796.5, 4.54, gz - 3.71];
    const collarMat = apMat('#1e293b', 0.45, 0.4);
    const pylonMat = apMat('#64748b', 0.4, 0.55);
    const plinthMat = apMat('#1e293b', 0.6, 0.15);
    const cabMat = apMat('#cbd5e1', 0.42, 0.3);
    const capMat = apMat('#0f172a', 0.4, 0.2);
    const bogieColMat = apMat('#475569', 0.4, 0.5);
    const tireMat = apMat('#0f172a', 0.85, 0.1);
    const bumperMat = apMat('#0b1120', 0.85, 0.1);
    const lintelMat = apMat('#0ea5e9', 0.3, 0.2, '#22d3ee', 0.75);
    return (<group>
      {[-2.08, 2.08].map((dz) => (<mesh key={`jb-pier-${dz}`} position={[-746.4, 1.9, gz + dz]} castShadow material={collarMat}>
          <boxGeometry args={[2.1, 3.8, 0.42]}/>
        </mesh>))}
      <mesh position={[-746.4, 3.68, gz]} castShadow material={collarMat}>
        <boxGeometry args={[2.2, 0.48, 4.6]}/>
      </mesh>
      <mesh position={[-745.28, 3.44, gz]} material={lintelMat}>
        <boxGeometry args={[0.14, 0.18, 3.9]}/>
      </mesh>
      <JetbridgeTunnel from={portal} to={rotunda} width={3.6} livery={livery} glassOpaque={!active}/>
      
      <group position={rotunda}>
        <mesh position={[0, -rotunda[1] * 0.5, 0]} material={pylonMat}>
          <cylinderGeometry args={[0.55, 0.72, rotunda[1], 12]}/>
        </mesh>
        <mesh position={[0, -rotunda[1] + 0.16, 0]} receiveShadow material={plinthMat}>
          <cylinderGeometry args={[1.65, 1.85, 0.32, 12]}/>
        </mesh>
        <mesh position={[0, 1.35, 0]} castShadow material={cabMat}>
          <cylinderGeometry args={[2.45, 2.35, 2.95, 14]}/>
        </mesh>
        <mesh position={[0, 2.9, 0]} material={capMat}>
          <cylinderGeometry args={[2.55, 2.55, 0.25, 14]}/>
        </mesh>
      </group>
      <JetbridgeTunnel from={rotunda} to={l1Door} width={3.2} livery={livery} glassOpaque={!active}/>
      
      <group position={[-793.4, 0, gz - 3.9]}>
        <mesh position={[0, 2.1, 0]} material={bogieColMat}>
          <cylinderGeometry args={[0.28, 0.34, 4.2, 8]}/>
        </mesh>
        <mesh position={[0, 0.32, -0.55]} rotation={[Math.PI / 2, 0, 0]} material={tireMat}>
          <cylinderGeometry args={[0.32, 0.32, 0.26, 10]}/>
        </mesh>
        <mesh position={[0, 0.32, 0.55]} rotation={[Math.PI / 2, 0, 0]} material={tireMat}>
          <cylinderGeometry args={[0.32, 0.32, 0.26, 10]}/>
        </mesh>
      </group>
      
      <mesh position={[l1Door[0] - 0.5, l1Door[1] + 1.2, l1Door[2]]} material={bumperMat}>
        <boxGeometry args={[1.1, 2.6, 2.9]}/>
      </mesh>
    </group>);
}
const FIDS_FLIGHTS = [
    { flight: 'FC-402', dest: 'SKY HARBOR', gate: 'G3', status: 'BOARDING', col: '#34d399' },
    { flight: 'FC-718', dest: 'PALM BAY', gate: 'G2', status: 'ON TIME', col: '#38bdf8' },
    { flight: 'FC-905', dest: 'MERIDIAN CITY', gate: 'G4', status: 'FINAL CALL', col: '#fbbf24' },
    { flight: 'FC-210', dest: 'BAYVIEW KEY', gate: 'G1', status: 'GATE OPEN', col: '#cbd5e1' },
    { flight: 'FC-840', dest: 'COASTAL T2', gate: 'G5', status: 'CHECK-IN', col: '#a78bfa' },
];
function AirportBaggageCarousels() {
    const bagRefs = useRef<(THREE.Group | null)[]>([]);
    const belts: [
        number,
        number
    ][] = [
        [-708, 25],
        [-730, 25],
    ];
    const bagColors = ['#ef4444', '#0284c7', '#f59e0b', '#10b981', '#8b5cf6', '#334155'];
    const beltHousingMat = apMat('#1e293b', 0.6, 0.3);
    const beltTrackMat = apMat('#0f172a', 0.9, 0.05);
    const beltCenterMat = apMat('#334155', 0.45, 0.15);
    const handleMat = apMat('#0f172a', 0.6, 0.2);
    useFrame((state) => {
        const t = state.clock.elapsedTime * 0.45;
        for (let i = 0; i < 8; i++) {
            const grp = bagRefs.current[i];
            if (!grp)
                continue;
            const beltIdx = i < 4 ? 0 : 1;
            const [cx, cz] = belts[beltIdx];
            const ang = t + ((i % 4) * Math.PI) / 2;
            const rx = 3.6;
            const rz = 1.25;
            grp.position.set(cx + Math.cos(ang) * rx, 0.64, cz + Math.sin(ang) * rz);
            grp.rotation.y = -ang;
        }
    });
    return (<group>
      {belts.map(([cx, cz], bi) => (<group key={`belt-${bi}`} position={[cx, 0.095, cz]}>
          <mesh position={[0, 0.25, 0]} receiveShadow material={beltHousingMat}>
            <boxGeometry args={[9.4, 0.5, 3.6]}/>
          </mesh>
          <mesh position={[0, 0.52, 0]} receiveShadow material={beltTrackMat}>
            <boxGeometry args={[8.8, 0.08, 3.0]}/>
          </mesh>
          <mesh position={[0, 1.35, 0]} material={beltCenterMat}>
            <boxGeometry args={[3.2, 1.7, 0.9]}/>
          </mesh>
          <SignBoard text={`BAGGAGE CLAIM BELT ${bi + 1}`} subtext={bi === 0 ? 'FC-402 · SKY HARBOR' : 'FC-718 · PALM BAY'} position={[0, 2.55, 0]} rotation={[0, Math.PI, 0]} width={4.8} height={0.95} color="#38bdf8" bgColor="#071220" emissiveIntensity={0.85}/>
        </group>))}
      {Array.from({ length: 8 }, (_, i) => (<group key={`bag-${i}`} ref={(el) => {
                bagRefs.current[i] = el;
            }}>
          <mesh material={apMat(bagColors[i % bagColors.length], 0.45, 0.1)}>
            <boxGeometry args={[0.72, 0.42, 0.5]}/>
          </mesh>
          <mesh position={[0, 0.26, 0]} material={handleMat}>
            <boxGeometry args={[0.24, 0.1, 0.08]}/>
          </mesh>
        </group>))}
    </group>);
}
function RetroSplitFlapBoard({ position, rotation, }: {
    position: [
        number,
        number,
        number
    ];
    rotation: [
        number,
        number,
        number
    ];
}) {
    const tex = useMemo(() => {
        const c = document.createElement('canvas');
        c.width = 1024;
        c.height = 512;
        const ctx = c.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#070b12';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.fillStyle = '#111827';
            ctx.fillRect(0, 0, c.width, 82);
            ctx.fillStyle = '#ffc23a';
            ctx.font = 'bold 40px "JetBrains Mono", monospace';
            ctx.fillText('FREECITY DEPARTURES · SPLIT-FLAP FIDS', 36, 54);
            FIDS_FLIGHTS.forEach((f, idx) => {
                const y = 132 + idx * 72;
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(28, y - 34, c.width - 56, 54);
                ctx.fillStyle = '#f8fafc';
                ctx.font = 'bold 30px "JetBrains Mono", monospace';
                ctx.fillText(f.flight, 48, y);
                ctx.fillText(f.dest, 225, y);
                ctx.fillStyle = '#22d3ee';
                ctx.fillText(f.gate, 575, y);
                ctx.fillStyle = f.col;
                ctx.fillText(f.status, 690, y);
            });
        }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return t;
    }, []);
    return (<group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[12.8, 5.2, 0.55]}/>
        <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.35}/>
      </mesh>
      <mesh position={[0, 0, 0.29]}>
        <planeGeometry args={[12.2, 4.7]}/>
        <meshBasicMaterial map={tex} toneMapped={false}/>
      </mesh>
      <mesh position={[0, 0, -0.29]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[12.2, 4.7]}/>
        <meshBasicMaterial map={tex} toneMapped={false}/>
      </mesh>
    </group>);
}
const AIRPORT_RUNWAYS = airportElementsOfKind('runway');
const AIRPORT_TAXI_SURFACES = [...airportElementsOfKind('taxiway'), ...airportElementsOfKind('taxilane')];

function FreeCityMegaAirport() {
    const takeoffJetRef = useRef<THREE.Group>(null);
    const landingJetRef = useRef<THREE.Group>(null);
    const airportRootRef = useRef<THREE.Group>(null);
    const concourseDetailRef = useRef<THREE.Group>(null);
    const runwayCenterInstRef = useRef<THREE.InstancedMesh>(null);
    const runwayThreshInstRef = useRef<THREE.InstancedMesh>(null);
    const { centerStripeGeo, threshStripeGeo, terminalShellGeo, curtainGlassGeo, concourseFurnGeo, concourseEmissiveGeo, } = useMemo(() => {
        const shellParts: ColoredGeoPart[] = [];
        const glassParts: ColoredGeoPart[] = [];
        const furnParts: ColoredGeoPart[] = [];
        const emisParts: ColoredGeoPart[] = [];
        const disposables: THREE.BufferGeometry[] = [];
        const track = (g: THREE.BufferGeometry) => {
            disposables.push(g);
            return g;
        };
        const roofSlab = track(new THREE.BoxGeometry(78, 1.15, 19.6));
        const roofRib = track(new THREE.BoxGeometry(76, 0.35, 1.4));
        for (let wi = 0; wi < 14; wi++) {
            const zPos = -190 + wi * 19.5;
            const yTop = 17.6 + Math.sin((wi / 13) * Math.PI * 3) * 1.45;
            shellParts.push({ geo: roofSlab, x: -711, y: yTop, z: zPos, color: '#334155' }, { geo: roofRib, x: -711, y: yTop - 0.75, z: zPos, color: '#94a3b8' });
        }
        shellParts.push({ geo: track(new THREE.BoxGeometry(69.2, 15.6, 49.6)), x: -711, y: 7.9, z: -170, color: '#e2e8f0' }, { geo: track(new THREE.BoxGeometry(69.2, 15.6, 36.6)), x: -711, y: 7.9, z: 56.5, color: '#e2e8f0' }, { geo: track(new THREE.BoxGeometry(10.5, 0.42, 182)), x: -670.5, y: 4.45, z: -60, color: '#0f172a' });
        const mullionPost = track(new THREE.BoxGeometry(0.36, 15.8, 0.36));
        for (const [z0, z1] of [
            [-145, -108],
            [-92, -70],
            [-50, -24],
            [-8, 38],
        ]) {
            const segLen = Math.max(0.6, z1 - z0 - 0.3);
            const cz = (z0 + z1) * 0.5;
            shellParts.push({ geo: track(new THREE.BoxGeometry(0.36, 0.95, segLen)), x: -676, y: 0.52, z: cz, color: '#334155' }, { geo: track(new THREE.BoxGeometry(0.38, 1.8, segLen)), x: -676, y: 14.9, z: cz, color: '#1e293b' }, { geo: mullionPost, x: -676, y: 8.0, z: cz - segLen * 0.48, color: '#1e293b' }, { geo: mullionPost, x: -676, y: 8.0, z: cz + segLen * 0.48, color: '#1e293b' });
            glassParts.push({
                geo: track(new THREE.BoxGeometry(0.16, 13.0, segLen - 0.2)),
                x: -676,
                y: 7.6,
                z: cz,
                color: '#7dd3fc',
            });
        }
        const doorPost = track(new THREE.BoxGeometry(0.7, 4.4, 0.7));
        const doorBar = track(new THREE.BoxGeometry(0.35, 0.32, 17.2));
        for (const dz of [-100, -60, -16]) {
            shellParts.push({ geo: doorPost, x: -676, y: 0.095 + 2.2, z: dz - 8.2, color: '#0f172a' }, { geo: doorPost, x: -676, y: 0.095 + 2.2, z: dz + 8.2, color: '#0f172a' });
            emisParts.push({ geo: doorBar, x: -676 + 0.25, y: 0.095 + 4.18, z: dz, color: '#22d3ee' });
        }
        for (const [z0, z1] of [
            [-145, -123],
            [-117, -78],
            [-72, -33],
            [-27, 12],
            [18, 38],
        ]) {
            const segLen = Math.max(0.6, z1 - z0 - 0.3);
            const cz = (z0 + z1) * 0.5;
            shellParts.push({ geo: track(new THREE.BoxGeometry(0.36, 0.95, segLen)), x: -746, y: 0.52, z: cz, color: '#334155' }, { geo: track(new THREE.BoxGeometry(0.38, 1.8, segLen)), x: -746, y: 14.9, z: cz, color: '#1e293b' });
            glassParts.push({
                geo: track(new THREE.BoxGeometry(0.16, 13.0, segLen - 0.2)),
                x: -746,
                y: 7.6,
                z: cz,
                color: '#bae6fd',
            });
        }
        const hangarBody = track(new THREE.BoxGeometry(72, 22, 54));
        const hangarRoof = track(new THREE.BoxGeometry(74, 2.2, 56));
        const hangarDoor = track(new THREE.BoxGeometry(0.4, 15.6, 38));
        const hangarRib = track(new THREE.BoxGeometry(12, 0.5, 48));
        for (const hz of [-420, -345, -270]) {
            shellParts.push({ geo: hangarBody, x: -725, y: 11.04, z: hz, color: '#475569' }, { geo: hangarRoof, x: -725, y: 22.84, z: hz, color: '#0284c7' }, { geo: hangarDoor, x: -725 - 36.1, y: 8.04, z: hz, color: '#1e293b' }, { geo: hangarDoor, x: -725 + 36.1, y: 8.04, z: hz, color: '#1e293b' }, { geo: hangarRib, x: -725 - 18, y: 24.04, z: hz, color: '#94a3b8' }, { geo: hangarRib, x: -725, y: 24.04, z: hz, color: '#94a3b8' }, { geo: hangarRib, x: -725 + 18, y: 24.04, z: hz, color: '#94a3b8' });
        }
        const deskBase = track(new THREE.BoxGeometry(3.2, 1.3, 9.6));
        const deskTop = track(new THREE.BoxGeometry(3.5, 0.14, 9.8));
        const deskLed = track(new THREE.BoxGeometry(0.08, 0.18, 9.2));
        const bagPad = track(new THREE.BoxGeometry(2.2, 0.18, 1.4));
        const deskMon = track(new THREE.BoxGeometry(0.14, 0.65, 1.1));
        for (const cz of [-95, -60, -25]) {
            furnParts.push({ geo: deskBase, x: -695.4, y: 0.095 + 0.65, z: cz, color: '#1e293b' }, { geo: deskTop, x: -695.4 + 0.2, y: 0.095 + 1.32, z: cz, color: '#f8fafc' }, { geo: bagPad, x: -695.4, y: 0.095 + 0.14, z: cz - 4.9, color: '#0f172a' });
            emisParts.push({ geo: deskLed, x: -695.4 + 1.64, y: 0.095 + 0.9, z: cz, color: '#38bdf8' });
            for (const mz of [-3.0, 0, 3.0]) {
                emisParts.push({ geo: deskMon, x: -695.4 + 0.2, y: 0.095 + 1.85, z: cz + mz, color: '#0ea5e9' });
            }
        }
        const secPost = track(new THREE.BoxGeometry(0.7, 3.0, 0.45));
        const secBeam = track(new THREE.BoxGeometry(0.8, 0.35, 5.2));
        for (const sz of [-112, -84, -36]) {
            furnParts.push({ geo: secPost, x: -704, y: 0.095 + 1.5, z: sz - 2.2, color: '#1e293b' }, { geo: secPost, x: -704, y: 0.095 + 1.5, z: sz + 2.2, color: '#1e293b' });
            emisParts.push({ geo: secBeam, x: -704, y: 0.095 + 3.05, z: sz, color: '#0ea5e9' });
        }
        const benchSeat = track(new THREE.BoxGeometry(1.4, 0.18, 4.8));
        const benchBack = track(new THREE.BoxGeometry(0.16, 0.72, 4.8));
        const benchLeg = track(new THREE.BoxGeometry(1.0, 0.44, 0.16));
        for (const gz of [-120, -75, -30]) {
            for (const bz of [-7.2, 0, 7.2]) {
                furnParts.push({ geo: benchSeat, x: -725, y: 0.095 + 0.45, z: gz + bz, color: '#1e3a8a' }, { geo: benchBack, x: -725 + 0.62, y: 0.095 + 0.85, z: gz + bz, color: '#0f172a' }, { geo: benchLeg, x: -725, y: 0.095 + 0.22, z: gz + bz - 2.0, color: '#94a3b8' }, { geo: benchLeg, x: -725, y: 0.095 + 0.22, z: gz + bz + 2.0, color: '#94a3b8' });
            }
        }
        const built = {
            centerStripeGeo: new THREE.PlaneGeometry(1.4, 14),
            threshStripeGeo: new THREE.PlaneGeometry(2.2, 16),
            terminalShellGeo: buildMergedVertexColorGeo(shellParts),
            curtainGlassGeo: buildMergedVertexColorGeo(glassParts),
            concourseFurnGeo: buildMergedVertexColorGeo(furnParts),
            concourseEmissiveGeo: buildMergedVertexColorGeo(emisParts),
        };
        for (const d of disposables)
            d.dispose();
        return built;
    }, []);
    useEffect(() => {
        return () => {
            centerStripeGeo.dispose();
            threshStripeGeo.dispose();
            terminalShellGeo.dispose();
            curtainGlassGeo.dispose();
            concourseFurnGeo.dispose();
            concourseEmissiveGeo.dispose();
        };
    }, [centerStripeGeo, threshStripeGeo, terminalShellGeo, curtainGlassGeo, concourseFurnGeo, concourseEmissiveGeo]);
    const runwayBaseMat = apMat('#141923', 0.85, 0.05, undefined, 0, undefined, -2);
    const runwayStripeMat = apMat('#f8fafc', 0.7, 0.05, undefined, 0, undefined, -3);
    const terrazzoMat = apMat('#cbd5e1', 0.35, 0.08);
    const shellVertexMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.56, metalness: 0.25 }), []);
    const glassWallMat = apMat('#7dd3fc', 0.14, 0.25, undefined, 0, 0.22);
    const emissiveVertexMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), []);
    const bridgeMat = apMat('#2a313c', 0.86, 0.1);
    const bridgeRoadMat = apMat('#1f252e', 0.92, 0.05, undefined, 0, undefined, -1);
    const railMat = apMat('#94a3b8', 0.6, 0.2);
    const islandSandMat = apMat('#d8c38e', 0.95, 0.05);
    const apronMat = apMat('#334155', 0.92, 0.05);
    const forecourtMat = apMat('#27303d', 0.9, 0.05, undefined, 0, undefined, -1);
    const taxiPadMat = apMat('#1e293b', 0.85, 0.1, undefined, 0, undefined, -2);
    const taxiLineMat = apMat('#facc15', 0.6, 0.1);
    const taxiwayMat = apMat('#212834', 0.88, 0.05, undefined, 0, undefined, -1);
    useLayoutEffect(() => {
        if (runwayCenterInstRef.current) {
            let cIdx = 0;
            for (const rw of AIRPORT_RUNWAYS) {
                const start = rw.obb.cz - rw.obb.d / 2 + 14;
                const step = (rw.obb.d - 28) / 23;
                for (let di = 0; di < 24; di++) {
                    _rwMatDummy.position.set(rw.obb.cx, 0.086, start + di * step);
                    _rwMatDummy.rotation.set(-Math.PI / 2, 0, 0);
                    _rwMatDummy.scale.set(1, 1, 1);
                    _rwMatDummy.updateMatrix();
                    runwayCenterInstRef.current.setMatrixAt(cIdx++, _rwMatDummy.matrix);
                }
            }
            runwayCenterInstRef.current.instanceMatrix.needsUpdate = true;
        }
        if (runwayThreshInstRef.current) {
            let tIdx = 0;
            const barOffsets = [-12, -7.5, -3, 3, 7.5, 12];
            for (const rw of AIRPORT_RUNWAYS) {
                for (const thz of [-(rw.obb.d / 2 - 26), rw.obb.d / 2 - 26]) {
                    for (const thx of barOffsets) {
                        _rwMatDummy.position.set(rw.obb.cx + thx, 0.088, rw.obb.cz + thz);
                        _rwMatDummy.rotation.set(-Math.PI / 2, 0, 0);
                        _rwMatDummy.scale.set(1, 1, 1);
                        _rwMatDummy.updateMatrix();
                        runwayThreshInstRef.current.setMatrixAt(tIdx++, _rwMatDummy.matrix);
                    }
                }
            }
            runwayThreshInstRef.current.instanceMatrix.needsUpdate = true;
        }
    }, []);
    useFrame((state) => {
        const cam = state.camera.position;
        const st = useGameStore.getState();
        const distSq = (cam.x + 810) * (cam.x + 810) + (cam.z + 60) * (cam.z + 60);
        const maxVisDist = st.introPlaying ? Math.max(st.renderDistance + 550, 960) : st.renderDistance + 420;
        const airportVisible = distSq <= maxVisDist * maxVisDist || cam.x < -380;
        if (airportRootRef.current) {
            airportRootRef.current.visible = airportVisible;
        }
        if (!airportVisible)
            return;
        if (concourseDetailRef.current) {
            const dConcourseSq = (cam.x + 711) * (cam.x + 711) + (cam.z + 60) * (cam.z + 60);
            concourseDetailRef.current.visible = dConcourseSq <= 240 * 240;
        }
        const t = state.clock.elapsedTime;
        const g = takeoffJetRef.current;
        if (g) {
            const cycle = (t * 0.062) % 1;
            const z = 340 - cycle * 920;
            const liftT = Math.max(0, (cycle - 0.5) / 0.5);
            const y = 0.072 + liftT * liftT * 105;
            const pitch = liftT > 0 ? Math.min(0.24, liftT * 0.32) : 0;
            g.position.set(-1060, y, z);
            g.rotation.set(0, Math.PI * 0.5, pitch);
        }
        const lg = landingJetRef.current;
        if (lg) {
            const cycle = (t * 0.056 + 0.42) % 1;
            const z = -580 + cycle * 1080;
            let y = 0.072;
            let pitch = 0;
            if (cycle < 0.36) {
                const approachT = 1 - cycle / 0.36;
                y = 0.072 + approachT * approachT * 115;
                pitch = 0.07 * approachT;
            }
            else if (cycle > 0.72) {
                const climbT = (cycle - 0.72) / 0.28;
                y = 0.072 + climbT * climbT * 110;
                pitch = Math.min(0.22, climbT * 0.28);
            }
            lg.position.set(-930, y, z);
            lg.rotation.set(0, -Math.PI * 0.5, pitch);
        }
    });
    const aw = WEST_AIRPORT_BOUNDS.maxX - WEST_AIRPORT_BOUNDS.minX;
    const ad = WEST_AIRPORT_BOUNDS.maxZ - WEST_AIRPORT_BOUNDS.minZ;
    const acx = (WEST_AIRPORT_BOUNDS.minX + WEST_AIRPORT_BOUNDS.maxX) * 0.5;
    const acz = (WEST_AIRPORT_BOUNDS.minZ + WEST_AIRPORT_BOUNDS.maxZ) * 0.5;
    const gates: {
        gz: number;
        code: string;
        livery: string;
        scale: number;
        openDoor: boolean;
    }[] = [
        { gz: -165, code: 'G1', livery: '#0284c7', scale: 1.66, openDoor: false },
        { gz: -120, code: 'G2', livery: '#e11d48', scale: 1.82, openDoor: true },
        { gz: -75, code: 'G3', livery: '#f59e0b', scale: 1.84, openDoor: true },
        { gz: -30, code: 'G4', livery: '#10b981', scale: 1.82, openDoor: true },
        { gz: 15, code: 'G5', livery: '#6366f1', scale: 1.68, openDoor: false },
        { gz: 60, code: 'G6', livery: '#ef4444', scale: 1.64, openDoor: false },
    ];
    return (<group ref={airportRootRef}>
      <AirportTerminalAnnex />
      
      {WEST_AIRPORT_BRIDGES.map((bz) => (<group key={`ap-bridge-${bz}`} position={[-562, 0.02, bz]}>
          <mesh receiveShadow material={bridgeMat}>
            <boxGeometry args={[48, 0.44, 18]}/>
          </mesh>
          <mesh position={[0, 0.248, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={bridgeRoadMat}>
            <planeGeometry args={[48, 15]}/>
          </mesh>
          {[-8.2, 8.2].map((rz) => (<mesh key={rz} position={[0, 0.6, rz]} material={railMat}>
              <boxGeometry args={[36, 0.85, 0.55]}/>
            </mesh>))}
        </group>))}

      
      <mesh position={[acx, -0.52, acz]} receiveShadow material={islandSandMat}>
        <boxGeometry args={[aw + 18, 0.9, ad + 18]}/>
      </mesh>
      <mesh position={[acx, 0.025, acz]} receiveShadow material={apronMat}>
        <boxGeometry args={[aw, 0.06, ad]}/>
      </mesh>

      
      <mesh position={[-638, 0.058, -60]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={forecourtMat}>
        <planeGeometry args={[64, 840]}/>
      </mesh>
      
      <mesh position={[-673, 0.055, -60]} receiveShadow material={terrazzoMat}>
        <boxGeometry args={[6.4, 0.08, 270]}/>
      </mesh>
      
      {STAND_BAY_Z.map((bz, bi) => (<group key={`taxi-bay-${bi}`} position={[STAND_BAY_X, 0.062, bz]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={taxiPadMat}>
            <planeGeometry args={[4.9, 2.45]}/>
          </mesh>
          <mesh position={[0, 0.004, -1.22]} rotation={[-Math.PI / 2, 0, 0]} material={taxiLineMat}>
            <planeGeometry args={[4.9, 0.14]}/>
          </mesh>
          <mesh position={[0, 0.004, 1.22]} rotation={[-Math.PI / 2, 0, 0]} material={taxiLineMat}>
            <planeGeometry args={[4.9, 0.14]}/>
          </mesh>
        </group>))}

      
      {AIRPORT_RUNWAYS.map((rw) => (<mesh key={rw.id} position={[rw.obb.cx, 0.072, rw.obb.cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={runwayBaseMat}>
          <planeGeometry args={[rw.obb.w, rw.obb.d]}/>
        </mesh>))}
      <instancedMesh ref={runwayCenterInstRef} args={[centerStripeGeo, runwayStripeMat, 48]} frustumCulled={false}/>
      <instancedMesh ref={runwayThreshInstRef} args={[threshStripeGeo, runwayStripeMat, 48]} frustumCulled={false}/>

      
      {AIRPORT_TAXI_SURFACES.map((tx) => (<mesh key={tx.id} position={[tx.obb.cx, 0.064, tx.obb.cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={taxiwayMat}>
          <planeGeometry args={[tx.obb.w, tx.obb.d]}/>
        </mesh>))}

      
      <group>
        
        <mesh geometry={terminalShellGeo} material={shellVertexMat} castShadow receiveShadow/>
        
        <mesh geometry={curtainGlassGeo} material={glassWallMat}/>

        
        <mesh position={[-711, 0.055, -53.5]} receiveShadow material={terrazzoMat}>
          <boxGeometry args={[70.0, 0.08, 183.0]}/>
        </mesh>

        
        <group ref={concourseDetailRef}>
          
          <mesh geometry={concourseFurnGeo} material={shellVertexMat} receiveShadow/>
          
          <mesh geometry={concourseEmissiveGeo} material={emissiveVertexMat}/>

          
          {[-105, -75, -45, -15].map((pz, pi) => (<SignBoard key={`vintage-${pi}`} text={['FREECITY AIR · SKY HARBOR 1968', 'PALM BAY JET CLIPPER · 1974', 'MERIDIAN STRATO-LINER', '2060 RETRO FLIGHT HERITAGE'][pi]} subtext="VINTAGE AIRLINE POSTER GALLERY" position={[-711, 14.8, pz]} rotation={[Math.PI * 0.5, 0, Math.PI * 0.5]} width={11.5} height={5.2} color={['#fbbf24', '#38bdf8', '#fb7185', '#34d399'][pi]} bgColor="#0f172a" emissiveIntensity={0.6}/>))}

          
          <RetroSplitFlapBoard position={[-716, 7.6, -60]} rotation={[0, Math.PI / 2, 0]}/>

          
          <AirportBaggageCarousels />

          
          {[-120, -75, -30].map((gz, gi) => (<SignBoard key={`lounge-${gi}`} text={`GATE ${gi + 2} · BOARDING`} subtext="JETWAY ACCESS · ALL FLIGHTS" position={[-744.5, 4.295, gz]} rotation={[0, Math.PI / 2, 0]} width={7.4} height={1.45} color="#22d3ee" bgColor="#071220" emissiveIntensity={0.85}/>))}
        </group>

        
        <SignBoard text="FREECITY INTERNATIONAL AIRPORT" subtext="GATES 1–6 · CHECK-IN · BAGGAGE CLAIM · ARRIVALS" position={[-671.8, 17.6, -60]} rotation={[0, Math.PI / 2, 0]} width={62} height={4.2} color="#ffc23a" bgColor="#090f1a" emissiveIntensity={0.65}/>
        <SignBoard text="CHECK-IN · TICKETS · BAGGAGE" subtext="BUY FLIGHT TICKETS · PROCEED TO GATES 2–4" position={[-665.1, 4.85, -60]} rotation={[0, Math.PI / 2, 0]} width={24} height={2.1} color="#38bdf8" bgColor="#081424" emissiveIntensity={0.75}/>
      </group>

      
      {gates.map(({ gz, livery, scale, openDoor }, gi) => {
            const isActiveGate = gi >= 1 && gi <= 3;
            return (<group key={`gate-jet-${gi}`}>
            <JetbridgeUnit gz={gz} livery={livery} active={isActiveGate}/>
            <group position={[-812, 0.055, gz]} rotation={[0, 0, 0]}>
              <AirplaneModel scale={scale} livery={livery} withGear widebody cabinDoorOpen={openDoor} boardingActive={gi === 2}/>
            </group>
          </group>);
        })}

      
      <group ref={takeoffJetRef} position={[-1060, 0, 310]} rotation={[0, Math.PI * 0.5, 0]}>
        <AirplaneModel scale={2.45} livery="#0284c7" withGear widebody boardingActive/>
      </group>
      <group ref={landingJetRef} position={[-930, 54, -440]} rotation={[0, -Math.PI * 0.5, 0.07]}>
        <AirplaneModel scale={2.25} livery="#e11d48" withGear widebody boardingActive/>
      </group>
    </group>);
}

