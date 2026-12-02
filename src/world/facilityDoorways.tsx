import * as THREE from 'three';
import { applySurfaceDetail, classifySurface } from './pbrDetail';

const matCache = new Map<string, THREE.MeshStandardMaterial>();

export function facilityMat(
    color: string,
    roughness = 0.78,
    metalness = 0.08,
    emissive?: string,
    emissiveIntensity = 0.35,
    opacity?: number,
): THREE.MeshStandardMaterial {
    const key = `${color}|${roughness}|${metalness}|${emissive ?? ''}|${emissiveIntensity}|${opacity ?? 1}`;
    let m = matCache.get(key);
    if (!m) {
        m = new THREE.MeshStandardMaterial({
            color,
            roughness,
            metalness,
            emissive: emissive ?? '#000000',
            emissiveIntensity: emissive ? emissiveIntensity : 0,
            transparent: opacity !== undefined && opacity < 1,
            opacity: opacity ?? 1,
        });
        // Shared micro-surface detail: normal relief plus roughness break-up, so
        // facility surfaces stop reading as flat, plastic-shaded colour.
        applySurfaceDetail(m, classifySurface(color, roughness, metalness));
        matCache.set(key, m);
    }
    return m;
}

export const FACILITY_GLASS = facilityMat('#213448', 0.12, 0.42, '#9ec5e8', 0.2, 0.9);
export const FACILITY_TRIM = facilityMat('#2c3542', 0.45, 0.25);
export const FACILITY_STONE = facilityMat('#ded7c7', 0.85, 0.04);
export const FACILITY_WHITE = facilityMat('#f1f5f9', 0.72, 0.06);
export const FACILITY_SLATE = facilityMat('#3f4854', 0.7, 0.2);
export const FACILITY_GOLD = facilityMat('#eab308', 0.26, 0.78, '#f59e0b', 0.22);
export const FACILITY_GREEN = facilityMat('#3b6e3f', 0.9, 0.02);
export const FACILITY_POOL_WATER = facilityMat('#1491b2', 0.15, 0.12, '#0ea5e9', 0.18, 0.92);
export const FACILITY_ASPHALT = facilityMat('#272c34', 0.94, 0.05);

export interface IlluminatedDoorwayProps {
    width?: number;
    height?: number;
    x?: number;
    z: number;
    accent: string;
    withCanopy?: boolean;
    rotationY?: number;
}

export function IlluminatedDoorway({
    width = 4.6,
    height = 3.5,
    x = 0,
    z,
    accent,
    withCanopy = true,
    rotationY = 0,
}: IlluminatedDoorwayProps) {
    const frameMat = FACILITY_TRIM;
    const glowMat = facilityMat('#fef3c7', 0.2, 0.05, '#fbbf24', 0.82);
    const doorGlassMat = facilityMat('#0b1626', 0.08, 0.55, accent, 0.36, 0.92);
    const barMat = facilityMat('#e2e8f0', 0.22, 0.85);
    const matWelcome = facilityMat(accent, 0.45, 0.25, accent, 0.85);
    const stepMat = facilityMat('#cbd5e1', 0.75, 0.08);
    const jambW = 0.2;
    const transomY = height * 0.76;
    const handleH = Math.min(1.1, height * 0.32);

    return (
        <group position={[x, 0, z]} rotation={[0, rotationY, 0]}>
            <mesh position={[0, height * 0.5, 0]} material={glowMat}>
                <planeGeometry args={[width, height]} />
            </mesh>
            <mesh position={[0, height * 0.5, 0.04]} material={doorGlassMat}>
                <planeGeometry args={[width - 0.36, height - 0.18]} />
            </mesh>
            <mesh position={[-width * 0.5 + jambW * 0.5, height * 0.5, 0.08]} material={frameMat} castShadow>
                <boxGeometry args={[jambW, height, 0.24]} />
            </mesh>
            <mesh position={[width * 0.5 - jambW * 0.5, height * 0.5, 0.08]} material={frameMat} castShadow>
                <boxGeometry args={[jambW, height, 0.24]} />
            </mesh>
            <mesh position={[0, height + 0.06, 0.1]} material={frameMat} castShadow>
                <boxGeometry args={[width + 0.36, 0.22, 0.28]} />
            </mesh>
            <mesh position={[0, height * 0.5, 0.09]} material={frameMat}>
                <boxGeometry args={[0.14, height, 0.16]} />
            </mesh>
            <mesh position={[0, transomY, 0.09]} material={frameMat}>
                <boxGeometry args={[width - 0.2, 0.12, 0.16]} />
            </mesh>
            <mesh position={[-0.24, height * 0.38, 0.15]} material={barMat}>
                <boxGeometry args={[0.07, handleH, 0.08]} />
            </mesh>
            <mesh position={[0.24, height * 0.38, 0.15]} material={barMat}>
                <boxGeometry args={[0.07, handleH, 0.08]} />
            </mesh>
            <mesh position={[0, 0.03, 0.55]} receiveShadow material={stepMat}>
                <boxGeometry args={[width + 1.1, 0.06, 1.25]} />
            </mesh>
            <mesh position={[0, 0.065, 0.6]} rotation={[-Math.PI / 2, 0, 0]} material={matWelcome}>
                <planeGeometry args={[width + 0.5, 0.85]} />
            </mesh>
            {withCanopy && (
                <group>
                    <mesh position={[0, height + 0.36, 0.95]} material={frameMat} castShadow>
                        <boxGeometry args={[width + 2.0, 0.3, 2.1]} />
                    </mesh>
                    <mesh position={[0, height + 0.24, 1.98]} material={matWelcome}>
                        <boxGeometry args={[width + 2.04, 0.08, 0.08]} />
                    </mesh>
                </group>
            )}
        </group>
    );
}

export interface FacadeWindowBandsProps {
    width: number;
    height: number;
    x?: number;
    z: number;
    startY?: number;
    floorSpacing?: number;
    maxFloors?: number;
    accent?: string;
    mullionStep?: number;
    rotationY?: number;
}

export function FacadeWindowBands({
    width,
    height,
    x = 0,
    z,
    startY = 5.8,
    floorSpacing = 4.2,
    maxFloors = 8,
    accent,
    mullionStep = 3.6,
    rotationY = 0,
}: FacadeWindowBandsProps) {
    const usableW = Math.max(3, width - 3.6);
    const floors = Math.min(maxFloors, Math.max(0, Math.floor((height - startY - 0.6) / floorSpacing) + 1));
    if (floors <= 0)
        return null;
    const bays = Math.max(2, Math.round(usableW / mullionStep));
    const accentMat = accent ? facilityMat(accent, 0.45, 0.25) : FACILITY_TRIM;

    return (
        <group position={[x, 0, z]} rotation={[0, rotationY, 0]}>
            {Array.from({ length: floors }, (_, fi) => {
                const wy = startY + fi * floorSpacing;
                return (
                    <group key={`band-${fi}`}>
                        <mesh position={[0, wy, 0]} material={FACILITY_GLASS}>
                            <planeGeometry args={[usableW, 1.9]} />
                        </mesh>
                        <mesh position={[0, wy - 1.04, 0.05]} material={FACILITY_TRIM}>
                            <boxGeometry args={[usableW + 0.3, 0.16, 0.22]} />
                        </mesh>
                        <mesh position={[0, wy + 1.02, 0.05]} material={accentMat}>
                            <boxGeometry args={[usableW + 0.3, 0.12, 0.18]} />
                        </mesh>
                        {Array.from({ length: bays + 1 }, (_, mi) => (
                            <mesh
                                key={`mull-${fi}-${mi}`}
                                position={[-usableW * 0.5 + (mi * usableW) / bays, wy, 0.04]}
                                material={FACILITY_TRIM}
                            >
                                <boxGeometry args={[0.14, 1.98, 0.14]} />
                            </mesh>
                        ))}
                    </group>
                );
            })}
        </group>
    );
}

export function BuildingPlinth({ bodyW, bodyD, h = 0.65 }: { bodyW: number; bodyD: number; h?: number }) {
    return (
        <mesh position={[0, h * 0.5, 0]} material={FACILITY_STONE} receiveShadow castShadow>
            <boxGeometry args={[bodyW + 0.36, h, bodyD + 0.36]} />
        </mesh>
    );
}

export function PerimeterWindowWrap({
    bodyW,
    bodyD,
    h,
    startY = 5.8,
    floorSpacing = 4.2,
    maxFloors = 8,
    accent,
    frontToo = false,
}: {
    bodyW: number;
    bodyD: number;
    h: number;
    startY?: number;
    floorSpacing?: number;
    maxFloors?: number;
    accent?: string;
    frontToo?: boolean;
}) {
    const safeW = Math.max(4, bodyW);
    const safeD = Math.max(4, bodyD);
    return (
        <group>
            {frontToo && (
                <FacadeWindowBands
                    width={safeW}
                    height={h}
                    z={safeD * 0.5 + 0.05}
                    startY={startY}
                    floorSpacing={floorSpacing}
                    maxFloors={maxFloors}
                    accent={accent}
                />
            )}
            <FacadeWindowBands
                width={safeW}
                height={h}
                z={-safeD * 0.5 - 0.05}
                startY={startY}
                floorSpacing={floorSpacing}
                maxFloors={maxFloors}
                accent={accent}
                rotationY={Math.PI}
            />
            <FacadeWindowBands
                width={safeD}
                height={h}
                x={safeW * 0.5 + 0.05}
                z={0}
                startY={startY}
                floorSpacing={floorSpacing}
                maxFloors={maxFloors}
                accent={accent}
                rotationY={Math.PI * 0.5}
            />
            <FacadeWindowBands
                width={safeD}
                height={h}
                x={-safeW * 0.5 - 0.05}
                z={0}
                startY={startY}
                floorSpacing={floorSpacing}
                maxFloors={maxFloors}
                accent={accent}
                rotationY={-Math.PI * 0.5}
            />
        </group>
    );
}

export function RooftopMechanicalPack({
    bodyW,
    bodyD,
    y,
    accent,
    tall = false,
}: {
    bodyW: number;
    bodyD: number;
    y: number;
    accent: string;
    tall?: boolean;
}) {
    const unitW = Math.min(3.8, Math.max(1.8, bodyW * 0.18));
    const unitD = Math.min(2.6, Math.max(1.4, bodyD * 0.16));
    const offsetX = Math.max(1.6, bodyW * 0.22);
    const beaconMat = facilityMat('#ef4444', 0.2, 0.1, '#ef4444', 1.6);
    const hvacMat = facilityMat('#64748b', 0.55, 0.45);
    const grilleMat = facilityMat('#1e293b', 0.4, 0.7);
    const trimMat = facilityMat(accent, 0.4, 0.35);
    return (
        <group position={[0, y, 0]}>
            <mesh position={[0, 0.22, 0]} material={FACILITY_SLATE} castShadow>
                <boxGeometry args={[bodyW + 0.5, 0.44, bodyD + 0.5]} />
            </mesh>
            {[-offsetX, offsetX].map((ux, idx) => (
                <group key={`hvac-${idx}`} position={[ux, 0.85, -bodyD * 0.12]}>
                    <mesh material={hvacMat} castShadow>
                        <boxGeometry args={[unitW, 0.85, unitD]} />
                    </mesh>
                    <mesh position={[0, 0.44, 0]} material={grilleMat}>
                        <cylinderGeometry args={[Math.min(unitW, unitD) * 0.32, Math.min(unitW, unitD) * 0.32, 0.06, 12]} />
                    </mesh>
                </group>
            ))}
            {tall && (
                <group position={[0, 1.0, 0]}>
                    <mesh position={[0, 0.5, 0]} material={trimMat} castShadow>
                        <boxGeometry args={[Math.min(8, bodyW * 0.42), 1.0, Math.min(8, bodyD * 0.42)]} />
                    </mesh>
                    {[-Math.min(3.5, bodyW * 0.18), Math.min(3.5, bodyW * 0.18)].map((bx) => (
                        <mesh key={`bcn-${bx}`} position={[bx, 1.25, 0]} material={beaconMat}>
                            <sphereGeometry args={[0.24, 8, 8]} />
                        </mesh>
                    ))}
                </group>
            )}
        </group>
    );
}

export function EntrancePlanterPair({
    spanX,
    z,
    leafColor = '#3f6b3a',
}: {
    spanX: number;
    z: number;
    leafColor?: string;
}) {
    const leafMat = facilityMat(leafColor, 0.88, 0.02);
    const lampMat = facilityMat('#fef3c7', 0.25, 0.1, '#fbbf24', 1.1);
    return (
        <group>
            {[-spanX, spanX].map((px, idx) => (
                <group key={`pl-${idx}`} position={[px, 0, z]}>
                    <mesh position={[0, 0.36, 0]} material={FACILITY_STONE} castShadow receiveShadow>
                        <boxGeometry args={[1.55, 0.72, 0.95]} />
                    </mesh>
                    <mesh position={[0, 0.95, 0]} material={leafMat} castShadow>
                        <sphereGeometry args={[0.56, 10, 8]} />
                    </mesh>
                    <mesh position={[px < 0 ? 1.15 : -1.15, 0.42, 0.35]} material={FACILITY_TRIM} castShadow>
                        <cylinderGeometry args={[0.1, 0.12, 0.84, 8]} />
                    </mesh>
                    <mesh position={[px < 0 ? 1.15 : -1.15, 0.88, 0.35]} material={lampMat}>
                        <sphereGeometry args={[0.12, 8, 6]} />
                    </mesh>
                </group>
            ))}
        </group>
    );
}
