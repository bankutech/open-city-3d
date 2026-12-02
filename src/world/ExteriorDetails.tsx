import { useMemo } from 'react';
import * as THREE from 'three';
import { FACILITY_GREEN as GREEN, FACILITY_SLATE as SLATE, FACILITY_STONE as STONE, FACILITY_TRIM as TRIM, FACILITY_WHITE as WHITE, facilityMat as mat } from './facilityDoorways';

export function PatioTableSet({ x, y = 0, z, umbrellaColor = '#b91c1c' }: {
    x: number;
    y?: number;
    z: number;
    umbrellaColor?: string;
}) {
    const wood = mat('#7c4a2d', 0.72, 0.05);
    const steel = mat('#334155', 0.45, 0.65);
    const fab = mat(umbrellaColor, 0.78, 0.02);
    return (
        <group position={[x, y, z]}>
            <mesh position={[0, 0.74, 0]} castShadow receiveShadow material={wood}>
                <cylinderGeometry args={[0.72, 0.72, 0.08, 16]} />
            </mesh>
            <mesh position={[0, 0.37, 0]} castShadow material={steel}>
                <cylinderGeometry args={[0.07, 0.14, 0.74, 10]} />
            </mesh>
            {[-0.95, 0.95].map((cx) => (
                <mesh key={cx} position={[cx, 0.44, 0]} castShadow material={wood}>
                    <boxGeometry args={[0.45, 0.08, 0.45]} />
                </mesh>
            ))}
            <mesh position={[0, 1.55, 0]} castShadow material={steel}>
                <cylinderGeometry args={[0.035, 0.035, 2.15, 8]} />
            </mesh>
            <mesh position={[0, 2.48, 0]} castShadow material={fab}>
                <coneGeometry args={[1.28, 0.62, 8]} />
            </mesh>
        </group>
    );
}

export function CompoundWallRun({ x0, z0, x1, z1, height = 2.1, thickness = 0.28, color = '#d6dbe2', capColor = '#3b4250' }: {
    x0: number;
    z0: number;
    x1: number;
    z1: number;
    height?: number;
    thickness?: number;
    color?: string;
    capColor?: string;
}) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return null;
    const yaw = Math.atan2(dx, dz);
    const wallM = mat(color, 0.85, 0.04);
    const capM = mat(capColor, 0.55, 0.2);
    return (
        <group position={[(x0 + x1) / 2, 0, (z0 + z1) / 2]} rotation={[0, yaw, 0]}>
            <mesh position={[0, height / 2, 0]} castShadow receiveShadow material={wallM}>
                <boxGeometry args={[thickness, height, len]} />
            </mesh>
            <mesh position={[0, height + 0.07, 0]} castShadow material={capM}>
                <boxGeometry args={[thickness + 0.08, 0.14, len + 0.08]} />
            </mesh>
        </group>
    );
}

export function LakesideParkLandscape({ x, z, w, d }: {
    x: number;
    z: number;
    w: number;
    d: number;
}) {
    const timber = mat('#7c4a2d', 0.72, 0.05);
    const pathStone = mat('#c7beae', 0.88, 0.02);
    const copperRoof = mat('#2f6f62', 0.45, 0.35);
    const iron = mat('#1e293b', 0.4, 0.75);
    const lampGlow = mat('#fef3c7', 0.2, 0.1, '#fde047', 1.4);
    const shrub = mat('#2f6635', 0.88, 0);
    const water = mat('#23648e', 0.16, 0.15, undefined, 0.92);

    const trees: [number, number, number][] = [
        [-20, -10, 1.15],
        [-14, 11, 1.0],
        [20, -9, 1.2],
        [22, 10, 1.1],
        [-22, 6, 0.95],
        [-6, -12, 1.1],
        [6, 13, 1.05],
    ];

    return (
        <group position={[x, 0, z]}>
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={GREEN}>
                <planeGeometry args={[w, d]} />
            </mesh>
            <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={pathStone}>
                <planeGeometry args={[w - 6, 3.2]} />
            </mesh>
            <mesh position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={pathStone}>
                <planeGeometry args={[3.2, d - 2]} />
            </mesh>

            <mesh position={[10, 0.07, 4]} rotation={[-Math.PI / 2, 0, 0]} material={STONE}>
                <ringGeometry args={[8.2, 9.1, 32]} />
            </mesh>
            <mesh position={[10, 0.08, 4]} rotation={[-Math.PI / 2, 0, 0]} material={water}>
                <circleGeometry args={[8.3, 32]} />
            </mesh>
            <mesh position={[1.5, 0.24, 4]} castShadow receiveShadow material={timber}>
                <boxGeometry args={[6.2, 0.2, 2.8]} />
            </mesh>
            {[-1.2, 1.2].map((pz) => (
                <mesh key={`pier-${pz}`} position={[-1.0, 0.45, 4 + pz]} castShadow material={timber}>
                    <cylinderGeometry args={[0.14, 0.14, 0.9, 8]} />
                </mesh>
            ))}

            <group position={[-10, 0.12, -2]}>
                <mesh position={[0, 0.15, 0]} receiveShadow castShadow material={pathStone}>
                    <cylinderGeometry args={[4.4, 4.7, 0.3, 8]} />
                </mesh>
                {Array.from({ length: 6 }, (_, i) => {
                    const a = (i / 6) * Math.PI * 2;
                    return (
                        <mesh key={i} position={[Math.cos(a) * 3.6, 1.85, Math.sin(a) * 3.6]} castShadow material={WHITE}>
                            <cylinderGeometry args={[0.14, 0.16, 3.4, 10]} />
                        </mesh>
                    );
                })}
                <mesh position={[0, 4.15, 0]} castShadow material={copperRoof}>
                    <coneGeometry args={[4.9, 2.0, 8]} />
                </mesh>
            </group>

            {[-12, 4].map((bx) => (
                <group key={`bench-${bx}`} position={[bx, 0.1, -3.2]}>
                    <mesh position={[0, 0.42, 0]} castShadow material={timber}>
                        <boxGeometry args={[2.4, 0.12, 0.65]} />
                    </mesh>
                    <mesh position={[0, 0.72, 0.26]} castShadow material={timber}>
                        <boxGeometry args={[2.4, 0.45, 0.08]} />
                    </mesh>
                    {[-0.95, 0.95].map((lx) => (
                        <mesh key={lx} position={[lx, 0.22, 0]} material={iron}>
                            <boxGeometry args={[0.12, 0.44, 0.58]} />
                        </mesh>
                    ))}
                </group>
            ))}

            {[-16, -2.5, 2.5, 16].map((lx) => (
                <group key={`plamp-${lx}`} position={[lx, 0, -d * 0.45]}>
                    <mesh position={[0, 1.85, 0]} castShadow material={iron}>
                        <cylinderGeometry args={[0.08, 0.12, 3.7, 8]} />
                    </mesh>
                    <mesh position={[0, 3.85, 0]} material={lampGlow}>
                        <sphereGeometry args={[0.26, 10, 8]} />
                    </mesh>
                </group>
            ))}

            {[-3.2, 3.2].map((ax) => (
                <mesh key={`arch-${ax}`} position={[ax, 2.1, -d * 0.5 + 0.6]} castShadow material={STONE}>
                    <boxGeometry args={[0.9, 4.2, 0.9]} />
                </mesh>
            ))}
            <mesh position={[0, 4.3, -d * 0.5 + 0.6]} castShadow material={iron}>
                <boxGeometry args={[7.4, 0.35, 0.7]} />
            </mesh>

            {trees.map(([tx, tz, sc], idx) => (
                <group key={`ptree-${idx}`} position={[tx, 0, tz]} scale={sc}>
                    <mesh position={[0, 1.5, 0]} castShadow material={timber}>
                        <cylinderGeometry args={[0.24, 0.34, 3.0, 8]} />
                    </mesh>
                    <mesh position={[0, 3.6, 0]} castShadow material={shrub}>
                        <sphereGeometry args={[1.95, 14, 12]} />
                    </mesh>
                    <mesh position={[0.9, 4.1, 0.4]} castShadow material={mat('#3f7a44', 0.88)}>
                        <sphereGeometry args={[1.25, 10, 10]} />
                    </mesh>
                </group>
            ))}
        </group>
    );
}

export function WaterTankTowerStructure({ name, localW, localD, h = 28, wallMat, accentMat }: {
    name: string;
    localW: number;
    localD: number;
    h?: number;
    wallMat: THREE.Material;
    accentMat: THREE.Material;
}) {
    const concrete = mat('#b8bec7', 0.85, 0.05);
    const pipe = mat('#0284c7', 0.35, 0.7);
    const safety = mat('#f59e0b', 0.45, 0.2);
    const fence = mat('#64748b', 0.55, 0.6);
    const halfW = localW * 0.48;
    const halfD = localD * 0.48;
    const yScale = Math.min(1, (h - 0.1) / 28.6);
    const gateHalf = Math.min(3.2, Math.max(2.6, localW * 0.14));
    const houseW = Math.min(6.4, localW * 0.24);
    const houseD = 4.6;
    const houseZ = halfD - 2.3 - houseD * 0.5;

    return (
        <group>
            <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={STONE}>
                <planeGeometry args={[localW - 0.6, localD - 0.6]} />
            </mesh>
            <CompoundWallRun x0={-halfW} z0={-halfD} x1={halfW} z1={-halfD} height={1.8} thickness={0.14} color="#64748b" capColor="#f59e0b" />
            <CompoundWallRun x0={-halfW} z0={-halfD} x1={-halfW} z1={halfD} height={1.8} thickness={0.14} color="#64748b" capColor="#f59e0b" />
            <CompoundWallRun x0={halfW} z0={-halfD} x1={halfW} z1={halfD} height={1.8} thickness={0.14} color="#64748b" capColor="#f59e0b" />
            <CompoundWallRun x0={-halfW} z0={halfD} x1={-gateHalf} z1={halfD} height={1.8} thickness={0.14} color="#64748b" capColor="#f59e0b" />
            <CompoundWallRun x0={gateHalf} z0={halfD} x1={halfW} z1={halfD} height={1.8} thickness={0.14} color="#64748b" capColor="#f59e0b" />

            <group scale={[1, yScale, 1]}>
                {Array.from({ length: 6 }, (_, i) => {
                    const ang = (i / 6) * Math.PI * 2;
                    return (
                        <mesh key={`leg-${i}`} position={[Math.cos(ang) * 5.6, 9.5, Math.sin(ang) * 5.6]} material={concrete} castShadow>
                            <cylinderGeometry args={[0.48, 0.64, 19, 12]} />
                        </mesh>
                    );
                })}
                {[6.2, 12.6, 18.2].map((ry) => (
                    <mesh key={`ring-${ry}`} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]} material={concrete} castShadow>
                        <torusGeometry args={[5.6, 0.34, 8, 24]} />
                    </mesh>
                ))}

                <mesh position={[0, 9.8, 0]} material={pipe} castShadow>
                    <cylinderGeometry args={[0.62, 0.68, 19.6, 14]} />
                </mesh>
                <mesh position={[1.4, 9.6, 0]} material={fence} castShadow>
                    <cylinderGeometry args={[0.28, 0.28, 19.2, 10]} />
                </mesh>
                <mesh position={[2.8, 9.8, -3.6]} material={safety} castShadow>
                    <boxGeometry args={[0.65, 19.6, 0.65]} />
                </mesh>

                <mesh position={[0, 18.5, 0]} material={concrete} castShadow>
                    <cylinderGeometry args={[8.2, 5.8, 2.2, 24]} />
                </mesh>
                <mesh position={[0, 22.8, 0]} material={wallMat} castShadow receiveShadow>
                    <cylinderGeometry args={[8.7, 8.2, 7.6, 24]} />
                </mesh>
                <mesh position={[0, 19.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={safety}>
                    <torusGeometry args={[9.1, 0.16, 8, 28]} />
                </mesh>
                <mesh position={[0, 27.4, 0]} material={accentMat} castShadow>
                    <coneGeometry args={[9.0, 2.4, 24]} />
                </mesh>
                <mesh position={[0, 22.8, 8.85]} material={mat('#0f172a', 0.4, 0.3)}>
                    <planeGeometry args={[11, 1.8]} />
                </mesh>
                <SubstationWarningPlaque text={name} x={0} y={22.8} z={8.88} bg="#0f172a" fg="#38bdf8" w={10.8} h={1.7} />
            </group>

            <mesh position={[0, 2.0, houseZ]} material={concrete} castShadow receiveShadow>
                <boxGeometry args={[houseW, 4.0, houseD]} />
            </mesh>
            <mesh position={[0, 4.1, houseZ]} material={fence} castShadow>
                <boxGeometry args={[houseW + 0.3, 0.25, houseD + 0.3]} />
            </mesh>
            <mesh position={[0, 1.65, houseZ + houseD * 0.5 + 0.04]} material={SLATE}>
                <boxGeometry args={[2.8, 3.3, 0.1]} />
            </mesh>
            <mesh position={[-houseW * 0.5 - 1.2, 1.2, houseZ]} rotation={[0, 0, Math.PI / 2]} material={pipe}>
                <cylinderGeometry args={[0.22, 0.22, 2.4, 10]} />
            </mesh>
        </group>
    );
}

export function SubstationCompoundStructure({ name, localW, localD, h = 12, accentMat }: {
    name: string;
    localW: number;
    localD: number;
    h?: number;
    accentMat: THREE.Material;
}) {
    const gravel = mat('#4f5660', 0.96, 0);
    const hvCeramic = mat('#e2e8f0', 0.25, 0.15);
    const hazard = mat('#eab308', 0.4, 0.2, '#facc15', 0.25);
    const controlBrick = mat('#9ca3af', 0.85, 0.05);
    const halfW = localW * 0.48;
    const halfD = localD * 0.48;
    const gateHalf = Math.min(3.6, Math.max(2.6, localW * 0.14));
    const txSpan = Math.min(7.8, Math.max(4.6, (localW - 7) * 0.31));
    const txW = Math.min(4.4, (localW - 7) * 0.19);
    const txZ = -halfD * 0.42;
    const gantryY = Math.min(9.6, h - 0.6);
    const gantrySpan = Math.min(9.5, halfW - 1.6);
    const ctrlW = Math.min(11, localW - 6);
    const ctrlD = Math.min(5.0, Math.max(3.6, localD * 0.22));
    const ctrlZ = halfD - 2.3 - ctrlD * 0.5;

    return (
        <group>
            <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={gravel} receiveShadow>
                <planeGeometry args={[localW - 0.6, localD - 0.6]} />
            </mesh>
            <CompoundWallRun x0={-halfW} z0={-halfD} x1={halfW} z1={-halfD} height={2.4} thickness={0.14} color="#475569" capColor="#eab308" />
            <CompoundWallRun x0={-halfW} z0={-halfD} x1={-halfW} z1={halfD} height={2.4} thickness={0.14} color="#475569" capColor="#eab308" />
            <CompoundWallRun x0={halfW} z0={-halfD} x1={halfW} z1={halfD} height={2.4} thickness={0.14} color="#475569" capColor="#eab308" />
            <CompoundWallRun x0={-halfW} z0={halfD} x1={-gateHalf} z1={halfD} height={2.4} thickness={0.14} color="#475569" capColor="#eab308" />
            <CompoundWallRun x0={gateHalf} z0={halfD} x1={halfW} z1={halfD} height={2.4} thickness={0.14} color="#475569" capColor="#eab308" />

            {[-txSpan, 0, txSpan].map((tx) => (
                <group key={tx} position={[tx, 0, txZ]}>
                    <mesh position={[0, 0.18, 0]} material={STONE} receiveShadow>
                        <boxGeometry args={[txW + 1.2, 0.36, 5.4]} />
                    </mesh>
                    <mesh position={[0, 2.0, 0]} material={SLATE} castShadow>
                        <boxGeometry args={[txW, 3.6, 4.2]} />
                    </mesh>
                    {[-txW * 0.52, txW * 0.52].map((fx) => (
                        <mesh key={fx} position={[fx, 1.9, 0]} material={TRIM} castShadow>
                            <boxGeometry args={[0.3, 2.6, 3.4]} />
                        </mesh>
                    ))}
                    {[-txW * 0.25, 0, txW * 0.25].map((bx) => (
                        <mesh key={bx} position={[bx, 4.5, 0]} material={hvCeramic} castShadow>
                            <cylinderGeometry args={[0.18, 0.26, 1.4, 10]} />
                        </mesh>
                    ))}
                </group>
            ))}

            {[-gantrySpan, gantrySpan].map((gx) => (
                <mesh key={gx} position={[gx, gantryY * 0.5, -halfD + 1.6]} material={TRIM} castShadow>
                    <boxGeometry args={[0.5, gantryY, 0.5]} />
                </mesh>
            ))}
            <mesh position={[0, gantryY - 0.4, -halfD + 1.6]} material={TRIM} castShadow>
                <boxGeometry args={[gantrySpan * 2 + 1.2, 0.5, 0.5]} />
            </mesh>
            {[-txSpan, 0, txSpan].map((lx) => (
                <mesh key={lx} position={[lx, gantryY - 1.5, -halfD * 0.62]} material={accentMat}>
                    <boxGeometry args={[0.12, 0.12, Math.max(2.4, halfD * 0.35)]} />
                </mesh>
            ))}

            <mesh position={[0, 2.2, ctrlZ]} material={controlBrick} castShadow receiveShadow>
                <boxGeometry args={[ctrlW, 4.4, ctrlD]} />
            </mesh>
            <mesh position={[0, 4.5, ctrlZ]} material={TRIM} castShadow>
                <boxGeometry args={[ctrlW + 0.4, 0.35, ctrlD + 0.4]} />
            </mesh>
            <mesh position={[0, 1.65, ctrlZ + ctrlD * 0.5 + 0.05]} material={SLATE}>
                <boxGeometry args={[2.8, 3.3, 0.1]} />
            </mesh>
            <mesh position={[ctrlW * 0.28, 2.2, ctrlZ + ctrlD * 0.5 + 0.06]} material={hazard}>
                <boxGeometry args={[Math.min(3.2, ctrlW * 0.25), 0.75, 0.08]} />
            </mesh>
            <SubstationWarningPlaque text={`DANGER HIGH VOLTAGE · ${name}`} x={0} y={3.85} z={ctrlZ + ctrlD * 0.5 + 0.12} bg="#422006" fg="#facc15" w={Math.min(10.4, ctrlW - 0.8)} h={1.0} />
        </group>
    );
}

export function ChildrenPlaygroundPark({ name, localW, localD }: {
    name: string;
    localW: number;
    localD: number;
}) {
    const sandEpdm = mat('#e09f5a', 0.9, 0);
    const blueEpdm = mat('#2563eb', 0.88, 0);
    const redPlay = mat('#dc2626', 0.45, 0.15);
    const yellowPlay = mat('#facc15', 0.4, 0.15);
    const wood = mat('#8b5a2b', 0.72, 0.05);
    const fence = mat('#cbd5e1', 0.6, 0.25);
    const halfW = localW * 0.47;
    const halfD = localD * 0.47;

    return (
        <group>
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={GREEN} receiveShadow>
                <planeGeometry args={[localW - 1.2, localD - 1.2]} />
            </mesh>
            <mesh position={[-5.2, 0.06, -1.5]} rotation={[-Math.PI / 2, 0, 0]} material={sandEpdm} receiveShadow>
                <planeGeometry args={[12.5, 13]} />
            </mesh>
            <mesh position={[7.0, 0.06, 1.5]} rotation={[-Math.PI / 2, 0, 0]} material={blueEpdm} receiveShadow>
                <planeGeometry args={[10.5, 11.5]} />
            </mesh>
            <mesh position={[0, 0.07, 7.5]} rotation={[-Math.PI / 2, 0, 0]} material={STONE} receiveShadow>
                <planeGeometry args={[localW - 4, 2.8]} />
            </mesh>

            <CompoundWallRun x0={-halfW} z0={-halfD} x1={halfW} z1={-halfD} height={1.15} thickness={0.14} color="#f8fafc" capColor="#38bdf8" />
            <CompoundWallRun x0={-halfW} z0={-halfD} x1={-halfW} z1={halfD} height={1.15} thickness={0.14} color="#f8fafc" capColor="#38bdf8" />
            <CompoundWallRun x0={halfW} z0={-halfD} x1={halfW} z1={halfD} height={1.15} thickness={0.14} color="#f8fafc" capColor="#38bdf8" />
            <CompoundWallRun x0={-halfW} z0={halfD} x1={-2.6} z1={halfD} height={1.15} thickness={0.14} color="#f8fafc" capColor="#38bdf8" />
            <CompoundWallRun x0={2.6} z0={halfD} x1={halfW} z1={halfD} height={1.15} thickness={0.14} color="#f8fafc" capColor="#38bdf8" />

            <group position={[-6.0, 0, -2.0]}>
                <mesh position={[0, 2.0, 0]} material={wood} castShadow>
                    <boxGeometry args={[3.4, 4.0, 3.4]} />
                </mesh>
                <mesh position={[0, 4.6, 0]} rotation={[0, Math.PI / 4, 0]} material={redPlay} castShadow>
                    <coneGeometry args={[2.8, 1.6, 4]} />
                </mesh>
                <mesh position={[3.2, 1.35, 0]} rotation={[0, 0, -0.58]} material={yellowPlay} castShadow>
                    <boxGeometry args={[5.0, 0.24, 1.35]} />
                </mesh>
                <mesh position={[-2.6, 0.9, 0]} rotation={[0, 0, 0.45]} material={TRIM} castShadow>
                    <boxGeometry args={[2.8, 0.16, 1.2]} />
                </mesh>
            </group>

            <group position={[6.8, 0, 0]}>
                {[-3.4, 3.4].map((sx) => (
                    <mesh key={sx} position={[sx, 1.9, 0]} material={redPlay} castShadow>
                        <cylinderGeometry args={[0.14, 0.18, 3.8, 8]} />
                    </mesh>
                ))}
                <mesh position={[0, 3.75, 0]} rotation={[0, 0, Math.PI / 2]} material={blueEpdm} castShadow>
                    <cylinderGeometry args={[0.14, 0.14, 7.4, 10]} />
                </mesh>
                {[-1.5, 1.5].map((sx) => (
                    <group key={`sw-${sx}`} position={[sx, 0, 0]}>
                        <mesh position={[0, 2.3, 0]} material={fence}>
                            <boxGeometry args={[0.06, 2.8, 0.06]} />
                        </mesh>
                        <mesh position={[0, 0.85, 0]} material={yellowPlay} castShadow>
                            <boxGeometry args={[0.9, 0.12, 0.45]} />
                        </mesh>
                    </group>
                ))}
            </group>

            <group position={[7.0, 0, 5.0]}>
                <mesh position={[0, 0.45, 0]} material={redPlay} castShadow>
                    <cylinderGeometry args={[0.25, 0.32, 0.9, 10]} />
                </mesh>
                <mesh position={[0, 0.92, 0]} rotation={[0, 0, 0.18]} material={yellowPlay} castShadow>
                    <boxGeometry args={[3.8, 0.18, 0.45]} />
                </mesh>
            </group>

            {[-7.5, 7.5].map((bx) => (
                <mesh key={`pbench-${bx}`} position={[bx, 0.42, 8.6]} material={wood} castShadow>
                    <boxGeometry args={[2.8, 0.45, 0.72]} />
                </mesh>
            ))}

            <SubstationWarningPlaque text={name} x={0} y={2.4} z={halfD + 0.15} bg="#14532d" fg="#fde047" w={10} h={1.3} />
        </group>
    );
}

function SubstationWarningPlaque({ text, x, y, z, bg, fg, w, h }: {
    text: string;
    x: number;
    y: number;
    z: number;
    bg: string;
    fg: string;
    w: number;
    h: number;
}) {
    const tex = useMemo(() => {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 96;
        const ctx = c.getContext('2d');
        if (ctx) {
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.strokeStyle = fg;
            ctx.lineWidth = 4;
            ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
            ctx.fillStyle = fg;
            ctx.font = '700 32px "Oswald", "Arial Narrow", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text.toUpperCase().slice(0, 32), c.width / 2, c.height / 2 + 2, c.width - 24);
        }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
    }, [text, bg, fg]);

    return (
        <mesh position={[x, y, z]}>
            <planeGeometry args={[w, h]} />
            <meshStandardMaterial map={tex} emissive={fg} emissiveMap={tex} emissiveIntensity={0.3} />
        </mesh>
    );
}

export function OpenLocalMarketPavilion({ name, localW, localD }: {
    name: string;
    localW: number;
    localD: number;
}) {
    const stone = STONE;
    const timber = mat('#8b5a2b', 0.72, 0.05);
    const awningColors = ['#dc2626', '#16a34a', '#eab308', '#0284c7', '#ea580c', '#9333ea'];
    const crateColors = ['#f97316', '#22c55e', '#facc15', '#ef4444'];
    const stallX = [-localW * 0.3, 0, localW * 0.3];

    return (
        <group>
            <mesh position={[0, 0.08, 0]} material={stone} receiveShadow>
                <boxGeometry args={[localW - 1, 0.16, localD - 1]} />
            </mesh>
            {stallX.flatMap((sx) => [-localD * 0.38, localD * 0.38].map((sz) => (
                <mesh key={`col-${sx}-${sz}`} position={[sx, 2.5, sz]} material={TRIM} castShadow>
                    <cylinderGeometry args={[0.18, 0.22, 5.0, 8]} />
                </mesh>
            )))}
            <mesh position={[0, 5.05, 0]} material={mat('#1e293b', 0.55, 0.35)} castShadow>
                <boxGeometry args={[localW - 2.0, 0.35, localD - 2.6]} />
            </mesh>
            {stallX.map((sx, idx) => (
                <group key={`stall-${sx}`} position={[sx, 0, 0]}>
                    <mesh position={[0, 0.58, 0]} material={timber} castShadow receiveShadow>
                        <boxGeometry args={[localW * 0.2, 1.0, localD * 0.54]} />
                    </mesh>
                    {[-localD * 0.16, 0, localD * 0.16].map((cz, ci) => (
                        <mesh key={cz} position={[0, 1.25, cz]} material={mat(crateColors[(idx + ci) % crateColors.length], 0.75)} castShadow>
                            <boxGeometry args={[1.4, 0.45, 1.8]} />
                        </mesh>
                    ))}
                    <mesh position={[0, 2.7, 0]} rotation={[0, 0, 0.06]} material={mat(awningColors[idx % awningColors.length], 0.72)} castShadow>
                        <boxGeometry args={[localW * 0.26, 0.14, localD * 0.62]} />
                    </mesh>
                </group>
            ))}
            <SubstationWarningPlaque text={name} x={0} y={4.4} z={localD * 0.44} bg="#14532d" fg="#fde047" w={Math.min(14, localW - 4)} h={1.45} />
        </group>
    );
}
