import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BAYVIEW_ISLAND_CENTER,
  BAYVIEW_ISLAND_RADIUS,
  BEACH_START_Z,
  BLOCK_COORDS,
  BLOCK_STEP,
  HIGHWAY_HEIGHT,
  HIGHWAY_Z,
  OFFSHORE_ISLETS,
  ROAD_COORDS,
  ROAD_WIDTH,
  SIDEWALK_HEIGHT,
  SIDEWALK_OUTER,
  STREET_CORRIDOR_WIDTH,
  WATER_START_Z,
  getSurfaceHeight,
  sampleSmoothCoastline,
} from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import { paintAndTransformGeometry } from './architectureGeo';
import { getCityTextures } from './textures';
import { SignBoard } from './SignBoard';
import { liveFerrisWheel } from '../vehicles/liveMotion';
import { liveAtmosphere } from './AtmosphereSystem';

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
  const lastWetnessRef = useRef(-1);

  const roadMaterial = useMemo(() => {
    const map = textures.asphaltMap.clone();
    map.repeat.set(1.2, 6);
    map.needsUpdate = true;
    const rough = textures.asphaltRoughness.clone();
    rough.repeat.set(1.2, 6);
    rough.needsUpdate = true;
    return new THREE.MeshStandardMaterial({
      map,
      roughnessMap: rough,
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
    return new THREE.MeshStandardMaterial({
      map,
      roughnessMap: rough,
      roughness: 0.86,
      metalness: 0.08,
    });
  }, [textures]);

  useEffect(() => {
    return () => {
      roadMaterial.map?.dispose();
      roadMaterial.roughnessMap?.dispose();
      roadMaterial.dispose();
      interRoadMaterial.map?.dispose();
      interRoadMaterial.roughnessMap?.dispose();
      interRoadMaterial.dispose();
    };
  }, [roadMaterial, interRoadMaterial]);

  const oceanShader = useMemo(
    () => ({
      uniforms: {
        uTime: { value: 0 },
        uSkyHorizon: { value: new THREE.Color('#9ec4db') },
        uFogColor: { value: new THREE.Color('#9ec4db') },
        uFogDensity: { value: 0.00072 },
        uSunColor: { value: new THREE.Color('#fff2d9') },
        uSunDir: { value: new THREE.Vector3(-0.92, 0.16, 0.36).normalize() },
        uNight: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        float islandCoastDist(vec2 p) {
          float cove = sin(p.x * 0.011) * 7.5 + cos(p.x * 0.029) * 3.5;
          float dx = max(abs(p.x) - 590.0, 0.0);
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
        varying vec3 vWorldPos;

        float islandCoastDist(vec2 p) {
          float cove = sin(p.x * 0.011) * 7.5 + cos(p.x * 0.029) * 3.5;
          float dx = max(abs(p.x) - 590.0, 0.0);
          float dzNorth = max(-598.0 - p.y, 0.0);
          float dzSouth = max(p.y - (${WATER_START_Z.toFixed(1)} + cove), 0.0);
          float mainDist = length(vec2(dx, max(dzNorth, dzSouth)));
          float dIsland = length(p - vec2(${BAYVIEW_ISLAND_CENTER[0].toFixed(1)}, ${BAYVIEW_ISLAND_CENTER[1].toFixed(1)})) - ${BAYVIEW_ISLAND_RADIUS.toFixed(1)};
          return min(mainDist, max(dIsland, 0.0));
        }

        void main() {
          vec3 shallow = mix(vec3(0.09, 0.58, 0.65), vec3(0.03, 0.14, 0.22), uNight);
          vec3 midWater = mix(vec3(0.05, 0.34, 0.48), vec3(0.02, 0.09, 0.16), uNight);
          vec3 deep = mix(vec3(0.03, 0.18, 0.31), vec3(0.015, 0.05, 0.10), uNight);
          float cDist = islandCoastDist(vWorldPos.xz);
          float shoreDist = clamp(cDist / 200.0, 0.0, 1.0);
          vec3 waterCol = shoreDist < 0.42
            ? mix(shallow, midWater, shoreDist / 0.42)
            : mix(midWater, deep, (shoreDist - 0.42) / 0.58);

          float dWx = cos(vWorldPos.x * 0.075 + uTime * 1.3) * 0.06
                    + cos((vWorldPos.x + vWorldPos.z) * 0.13 + uTime * 1.9) * 0.04;
          float dWz = -sin(vWorldPos.z * 0.09 - uTime * 1.1) * 0.05
                    + cos((vWorldPos.x - vWorldPos.z) * 0.11 - uTime * 1.6) * 0.04;
          float dist = length(cameraPosition - vWorldPos);
          float waveAtten = 1.0 - smoothstep(220.0, 1100.0, dist);
          vec3 normal = normalize(vec3(-dWx * waveAtten, 1.0, -dWz * waveAtten));

          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.4);
          waterCol = mix(waterCol, uSkyHorizon * 0.85, clamp(fresnel * 0.72, 0.0, 0.85));

          vec3 sunDir = normalize(uSunDir);
          vec3 halfVec = normalize(sunDir + viewDir);
          float spec = pow(max(dot(normal, halfVec), 0.0), 86.0);
          float sunPath = pow(max(dot(normal, halfVec), 0.0), 14.0) * 0.24;
          waterCol += uSunColor * (spec * (0.95 - uNight * 0.65) + sunPath * (1.0 - uNight * 0.7)) * waveAtten;

          float foamBand = 1.0 - smoothstep(0.0, 16.0, cDist);
          float foamPulse = 0.5 + 0.5 * sin(vWorldPos.x * 0.08 + vWorldPos.z * 0.05 + uTime * 2.4);
          waterCol = mix(waterCol, vec3(0.86, 0.94, 0.96) * (1.0 - uNight * 0.65), foamBand * foamPulse * 0.55);

          float fogFactor = 1.0 - exp(-(uFogDensity * dist) * (uFogDensity * dist));
          waterCol = mix(waterCol, uFogColor, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(waterCol, 0.96);
        }
      `,
    }),
    [],
  );

  const segmentLen = BLOCK_STEP - ROAD_WIDTH; // 105 m roadway between intersections
  const halfRoad = ROAD_WIDTH * 0.5; // 7.5 m
  const corridorHalf = STREET_CORRIDOR_WIDTH * 0.5; // 11.0 m
  const walkStripWidth = corridorHalf - halfRoad; // 3.5 m dedicated walking sidewalk flanking every street

  const {
    roadNSMatrices,
    roadEWMatrices,
    roadInterMatrices,
    blockMatrices,
    sidewalkStripMatrices,
    curbMatrices,
    dashMatrices,
    crosswalkMatrices,
  } = useMemo(() => {
    const rNSMats: THREE.Matrix4[] = [];
    const rEWMats: THREE.Matrix4[] = [];
    const rIntMats: THREE.Matrix4[] = [];
    const bMats: THREE.Matrix4[] = [];
    const swMats: THREE.Matrix4[] = [];
    const curbMats: THREE.Matrix4[] = [];
    const dMats: THREE.Matrix4[] = [];
    const cMats: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();

    // 1. Raised city block platforms (clipped cleanly at waterfront boardwalk edge z = 521)
    for (const bx of BLOCK_COORDS) {
      for (const bz of BLOCK_COORDS) {
        if (bz > 420) {
          // Waterfront blocks stop cleanly at z = 521 (just north of boardwalk z = 526)
          dummy.position.set(bx, SIDEWALK_HEIGHT * 0.5, 476);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(SIDEWALK_OUTER * 2, SIDEWALK_HEIGHT, 90);
        } else {
          dummy.position.set(bx, SIDEWALK_HEIGHT * 0.5, bz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(SIDEWALK_OUTER * 2, SIDEWALK_HEIGHT, SIDEWALK_OUTER * 2);
        }
        dummy.updateMatrix();
        bMats.push(dummy.matrix.clone());
      }
    }

    // 2. Discrete asphalt street segments & intersection squares (no giant asphalt apron!)
    const ewRoadCoords = ROAD_COORDS.filter((rz) => rz <= 420);

    for (const rx of ROAD_COORDS) {
      for (let i = 0; i < ewRoadCoords.length - 1; i++) {
        const cz = (ewRoadCoords[i] + ewRoadCoords[i + 1]) * 0.5;
        dummy.position.set(rx, 0.0, cz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rNSMats.push(dummy.matrix.clone());
      }
    }

    for (const rz of ewRoadCoords) {
      for (let i = 0; i < ROAD_COORDS.length - 1; i++) {
        const cx = (ROAD_COORDS[i] + ROAD_COORDS[i + 1]) * 0.5;
        dummy.position.set(cx, 0.0, rz);
        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rEWMats.push(dummy.matrix.clone());
      }
    }

    for (const rx of ROAD_COORDS) {
      for (const rz of ewRoadCoords) {
        dummy.position.set(rx, 0.0, rz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rIntMats.push(dummy.matrix.clone());
      }
    }

    // 3. Dedicated pedestrian sidewalks ("streets for walking") & curbs flanking every roadway
    const curbWidth = 0.3;
    const curbHeight = SIDEWALK_HEIGHT + 0.04;
    const stripCenterOffset = halfRoad + walkStripWidth * 0.5;
    const curbCenterOffset = halfRoad + curbWidth * 0.5;
    const blockSidewalkSpan = SIDEWALK_OUTER * 2; // 98 m along each block between intersection corners

    for (const rx of ROAD_COORDS) {
      for (const bz of BLOCK_COORDS) {
        if (bz > 420) continue;
        for (const side of [-1, 1]) {
          // Skip outer west/east sides? No — keep outer sidewalk along -540/+540 so perimeter roads also have walking paths!
          dummy.position.set(rx + side * stripCenterOffset, SIDEWALK_HEIGHT * 0.5, bz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(walkStripWidth, SIDEWALK_HEIGHT, blockSidewalkSpan);
          dummy.updateMatrix();
          swMats.push(dummy.matrix.clone());

          dummy.position.set(rx + side * curbCenterOffset, curbHeight * 0.5, bz);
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
          dummy.position.set(bx, SIDEWALK_HEIGHT * 0.5, rz + side * stripCenterOffset);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(blockSidewalkSpan, SIDEWALK_HEIGHT, walkStripWidth);
          dummy.updateMatrix();
          swMats.push(dummy.matrix.clone());

          dummy.position.set(bx, curbHeight * 0.5, rz + side * curbCenterOffset);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(blockSidewalkSpan, curbHeight, curbWidth);
          dummy.updateMatrix();
          curbMats.push(dummy.matrix.clone());
        }
      }
    }

    // Intersection sidewalk corner aprons (connect N-S and E-W sidewalks around every corner)
    for (const rx of ROAD_COORDS) {
      for (const rz of ewRoadCoords) {
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            dummy.position.set(
              rx + sx * stripCenterOffset,
              SIDEWALK_HEIGHT * 0.5,
              rz + sz * stripCenterOffset,
            );
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(walkStripWidth, SIDEWALK_HEIGHT, walkStripWidth);
            dummy.updateMatrix();
            swMats.push(dummy.matrix.clone());
          }
        }
      }
    }

    // Waterfront pedestrian promenade walkways connecting Ocean Drive (z = 420) down to the Boardwalk (z = 526)
    for (const rx of ROAD_COORDS) {
      if (rx === -300 || Math.abs(rx) > 420) continue;
      dummy.position.set(rx, SIDEWALK_HEIGHT * 0.5, 474);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(12, SIDEWALK_HEIGHT, 94);
      dummy.updateMatrix();
      swMats.push(dummy.matrix.clone());
    }

    // 4. Center double yellow dashes strictly inside actual road corridors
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

    // 5. Zebra crosswalks + stop bars fitting neatly across the 15 m carriageway at intersections
    for (const rx of ROAD_COORDS) {
      for (const rz of ewRoadCoords) {
        for (let s = -5.4; s <= 5.4; s += 2.7) {
          for (const dir of [-1, 1]) {
            dummy.position.set(rx + s, 0.052, rz + dir * 9.4);
            dummy.rotation.set(-Math.PI / 2, 0, 0);
            dummy.scale.set(1.0, 3.0, 1);
            dummy.updateMatrix();
            cMats.push(dummy.matrix.clone());
          }
          for (const dir of [-1, 1]) {
            dummy.position.set(rx + dir * 9.4, 0.052, rz + s);
            dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
            dummy.scale.set(1.0, 3.0, 1);
            dummy.updateMatrix();
            cMats.push(dummy.matrix.clone());
          }
        }
        // White intersection stop bars ahead of crosswalks on the right-hand approach lane
        for (const dir of [-1, 1]) {
          dummy.position.set(rx - dir * 3.4, 0.052, rz + dir * 12.2);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.scale.set(6.2, 0.45, 1);
          dummy.updateMatrix();
          cMats.push(dummy.matrix.clone());

          dummy.position.set(rx + dir * 12.2, 0.052, rz + dir * 3.4);
          dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
          dummy.scale.set(6.2, 0.45, 1);
          dummy.updateMatrix();
          cMats.push(dummy.matrix.clone());
        }
      }
    }

    // Highway 1 dashed centerline & edge markings along elevated deck + East Bay bridge
    for (let hx = -300; hx <= 900; hx += 16) {
      const hy = Math.abs(hx) <= 308 ? HIGHWAY_HEIGHT + 0.03 : hx > 540 ? 2.68 : -1;
      if (hy < 0) continue;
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
      if (!mesh) return;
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
    const startZ = 430;
    const endZ = 756;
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

  // Taper beach ends cleanly inward inside the sculpted island shoreline so no sharp corners poke into the sea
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
    const geo = new THREE.CylinderGeometry(
      BAYVIEW_ISLAND_RADIUS - 8,
      BAYVIEW_ISLAND_RADIUS + 16,
      1.6,
      56,
      2,
    );
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 25) continue;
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
      if (Math.abs(wx + 300) < 34 || (wx > 70 && wx < 310)) continue;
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
        const sy = -wz * scaleFactor; // rotateX(-PI/2) maps shape (x, y) -> world (x, 0, -y)
        if (idx === 0) shape.moveTo(sx, sy);
        else shape.lineTo(sx, sy);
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
      const shade = 1 - wetness * 0.32;
      for (const mat of [roadMaterial, interRoadMaterial]) {
        mat.roughness = 0.88 - wetness * 0.62;
        mat.metalness = 0.08 + wetness * 0.34;
        mat.envMapIntensity = 0.8 + wetness * 1.4;
        mat.color.setRGB(shade, shade, shade);
      }
    }

    if (oceanMatRef.current) {
      oceanMatRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      oceanMatRef.current.uniforms.uNight.value = liveAtmosphere.nightFactor;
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

  const marinaSeawallAngles = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const a = 0.14 + (i / 13) * (Math.PI - 0.28);
        if (Math.abs(a - Math.PI * 0.5) < 0.22) return null; // Yacht channel opening
        return a;
      }).filter((v): v is number => v !== null),
    [],
  );

  return (
    <group>
      {/* Sculpted Island Peninsula Upland Grass + Organic Sandy Coastal Shoreline */}
      <mesh position={[0, -0.02, 0]} geometry={sculptedCoastUplandGeo} receiveShadow>
        <meshStandardMaterial map={textures.grassMap} color="#4d6d47" roughness={0.94} />
      </mesh>
      <mesh position={[0, -0.1, 0]} geometry={sculptedCoastSandGeo} receiveShadow>
        <meshStandardMaterial map={textures.sandMap} roughness={0.92} />
      </mesh>

      {/* Southeast Tropical Islets offshore in Pacific Bay */}
      {OFFSHORE_ISLETS.map((isl, idx) => (
        <group key={`islet-${idx}`} position={[isl.x, 0, isl.z]}>
          <mesh position={[0, -0.08, 0]} receiveShadow>
            <cylinderGeometry args={[isl.r * 0.92, isl.r * 1.12, 0.9, 28]} />
            <meshStandardMaterial map={textures.sandMap} roughness={0.92} />
          </mesh>
          <mesh position={[0, 0.46, 0]} receiveShadow>
            <cylinderGeometry args={[isl.r * 0.64, isl.r * 0.74, 0.55, 24]} />
            <meshStandardMaterial map={textures.grassMap} color="#3b6e3f" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Harbor Industrial NE concrete port quay & berths */}
      <mesh position={[585, 0.08, -420]} receiveShadow castShadow>
        <boxGeometry args={[95, 0.9, 280]} />
        <meshStandardMaterial color="#4a5360" roughness={0.86} />
      </mesh>
      {[-510, -420, -330].map((pz) => (
        <mesh key={`ind-quay-${pz}`} position={[652, 0.18, pz]} castShadow receiveShadow>
          <boxGeometry args={[62, 0.7, 14]} />
          <meshStandardMaterial color="#596270" roughness={0.84} />
        </mesh>
      ))}

      <mesh position={[0, 0.0, BEACH_START_Z + 19]} geometry={sculptedBeachGeo} receiveShadow>
        <meshStandardMaterial
          map={textures.sandMap}
          roughness={0.92}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      <instancedMesh ref={boulderRef} args={[undefined, undefined, boulderMatrices.length]} receiveShadow frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#676e77" roughness={0.92} metalness={0.05} />
      </instancedMesh>

      {/* Full-surround Pacific Ocean around Open City Island & Bayview Key */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.42, 180]}>
        <planeGeometry args={[4800, 4800, 72, 72]} />
        <shaderMaterial ref={oceanMatRef} args={[oceanShader]} transparent />
      </mesh>

      <group position={[BAYVIEW_ISLAND_CENTER[0], 0, BAYVIEW_ISLAND_CENTER[1]]}>
        <mesh position={[0, 0.35, 0]} geometry={sculptedIslandGeo} receiveShadow>
          <meshStandardMaterial map={textures.sandMap} roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.18, 0]} receiveShadow>
          <cylinderGeometry args={[BAYVIEW_ISLAND_RADIUS - 20, BAYVIEW_ISLAND_RADIUS - 14, 0.3, 48]} />
          <meshStandardMaterial map={textures.grassMap} roughness={0.88} />
        </mesh>
        <mesh position={[0, 1.35, -38]} receiveShadow>
          <boxGeometry args={[14, 0.14, 62]} />
          <meshStandardMaterial map={textures.sidewalkMap} roughness={0.86} />
        </mesh>
        <mesh position={[0, 1.36, -6]} receiveShadow>
          <cylinderGeometry args={[30, 32, 0.16, 36]} />
          <meshStandardMaterial color="#b8afa0" roughness={0.82} />
        </mesh>
      </group>

      {/* Discrete Street Carriageways (15 m wide — no giant black asphalt apron) */}
      <instancedMesh
        ref={roadNSRef}
        args={[undefined, roadMaterial, roadNSMatrices.length]}
        receiveShadow
        frustumCulled={false}
      >
        <boxGeometry args={[ROAD_WIDTH, 0.08, segmentLen]} />
      </instancedMesh>
      <instancedMesh
        ref={roadEWRef}
        args={[undefined, roadMaterial, roadEWMatrices.length]}
        receiveShadow
        frustumCulled={false}
      >
        <boxGeometry args={[ROAD_WIDTH, 0.08, segmentLen]} />
      </instancedMesh>
      <instancedMesh
        ref={roadInterRef}
        args={[undefined, interRoadMaterial, roadInterMatrices.length]}
        receiveShadow
        frustumCulled={false}
      >
        <boxGeometry args={[ROAD_WIDTH, 0.08, ROAD_WIDTH]} />
      </instancedMesh>

      {/* Raised City Block Slabs */}
      <instancedMesh
        ref={blockSlabRef}
        args={[undefined, undefined, blockMatrices.length]}
        receiveShadow
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={textures.sidewalkMap}
          bumpMap={textures.sidewalkBump}
          bumpScale={0.03}
          roughness={0.88}
        />
      </instancedMesh>

      {/* Dedicated Pedestrian Sidewalk Streets & Corner Aprons */}
      <instancedMesh
        ref={sidewalkStripRef}
        args={[undefined, undefined, sidewalkStripMatrices.length]}
        receiveShadow
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={textures.sidewalkMap}
          bumpMap={textures.sidewalkBump}
          bumpScale={0.025}
          color="#b2b8be"
          roughness={0.86}
        />
      </instancedMesh>

      {/* Raised Stone Curbs separating vehicles from walking streets */}
      <instancedMesh
        ref={curbRef}
        args={[undefined, undefined, curbMatrices.length]}
        receiveShadow
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#7d858f" roughness={0.85} />
      </instancedMesh>

      {/* Road Centerlines */}
      <instancedMesh ref={dashRef} args={[undefined, undefined, dashMatrices.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#e5b842"
          roughness={0.65}
          polygonOffset
          polygonOffsetFactor={-4}
          polygonOffsetUnits={-4}
        />
      </instancedMesh>

      {/* Zebra Crosswalks */}
      <instancedMesh ref={crosswalkRef} args={[undefined, undefined, crosswalkMatrices.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#e2e8f0"
          roughness={0.7}
          polygonOffset
          polygonOffsetFactor={-5}
          polygonOffsetUnits={-5}
        />
      </instancedMesh>

      {/* Oceanfront Timber Boardwalk (clipped inside curved coast) */}
      <mesh position={[0, 0.28, 526]} receiveShadow>
        <boxGeometry args={[920, 0.25, 10]} />
        <meshStandardMaterial color="#6e543d" roughness={0.86} />
      </mesh>

      {/* Curved Oceanfront Marina Basin Breakwater Seawall (x = 55..305, z = 552..715) */}
      <group position={[180, 0.35, 556]}>
        {marinaSeawallAngles.map((a, idx) => {
          const rx = Math.cos(a) * 144;
          const rz = Math.sin(a) * 144;
          return (
            <mesh key={`seawall-${idx}`} position={[rx, 0, rz]} rotation={[0, -a, 0]} castShadow receiveShadow>
              <boxGeometry args={[11, 2.2, 34]} />
              <meshStandardMaterial color="#5b6472" roughness={0.86} />
            </mesh>
          );
        })}
        <mesh position={[-132, 2.1, 14]} castShadow>
          <cylinderGeometry args={[1.1, 1.4, 3.2, 12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
        <mesh position={[132, 2.1, 14]} castShadow>
          <cylinderGeometry args={[1.1, 1.4, 3.2, 12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
      </group>

      {/* Animated Oceanfront Ferris Wheel at Boardwalk Plaza (x = 14, z = 552) */}
      <group position={[14, 0.35, 552]}>
        {/* Boardwalk ticket booth & boarding ring */}
        <group position={[0, 0.08, -16]}>
          <mesh position={[0, 1.35, 0]} castShadow>
            <boxGeometry args={[2.6, 2.7, 2.2]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.3} />
          </mesh>
          <mesh position={[0, 2.85, 0]}>
            <boxGeometry args={[3.1, 0.26, 2.6]} />
            <meshStandardMaterial color="#ffc23a" emissive="#ffc23a" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.0, 2.4, 28]} />
            <meshBasicMaterial color="#ffc23a" transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
        </group>
        <mesh position={[0, 0.3, 0]} receiveShadow>
          <boxGeometry args={[24, 0.6, 16]} />
          <meshStandardMaterial color="#645446" roughness={0.85} />
        </mesh>
        {[-1, 1].map((side) =>
          [-1, 1].map((zSide) => (
            <mesh
              key={`leg-${side}-${zSide}`}
              position={[side * 5.2, 10.5, zSide * 3.1]}
              rotation={[zSide * 0.14, 0, side * 0.23]}
              castShadow
            >
              <cylinderGeometry args={[0.38, 0.55, 22, 10]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.55} roughness={0.35} />
            </mesh>
          )),
        )}
        <group ref={ferrisWheelRef} position={[0, 20.5, 0]}>
          {[-2.2, 2.2].map((rz) => (
            <mesh key={`rim-${rz}`} position={[0, 0, rz]}>
              <torusGeometry args={[16.5, 0.32, 10, 48]} />
              <meshStandardMaterial color="#f8fafc" emissive="#ffc23a" emissiveIntensity={0.45} metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
          {Array.from({ length: 12 }, (_, idx) => {
            const ang = (idx / 12) * Math.PI * 2;
            const gx = Math.cos(ang) * 16.5;
            const gy = Math.sin(ang) * 16.5;
            return (
              <group key={`spoke-${idx}`}>
                <mesh rotation={[0, 0, ang]}>
                  <boxGeometry args={[33, 0.18, 0.22]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.35} />
                </mesh>
                <mesh position={[gx, gy, 0]} castShadow>
                  <boxGeometry args={[2.1, 2.3, 3.6]} />
                  <meshStandardMaterial
                    color={idx % 2 === 0 ? '#ffc23a' : '#ff7b54'}
                    emissive={idx % 2 === 0 ? '#ffc23a' : '#22d3ee'}
                    emissiveIntensity={0.55}
                    roughness={0.3}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      </group>

      {/* Three Marina Timber Piers extending cleanly from boardwalk (z = 526..656) */}
      {[100, 180, 260].map((px) => (
        <group key={`pier-${px}`} position={[px, 0.52, 591]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[4.8, 0.35, 130]} />
            <meshStandardMaterial color="#7c5d41" roughness={0.85} />
          </mesh>
          {[-45, -15, 15, 45].map((pz) => (
            <mesh key={pz} position={[0, -1.6, pz]}>
              <cylinderGeometry args={[0.35, 0.35, 3.6, 8]} />
              <meshStandardMaterial color="#423123" roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}

      {mergedBridgeGeo && (
        <mesh geometry={mergedBridgeGeo} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.8} metalness={0.08} />
        </mesh>
      )}

      {/* South Bayview Twin Causeway Span bridging Bayview Key (-300, 900) to South Peninsula Horizon */}
      <group position={[-300, 1.45, 1180]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[16, 0.9, 560]} />
          <meshStandardMaterial color="#4b5360" roughness={0.82} />
        </mesh>
        {[-7.6, 7.6].map((rx) => (
          <mesh key={`tc-rail-${rx}`} position={[rx, 0.9, 0]}>
            <boxGeometry args={[0.6, 1.0, 560]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
          </mesh>
        ))}
        {[-220, -130, -40, 50, 140, 230].map((pz) => (
          <mesh key={`tc-pier-${pz}`} position={[0, -2.1, pz]} castShadow>
            <boxGeometry args={[12, 3.6, 2.4]} />
            <meshStandardMaterial color="#7b8492" roughness={0.88} />
          </mesh>
        ))}
      </group>

      <group>
        {/* Central HWY 1 Rotary / Interchange Ring under Skyline Overpass (0, -180) */}
        <group position={[0, 0.1, HIGHWAY_Z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <ringGeometry args={[28, 44, 48]} />
            <meshStandardMaterial color="#3c434f" roughness={0.82} polygonOffset polygonOffsetFactor={-3} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
            <ringGeometry args={[17, 27, 36]} />
            <meshStandardMaterial color="#2f593b" roughness={0.92} polygonOffset polygonOffsetFactor={-4} />
          </mesh>
        </group>

        <mesh position={[0, HIGHWAY_HEIGHT - 0.55, HIGHWAY_Z]} castShadow receiveShadow>
          <boxGeometry args={[620, 1.1, 16.4]} />
          <meshStandardMaterial color="#3c424d" roughness={0.8} />
        </mesh>

        {/* Eastern HWY 1 coastal bridge extension across East Pacific bay */}
        <mesh position={[725, 2.2, HIGHWAY_Z]} castShadow receiveShadow>
          <boxGeometry args={[370, 0.9, 16.4]} />
          <meshStandardMaterial color="#464f5c" roughness={0.82} />
        </mesh>
        {[610, 710, 810].map((epx) => (
          <mesh key={`ebridge-pier-${epx}`} position={[epx, 0.2, HIGHWAY_Z]} castShadow>
            <boxGeometry args={[3.2, 4.4, 14.5]} />
            <meshStandardMaterial color="#7b8492" roughness={0.88} />
          </mesh>
        ))}

        <mesh position={[0, HIGHWAY_HEIGHT + 0.55, HIGHWAY_Z - 7.85]}>
          <boxGeometry args={[620, 1.0, 0.65]} />
          <meshStandardMaterial color="#b0b8c4" roughness={0.65} />
        </mesh>
        <mesh position={[0, HIGHWAY_HEIGHT + 0.55, HIGHWAY_Z + 7.85]}>
          <boxGeometry args={[620, 1.0, 0.65]} />
          <meshStandardMaterial color="#b0b8c4" roughness={0.65} />
        </mesh>

        {[-1, 1].map((side) => {
          const rampSlope = Math.atan2(HIGHWAY_HEIGHT - 0.04, 100);
          const rampLen = Math.hypot(100, HIGHWAY_HEIGHT - 0.04) + 0.6;
          return (
            <group
              key={`ramp-${side}`}
              position={[side * 360, (HIGHWAY_HEIGHT + 0.04) * 0.5 - 0.45, HIGHWAY_Z]}
              rotation={[0, 0, -side * rampSlope]}
            >
              <mesh receiveShadow castShadow>
                <boxGeometry args={[rampLen, 0.9, 16.4]} />
                <meshStandardMaterial color="#424954" roughness={0.82} />
              </mesh>
              <mesh position={[0, 0.88, -7.85]}>
                <boxGeometry args={[rampLen, 0.85, 0.6]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.88, 7.85]}>
                <boxGeometry args={[rampLen, 0.85, 0.6]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
              </mesh>
            </group>
          );
        })}

        {[-240, -120, 0, 120, 240].map((px) => (
          <group key={`viaduct-pier-${px}`} position={[px, 0, HIGHWAY_Z]}>
            <mesh position={[0, HIGHWAY_HEIGHT * 0.5, -13]} castShadow>
              <boxGeometry args={[2.2, HIGHWAY_HEIGHT, 2.2]} />
              <meshStandardMaterial color="#7c8490" roughness={0.88} />
            </mesh>
            <mesh position={[0, HIGHWAY_HEIGHT * 0.5, 13]} castShadow>
              <boxGeometry args={[2.2, HIGHWAY_HEIGHT, 2.2]} />
              <meshStandardMaterial color="#7c8490" roughness={0.88} />
            </mesh>
            <mesh position={[0, HIGHWAY_HEIGHT - 1.1, 0]} castShadow>
              <boxGeometry args={[2.2, 1.2, 28]} />
              <meshStandardMaterial color="#7c8490" roughness={0.88} />
            </mesh>
          </group>
        ))}

        {[-240, 0, 240].map((gx) => (
          <group key={`gantry-${gx}`} position={[gx, HIGHWAY_HEIGHT + 4.8, HIGHWAY_Z]}>
            <mesh position={[0, 1.5, 0]}>
              <boxGeometry args={[0.5, 0.5, 17]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh position={[0, -1.6, -8.3]}>
              <cylinderGeometry args={[0.25, 0.25, 6.6, 8]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh position={[0, -1.6, 8.3]}>
              <cylinderGeometry args={[0.25, 0.25, 6.6, 8]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.4} />
            </mesh>
            <SignBoard
              text="HWY 1 · COAST LINE"
              subtext="WEST PALMWOOD · DOWNTOWN ↔ TECH CORRIDOR EAST"
              position={[0.28, 1.45, 0]}
              rotation={[0, Math.PI / 2, 0]}
              width={13.6}
              height={2.6}
              color="#ffffff"
              bgColor="#0f5132"
              emissiveIntensity={0.45}
            />
            <SignBoard
              text="HWY 1 · COAST LINE"
              subtext="EAST TECH CORRIDOR ↔ MIDTOWN · PALMWOOD WEST"
              position={[-0.28, 1.45, 0]}
              rotation={[0, -Math.PI / 2, 0]}
              width={13.6}
              height={2.6}
              color="#ffffff"
              bgColor="#0f5132"
              emissiveIntensity={0.45}
            />
          </group>
        ))}
      </group>
    </group>
  );
}
