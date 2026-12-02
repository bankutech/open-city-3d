import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { drainageGrates, GRATE_LENGTH, GRATE_WIDTH } from './drainage';

const GRATE_Y = 0.035;

export function DrainageGrates() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const grates = useMemo(() => drainageGrates(), []);
  const geometry = useMemo(() => new THREE.BoxGeometry(GRATE_LENGTH, 0.02, GRATE_WIDTH), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a2e33', roughness: 0.7, metalness: 0.6 }), []);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    grates.forEach((g, i) => {
      dummy.position.set(g.x, GRATE_Y, g.z);
      dummy.rotation.set(0, g.alongX ? 0 : Math.PI / 2, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [grates]);

  useLayoutEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  return <instancedMesh ref={ref} args={[geometry, material, grates.length]} frustumCulled={false} />;
}
