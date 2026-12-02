import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getCityPlaceById } from '../config/cityPlaces';
import { getSurfaceHeight } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
export function NavigationRibbon() {
    const gpsRoutePoints = useGameStore((s) => s.gpsRoutePoints);
    const gpsDestinationId = useGameStore((s) => s.gpsDestinationId);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const markerRef = useRef<THREE.InstancedMesh>(null);
    const matRef = useRef<THREE.MeshBasicMaterial>(null);
    const targetPlace = useMemo(() => getCityPlaceById(gpsDestinationId) ?? null, [gpsDestinationId]);
    const markerMatrices = useMemo(() => {
        if (gpsRoutePoints.length < 2)
            return [];
        const mats: THREE.Matrix4[] = [];
        const dummy = new THREE.Object3D();
        let walkedFromPlayer = 0;
        for (let i = 1; i < gpsRoutePoints.length; i++) {
            const [x0, z0] = gpsRoutePoints[i - 1];
            const [x1, z1] = gpsRoutePoints[i];
            const segLen = Math.hypot(x1 - x0, z1 - z0);
            if (segLen < 0.5)
                continue;
            const yaw = Math.atan2(x1 - x0, z1 - z0);
            const step = 6.5;
            for (let d = 0; d < segLen; d += step) {
                const distTotal = walkedFromPlayer + d;
                if (distTotal < 5.5)
                    continue;
                const t = d / segLen;
                const wx = x0 + (x1 - x0) * t;
                const wz = z0 + (z1 - z0) * t;
                const wy = getSurfaceHeight(wx, wz) + 0.08;
                dummy.position.set(wx, wy, wz);
                dummy.rotation.set(-Math.PI / 2, 0, -yaw);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                mats.push(dummy.matrix.clone());
                if (mats.length >= 160)
                    return mats;
            }
            walkedFromPlayer += segLen;
        }
        return mats;
    }, [gpsRoutePoints]);
    useEffect(() => {
        if (!markerRef.current)
            return;
        markerMatrices.forEach((m, i) => markerRef.current!.setMatrixAt(i, m));
        markerRef.current.count = markerMatrices.length;
        markerRef.current.instanceMatrix.needsUpdate = true;
    }, [markerMatrices]);
    useFrame((state) => {
        if (matRef.current) {
            matRef.current.opacity = 0.55 + 0.3 * Math.sin(state.clock.elapsedTime * 3.2);
        }
    });
    if (activeInteriorId || !targetPlace || markerMatrices.length === 0)
        return null;
    const topY = targetPlace.size[1] + 16;
    return (<group>
      <instancedMesh ref={markerRef} args={[undefined, undefined, 160]} frustumCulled={false}>
        <planeGeometry args={[0.9, 2.8]}/>
        <meshBasicMaterial ref={matRef} color="#ffc23a" transparent opacity={0.78} depthWrite={false} side={THREE.DoubleSide}/>
      </instancedMesh>

      <mesh position={[targetPlace.position[0], topY + 26, targetPlace.position[2]]}>
        <cylinderGeometry args={[0.35, 0.9, 52, 10]}/>
        <meshBasicMaterial color={targetPlace.accentColor} transparent opacity={0.32} depthWrite={false}/>
      </mesh>
    </group>);
}
