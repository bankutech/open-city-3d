import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createConfiguredGltfLoader } from '../assets/configuredGltfLoader';
import { regionHeight, type RegionService } from './compactRegion';
import { getPlatformTransform, getStationRamp } from './regionRuntime';
import { LIFT_BUILDINGS, LIFT_BUILDING_IDS } from './elevatorBank';
import { toWorldXYZ } from './siteMetadata';
import { useCompactRegionStore } from './useCompactRegionStore';

type PropId = 'lamp' | 'bench' | 'bin' | 'bollard';

const PROP_URLS: Record<PropId, string> = {
  lamp: '/models/props/street_lamp_cc0.glb',
  bench: '/models/props/street_bench.glb',
  bin: '/models/props/street_bin.glb',
  bollard: '/models/props/street_bollard.glb',
};

const TARGET_HEIGHT: Record<PropId, number> = {
  lamp: 4.8,
  bench: 0.9,
  bin: 0.95,
  bollard: 0.9,
};

interface MeshPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  localMatrix: THREE.Matrix4;
}

interface PropTemplate {
  parts: MeshPart[];
  baseMinY: number;
  baseHeight: number;
}

interface PropPlacement {
  x: number;
  y: number;
  z: number;
  rotY: number;
}

function buildPropPlacements(
  services: readonly [RegionService, RegionService],
): Record<PropId, PropPlacement[]> {
  const out: Record<PropId, PropPlacement[]> = {
    lamp: [],
    bench: [],
    bin: [],
    bollard: [],
  };

  for (const svc of services) {
    for (let i = 0; i < svc.stops.length; i++) {
      const plat = getPlatformTransform(svc, i, 'right');
      const rx = -plat.headingZ;
      const rz = plat.headingX;

      // Safe back-edge benches and bins on every platform
      for (const along of [-18, 18]) {
        const bx = plat.cx + plat.headingX * along + rx * 2.05;
        const bz = plat.cz + plat.headingZ * along + rz * 2.05;
        out.bench.push({ x: bx, y: plat.cy, z: bz, rotY: plat.yaw });
        out.bin.push({
          x: bx + plat.headingX * 2.4,
          y: plat.cy,
          z: bz + plat.headingZ * 2.4,
          rotY: plat.yaw,
        });
      }

      // Surface plaza lamp + bollards framing the station ramp entrance
      const ramp = getStationRamp(svc, i);
      const ex = ramp.endX;
      const ez = ramp.endZ;
      const ey = regionHeight(ex, ez);
      const sideX = -ramp.headingZ;
      const sideZ = ramp.headingX;
      out.lamp.push({ x: ex + sideX * 3.1, y: ey, z: ez + sideZ * 3.1, rotY: ramp.yaw });
      out.bollard.push({ x: ex + sideX * 2.1, y: ey, z: ez + sideZ * 2.1, rotY: 0 });
      out.bollard.push({ x: ex - sideX * 2.1, y: ey, z: ez - sideZ * 2.1, rotY: 0 });
    }
  }

  // Forecourt lamps, benches, and bollards at all 4 dual-lift landmarks
  for (const id of LIFT_BUILDING_IDS) {
    const spec = LIFT_BUILDINGS[id];
    const gy = regionHeight(spec.position[0], spec.position[1]);
    const siteRef = { worldX: spec.position[0], worldY: gy, worldZ: spec.position[1], yaw: spec.yaw };
    for (const lx of [-6.5, 6.5]) {
      const [wx, , wz] = toWorldXYZ(siteRef, [lx, 0, spec.shaftLocalZ + 4.8]);
      out.lamp.push({ x: wx, y: regionHeight(wx, wz), z: wz, rotY: spec.yaw });
      const [bx, , bz] = toWorldXYZ(siteRef, [lx * 0.72, 0, spec.shaftLocalZ + 4.8]);
      out.bollard.push({ x: bx, y: regionHeight(bx, bz), z: bz, rotY: 0 });
    }
    const [sx, , sz] = toWorldXYZ(siteRef, [0, 0, spec.shaftLocalZ + 6.5]);
    out.bench.push({ x: sx, y: regionHeight(sx, sz), z: sz, rotY: spec.yaw });
    const [tx, , tz] = toWorldXYZ(siteRef, [2.2, 0, spec.shaftLocalZ + 6.5]);
    out.bin.push({ x: tx, y: regionHeight(tx, tz), z: tz, rotY: spec.yaw });
  }

  return out;
}

function PropInstancer({
  propId,
  template,
  placements,
}: {
  propId: PropId;
  template: PropTemplate;
  placements: PropPlacement[];
}) {
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const scale = TARGET_HEIGHT[propId] / Math.max(0.15, template.baseHeight);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const partObj = new THREE.Object3D();
    const finalMat = new THREE.Matrix4();

    template.parts.forEach((part, pIdx) => {
      const mesh = refs.current[pIdx];
      if (!mesh) return;
      placements.forEach((pl, i) => {
        dummy.position.set(pl.x, pl.y - template.baseMinY * scale, pl.z);
        dummy.rotation.set(0, pl.rotY, 0);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        partObj.matrix.copy(part.localMatrix);
        finalMat.multiplyMatrices(dummy.matrix, partObj.matrix);
        mesh.setMatrixAt(i, finalMat);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  }, [template, placements, scale]);

  if (placements.length === 0) return null;

  return (
    <group name={`compact-props-${propId}`}>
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

export function CompactStreetProps({
  services,
}: {
  services: readonly [RegionService, RegionService];
}) {
  const { gl } = useThree();
  const lowGraphics = useCompactRegionStore((s) => s.lowGraphics);
  const [templates, setTemplates] = useState<Partial<Record<PropId, PropTemplate>>>({});
  const placements = useMemo(() => buildPropPlacements(services), [services]);

  useEffect(() => {
    if (lowGraphics) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      const loader = createConfiguredGltfLoader(gl);

      (Object.keys(PROP_URLS) as PropId[]).forEach((id) => {
        loader.load(
          PROP_URLS[id],
          (gltf) => {
            if (!active) return;
            gltf.scene.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(gltf.scene);
            const size = new THREE.Vector3();
            box.getSize(size);
            const parts: MeshPart[] = [];
            gltf.scene.traverse((node) => {
              if (node instanceof THREE.Mesh && node.geometry && !Array.isArray(node.material)) {
                parts.push({
                  geometry: node.geometry,
                  material: node.material,
                  localMatrix: node.matrixWorld.clone(),
                });
              }
            });
            setTemplates((prev) => ({
              ...prev,
              [id]: {
                parts,
                baseMinY: Number.isFinite(box.min.y) ? box.min.y : 0,
                baseHeight: size.y > 0.1 ? size.y : 1,
              },
            }));
          },
          undefined,
          () => {},
        );
      });
    }, 1400);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [gl, lowGraphics]);

  if (lowGraphics) return null;

  return (
    <group name="compact-street-props">
      {(Object.keys(PROP_URLS) as PropId[]).map((id) => {
        const tpl = templates[id];
        if (!tpl) return null;
        return <PropInstancer key={id} propId={id} template={tpl} placements={placements[id]} />;
      })}
    </group>
  );
}
