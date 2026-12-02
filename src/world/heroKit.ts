import * as THREE from 'three';
const geometries = new Map<string, THREE.BufferGeometry>();
const materials = new Map<string, THREE.Material>();
export function heroBox(args: [
    number,
    number,
    number
]): THREE.BufferGeometry {
    const key = `box:${args.join(',')}`;
    let geo = geometries.get(key);
    if (!geo) {
        geo = new THREE.BoxGeometry(...args);
        geometries.set(key, geo);
    }
    return geo;
}
export function heroCylinder(args: [
    number,
    number,
    number,
    number
]): THREE.BufferGeometry {
    const key = `cyl:${args.join(',')}`;
    let geo = geometries.get(key);
    if (!geo) {
        geo = new THREE.CylinderGeometry(...args);
        geometries.set(key, geo);
    }
    return geo;
}
export function heroStandard(props: THREE.MeshStandardMaterialParameters): THREE.Material {
    const key = `std:${JSON.stringify(props)}`;
    let mat = materials.get(key);
    if (!mat) {
        mat = new THREE.MeshStandardMaterial(props);
        materials.set(key, mat);
    }
    return mat;
}
export function heroPhysical(props: THREE.MeshPhysicalMaterialParameters): THREE.Material {
    const key = `phys:${JSON.stringify(props)}`;
    let mat = materials.get(key);
    if (!mat) {
        mat = new THREE.MeshPhysicalMaterial(props);
        materials.set(key, mat);
    }
    return mat;
}
