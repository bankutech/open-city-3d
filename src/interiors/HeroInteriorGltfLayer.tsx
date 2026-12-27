import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createConfiguredGltfLoader } from '../assets/configuredGltfLoader';

/** Maps the 11 landmark runtime IDs to their exported standalone hero interior GLBs. */
export const HERO_INTERIOR_GLB_MAP: Readonly<Record<string, string>> = {
    'personal-hq': '/models/blender/interiors/001_developer_dream_house_interior.glb',
    'youtube-studio': '/models/blender/interiors/002_youtube_studio_interior.glb',
    'ai-research-center': '/models/blender/interiors/003_ai_research_center_interior.glb',
    'project-lab': '/models/blender/interiors/004_project_lab_interior.glb',
    'tech-campus': '/models/blender/interiors/005_tech_innovation_campus_interior.glb',
    'gaming-center': '/models/blender/interiors/006_gaming_center_interior.glb',
    'grand-cinema': '/models/blender/interiors/007_grand_cinema_HERO_auditorium.glb',
    'social-hub': '/models/blender/interiors/008_social_media_hub_interior.glb',
    soundstage: '/models/blender/interiors/009_audio_soundstage_interior.glb',
    'open-university': '/models/blender/interiors/010_open_university_interior.glb',
    'harbor-commerce': '/models/blender/interiors/011_harbor_commerce_center_interior.glb',
};

/** Maps the 17 expansion runtime IDs to their exported ground-floor furnishing GLBs. */
export const GROUND_FLOOR_GLB_MAP: Readonly<Record<string, string>> = {
    'city-grocery': '/models/blender/ground-floors/city-grocery.glb',
    'hospital--480--480': '/models/blender/ground-floors/hospital--480--480.glb',
    'police-station--360--480': '/models/blender/ground-floors/police-station--360--480.glb',
    'fire-station--240--480': '/models/blender/ground-floors/fire-station--240--480.glb',
    'restaurant--120--480': '/models/blender/ground-floors/restaurant--120--480.glb',
    'cafe-0--480': '/models/blender/ground-floors/cafe-0--480.glb',
    'shopping-mall-120--480': '/models/blender/ground-floors/shopping-mall-120--480.glb',
    'school-240--480': '/models/blender/ground-floors/school-240--480.glb',
    'apartments-360--480': '/models/blender/ground-floors/apartments-360--480.glb',
    'hotel-480--480': '/models/blender/ground-floors/hotel-480--480.glb',
    'office--480--240': '/models/blender/ground-floors/office--480--240.glb',
    'bank--360--240': '/models/blender/ground-floors/bank--360--240.glb',
    'bus-stop-0--240': '/models/blender/ground-floors/bus-stop-0--240.glb',
    'railway-station-120--240': '/models/blender/ground-floors/railway-station-120--240.glb',
    'nightclub-240--240': '/models/blender/ground-floors/nightclub-240--240.glb',
    'parking-garage-360--240': '/models/blender/ground-floors/parking-garage-360--240.glb',
    'industrial-480--240': '/models/blender/ground-floors/industrial-480--240.glb',
};

const interiorCache = new Map<string, Promise<THREE.Group | null>>();

function loadInteriorGlb(url: string, renderer: THREE.WebGLRenderer): Promise<THREE.Group | null> {
    const existing = interiorCache.get(url);
    if (existing) return existing;

    const loader = createConfiguredGltfLoader(renderer);
    const promise = new Promise<THREE.Group | null>((resolve) => {
        loader.load(
            url,
            (gltf) => {
                gltf.scene.traverse((obj) => {
                    if (!(obj instanceof THREE.Mesh)) return;
                    obj.receiveShadow = true;
                    const mat = obj.material;
                    if (mat instanceof THREE.MeshStandardMaterial && mat.map) {
                        mat.map.anisotropy = 4;
                    }
                });
                resolve(gltf.scene);
            },
            undefined,
            () => resolve(null),
        );
    });
    interiorCache.set(url, promise);
    return promise;
}

/**
 * Hand-authored interactive rooms with custom multi-floor layouts, seated
 * cameras, elevators, and collision grids where an unaligned Blender mesh
 * would overlap seats/doors. Their GLBs remain exported & mapped above.
 */
const HAND_AUTHORED_INTERIOR_IDS = new Set(['personal-hq', 'grand-cinema']);

/**
 * Lazily streams the mapped Blender interior GLB (11 standalone hero interiors
 * + 17 furnished ground-floor collections) when the player enters the place.
 */
export function HeroInteriorGltfLayer({ placeId }: { placeId: string }) {
    const gl = useThree((s) => s.gl);
    const url = HAND_AUTHORED_INTERIOR_IDS.has(placeId)
        ? undefined
        : (HERO_INTERIOR_GLB_MAP[placeId] ?? GROUND_FLOOR_GLB_MAP[placeId]);
    const [group, setGroup] = useState<THREE.Group | null>(null);

    useEffect(() => {
        if (!url) {
            setGroup(null);
            return;
        }
        let cancelled = false;
        void loadInteriorGlb(url, gl).then((tpl) => {
            if (!cancelled && tpl) {
                setGroup(tpl.clone(true));
            }
        });
        return () => {
            cancelled = true;
        };
    }, [url, gl]);

    if (!url || !group) return null;

    return (
        <group name={`freecity.blender-interior.${placeId}`} visible>
            <primitive object={group} />
        </group>
    );
}
