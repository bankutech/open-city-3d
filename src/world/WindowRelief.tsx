import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';

interface Pane { x: number; y: number; z: number; w: number; h: number; axis: number; side: number }
const cached = new WeakMap<THREE.Group, Pane[]>();

// Read actual outward-facing glass triangles, not the lot bounding box.
// Only axis-aligned rectangular glazing receives projecting trim.
export function findPanes(group: THREE.Group) {
    const prior = cached.get(group);
    if (prior) return prior;
    const panes: Pane[] = [];
    const found = new Set<string>();
    group.traverse(child => {
        if (!(child instanceof THREE.Mesh) || child.parent !== group ||
            !/glass|glazing/i.test(child.material.name ?? '') || child.position.lengthSq() > 0 ||
            child.quaternion.w !== 1 || child.scale.x !== 1 || child.scale.y !== 1 || child.scale.z !== 1) return;
        const geo = child.geometry as THREE.BufferGeometry;
        const pos = geo.getAttribute('position'), normal = geo.getAttribute('normal');
        if (!normal || !pos || !geo.index) return;
        const ids = geo.index.array;
        const candidates = new Map<string, Pane>();
        for (let i = 0; i < ids.length; i += 3) {
            const a = ids[i], b = ids[i+1], c = ids[i+2];
            const axis = Math.abs(normal.getX(a)) > 0.999 ? 0 : 2;
            const side = axis === 0 ? normal.getX(a) : normal.getZ(a);
            if (Math.abs(side) < 0.999) continue;
            const low = Math.min(pos.getY(a), pos.getY(b), pos.getY(c));
            const high = Math.max(pos.getY(a), pos.getY(b), pos.getY(c));
            if (low < 2.8 || high-low < 1.05 || high-low > 4.3) continue;
            const u = (n: number) => axis === 0 ? pos.getZ(n) : pos.getX(n);
            const min = Math.min(u(a),u(b),u(c)), max = Math.max(u(a),u(b),u(c));
            const depth = axis === 0 ? pos.getX(a) : pos.getZ(a);
            if (depth * side < 2 || max-min < 0.8 || max-min > 5) continue;
            const key = [axis,depth,min,max,low,high].map(v => v.toFixed(2)).join('/');
            const first = candidates.get(key);
            if (first && !found.has(key)) {
                found.add(key);
                panes.push(first);
            } else if (!first) candidates.set(key, {
                x: axis === 0 ? depth : (min+max)/2, z: axis === 2 ? depth : (min+max)/2,
                y:(low+high)/2, w:max-min, h:high-low, axis, side: Math.sign(side),
            });
        }
    });
    cached.set(group, panes);
    return panes;
}

function Trim({ panes, residential }: { panes: Pane[]; residential: boolean }) {
    const batches = useMemo(() => {
        const solids: THREE.Matrix4[] = [], lights: THREE.Matrix4[] = [];
        const dummy = new THREE.Object3D();
        for (const p of panes) {
            const add = (x: number, y: number, z: number, w: number, h: number, d: number, lit = false) => {
                dummy.position.set(p.x + (p.axis === 0 ? p.side*z : x), p.y+y, p.z + (p.axis === 2 ? p.side*z : x));
                dummy.scale.set(p.axis === 0 ? d : w, h, p.axis === 2 ? d : w);
                dummy.updateMatrix();
                (lit ? lights : solids).push(dummy.matrix.clone());
            };
            const rail = residential && p.w > 1.6 && p.h > 1.65 && p.y > 5;
            add(0, -p.h/2, rail ? 0.46 : 0.1, p.w+0.16, 0.105, rail ? 1.06 : 0.33);
            add(0, p.h/2, 0.092, p.w+0.16, 0.095, 0.29);
            for (const side of [-1,1]) {
                add(side*p.w/2, 0, 0.06, 0.09, p.h, 0.21);
                if (rail) add(side*p.w/2, 0.4-p.h/2, 0.94, 0.055, 0.82, 0.055);
            }
            if (rail) {
                add(0, 0.82-p.h/2, 0.94, p.w+0.1, 0.055, 0.075);
                for (let i = 1; i < 8; i++) add(p.w*(i/8-0.5), 0.4-p.h/2, 0.94, 0.026, 0.78, 0.026);
            }
            const variation = Math.abs(Math.sin(p.x*7.2 + p.z*41 + p.y*17));
            if (variation < 0.58) add(0, p.h/2-0.11, 0.035, p.w-0.11, 0.085, 0.055, true);
        }
        const geometry = new THREE.BoxGeometry();
        const metal = new THREE.MeshStandardMaterial({color: residential ? '#94836c' : '#394347', metalness: 0.4, roughness: 0.46});
        const glow = new THREE.MeshStandardMaterial({color: '#967956', emissive: '#ffc57e'});
        function build(items: THREE.Matrix4[], material: THREE.MeshStandardMaterial) {
            const mesh = new THREE.InstancedMesh(geometry, material, items.length);
            items.forEach((m,i) => mesh.setMatrixAt(i,m));
            mesh.receiveShadow = true;
            mesh.computeBoundingSphere();
            return mesh;
        }
        return { frame: build(solids, metal), strips: build(lights, glow), geometry, metal, glow };
    }, [panes, residential]);
    useEffect(() => () => {
        batches.geometry.dispose();
        batches.metal.dispose();
        batches.glow.dispose();
        batches.frame.dispose();
        batches.strips.dispose();
    }, [batches]);
    useFrame(() => {
        batches.glow.emissiveIntensity = 1.45 * THREE.MathUtils.smoothstep(Math.abs(useGameStore.getState().timeOfDay - 12), 5, 7.5);
    });
    return <><primitive object={batches.frame}/><primitive object={batches.strips}/></>;
}

export function WindowRelief({ group, id, position, scale, yOffset }: {
    group: THREE.Group; id: string; position: number[]; scale: [number, number, number]; yOffset: number;
}) {
    const [near, setNear] = useState(false);
    const last = useRef(-1);
    useFrame(({ clock }) => {
        if (clock.elapsedTime - last.current < 0.45) return;
        last.current = clock.elapsedTime;
        const s = useGameStore.getState();
        const range = s.quality === 'ULTRA' ? 128 : s.quality === 'HIGH' ? 96 : s.quality === 'MEDIUM' ? 68 : 46;
        const distance = Math.hypot(s.playerPos[0] - position[0], s.playerPos[2] - position[2]);
        const next = distance < range + (near ? 14 : 0);
        if (next !== near) setNear(next);
    });
    if (!near) return null;
    const panes = findPanes(group);
    if (!panes.length) return null;
    return <group scale={scale} position={[0,yOffset,0]}>
        <Trim panes={panes} residential={/hotel|apartment|residen|condo/.test(id)} />
    </group>;
}
