import * as THREE from 'three';
import type { MeshStandardMaterial } from 'three';

/**
 * Shared micro-surface detail for the city's building materials.
 *
 * Facility geometry is generated from boxes and planes, so every face has a
 * 0..1 UV. Rather than try to author per-building texture sets, this module
 * produces four small, tiling PBR detail sets (concrete, stone, metal, glass)
 * that are shared by every material in the city. That keeps the texture count
 * at eight and still removes the "flat plastic" look: surfaces gain normal
 * relief, roughness break-up and the reflection response that goes with them.
 */

export type SurfaceKind = 'concrete' | 'stone' | 'metal' | 'glass';

interface SurfaceDetail {
    normalMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
    aoMap: THREE.CanvasTexture;
    normalScale: number;
    aoMapIntensity: number;
    envMapIntensity: number;
}

const TEX_SIZE = 256;

let cache: Record<SurfaceKind, SurfaceDetail> | null = null;

function makeCanvas(w: number, h: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
}

function rand(seed: number): number {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
}

function heightToNormal(height: Uint8ClampedArray, size: number, strength: number): THREE.CanvasTexture {
    const canvas = makeCanvas(size, size);
    const context = canvas.getContext('2d')!;
    const image = context.createImageData(size, size);
    const out = image.data;
    for (let y = 0; y < size; y++) {
        const ym = (y - 1 + size) % size;
        const yp = (y + 1) % size;
        for (let x = 0; x < size; x++) {
            const xm = (x - 1 + size) % size;
            const xp = (x + 1) % size;
            const l = height[(y * size + xm) * 4] / 255;
            const r = height[(y * size + xp) * 4] / 255;
            const u = height[(ym * size + x) * 4] / 255;
            const d = height[(yp * size + x) * 4] / 255;
            const dx = (l - r) * strength;
            const dy = (u - d) * strength;
            const inv = 1 / Math.hypot(dx, dy, 1);
            const i = (y * size + x) * 4;
            out[i] = Math.round((dx * inv * 0.5 + 0.5) * 255);
            out[i + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
            out[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
            out[i + 3] = 255;
        }
    }
    context.putImageData(image, 0, 0);
    return finalize(canvas, false, 4);
}

/** Derive a subtle ambient-occlusion map from a surface height field. */
function heightToAo(height: Uint8ClampedArray, size: number, strength: number, repeat: number): THREE.CanvasTexture {
    const canvas = makeCanvas(size, size);
    const context = canvas.getContext('2d')!;
    const image = context.createImageData(size, size);
    const out = image.data;
    for (let y = 0; y < size; y++) {
        const ym = (y - 1 + size) % size;
        const yp = (y + 1) % size;
        for (let x = 0; x < size; x++) {
            const xm = (x - 1 + size) % size;
            const xp = (x + 1) % size;
            const idx = (y * size + x) * 4;
            const c = height[idx] / 255;
            const avg =
                (height[(ym * size + x) * 4] +
                    height[(yp * size + x) * 4] +
                    height[(y * size + xm) * 4] +
                    height[(y * size + xp) * 4]) /
                (4 * 255);
            // Darken crevices where local height dips below its neighborhood.
            const cavity = Math.max(0, avg - c);
            const shade = Math.max(0.45, Math.min(1, 1 - cavity * strength - (0.5 - c) * 0.14));
            const v = Math.round(shade * 255);
            out[idx] = v;
            out[idx + 1] = v;
            out[idx + 2] = v;
            out[idx + 3] = 255;
        }
    }
    context.putImageData(image, 0, 0);
    const tex = finalize(canvas, false, repeat);
    tex.channel = 0;
    return tex;
}

function finalize(canvas: HTMLCanvasElement, isColor: boolean, repeat: number): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
}

/** Concrete: form-work panel joints, aggregate specks and pour staining. */
function concreteDetail(): SurfaceDetail {
    const size = TEX_SIZE;
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#8a8a8a';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 2600; i++) {
        const v = 110 + Math.floor(rand(i * 3.1) * 60);
        ctx.fillStyle = `rgba(${v},${v},${v},0.55)`;
        ctx.fillRect(rand(i * 5.7) * size, rand(i * 9.3) * size, 2, 2);
    }
    // Formwork joints: a 128px grid with a bevelled one-pixel shadow.
    ctx.strokeStyle = 'rgba(70,70,70,0.85)';
    ctx.lineWidth = 2;
    for (let g = 0; g <= size; g += 128) {
        ctx.beginPath();
        ctx.moveTo(g, 0);
        ctx.lineTo(g, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, g);
        ctx.lineTo(size, g);
        ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(190,190,190,0.5)';
    ctx.lineWidth = 1;
    for (let g = 2; g <= size; g += 128) {
        ctx.beginPath();
        ctx.moveTo(g, 0);
        ctx.lineTo(g, size);
        ctx.stroke();
    }
    // Tie-rod holes.
    for (let gx = 64; gx < size; gx += 128) {
        for (let gy = 64; gy < size; gy += 128) {
            const grad = ctx.createRadialGradient(gx, gy, 1, gx, gy, 6);
            grad.addColorStop(0, 'rgba(45,45,45,0.9)');
            grad.addColorStop(1, 'rgba(45,45,45,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(gx, gy, 6, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    const height = ctx.getImageData(0, 0, size, size).data;

    const rough = makeCanvas(size, size);
    const rctx = rough.getContext('2d')!;
    rctx.fillStyle = '#d2d2d2';
    rctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 42; i++) {
        const x = rand(i * 13.3) * size;
        const y = rand(i * 7.7) * size;
        const r = 14 + rand(i * 3.9) * 46;
        const grad = rctx.createRadialGradient(x, y, 2, x, y, r);
        grad.addColorStop(0, 'rgba(168,168,168,0.55)');
        grad.addColorStop(1, 'rgba(210,210,210,0)');
        rctx.fillStyle = grad;
        rctx.beginPath();
        rctx.arc(x, y, r, 0, Math.PI * 2);
        rctx.fill();
    }

    return {
        normalMap: heightToNormal(height, size, 2.4),
        roughnessMap: finalize(rough, false, 4),
        aoMap: heightToAo(height, size, 2.4, 4),
        normalScale: 0.42,
        aoMapIntensity: 0.55,
        envMapIntensity: 0.7,
    };
}

/** Stone / render: coursed ashlar blocks with mortar joints. */
function stoneDetail(): SurfaceDetail {
    const size = TEX_SIZE;
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#9a9a9a';
    ctx.fillRect(0, 0, size, size);

    const courseH = 32;
    for (let row = 0; row < size / courseH; row++) {
        const offset = row % 2 === 0 ? 0 : 32;
        for (let bx = -64; bx < size; bx += 64) {
            const v = 140 + Math.floor(rand(row * 17 + bx) * 46);
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(bx + offset + 1, row * courseH + 1, 62, courseH - 2);
        }
        ctx.fillStyle = 'rgba(88,88,88,0.8)';
        ctx.fillRect(0, row * courseH, size, 2);
    }
    for (let i = 0; i < 1800; i++) {
        const v = 120 + Math.floor(rand(i * 2.3) * 80);
        ctx.fillStyle = `rgba(${v},${v},${v},0.4)`;
        ctx.fillRect(rand(i * 4.1) * size, rand(i * 8.7) * size, 2, 2);
    }
    const height = ctx.getImageData(0, 0, size, size).data;

    const rough = makeCanvas(size, size);
    const rctx = rough.getContext('2d')!;
    rctx.fillStyle = '#c8c8c8';
    rctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 30; i++) {
        const x = rand(i * 11.1) * size;
        const y = rand(i * 6.5) * size;
        const grad = rctx.createRadialGradient(x, y, 2, x, y, 24 + rand(i) * 30);
        grad.addColorStop(0, 'rgba(150,150,150,0.5)');
        grad.addColorStop(1, 'rgba(200,200,200,0)');
        rctx.fillStyle = grad;
        rctx.fillRect(0, 0, size, size);
    }

    return {
        normalMap: heightToNormal(height, size, 2.0),
        roughnessMap: finalize(rough, false, 3),
        aoMap: heightToAo(height, size, 2.8, 3),
        normalScale: 0.5,
        aoMapIntensity: 0.6,
        envMapIntensity: 0.75,
    };
}

/** Brushed / painted metal: fine horizontal grain and faint dents. */
function metalDetail(): SurfaceDetail {
    const size = TEX_SIZE;
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y++) {
        const v = 122 + Math.floor(rand(y * 1.7) * 26);
        ctx.fillStyle = `rgba(${v},${v},${v},0.5)`;
        ctx.fillRect(0, y, size, 1);
    }
    for (let i = 0; i < 70; i++) {
        const y = rand(i * 5.3) * size;
        ctx.fillStyle = `rgba(60,60,60,${0.05 + rand(i) * 0.08})`;
        ctx.fillRect(rand(i * 3.7) * size, y, 24 + rand(i) * 90, 1);
    }
    // Panel seams every 128 px.
    ctx.fillStyle = 'rgba(52,52,52,0.9)';
    for (let g = 0; g <= size; g += 128) {
        ctx.fillRect(g, 0, 1, size);
        ctx.fillRect(0, g, size, 1);
    }
    const height = ctx.getImageData(0, 0, size, size).data;

    const rough = makeCanvas(size, size);
    const rctx = rough.getContext('2d')!;
    rctx.fillStyle = '#b4b4b4';
    rctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
        const v = 150 + Math.floor(rand(y * 2.9) * 50);
        rctx.fillStyle = `rgba(${v},${v},${v},0.5)`;
        rctx.fillRect(0, y, size, 1);
    }

    return {
        normalMap: heightToNormal(height, size, 1.1),
        roughnessMap: finalize(rough, false, 4),
        aoMap: heightToAo(height, size, 1.8, 4),
        normalScale: 0.25,
        aoMapIntensity: 0.35,
        envMapIntensity: 1.15,
    };
}

/** Glass: near-flat with the faint waviness of rolled sheet. */
function glassDetail(): SurfaceDetail {
    const size = TEX_SIZE;
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 1) {
        const v = 126 + Math.sin(x * 0.09) * 6 + Math.sin(x * 0.31) * 3;
        ctx.fillStyle = `rgba(${v},${v},${v},0.4)`;
        ctx.fillRect(x, 0, 1, size);
    }
    for (let i = 0; i < 400; i++) {
        const v = 150 + Math.floor(rand(i * 6.1) * 40);
        ctx.fillStyle = `rgba(${v},${v},${v},0.25)`;
        ctx.fillRect(rand(i * 2.7) * size, rand(i * 9.1) * size, 1, 1);
    }
    const height = ctx.getImageData(0, 0, size, size).data;

    const rough = makeCanvas(size, size);
    const rctx = rough.getContext('2d')!;
    rctx.fillStyle = '#8c8c8c';
    rctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 14; i++) {
        const x = rand(i * 4.3) * size;
        const y = rand(i * 7.9) * size;
        const grad = rctx.createRadialGradient(x, y, 2, x, y, 18 + rand(i) * 40);
        grad.addColorStop(0, 'rgba(190,190,190,0.55)');
        grad.addColorStop(1, 'rgba(140,140,140,0)');
        rctx.fillStyle = grad;
        rctx.fillRect(0, 0, size, size);
    }

    return {
        normalMap: heightToNormal(height, size, 0.5),
        roughnessMap: finalize(rough, false, 2),
        aoMap: heightToAo(height, size, 0.6, 2),
        normalScale: 0.12,
        aoMapIntensity: 0.15,
        envMapIntensity: 1.35,
    };
}

/** Lazily build the shared detail sets (browser only). */
export function getSurfaceDetail(kind: SurfaceKind): SurfaceDetail | null {
    if (typeof document === 'undefined')
        return null;
    if (!cache) {
        cache = {
            concrete: concreteDetail(),
            stone: stoneDetail(),
            metal: metalDetail(),
            glass: glassDetail(),
        };
    }
    return cache[kind];
}

export function classifySurface(color: string, roughness: number, metalness: number): SurfaceKind {
    if (metalness >= 0.45)
        return 'metal';
    if (roughness <= 0.22)
        return 'glass';
    if (roughness >= 0.74) {
        const c = new THREE.Color(color);
        const hsl = { h: 0, s: 0, l: 0 };
        c.getHSL(hsl);
        if (hsl.l > 0.62 && hsl.s < 0.22)
            return 'stone';
    }
    return 'concrete';
}

/** Apply the shared detail set to a material, preserving its authored colour. */
export function applySurfaceDetail(
    material: MeshStandardMaterial,
    kind: SurfaceKind,
): void {
    const detail = getSurfaceDetail(kind);
    if (!detail)
        return;
    material.normalMap = detail.normalMap;
    material.normalScale.set(detail.normalScale, detail.normalScale);
    material.roughnessMap = detail.roughnessMap;
    material.aoMap = detail.aoMap;
    material.aoMapIntensity = detail.aoMapIntensity;
    material.envMapIntensity = detail.envMapIntensity;
    material.needsUpdate = true;
}

export function disposeSurfaceDetail(): void {
    if (!cache)
        return;
    for (const detail of Object.values(cache)) {
        detail.normalMap.dispose();
        detail.roughnessMap.dispose();
        detail.aoMap.dispose();
    }
    cache = null;
}
