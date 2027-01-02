import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { inPolygon, insideSite, regionHeight, type RegionPlan, type RegionSite } from './compactRegion';
import { AIRPORT_CONNECTORS } from './regionRuntime';
import {
  APPEARANCE_LOAD_RADIUS,
  MAX_ACTIVE_INTERIOR_LIGHTS,
  MAX_LOADED_APPEARANCE_BYTES,
  MAX_LOADED_APPEARANCE_GLBS,
  compileSiteMetadata,
  distanceToSiteLot,
  evictAppearanceCacheIds,
  pickNearestInteriorLights,
  type AppearanceRegistry,
  type AppearanceSiteEntry,
  type CompiledSiteCollision,
  type SiteMetadata,
} from './siteMetadata';
import { CompactTrees } from './CompactTrees';
import { CompactOcean, CompactRiver } from './CompactWater';
import { useCompactPbrMaps } from './compactPbr';
import { useCompactRegionStore } from './useCompactRegionStore';
import type { Pt } from '../freecity/geom';

function buildRibbonGeometry(pts: readonly Pt[], width: number, yOffset: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const half = width / 2;
  let dist = 0;

  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    if (i > 0) dist += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const [x, z] = pts[i];
    const y = regionHeight(x, z) + yOffset;
    positions.push(x + nx * half, y, z + nz * half);
    positions.push(x - nx * half, y, z - nz * half);
    uvs.push(0, dist * 0.05);
    uvs.push(1, dist * 0.05);
    if (i < pts.length - 1) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function siteColor(s: RegionSite): THREE.Color {
  const k = s.kind.toLowerCase();
  if (k.includes('park') || k.includes('garden') || k.includes('playground') || k.includes('trail')) {
    return new THREE.Color('#3b7a57');
  }
  if (k.includes('airport')) return new THREE.Color('#64748b');
  if (k.includes('race')) return new THREE.Color('#475569');
  if (k.includes('rail') || k.includes('station')) return new THREE.Color('#0ea5e9');
  if (s.city === 'harbor') return new THREE.Color('#4e6e88');
  if (s.city === 'hillcrest') return new THREE.Color('#8a7b6c');
  return new THREE.Color('#5a6778');
}

function isFlatSite(s: RegionSite): boolean {
  return /park|garden|playground|beach|viewpoint|camping|cemetery|trailhead|quad|race-track|airport/.test(
    s.kind.toLowerCase(),
  );
}

function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (!m) return;
        for (const v of Object.values(m)) {
          if (v && typeof v === 'object' && 'isTexture' in v && typeof (v as THREE.Texture).dispose === 'function') {
            (v as THREE.Texture).dispose();
          }
        }
        m.dispose();
      });
    }
  });
}

interface CacheEntry {
  id: string;
  obj: THREE.Object3D;
  bytes: number;
  site: AppearanceSiteEntry;
}

function AppearanceSiteStreamer({
  registry,
  loadedIdsRef,
  collidersRef,
  onLoadedChange,
}: {
  registry: AppearanceRegistry | null;
  loadedIdsRef: React.MutableRefObject<Set<string>>;
  collidersRef: React.MutableRefObject<Map<string, CompiledSiteCollision>>;
  onLoadedChange: (version: number) => void;
}) {
  const streamEnabled = useCompactRegionStore((s) => s.streamSiteGlbs);
  const lowGraphics = useCompactRegionStore((s) => s.lowGraphics);
  const setLoadedSiteStats = useCompactRegionStore((s) => s.setLoadedSiteStats);
  const setActiveInteriorLights = useCompactRegionStore((s) => s.setActiveInteriorLights);

  const groupRef = useRef<THREE.Group>(null);
  const cacheRef = useRef<Map<string, CacheEntry>>(new Map());
  const pendingRef = useRef<Set<string>>(new Set());
  const failedRef = useRef<Set<string>>(new Set());
  const lastCheckRef = useRef(-10);
  const lastCamRef = useRef<[number, number]>([0, 0]);
  const versionRef = useRef(0);
  const [interiorLights, setInteriorLights] = useState<[number, number, number][]>([]);

  useEffect(() => {
    const grp = groupRef.current;
    const cache = cacheRef.current;
    const loadedIds = loadedIdsRef.current;
    const colliders = collidersRef.current;
    return () => {
      for (const entry of cache.values()) {
        grp?.remove(entry.obj);
        disposeObject(entry.obj);
      }
      cache.clear();
      loadedIds.clear();
      colliders.clear();
      setLoadedSiteStats(0, 0);
      setActiveInteriorLights(0);
    };
  }, [loadedIdsRef, collidersRef, setLoadedSiteStats, setActiveInteriorLights]);

  const publishStats = () => {
    let bytes = 0;
    for (const e of cacheRef.current.values()) bytes += e.bytes;
    setLoadedSiteStats(cacheRef.current.size, bytes);
  };

  useFrame((state) => {
    const grp = groupRef.current;
    if (!grp || !registry) return;

    const now = state.clock.elapsedTime;
    const camX = state.camera.position.x;
    const camY = state.camera.position.y;
    const camZ = state.camera.position.z;
    const jumped = Math.hypot(camX - lastCamRef.current[0], camZ - lastCamRef.current[1]) > 55;
    if (!jumped && now - lastCheckRef.current < 1.0) return;
    lastCheckRef.current = now;
    lastCamRef.current = [camX, camZ];

    if (!streamEnabled || lowGraphics) {
      if (cacheRef.current.size > 0) {
        for (const entry of cacheRef.current.values()) {
          grp.remove(entry.obj);
          disposeObject(entry.obj);
        }
        cacheRef.current.clear();
        loadedIdsRef.current.clear();
        collidersRef.current.clear();
        versionRef.current += 1;
        onLoadedChange(versionRef.current);
        publishStats();
        setInteriorLights([]);
        setActiveInteriorLights(0);
      }
      return;
    }

    const store = useCompactRegionStore.getState();

    const cacheItems = Array.from(cacheRef.current.values()).map((e) => ({
      id: e.id,
      bytes: e.bytes,
      dist: distanceToSiteLot(e.site, camX, camZ),
    }));

    const victims = evictAppearanceCacheIds(
      cacheItems,
      MAX_LOADED_APPEARANCE_GLBS,
      MAX_LOADED_APPEARANCE_BYTES,
    );

    let changed = false;
    for (const id of victims) {
      const entry = cacheRef.current.get(id);
      if (!entry) continue;
      grp.remove(entry.obj);
      disposeObject(entry.obj);
      cacheRef.current.delete(id);
      loadedIdsRef.current.delete(id);
      collidersRef.current.delete(id);
      changed = true;
    }

    if (store.playerLevel !== 'T1' && cacheRef.current.size + pendingRef.current.size < MAX_LOADED_APPEARANCE_GLBS) {
      let currentBytes = 0;
      for (const e of cacheRef.current.values()) currentBytes += e.bytes;
      for (const s of registry.sites) if(pendingRef.current.has(s.id)) currentBytes += s.bytes;

      const candidates = registry.sites
        .filter(
          (s) =>
            !cacheRef.current.has(s.id) &&
            !pendingRef.current.has(s.id) &&
            !failedRef.current.has(s.id) &&
            currentBytes + s.bytes <= MAX_LOADED_APPEARANCE_BYTES,
        )
        .map((s) => ({ s, d: distanceToSiteLot(s, camX, camZ) }))
        .filter((c) => c.d <= APPEARANCE_LOAD_RADIUS)
        .sort((a, b) => a.d - b.d)
        .slice(0, jumped ? 2 : 1);

      if (candidates.length > 0) {
        const loader = new GLTFLoader();
        for (const { s } of candidates) {
          if (cacheRef.current.size + pendingRef.current.size >= MAX_LOADED_APPEARANCE_GLBS || currentBytes + s.bytes > MAX_LOADED_APPEARANCE_BYTES) continue;
          currentBytes += s.bytes;
          pendingRef.current.add(s.id);
          const metaPromise = fetch(s.geometryMetadata)
            .then((r) => (r.ok ? (r.json() as Promise<SiteMetadata>) : null))
            .catch(() => null);

          loader.load(
            s.asset,
            async (gltf) => {
              const meta = await metaPromise;
              pendingRef.current.delete(s.id);
              if (!groupRef.current) {
                disposeObject(gltf.scene);
                return;
              }
              const obj = gltf.scene;
              const y = regionHeight(s.position[0], s.position[1]);
              obj.position.set(s.position[0], y, s.position[1]);
              obj.rotation.set(0, s.yaw, 0);
              obj.userData.siteId = s.id;
              groupRef.current.add(obj);

              cacheRef.current.set(s.id, {
                id: s.id,
                obj,
                bytes: s.bytes,
                site: s,
              });
              loadedIdsRef.current.add(s.id);

              if (meta) {
                collidersRef.current.set(s.id, compileSiteMetadata(s, y, meta));
              }

              versionRef.current += 1;
              onLoadedChange(versionRef.current);
              publishStats();
            },
            undefined,
            () => {
              pendingRef.current.delete(s.id);
              failedRef.current.add(s.id);
            },
          );
        }
      }
    }

    if (changed) {
      versionRef.current += 1;
      onLoadedChange(versionRef.current);
      publishStats();
    }

    const activeLights = pickNearestInteriorLights(
      collidersRef.current.values(),
      camX,
      camY,
      camZ,
      MAX_ACTIVE_INTERIOR_LIGHTS,
      65,
    );
    setInteriorLights((prev) => {
      if (
        prev.length === activeLights.length &&
        prev.every((p, i) => p[0] === activeLights[i][0] && p[1] === activeLights[i][1] && p[2] === activeLights[i][2])
      ) {
        return prev;
      }
      return activeLights;
    });
    if (store.activeInteriorLights !== activeLights.length) {
      setActiveInteriorLights(activeLights.length);
    }
  });

  return (
    <group ref={groupRef} name="streamed-appearance-sites">
      {interiorLights.map((pos, i) => (
        <pointLight
          key={i}
          position={pos}
          intensity={14}
          distance={26}
          decay={1.6}
          color="#fff1d6"
        />
      ))}
    </group>
  );
}

function NavigationBeacon() {
  const navTarget = useCompactRegionStore((s) => s.navTarget);
  if (!navTarget) return null;
  const y = regionHeight(navTarget.x, navTarget.z);
  return (
    <group position={[navTarget.x, y, navTarget.z]} name="destination-nav-beacon">
      <mesh position={[0, 80, 0]}>
        <cylinderGeometry args={[0.6, 1.4, 160, 10, 1, true]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 1.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.5, 7.2, 24]} />
        <meshBasicMaterial color="#22d3ee" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function CompactTerrainAndCity({
  plan,
  registry,
  collidersRef,
}: {
  plan: RegionPlan;
  registry: AppearanceRegistry | null;
  collidersRef: React.MutableRefObject<Map<string, CompiledSiteCollision>>;
}) {
  const sitesMeshRef = useRef<THREE.InstancedMesh>(null);
  const infillMeshRef = useRef<THREE.InstancedMesh>(null);
  const loadedIdsRef = useRef<Set<string>>(new Set());
  const [loadedVersion, setLoadedVersion] = useState(0);
  const lowGraphics = useCompactRegionStore((s) => s.lowGraphics);
  const grassMaps = useCompactPbrMaps('grass_ground', 48, 36, !lowGraphics);
  const asphaltMaps = useCompactPbrMaps('clean_asphalt', 12, 12, !lowGraphics);
  const facadeTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#c8ced6';
      ctx.fillRect(0, 0, 256, 256);
      const cols = 6;
      const rows = 8;
      const cw = 256 / cols;
      const rh = 256 / rows;
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = '#9aa3af';
        ctx.fillRect(0, r * rh, 256, 3);
        for (let c = 0; c < cols; c++) {
          const lit = ((r * 13 + c * 7) % 11) < 3;
          ctx.fillStyle = lit ? '#fde68a' : '#334155';
          ctx.fillRect(c * cw + 6, r * rh + 6, cw - 12, rh - 10);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(c * cw + 6, r * rh + 6, cw - 12, rh - 10);
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, []);
  useEffect(() => () => facadeTex?.dispose(), [facadeTex]);

  const terrainGeo = useMemo(() => {
    const { minX, maxX, minZ, maxZ } = plan.bounds;
    const width = maxX - minX;
    const depth = maxZ - minZ;
    const segX = 112;
    const segZ = 78;
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    geo.translate((minX + maxX) / 2, 0, (minZ + maxZ) / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const airportSite = plan.sites.find((s) => s.id === 'fac-freecity-intl-airport');
    const raceSite = plan.sites.find((s) => s.id === 'fac-freecity-drift-circuit');
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const onAirport = airportSite ? insideSite(x, z, airportSite, 18) : false;
      const onRace = raceSite ? insideSite(x, z, raceSite, 10) : false;
      const land = onAirport || onRace || inPolygon(x, z, plan.land);
      const h = land ? regionHeight(x, z) : -1.8;
      pos.setY(i, h);

      if (!land) {
        c.set('#284b63');
      } else if (onAirport) {
        c.set('#475569');
      } else if (onRace) {
        c.set('#4c5c49');
      } else if (h > 110) {
        c.set('#8f959a');
      } else if (h > 42) {
        c.set('#556b4d');
      } else if (h > 12) {
        c.set('#647d58');
      } else if (h < 2.2) {
        c.set('#c4b491');
      } else {
        c.set('#7a876c');
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [plan]);

  const riverGeo = useMemo(() => buildRibbonGeometry(plan.river, 44, 0.35), [plan]);

  const roadsGeo = useMemo(() => {
    const positions: number[] = [];
    const indices: number[] = [];
    let vertexOffset = 0;

    const appendRibbon = (pts: readonly Pt[], width: number, yOff: number) => {
      const half = width / 2;
      for (let i = 0; i < pts.length; i++) {
        const prev = pts[Math.max(0, i - 1)];
        const next = pts[Math.min(pts.length - 1, i + 1)];
        const dx = next[0] - prev[0];
        const dz = next[1] - prev[1];
        const len = Math.hypot(dx, dz) || 1;
        const nx = -dz / len;
        const nz = dx / len;
        const [x, z] = pts[i];
        const y = regionHeight(x, z) + yOff;
        positions.push(x + nx * half, y, z + nz * half);
        positions.push(x - nx * half, y, z - nz * half);
        if (i < pts.length - 1) {
          const a = vertexOffset + i * 2;
          indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
      vertexOffset += pts.length * 2;
    };

    for (const r of plan.roads) {
      if (r.pts.length < 2) continue;
      appendRibbon(r.pts, r.width, 0.24);
    }
    for (const conn of AIRPORT_CONNECTORS) {
      appendRibbon([conn.airportAccess, conn.existingRoadPoint], conn.width, 0.32);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, [plan]);

  const airportSite = useMemo(
    () => plan.sites.find((s) => s.id === 'fac-freecity-intl-airport') ?? null,
    [plan],
  );
  const raceSite = useMemo(
    () => plan.sites.find((s) => s.id === 'fac-freecity-drift-circuit') ?? null,
    [plan],
  );

  useLayoutEffect(() => {
    const mesh = sitesMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    plan.sites.forEach((s, i) => {
      if (loadedIdsRef.current.has(s.id)) {
        dummy.position.set(s.cx, -240, s.cz);
        dummy.scale.set(0.001, 0.001, 0.001);
      } else {
        const y = regionHeight(s.cx, s.cz);
        const h = isFlatSite(s) ? 0.55 : Math.max(4, s.h);
        dummy.position.set(s.cx, y + h / 2, s.cz);
        dummy.rotation.set(0, -s.rot, 0);
        dummy.scale.set(Math.max(2, s.w * 0.92), h, Math.max(2, s.d * 0.92));
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, siteColor(s));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [plan, loadedVersion]);

  useLayoutEffect(() => {
    const mesh = infillMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    plan.infill.forEach((s, i) => {
      const y = regionHeight(s.cx, s.cz);
      const h = 6 + ((i * 17) % 18);
      dummy.position.set(s.cx, y + h / 2, s.cz);
      dummy.rotation.set(0, -s.rot, 0);
      dummy.scale.set(Math.max(3, s.w * 0.88), h, Math.max(3, s.d * 0.88));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      const tone = 0.58 + ((i * 31) % 20) * 0.01;
      col.setRGB(tone * 0.92, tone * 0.93, tone);
      mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [plan]);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      riverGeo.dispose();
      roadsGeo.dispose();
    };
  }, [terrainGeo, riverGeo, roadsGeo]);

  return (
    <group name="compact-region-world">
      <mesh geometry={terrainGeo} receiveShadow name="finite-region-terrain">
        <meshStandardMaterial
          vertexColors
          map={grassMaps?.map ?? null}
          normalMap={grassMaps?.normalMap ?? null}
          roughnessMap={grassMaps?.roughnessMap ?? null}
          roughness={0.95}
          metalness={0.02}
        />
      </mesh>

      <CompactOcean />

      <CompactRiver geometry={riverGeo} />

      <mesh geometry={roadsGeo} name="region-roads">
        <meshStandardMaterial
          color={asphaltMaps ? '#ffffff' : '#333b45'}
          map={asphaltMaps?.map ?? null}
          normalMap={asphaltMaps?.normalMap ?? null}
          roughnessMap={asphaltMaps?.roughnessMap ?? null}
          roughness={0.9}
          metalness={0.04}
          side={THREE.DoubleSide}
        />
      </mesh>

      {airportSite && !loadedIdsRef.current.has(airportSite.id) && (
        <group
          position={[airportSite.cx, regionHeight(airportSite.cx, airportSite.cz) + 0.55, airportSite.cz]}
          rotation={[0, -airportSite.rot, 0]}
          name="freecity-airport-pad"
        >
          <mesh>
            <boxGeometry args={[airportSite.w * 0.98, 0.35, airportSite.d * 0.98]} />
            <meshStandardMaterial color="#3b424c" roughness={0.9} />
          </mesh>
          <mesh position={[-85, 0.22, 0]}>
            <boxGeometry args={[48, 0.08, airportSite.d * 0.88]} />
            <meshStandardMaterial color="#1f242b" roughness={0.82} />
          </mesh>
          <mesh position={[-85, 0.28, 0]}>
            <boxGeometry args={[2.2, 0.05, airportSite.d * 0.78]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.7} />
          </mesh>
          <mesh position={[95, 11, -30]}>
            <boxGeometry args={[84, 22, 240]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.45} metalness={0.2} />
          </mesh>
          <mesh position={[120, 26, -15]}>
            <boxGeometry args={[18, 52, 18]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.15} />
          </mesh>
        </group>
      )}

      {raceSite && !loadedIdsRef.current.has(raceSite.id) && (
        <group
          position={[raceSite.cx, regionHeight(raceSite.cx, raceSite.cz) + 0.5, raceSite.cz]}
          rotation={[0, -raceSite.rot, 0]}
          name="freecity-raceway-pad"
        >
          <mesh>
            <boxGeometry args={[raceSite.w * 0.92, 0.3, raceSite.d * 0.92]} />
            <meshStandardMaterial color="#272c33" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <boxGeometry args={[raceSite.w * 0.7, 0.14, raceSite.d * 0.65]} />
            <meshStandardMaterial color="#3c6e47" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.26, raceSite.d * 0.39]}>
            <boxGeometry args={[10, 0.08, 22]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.7} />
          </mesh>
        </group>
      )}

      <instancedMesh
        ref={sitesMeshRef}
        args={[undefined, undefined, plan.sites.length]}
        frustumCulled={false}
        name="named-sites-instanced"
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={facadeTex ?? undefined} roughness={0.74} metalness={0.14} />
      </instancedMesh>

      <instancedMesh
        ref={infillMeshRef}
        args={[undefined, undefined, plan.infill.length]}
        frustumCulled={false}
        name="context-rooftops-instanced"
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={facadeTex ?? undefined} roughness={0.84} metalness={0.08} />
      </instancedMesh>

      <CompactTrees plan={plan} />

      <AppearanceSiteStreamer
        registry={registry}
        loadedIdsRef={loadedIdsRef}
        collidersRef={collidersRef}
        onLoadedChange={setLoadedVersion}
      />

      <NavigationBeacon />
    </group>
  );
}
