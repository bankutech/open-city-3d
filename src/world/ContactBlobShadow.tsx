import { useMemo } from 'react';
import * as THREE from 'three';

let sharedBlobTexture: THREE.CanvasTexture | null = null;

function getBlobShadowTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    if (sharedBlobTexture) return sharedBlobTexture;
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
    grad.addColorStop(0.0, 'rgba(4, 7, 14, 0.72)');
    grad.addColorStop(0.45, 'rgba(4, 7, 14, 0.42)');
    grad.addColorStop(0.78, 'rgba(4, 7, 14, 0.14)');
    grad.addColorStop(1.0, 'rgba(4, 7, 14, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    sharedBlobTexture = tex;
    return tex;
}

export interface ContactBlobShadowProps {
    width?: number;
    depth?: number;
    opacity?: number;
    yOffset?: number;
    visible?: boolean;
}

/**
 * Lightweight grounded contact shadow for entities (player, vehicles, props).
 * Uses a single shared 64×64 radial canvas texture with zero extra render passes,
 * keeping characters and tyres visually planted even on LOW quality (directional
 * shadows disabled) or inside building shadows.
 */
export function ContactBlobShadow({
    width = 1.0,
    depth = 1.0,
    opacity = 0.58,
    yOffset = 0.03,
    visible = true,
}: ContactBlobShadowProps) {
    const map = useMemo(() => getBlobShadowTexture(), []);
    if (!visible || !map) return null;
    return (
        <mesh
            position={[0, yOffset, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={1}
            frustumCulled={false}
        >
            <planeGeometry args={[width, depth]} />
            <meshBasicMaterial
                map={map}
                transparent
                opacity={opacity}
                depthWrite={false}
                polygonOffset
                polygonOffsetFactor={-1}
                polygonOffsetUnits={-2}
            />
        </mesh>
    );
}
