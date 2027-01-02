import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { SignPlate } from './trafficControlLayout';

// Share a single texture and draw call across all intersections. Each side
// has its own winding so lettering is readable in both travel directions.
export function StreetBlades({ signs, matrices }: {
    signs: readonly SignPlate[];
    matrices: Record<'street' | 'direction', THREE.Matrix4[]>;
}) {
    const { geometry, texture } = useMemo(() => {
        const plates = signs.filter(s => s.kind === 'street' || s.kind === 'direction');
        const names = Array.from(new Set(plates.map(p => p.text)));
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 96 * names.length;
        const ctx = canvas.getContext('2d')!;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 52px Arial, sans-serif';
        names.forEach((name, i) => {
            const y = i * 96;
            ctx.fillStyle = '#075948';
            ctx.fillRect(0, y, 512, 96);
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#e7fff8';
            ctx.strokeRect(7, y + 7, 498, 82);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(name, 256, y + 49, 460);
        });
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
        const cursor = { street: 0, direction: 0 };
        for (const sign of plates) {
            if (sign.kind !== 'street' && sign.kind !== 'direction') continue;
            const matrix = matrices[sign.kind][cursor[sign.kind]++];
            const row = names.indexOf(sign.text);
            for (const side of [1, -1]) {
                const start = positions.length / 3;
                for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
                    const vertex = new THREE.Vector3((u - 0.5) * side, v - 0.5, side * 0.022);
                    vertex.applyMatrix4(matrix).toArray(positions, positions.length);
                    uvs.push(u, 1 - (row + 1 - v) / names.length);
                }
                indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
            }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        return { geometry, texture };
    }, [signs, matrices]);
    useEffect(() => () => {
        texture.dispose();
        geometry.dispose();
    }, [texture, geometry]);
    return <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff"
            emissiveIntensity={0.28} roughness={0.46} />
    </mesh>;
}
