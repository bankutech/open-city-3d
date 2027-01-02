import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createConfiguredGltfLoader } from '../assets/configuredGltfLoader';
import { inPolygon, insideSite, regionHeight, type RegionPlan } from './compactRegion';
import { useCompactRegionStore } from './useCompactRegionStore';

type SpeciesId = 'pine' | 'cypress' | 'plane';

const TREE_LOD2_URLS: Record<SpeciesId, string> = {
  pine: '/models/trees/lod2/scots-pine-lod2.glb',
  cypress: '/models/trees/lod2/italian-cypress-mature-lod2.glb',
  plane: '/models/trees/lod2/plane-tree-lod2.glb',
};

interface MeshPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  localMatrix: THREE.Matrix4;
}

interface TreeTemplate {
  parts: MeshPart[];
  baseMinY: number;
  baseHeight: number;
}

interface TreePlacement {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  species: SpeciesId;
}

function buildTreePlacements(plan: RegionPlan): TreePlacement[] {
  const out: TreePlacement[] = [];
  const { minX, maxX, minZ, maxZ } = plan.bounds;
  let seed = 4242;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let tries = 0;

  while (out.length < 150 && tries < 3000) {
    tries += 1;
    const x = minX + 110 + rand() * (maxX - minX - 220);
    const z = minZ + 110 + rand() * (maxZ - minZ - 220);
    if (!inPolygon(x, z, plan.land)) continue;
    const h = regionHeight(x, z);
    if (h < 12 && rand() > 0.28) continue;
    if (h > 140) continue;
    if (plan.sites.some((s) => insideSite(x, z, s, 10))) continue;

    // Avoid roads & river corridor
    let nearRoad = false;
    for (const r of plan.roads) {
      for (let i = 0; i < r.pts.length; i += 2) {
        if (Math.hypot(r.pts[i][0] - x, r.pts[i][1] - z) < r.width + 6) {
          nearRoad = true;
          break;
        }
      }
      if (nearRoad) break;
    }
    if (nearRoad) continue;

    let nearRiver = false;
    for (const [rx, rz] of plan.river) {
      if (Math.hypot(rx - x, rz - z) < 32) {
        nearRiver = true;
        break;
      }
    }
    if (nearRiver) continue;

    const species: SpeciesId = h > 28 ? 'pine' : rand() < 0.55 ? 'plane' : 'cypress';
    const targetH = species === 'pine' ? 11 + rand() * 5 : species === 'cypress' ? 9 + rand() * 4 : 10 + rand() * 4.5;
    out.push({ x, y: h - 0.15, z, rotY: rand() * Math.PI * 2, scale: targetH, species });
  }
  return out;
}

function SpeciesInstancer({
  template,
  placements,
}: {
  template: TreeTemplate;
  placements: TreePlacement[];
}) {
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const partObj = new THREE.Object3D();
    const finalMat = new THREE.Matrix4();

    template.parts.forEach((part, pIdx) => {
      const mesh = refs.current[pIdx];
      if (!mesh) return;
      placements.forEach((pl, i) => {
        const s = pl.scale / Math.max(0.5, template.baseHeight);
        dummy.position.set(pl.x, pl.y - template.baseMinY * s, pl.z);
        dummy.rotation.set(0, pl.rotY, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        partObj.matrix.copy(part.localMatrix);
        finalMat.multiplyMatrices(dummy.matrix, partObj.matrix);
        mesh.setMatrixAt(i, finalMat);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  }, [template, placements]);

  if (placements.length === 0) return null;

  return (
    <group>
      {template.parts.map((part, pIdx) => (
        <instancedMesh
          key={pIdx}
          ref={(el) => {
            refs.current[pIdx] = el;
          }}
          args={[part.geometry, part.material, placements.length]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}

export function CompactTrees({ plan }: { plan: RegionPlan }) {
  const { gl } = useThree();
  const lowGraphics = useCompactRegionStore((s) => s.lowGraphics);
  const [templates, setTemplates] = useState<Partial<Record<SpeciesId, TreeTemplate>>>({});
  const allPlacements = useMemo(() => buildTreePlacements(plan), [plan]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      const loader = createConfiguredGltfLoader(gl);
      (Object.keys(TREE_LOD2_URLS) as SpeciesId[]).forEach((sp) => {
        loader.load(
          TREE_LOD2_URLS[sp],
          (gltf) => {
            if (!active) return;
            gltf.scene.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(gltf.scene);
            const size = new THREE.Vector3();
            box.getSize(size);
            const parts: MeshPart[] = [];
            gltf.scene.traverse((node) => {
              if (node instanceof THREE.Mesh && node.geometry && !Array.isArray(node.material)) {
                const mat = node.material;
                if ('alphaTest' in mat && (mat as THREE.MeshStandardMaterial).map && (mat as THREE.MeshStandardMaterial).transparent) {
                  (mat as THREE.MeshStandardMaterial).alphaTest = 0.42;
                  (mat as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
                }
                parts.push({
                  geometry: node.geometry,
                  material: mat,
                  localMatrix: node.matrixWorld.clone(),
                });
              }
            });
            setTemplates((prev) => ({
              ...prev,
              [sp]: {
                parts,
                baseMinY: Number.isFinite(box.min.y) ? box.min.y : 0,
                baseHeight: size.y > 0.2 ? size.y : 8,
              },
            }));
          },
          undefined,
          () => {},
        );
      });
    }, 900);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [gl]);

  const activePlacements = useMemo(
    () => (lowGraphics ? allPlacements.slice(0, 60) : allPlacements),
    [allPlacements, lowGraphics],
  );

  const bySpecies = useMemo(() => {
    const map: Record<SpeciesId, TreePlacement[]> = { pine: [], cypress: [], plane: [] };
    for (const p of activePlacements) map[p.species].push(p);
    return map;
  }, [activePlacements]);

  return (
    <group name="compact-real-trees">
      {(Object.keys(bySpecies) as SpeciesId[]).map((sp) => {
        const tpl = templates[sp];
        if (!tpl) return null;
        return <SpeciesInstancer key={sp} template={tpl} placements={bySpecies[sp]} />;
      })}
    </group>
  );
}
