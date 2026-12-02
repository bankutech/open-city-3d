import { useMemo } from 'react';
import * as THREE from 'three';
import { buildReclaimGrid } from '../freecity/reclaimGrid';

export function ReclaimedPlatform() {
    const geometry = useMemo(() => {
        const grid = buildReclaimGrid();
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(grid.positions, 3));
        geo.setIndex(new THREE.BufferAttribute(grid.indices, 1));
        geo.computeVertexNormals();
        return geo;
    }, []);
    return (
        <mesh geometry={geometry} receiveShadow>
            <meshStandardMaterial color="#4f5f48" roughness={0.95} metalness={0}/>
        </mesh>
    );
}
