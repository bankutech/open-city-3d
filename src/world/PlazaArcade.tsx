import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { Group, Mesh, Texture, type Material } from 'three';
import { createConfiguredGltfLoader } from '../assets/configuredGltfLoader';
import { registerExternalColliders } from '../physics/cityCollision';
import { useGameStore } from '../store/useGameStore';
import { useIsBlenderReplaced } from './blenderCityStore';
import boxes from './plazaCollision.json';

function release(group: Group) {
    const materials = new Set<Material>();
    const textures = new Set<Texture>();
    group.traverse(child => {
        if (!(child instanceof Mesh)) return;
        child.geometry.dispose();
        for (const mat of [child.material].flat()) materials.add(mat);
    });
    for (const mat of materials) {
        for (const value of Object.values(mat)) if (value instanceof Texture) textures.add(value);
        mat.dispose();
    }
    textures.forEach(t => t.dispose());
}

export function PlazaArcade() {
    const active = useIsBlenderReplaced('personal-hq');
    const gl = useThree(s => s.gl);
    const [tile, setTile] = useState<Group>();
    const shadows = useGameStore(s => s.shadowsEnabled && s.quality !== 'LOW');
    useEffect(() => {
        if (!active) return;
        const loader = createConfiguredGltfLoader(gl);
        let current: Group | undefined;
        let target = '';
        let disposed = false;
        const update = () => {
            const {playerPos: [x,,z], quality} = useGameStore.getState();
            const range = quality === 'LOW' ? 45 : quality === 'HIGH' ? 110 : 75;
            const near = Math.hypot(x,z-33) < range + (target === 'arcade-realism-v2' ? 14 : 0);
            const name = near ? 'arcade-realism-v2' : 'arcade-mid';
            if (target === name) return;
            target = name;
            loader.load('/models/blender/plaza/' + name + '.glb', ({scene}) => {
                if (disposed || target !== name) return release(scene);
                registerExternalColliders(boxes);
                if (current) release(current);
                current = scene;
                setTile(scene);
            }, undefined, error => console.warn('Plaza tile unavailable', error));
        };
        update();
        const timer = setInterval(update, 420);
        return () => {
            disposed = true;
            clearInterval(timer);
            if (current) release(current);
            setTile(undefined);
        };
    }, [active, gl]);
    useEffect(() => {
        tile?.traverse(child => {
            if (!(child instanceof Mesh)) return;
            child.castShadow = shadows && !child.name.startsWith('Leaf');
            child.receiveShadow = true;
        });
    }, [tile, shadows]);
    return active && tile ? <primitive object={tile} /> : null;
}
