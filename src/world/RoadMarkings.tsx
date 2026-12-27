import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useGameStore } from '../store/useGameStore';
import { liveAtmosphere } from './AtmosphereSystem';
import { buildRoadMarkingLayout, paintMatrix, studMatrix, turnArrowMatrix } from './roadMarkingLayout';

function createArrowGeometry(): THREE.BufferGeometry {
    const shaft = new THREE.PlaneGeometry(0.42, 2.2);
    shaft.rotateX(-Math.PI / 2);
    shaft.translate(0, 0, -0.35);

    const shape = new THREE.Shape();
    shape.moveTo(0, 1.45);
    shape.lineTo(0.88, 0.35);
    shape.lineTo(-0.88, 0.35);
    shape.closePath();
    const head = new THREE.ShapeGeometry(shape);
    head.rotateX(-Math.PI / 2);
    head.translate(0, 0, 1.05);

    const merged = mergeGeometries([shaft.toNonIndexed(), head.toNonIndexed()], false);
    shaft.dispose();
    head.dispose();
    return merged ?? new THREE.PlaneGeometry(0.6, 2.4).rotateX(-Math.PI / 2);
}

export function RoadMarkings() {
    const layout = useMemo(() => buildRoadMarkingLayout(), []);
    const paintRef = useRef<THREE.InstancedMesh>(null);
    const centerRef = useRef<THREE.InstancedMesh>(null);
    const arrowRef = useRef<THREE.InstancedMesh>(null);
    const studRef = useRef<THREE.InstancedMesh>(null);
    const studMatRef = useRef<THREE.MeshStandardMaterial>(null);

    const arrowGeo = useMemo(() => createArrowGeometry(), []);
    const paintMatrices = useMemo(() => layout.paint.map((p) => paintMatrix(p)), [layout]);
    const centerMatrices = useMemo(() => layout.centerLines.map((p) => paintMatrix(p)), [layout]);
    const arrowMatrices = useMemo(() => layout.turnArrows.map((a) => turnArrowMatrix(a)), [layout]);
    const studMatrices = useMemo(() => layout.studs.map((s) => studMatrix(s)), [layout]);

    useEffect(() => () => arrowGeo.dispose(), [arrowGeo]);

    useLayoutEffect(() => {
        paintMatrices.forEach((m, i) => paintRef.current?.setMatrixAt(i, m));
        if (paintRef.current)
            paintRef.current.instanceMatrix.needsUpdate = true;

        centerMatrices.forEach((m, i) => centerRef.current?.setMatrixAt(i, m));
        if (centerRef.current)
            centerRef.current.instanceMatrix.needsUpdate = true;

        arrowMatrices.forEach((m, i) => arrowRef.current?.setMatrixAt(i, m));
        if (arrowRef.current)
            arrowRef.current.instanceMatrix.needsUpdate = true;

        studMatrices.forEach((m, i) => studRef.current?.setMatrixAt(i, m));
        if (studRef.current)
            studRef.current.instanceMatrix.needsUpdate = true;
    }, [paintMatrices, centerMatrices, arrowMatrices, studMatrices]);

    useFrame(() => {
        if (!studMatRef.current)
            return;
        const night = liveAtmosphere.nightFactor;
        const wetness = useGameStore.getState().wetness;
        studMatRef.current.emissiveIntensity = 0.08 + night * (0.72 + wetness * 0.45);
    });

    return (
        <group>
            <instancedMesh ref={paintRef} args={[undefined, undefined, paintMatrices.length]} frustumCulled={false}>
                <planeGeometry args={[1, 1]} />
                <meshStandardMaterial color="#f2f2ec" roughness={0.58} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-6} />
            </instancedMesh>
            <instancedMesh ref={centerRef} args={[undefined, undefined, centerMatrices.length]} frustumCulled={false}>
                <planeGeometry args={[1, 1]} />
                <meshStandardMaterial color="#e5a93c" roughness={0.62} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-6} />
            </instancedMesh>
            <instancedMesh ref={arrowRef} args={[arrowGeo, undefined, arrowMatrices.length]} frustumCulled={false}>
                <meshStandardMaterial color="#eeeee8" roughness={0.6} polygonOffset polygonOffsetFactor={-7} polygonOffsetUnits={-7} />
            </instancedMesh>
            <instancedMesh ref={studRef} args={[undefined, undefined, studMatrices.length]} frustumCulled={false}>
                <cylinderGeometry args={[0.1, 0.12, 0.05, 8]} />
                <meshStandardMaterial
                    ref={studMatRef}
                    color="#f8fafc"
                    roughness={0.28}
                    metalness={0.25}
                    emissive="#ffe29a"
                    emissiveIntensity={0.18}
                />
            </instancedMesh>
        </group>
    );
}
