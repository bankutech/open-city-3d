import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WALKWAYS, type Walkway } from '../config/walkways';
import { DECK_THICKNESS, DECK_TOP, KERB_HEIGHT, KERB_WIDTH, walkwaySlabs } from './walkwayGeometry';

function buildWalkwayGeometry(w: Walkway): THREE.BufferGeometry | null {
    const parts: THREE.BufferGeometry[] = [];
    for (const s of walkwaySlabs(w)) {
        const deck = new THREE.BoxGeometry(s.width, DECK_THICKNESS, s.length + 0.2);
        deck.rotateY(s.yaw);
        deck.translate(s.x, s.groundY + DECK_TOP - DECK_THICKNESS / 2, s.z);
        parts.push(deck);
        const sideX = Math.cos(s.yaw);
        const sideZ = -Math.sin(s.yaw);
        for (const side of [-1, 1]) {
            const kerb = new THREE.BoxGeometry(KERB_WIDTH, KERB_HEIGHT, s.length + 0.2);
            kerb.rotateY(s.yaw);
            const off = side * (s.width / 2 - KERB_WIDTH / 2);
            kerb.translate(s.x + sideX * off, s.groundY + KERB_HEIGHT / 2, s.z + sideZ * off);
            parts.push(kerb);
        }
    }
    if (parts.length === 0)
        return null;
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged;
}

export function Walkways() {
    const pieces = useMemo(
        () => WALKWAYS.filter((w) => w.kind !== 'bridge').map((w) => ({
            id: w.id,
            geometry: buildWalkwayGeometry(w),
            colour: w.kind === 'promenade' ? '#b5a98f' : '#5d636c',
        })),
        [],
    );
    useEffect(() => () => pieces.forEach((p) => p.geometry?.dispose()), [pieces]);
    return (<>
      {pieces.map((p) => p.geometry && (<mesh key={p.id} geometry={p.geometry} castShadow receiveShadow>
          <meshStandardMaterial color={p.colour} roughness={0.92} metalness={0} />
        </mesh>))}
    </>);
}
