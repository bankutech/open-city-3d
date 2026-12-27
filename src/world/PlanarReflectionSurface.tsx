import { MeshReflectorMaterial } from '@react-three/drei';
import { useGameStore } from '../store/useGameStore';
import { detectSoftwareGl } from '../utils/glCaps';

/**
 * Tiered planar wet-surface reflection sheet over the downtown plaza/boulevard.
 * Renders real mirror reflections of skyscrapers, streetlights, and sky when
 * reflections are enabled on HIGH/ULTRA and the streets are wet (rain/storm).
 * Completely disabled on LOW, MEDIUM, dry clear days, and software GL.
 */
export function PlanarReflectionSurface() {
    const quality = useGameStore((s) => s.quality);
    const reflectionsEnabled = useGameStore((s) => s.reflectionsEnabled);
    const wetness = useGameStore((s) => s.wetness);
    const isSoftGl = detectSoftwareGl();

    const active =
        !isSoftGl &&
        reflectionsEnabled &&
        (quality === 'HIGH' || quality === 'ULTRA') &&
        wetness > 0.35;

    if (!active) return null;

    const resolution = quality === 'ULTRA' ? 512 : 256;
    const wetBlend = Math.min(1, (wetness - 0.35) / 0.65);

    return (
        <mesh
            name="freecity.planar-reflection-surface"
            position={[0, 0.068, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={2}
        >
            <planeGeometry args={[320, 320]} />
            <MeshReflectorMaterial
                resolution={resolution}
                blur={quality === 'ULTRA' ? [180, 64] : [120, 48]}
                mixBlur={0.65}
                mixStrength={0.55 + wetBlend * 0.9}
                roughness={0.14}
                metalness={0.55}
                mirror={0.45 + wetBlend * 0.3}
                color="#1c2635"
                transparent
                opacity={0.18 + wetBlend * 0.24}
                depthWrite={false}
            />
        </mesh>
    );
}
