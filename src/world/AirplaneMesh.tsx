import * as THREE from 'three';
import { buildMergedVertexColorGeo, type ColoredGeoPart } from './architectureGeo';

type AirplaneGeoSet = {
    fuselage: THREE.CylinderGeometry;
    belly: THREE.BoxGeometry;
    nose: THREE.ConeGeometry;
    radome: THREE.ConeGeometry;
    tailCone: THREE.ConeGeometry;
    windshield: THREE.BoxGeometry;
    cheatline: THREE.BoxGeometry;
    windowStrip: THREE.BoxGeometry;
    l1Door: THREE.BoxGeometry;
    l2Door: THREE.BoxGeometry;
    cabinGlow: THREE.BoxGeometry;
    cabinDoor: THREE.BoxGeometry;
    wing: THREE.BoxGeometry;
    winglet: THREE.BoxGeometry;
    beaconWing: THREE.SphereGeometry;
    beaconTail: THREE.SphereGeometry;
    innerNacelle: THREE.CylinderGeometry;
    innerLip: THREE.CylinderGeometry;
    innerFan: THREE.CylinderGeometry;
    outerNacelle: THREE.CylinderGeometry;
    outerLip: THREE.CylinderGeometry;
    outerFan: THREE.CylinderGeometry;
    vStab: THREE.BoxGeometry;
    hStab: THREE.BoxGeometry;
    strut: THREE.CylinderGeometry;
    tire: THREE.CylinderGeometry;
};

const airplaneGeoCache = new Map<boolean, AirplaneGeoSet>();

function getAirplaneGeos(widebody: boolean): AirplaneGeoSet {
    let g = airplaneGeoCache.get(widebody);
    if (g)
        return g;
    const hullRadius = widebody ? 2.02 : 1.68;
    const fuseLen = widebody ? 23.2 : 20.4;
    g = {
        fuselage: new THREE.CylinderGeometry(hullRadius, hullRadius * 0.92, fuseLen, 18),
        belly: new THREE.BoxGeometry(9.2, hullRadius * 0.95, hullRadius * 1.9),
        nose: new THREE.ConeGeometry(hullRadius, 5.4, 18),
        radome: new THREE.ConeGeometry(hullRadius * 0.28, 1.1, 12),
        tailCone: new THREE.ConeGeometry(hullRadius * 0.92, 4.9, 16),
        windshield: new THREE.BoxGeometry(2.1, hullRadius * 0.44, hullRadius * 1.12),
        cheatline: new THREE.BoxGeometry(fuseLen * 0.88, 0.42, hullRadius * 2.02),
        windowStrip: new THREE.BoxGeometry(fuseLen * 0.78, 0.34, 0.06),
        l1Door: new THREE.BoxGeometry(1.05, 1.85, 0.08),
        l2Door: new THREE.BoxGeometry(0.98, 1.75, 0.08),
        cabinGlow: new THREE.BoxGeometry(1.15, 1.92, 0.14),
        cabinDoor: new THREE.BoxGeometry(0.16, 1.88, 0.95),
        wing: new THREE.BoxGeometry(4.2, 0.34, 11.0),
        winglet: new THREE.BoxGeometry(1.55, 1.65, 0.28),
        beaconWing: new THREE.SphereGeometry(0.26, 8, 8),
        beaconTail: new THREE.SphereGeometry(0.24, 8, 8),
        innerNacelle: new THREE.CylinderGeometry(0.92, 0.82, 3.3, 14),
        innerLip: new THREE.CylinderGeometry(0.94, 0.92, 0.18, 14),
        innerFan: new THREE.CylinderGeometry(0.74, 0.74, 0.14, 12),
        outerNacelle: new THREE.CylinderGeometry(0.76, 0.68, 2.75, 12),
        outerLip: new THREE.CylinderGeometry(0.78, 0.76, 0.16, 12),
        outerFan: new THREE.CylinderGeometry(0.6, 0.6, 0.12, 10),
        vStab: new THREE.BoxGeometry(4.2, 6.2, 0.4),
        hStab: new THREE.BoxGeometry(2.5, 0.28, 8.8),
        strut: new THREE.CylinderGeometry(0.17, 0.17, widebody ? 1.55 : 1.25, 8),
        tire: new THREE.CylinderGeometry(0.48, 0.48, 0.34, 10),
    };
    airplaneGeoCache.set(widebody, g);
    return g;
}

const MERGED_PLANE_SOLID_MAT = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.32,
});
const MERGED_PLANE_EMISSIVE_MAT = new THREE.MeshBasicMaterial({
    vertexColors: true,
    toneMapped: false,
});

const mergedAirplaneGeoCache = new Map<string, {
    solidGeo: THREE.BufferGeometry;
    emissiveGeo: THREE.BufferGeometry;
}>();

function getMergedAirplaneGeos(
    widebody: boolean,
    withGear: boolean,
    livery: string,
    cabinDoorOpen: boolean,
    boardingActive: boolean,
) {
    const key = `${widebody}|${withGear}|${livery}|${cabinDoorOpen}|${boardingActive}`;
    const cached = mergedAirplaneGeoCache.get(key);
    if (cached)
        return cached;
    const geos = getAirplaneGeos(widebody);
    const hullRadius = widebody ? 2.02 : 1.68;
    const fuseLen = widebody ? 23.2 : 20.4;
    const wingY = withGear ? (widebody ? 2.68 : 2.25) : 0;
    const solidParts: ColoredGeoPart[] = [
        { geo: geos.fuselage, y: wingY, rz: Math.PI / 2, color: '#f4f6f9' },
        { geo: geos.belly, x: -0.2, y: wingY - hullRadius * 0.52, color: '#dce3ec' },
        { geo: geos.nose, x: fuseLen * 0.5 + 2.6, y: wingY - 0.14, rz: -Math.PI / 2, color: '#f4f6f9' },
        { geo: geos.radome, x: fuseLen * 0.5 + 4.85, y: wingY - 0.22, rz: -Math.PI / 2, color: '#1e293b' },
        { geo: geos.tailCone, x: -fuseLen * 0.5 - 2.35, y: wingY + 0.18, rz: Math.PI / 2, color: livery },
        { geo: geos.cheatline, x: -0.4, y: wingY + 0.08, color: livery },
        { geo: geos.vStab, x: -fuseLen * 0.5 - 1.05, y: wingY + 3.85, rz: 0.34, color: livery },
        { geo: geos.hStab, x: -fuseLen * 0.5 - 1.5, y: wingY + 0.55, color: '#dce3ec' },
    ];
    const emissiveParts: ColoredGeoPart[] = [
        { geo: geos.windshield, x: fuseLen * 0.5 + 0.55, y: wingY + hullRadius * 0.42, color: '#9ed0ea' },
        { geo: geos.beaconTail, x: -fuseLen * 0.5 - 2.1, y: wingY + 6.9, color: boardingActive ? '#ff6b6b' : '#ef4444' },
    ];
    for (const side of [-1, 1]) {
        solidParts.push(
            { geo: geos.l1Door, x: fuseLen * 0.36, y: wingY + 0.15, z: side * hullRadius, color: '#94a3b8' },
            { geo: geos.l2Door, x: -fuseLen * 0.34, y: wingY + 0.15, z: side * hullRadius, color: '#94a3b8' },
            { geo: geos.wing, x: -0.9, y: wingY - 0.32, z: side * 6.0, ry: side * -0.3, color: '#dce3ec' },
            { geo: geos.winglet, x: -2.9, y: wingY + 0.45, z: side * 11.2, rx: side * 0.24, ry: side * -0.15, color: livery },
            { geo: geos.innerNacelle, x: 0.7, y: wingY - 1.25, z: side * 4.55, rz: Math.PI / 2, color: '#f4f6f9' },
            { geo: geos.innerLip, x: 2.36, y: wingY - 1.25, z: side * 4.55, rz: Math.PI / 2, color: '#e2e8f0' },
            { geo: geos.innerFan, x: 2.46, y: wingY - 1.25, z: side * 4.55, rz: Math.PI / 2, color: '#1e293b' },
        );
        if (widebody) {
            solidParts.push(
                { geo: geos.outerNacelle, x: -0.75, y: wingY - 1.15, z: side * 7.8, rz: Math.PI / 2, color: '#f4f6f9' },
                { geo: geos.outerLip, x: 0.63, y: wingY - 1.15, z: side * 7.8, rz: Math.PI / 2, color: '#e2e8f0' },
                { geo: geos.outerFan, x: 0.71, y: wingY - 1.15, z: side * 7.8, rz: Math.PI / 2, color: '#1e293b' },
            );
        }
        emissiveParts.push(
            { geo: geos.windowStrip, x: 0.2, y: wingY + 0.46, z: side * (hullRadius * 0.995), color: '#bae6fd' },
            { geo: geos.beaconWing, x: -3.05, y: wingY + 1.28, z: side * 11.4, color: side < 0 ? '#ef4444' : '#22c55e' },
        );
    }
    if (cabinDoorOpen) {
        solidParts.push({
            geo: geos.cabinDoor,
            x: fuseLen * 0.36 - 0.78,
            y: wingY + 0.18,
            z: -(hullRadius * 1.01) - 0.35,
            ry: -0.45,
            color: '#f4f6f9',
        });
        emissiveParts.push({
            geo: geos.cabinGlow,
            x: fuseLen * 0.36,
            y: wingY + 0.18,
            z: -(hullRadius * 1.01),
            color: boardingActive ? '#fef08a' : '#fde68a',
        });
    }
    if (withGear) {
        const bogies: [number, number, boolean][] = [
            [fuseLen * 0.42, 0, false],
            [-1.1, -2.55, true],
            [-1.1, 2.55, true],
        ];
        for (const [gx, gz, isMain] of bogies) {
            solidParts.push(
                { geo: geos.strut, x: gx, y: 1.14, z: gz, color: '#e2e8f0' },
                { geo: geos.tire, x: gx + (isMain ? -0.35 : 0), y: 0.52, z: gz - 0.22, rx: Math.PI / 2, color: '#1e293b' },
                { geo: geos.tire, x: gx + (isMain ? -0.35 : 0), y: 0.52, z: gz + 0.22, rx: Math.PI / 2, color: '#1e293b' },
            );
            if (isMain) {
                solidParts.push(
                    { geo: geos.tire, x: gx + 0.42, y: 0.52, z: gz - 0.22, rx: Math.PI / 2, color: '#1e293b' },
                    { geo: geos.tire, x: gx + 0.42, y: 0.52, z: gz + 0.22, rx: Math.PI / 2, color: '#1e293b' },
                );
            }
        }
    }
    const built = {
        solidGeo: buildMergedVertexColorGeo(solidParts),
        emissiveGeo: buildMergedVertexColorGeo(emissiveParts),
    };
    mergedAirplaneGeoCache.set(key, built);
    return built;
}

export function AirplaneModel({
    scale = 1,
    livery = '#0284c7',
    withGear = true,
    widebody = true,
    cabinDoorOpen = false,
    boardingActive = false,
}: {
    scale?: number;
    livery?: string;
    withGear?: boolean;
    widebody?: boolean;
    cabinDoorOpen?: boolean;
    boardingActive?: boolean;
}) {
    const { solidGeo, emissiveGeo } = getMergedAirplaneGeos(widebody, withGear, livery, cabinDoorOpen, boardingActive);
    return (
        <group scale={scale}>
            <mesh geometry={solidGeo} material={MERGED_PLANE_SOLID_MAT} castShadow receiveShadow />
            <mesh geometry={emissiveGeo} material={MERGED_PLANE_EMISSIVE_MAT} />
        </group>
    );
}
