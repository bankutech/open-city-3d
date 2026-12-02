import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { buildRoadMarkingLayout, paintMatrix, studMatrix } from './roadMarkingLayout';

export function RoadMarkings() {
    const layout = useMemo(() => buildRoadMarkingLayout(), []);
    const paintRef = useRef<THREE.InstancedMesh>(null);
    const studRef = useRef<THREE.InstancedMesh>(null);
    const paintMatrices = useMemo(() => layout.paint.map((p) => paintMatrix(p)), [layout]);
    const studMatrices = useMemo(() => layout.studs.map((s) => studMatrix(s)), [layout]);

    useLayoutEffect(() => {
        paintMatrices.forEach((m, i) => paintRef.current?.setMatrixAt(i, m));
        if (paintRef.current)
            paintRef.current.instanceMatrix.needsUpdate = true;
        studMatrices.forEach((m, i) => studRef.current?.setMatrixAt(i, m));
        if (studRef.current)
            studRef.current.instanceMatrix.needsUpdate = true;
    }, [paintMatrices, studMatrices]);

    return (<group>
      <instancedMesh ref={paintRef} args={[undefined, undefined, paintMatrices.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]}/>
        <meshStandardMaterial color="#f4f4ef" roughness={0.55} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-6}/>
      </instancedMesh>
      <instancedMesh ref={studRef} args={[undefined, undefined, studMatrices.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.1, 0.12, 0.05, 10]}/>
        <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.2} emissive="#fef9c3" emissiveIntensity={0.15}/>
      </instancedMesh>
    </group>);
}
