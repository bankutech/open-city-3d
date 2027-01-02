import * as THREE from 'three';

type Update = (night: number, wet: number) => void;
const responses = new WeakMap<THREE.MeshStandardMaterial, Update>();
const groups = new WeakMap<THREE.Group, { casters: THREE.Mesh[]; updates: Set<Update> }>();

function surface(material: THREE.MeshStandardMaterial): Update {
    const cached = responses.get(material);
    if (cached) return cached;
    const name = material.name.toLowerCase();
    const glass = /glass|glazing|window/.test(name);
    const lamp = /fc_a_light$|lamplight|illuminated|lightbulb/.test(name);
    const ground = /pav(er|ing)|asphalt|sidewalk|cobble/.test(name);
    const base = material.color.clone();
    const emission = material.emissive.clone().multiplyScalar(material.emissiveIntensity);
    const roughness = material.roughness;
    const reflection = material.envMapIntensity;
    if (glass && !material.roughnessMap) {
        material.roughness = Math.min(0.24, roughness);
        material.envMapIntensity = Math.max(1.25, reflection);
    }
    // Retain authored light maps, color and surface detail. Never compound wetting on repeated visits.
    const glow = new THREE.Color(lamp ? 0xffdbac : 0xffce95);
    const update: Update = (night, wet) => {
        if (ground) {
            material.color.copy(base).multiplyScalar(1 - 0.32 * wet);
            material.roughness = THREE.MathUtils.lerp(roughness, Math.min(roughness, 0.29), wet);
            material.envMapIntensity = reflection * (1 + wet * 0.6);
        }
        if ((glass || lamp) && !material.emissiveMap && emission.r + emission.g + emission.b === 0) {
            material.emissive.copy(glow);
            material.emissiveIntensity = night * (lamp ? 1.6 : 0.055);
        }
    };
    responses.set(material, update);
    return update;
}

export function updateExterior(group: THREE.Group, cast: boolean, hour: number, wetness: number) {
    let data = groups.get(group);
    if (!data) {
        const casters: THREE.Mesh[] = [];
        const updates = new Set<Update>();
        group.traverse(obj => {
            if (!(obj instanceof THREE.Mesh)) return;
            const materials: THREE.Material[] = Array.isArray(obj.material) ? obj.material : [obj.material];
            obj.receiveShadow = true;
            if (materials.some(m => !m.transparent && !/glass|glazing|window/i.test(m.name))) casters.push(obj);
            for (const m of materials) {
                if (m instanceof THREE.MeshStandardMaterial) updates.add(surface(m));
            }
        });
        data = { casters, updates };
        groups.set(group, data);
    }
    for (const mesh of data.casters) mesh.castShadow = cast;
    const night = THREE.MathUtils.smoothstep(Math.abs(hour - 12), 5.7, 7.5);
    for (const update of data.updates) update(night, wetness);
}

export function shadowRange(quality: string, enabled: boolean) {
    if (!enabled) return 0;
    return quality === 'ULTRA' ? 145 : quality === 'HIGH' ? 95 : quality === 'MEDIUM' ? 52 : 0;
}

// Project a short distance ahead from measured displacement. Ignore fast travel jumps.
export function lookAhead(dx: number, dz: number, elapsed: number) {
    const distance = Math.hypot(dx, dz);
    if (elapsed <= 0 || distance < 0.5 || distance > elapsed * 110) return [0, 0] as const;
    const scale = Math.min(1.8 / elapsed, 72 / distance);
    return [dx * scale, dz * scale] as const;
}
