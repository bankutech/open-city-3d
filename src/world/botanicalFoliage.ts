import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let cachedLeafCardTex: THREE.CanvasTexture | null = null;

/**
 * Generates a high-detail 256×256 alpha-cutout botanical leaf-cluster texture:
 * layered ovate leaves with midribs, dark interior occlusion, and sunlit tips.
 */
export function getBotanicalLeafCardTexture(): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    if (cachedLeafCardTex) return cachedLeafCardTex;

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, size, size);

    // Subtle central woody twig inside the leaf spray.
    ctx.strokeStyle = '#3b2b1e';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.94);
    ctx.quadraticCurveTo(size * 0.48, size * 0.55, size * 0.52, size * 0.14);
    ctx.stroke();

    // Deterministic seeded leaf spray (34 overlapping botanical leaves).
    let seed = 9187;
    const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };

    const drawLeaf = (
        cx: number,
        cy: number,
        rx: number,
        ry: number,
        angle: number,
        shade: number,
    ) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        const r = Math.round(38 + shade * 46);
        const g = Math.round(78 + shade * 68);
        const b = Math.round(30 + shade * 28);
        const grad = ctx.createLinearGradient(0, -ry, 0, ry);
        grad.addColorStop(0, `rgb(${Math.min(255, r + 24)},${Math.min(255, g + 28)},${Math.min(255, b + 12)})`);
        grad.addColorStop(0.55, `rgb(${r},${g},${b})`);
        grad.addColorStop(1, `rgb(${Math.max(12, r - 18)},${Math.max(24, g - 22)},${Math.max(10, b - 10)})`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, -ry);
        ctx.bezierCurveTo(rx, -ry * 0.45, rx * 0.95, ry * 0.55, 0, ry);
        ctx.bezierCurveTo(-rx * 0.95, ry * 0.55, -rx, -ry * 0.45, 0, -ry);
        ctx.closePath();
        ctx.fill();

        // Faint midrib vein.
        ctx.strokeStyle = `rgba(${Math.min(255, r + 35)},${Math.min(255, g + 42)},${Math.min(255, b + 16)},0.45)`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -ry * 0.78);
        ctx.lineTo(0, ry * 0.85);
        ctx.stroke();
        ctx.restore();
    };

    for (let i = 0; i < 38; i++) {
        const ring = i < 12 ? 0.25 : i < 26 ? 0.55 : 0.82;
        const theta = rand() * Math.PI * 2;
        const dist = ring * 82 + (rand() - 0.5) * 26;
        const cx = size * 0.5 + Math.cos(theta) * dist;
        const cy = size * 0.48 + Math.sin(theta) * dist * 0.92;
        const rx = 16 + rand() * 14;
        const ry = 26 + rand() * 20;
        const angle = theta + Math.PI * 0.5 + (rand() - 0.5) * 0.9;
        const shade = Math.max(0.08, Math.min(1, 0.25 + ring * 0.65 + (1 - cy / size) * 0.25 + (rand() - 0.5) * 0.2));
        drawLeaf(cx, cy, rx, ry, angle, shade);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    cachedLeafCardTex = tex;
    return tex;
}

/**
 * Builds an organic multi-branch crossed leaf-card oak crown (zero spheres or
 * faceted crystals). Each cluster is placed at realistic fork tips around the
 * trunk with gentle outward tilt and vertex-color interior occlusion.
 */
export function createOakLeafCardCanopyGeometry(): THREE.BufferGeometry {
    const clusters: readonly [number, number, number, number, number][] = [
        // [x, y, z, scale, shade]
        [0, 1.35, 0, 2.75, 1.0],
        [-1.65, 0.45, 0.85, 2.45, 0.86],
        [1.55, 0.5, -0.8, 2.5, 0.9],
        [0.65, 0.72, 1.5, 2.35, 0.92],
        [-0.75, 0.68, -1.45, 2.3, 0.84],
        [-1.35, -0.15, -0.55, 2.15, 0.72],
        [1.25, -0.1, 0.95, 2.2, 0.78],
        [0, -0.35, 0, 2.4, 0.62],
        [0.25, 1.95, 0.2, 2.1, 1.05],
    ];

    const parts: THREE.BufferGeometry[] = [];
    const color = new THREE.Color();

    for (let ci = 0; ci < clusters.length; ci++) {
        const [cx, cy, cz, scale, shade] = clusters[ci];
        // 3 crossed angled cards per cluster so foliage stays full from every angle.
        for (let k = 0; k < 3; k++) {
            const g = new THREE.PlaneGeometry(scale, scale, 2, 2);
            // Subtle organic arch so leaf cards aren't razor-flat.
            const pos = g.attributes.position;
            for (let vi = 0; vi < pos.count; vi++) {
                const vx = pos.getX(vi);
                const vy = pos.getY(vi);
                pos.setZ(vi, -(vx * vx + vy * vy) * 0.08);
            }
            g.rotateX(-0.35 + k * 0.42);
            g.rotateY((ci * 0.9 + k * Math.PI) / 3);
            g.translate(cx, cy, cz);
            g.computeVertexNormals();

            const ni = g.index ? g.toNonIndexed() : g;
            const cArr = new Float32Array(ni.attributes.position.count * 3);
            color.setRGB(shade, shade, shade);
            for (let vi = 0; vi < ni.attributes.position.count; vi++) {
                cArr[vi * 3] = color.r;
                cArr[vi * 3 + 1] = color.g;
                cArr[vi * 3 + 2] = color.b;
            }
            ni.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
            parts.push(ni);
            if (ni !== g) g.dispose();
        }
    }

    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged ?? new THREE.PlaneGeometry(2.5, 2.5);
}
