import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { AIRPORT_ANNEX_CENTER, AIRPORT_ANNEX_ROTATION_Y } from './airportAnnexLayout';

/* Standalone terminal building beside the procedural terminal in the west airport. */


const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
export const AIRPORT_ANNEX_URL = `${base}models/airport/airport-terminal.glb`;

const loader = new GLTFLoader();
let templatePromise: Promise<THREE.Group | null> | null = null;

function loadAnnexTemplate(): Promise<THREE.Group | null> {
    if (!templatePromise) {
        templatePromise = loader.loadAsync(AIRPORT_ANNEX_URL)
            .then((gltf) => {
            const scene = gltf.scene as THREE.Group;
            scene.traverse((obj) => {
                if ((obj as THREE.Mesh).isMesh) {
                    obj.castShadow = true;
                    obj.receiveShadow = true;
                }
            });
            return scene;
        })
            .catch((err: unknown) => {
            console.warn('[airport] Could not load the annex terminal model.', err);
            return null;
        });
    }
    return templatePromise;
}

export function AirportTerminalAnnex() {
    const [template, setTemplate] = useState<THREE.Group | null>(null);
    useEffect(() => {
        let alive = true;
        loadAnnexTemplate().then((group) => {
            if (alive)
                setTemplate(group);
        });
        return () => {
            alive = false;
        };
    }, []);
    if (!template)
        return null;
    return (<group position={[AIRPORT_ANNEX_CENTER.x, 0, AIRPORT_ANNEX_CENTER.z]} rotation={[0, AIRPORT_ANNEX_ROTATION_Y, 0]}>
            <primitive object={template}/>
        </group>);
}
