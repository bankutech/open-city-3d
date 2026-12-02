import type { CarryItemKind } from '../cityLife/worldSimulation';

export function ShoppingBasketMesh() {
    return (
        <group>
            <mesh position={[0, -0.09, 0]} castShadow>
                <boxGeometry args={[0.24, 0.16, 0.34]} />
                <meshStandardMaterial color="#f59e0b" roughness={0.48} />
            </mesh>
            <mesh position={[0, 0.02, -0.05]}>
                <boxGeometry args={[0.08, 0.1, 0.08]} />
                <meshStandardMaterial color="#16a34a" roughness={0.65} />
            </mesh>
            <mesh position={[0.05, 0.02, 0.06]}>
                <boxGeometry args={[0.08, 0.12, 0.08]} />
                <meshStandardMaterial color="#dc2626" roughness={0.5} />
            </mesh>
            <mesh position={[-0.05, 0.03, 0.04]}>
                <cylinderGeometry args={[0.035, 0.035, 0.14, 8]} />
                <meshStandardMaterial color="#38bdf8" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.03, 0]}>
                <boxGeometry args={[0.26, 0.02, 0.025]} />
                <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
            </mesh>
        </group>
    );
}

export function ShoppingBagMesh({ variant = 0 }: { variant?: number }) {
    return (
        <group>
            <mesh position={[0, -0.14, 0]} castShadow>
                <boxGeometry args={[0.14, 0.28, 0.24]} />
                <meshStandardMaterial color={variant === 0 ? '#d97706' : '#0284c7'} roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.02, -0.04]}>
                <boxGeometry args={[0.08, 0.08, 0.08]} />
                <meshStandardMaterial color="#22c55e" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.04, 0.04]}>
                <cylinderGeometry args={[0.03, 0.03, 0.1, 8]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.03, 0]}>
                <boxGeometry args={[0.02, 0.08, 0.14]} />
                <meshStandardMaterial color="#78350f" roughness={0.8} />
            </mesh>
        </group>
    );
}

export function ShoppingTrolleyMesh() {
    return (
        <group>
            <mesh position={[0, 0.62, 0.34]} castShadow>
                <boxGeometry args={[0.46, 0.34, 0.56]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.78} roughness={0.28} />
            </mesh>
            <mesh position={[-0.08, 0.82, 0.28]}>
                <boxGeometry args={[0.14, 0.14, 0.16]} />
                <meshStandardMaterial color="#16a34a" roughness={0.65} />
            </mesh>
            <mesh position={[0.1, 0.84, 0.38]}>
                <cylinderGeometry args={[0.045, 0.045, 0.18, 8]} />
                <meshStandardMaterial color="#0284c7" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.82, 0.46]}>
                <boxGeometry args={[0.16, 0.12, 0.12]} />
                <meshStandardMaterial color="#f59e0b" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.9, 0.04]} castShadow>
                <boxGeometry args={[0.48, 0.04, 0.04]} />
                <meshStandardMaterial color="#ef4444" roughness={0.4} />
            </mesh>
            {[-0.21, 0.21].map((lx) => (
                <group key={lx}>
                    <mesh position={[lx, 0.68, 0.06]} rotation={[-0.25, 0, 0]}>
                        <boxGeometry args={[0.03, 0.46, 0.03]} />
                        <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.3} />
                    </mesh>
                    {[0.12, 0.56].map((wz) => (
                        <group key={wz} position={[lx, 0.07, wz]}>
                            <mesh rotation={[0, 0, Math.PI / 2]}>
                                <cylinderGeometry args={[0.06, 0.06, 0.03, 10]} />
                                <meshStandardMaterial color="#0f172a" roughness={0.8} />
                            </mesh>
                            <mesh position={[0, 0.18, 0]}>
                                <boxGeometry args={[0.03, 0.36, 0.03]} />
                                <meshStandardMaterial color="#94a3b8" metalness={0.75} />
                            </mesh>
                        </group>
                    ))}
                </group>
            ))}
        </group>
    );
}

export function CafeCupMesh() {
    return (
        <group>
            <mesh position={[0, -0.04, 0]} castShadow>
                <cylinderGeometry args={[0.042, 0.032, 0.14, 10]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.35} />
            </mesh>
            <mesh position={[0, -0.04, 0]}>
                <cylinderGeometry args={[0.044, 0.041, 0.055, 10]} />
                <meshStandardMaterial color="#92400e" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.035, 0]}>
                <cylinderGeometry args={[0.045, 0.045, 0.018, 10]} />
                <meshStandardMaterial color="#1e293b" roughness={0.4} />
            </mesh>
        </group>
    );
}

export function HandCarryProp({ kind }: { kind: CarryItemKind }) {
    if (kind === 'none' || kind === 'trolley') return null;
    if (kind === 'basket') return <ShoppingBasketMesh />;
    if (kind === 'bags') return <ShoppingBagMesh variant={0} />;
    if (kind === 'coffee') return <CafeCupMesh />;
    if (kind === 'guidebook') {
        return (
            <mesh position={[0, -0.04, 0]} castShadow>
                <boxGeometry args={[0.14, 0.18, 0.03]} />
                <meshStandardMaterial color="#fbbf24" roughness={0.5} />
            </mesh>
        );
    }
    if (kind === 'tray') {
        return (
            <group position={[0, -0.02, 0.1]}>
                <mesh castShadow>
                    <boxGeometry args={[0.32, 0.025, 0.24]} />
                    <meshStandardMaterial color="#1e293b" roughness={0.45} />
                </mesh>
                <mesh position={[-0.06, 0.05, 0]}>
                    <cylinderGeometry args={[0.04, 0.03, 0.08, 10]} />
                    <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
                </mesh>
                <mesh position={[0.06, 0.04, 0]}>
                    <cylinderGeometry args={[0.055, 0.055, 0.04, 10]} />
                    <meshStandardMaterial color="#f59e0b" roughness={0.6} />
                </mesh>
            </group>
        );
    }
    return null;
}
