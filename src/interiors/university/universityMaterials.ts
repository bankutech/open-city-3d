import * as THREE from 'three';
import { rng } from '../surfaces';
import type { FloorMaterialKind } from './universityConfig';
const texCache = new Map<string, THREE.CanvasTexture>();
const matCache = new Map<string, THREE.Material>();
function createCanvasTex(key: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, opts?: {
    repeat?: [
        number,
        number
    ];
    srgb?: boolean;
}): THREE.CanvasTexture {
    const cached = texCache.get(key);
    if (cached)
        return cached;
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    paint(c.getContext('2d')!, width, height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = opts?.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    if (opts?.repeat)
        t.repeat.set(opts.repeat[0], opts.repeat[1]);
    t.anisotropy = 4;
    texCache.set(key, t);
    return t;
}
function addSurfaceNoise(ctx: CanvasRenderingContext2D, w: number, h: number, amp: number, seed: number) {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const rnd = rng(seed);
    for (let i = 0; i < d.length; i += 4) {
        const n = (rnd() - 0.5) * amp;
        d[i] = Math.max(0, Math.min(255, d[i] + n));
        d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
        d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(img, 0, 0);
}
export function getUniversityFloorMaterial(kind: FloorMaterialKind, repeat: [
    number,
    number
], wear: number): THREE.MeshStandardMaterial {
    const wearBucket = Math.round(wear * 4);
    const key = `ufloor-${kind}-${repeat[0]}-${repeat[1]}-${wearBucket}`;
    const hit = matCache.get(key) as THREE.MeshStandardMaterial | undefined;
    if (hit)
        return hit;
    const tex = createCanvasTex(`utex-${key}`, 256, 256, (ctx, w, h) => {
        if (kind === 'linoleum') {
            ctx.fillStyle = '#b4b1a6';
            ctx.fillRect(0, 0, w, h);
            const rnd = rng(101);
            for (let i = 0; i < 650; i++) {
                ctx.fillStyle = rnd() > 0.5 ? 'rgba(130,126,115,0.22)' : 'rgba(205,202,190,0.2)';
                ctx.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 5, 2 + rnd() * 3);
            }
            ctx.strokeStyle = 'rgba(72,70,66,0.22)';
            ctx.lineWidth = 1;
            ctx.strokeRect(0, 0, w / 2, h / 2);
            ctx.strokeRect(w / 2, h / 2, w / 2, h / 2);
        }
        else if (kind === 'carpet-tile') {
            ctx.fillStyle = '#384152';
            ctx.fillRect(0, 0, w, h);
            const step = w / 4;
            const rnd = rng(202);
            for (let y = 0; y < 4; y++) {
                for (let x = 0; x < 4; x++) {
                    const shade = (x + y) % 2 === 0 ? '#3e485c' : '#353e4f';
                    ctx.fillStyle = shade;
                    ctx.fillRect(x * step + 1, y * step + 1, step - 2, step - 2);
                    ctx.strokeStyle = 'rgba(25,30,40,0.35)';
                    ctx.strokeRect(x * step, y * step, step, step);
                }
            }
            addSurfaceNoise(ctx, w, h, 16 + Math.round(rnd() * 6), 19);
        }
        else if (kind === 'aisle-carpet') {
            ctx.fillStyle = '#293244';
            ctx.fillRect(0, 0, w, h);
            addSurfaceNoise(ctx, w, h, 24, 33);
        }
        else if (kind === 'tile') {
            ctx.fillStyle = '#737b84';
            ctx.fillRect(0, 0, w, h);
            const t = w / 4;
            const rnd = rng(404);
            for (let y = 0; y < 4; y++) {
                for (let x = 0; x < 4; x++) {
                    const k = Math.round((0.92 + rnd() * 0.1) * 188);
                    ctx.fillStyle = `rgb(${k},${k - 4},${k - 10})`;
                    ctx.fillRect(x * t + 2, y * t + 2, t - 4, t - 4);
                }
            }
        }
        else {
            ctx.fillStyle = '#8b8e93';
            ctx.fillRect(0, 0, w, h);
            const rnd = rng(505);
            for (let i = 0; i < 420; i++) {
                ctx.fillStyle = rnd() > 0.45 ? 'rgba(65,70,78,0.2)' : 'rgba(210,214,218,0.18)';
                ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3);
            }
            ctx.strokeStyle = 'rgba(55,60,68,0.28)';
            ctx.lineWidth = 2;
            ctx.strokeRect(1, 1, w - 2, h - 2);
        }
        if (wear > 0.15) {
            const rnd = rng(707 + wearBucket);
            ctx.fillStyle = `rgba(38, 36, 34, ${wear * 0.14})`;
            for (let s = 0; s < 14; s++) {
                ctx.fillRect(rnd() * w, rnd() * h, 14 + rnd() * 28, 3 + rnd() * 6);
            }
        }
        addSurfaceNoise(ctx, w, h, 8, 91);
    }, { repeat });
    const roughTex = createCanvasTex(`urough-${kind}`, 128, 128, (ctx, w, h) => {
        const base = kind === 'concrete' ? 95 : kind === 'linoleum' ? 115 : kind === 'tile' ? 105 : 225;
        ctx.fillStyle = `rgb(${base},${base},${base})`;
        ctx.fillRect(0, 0, w, h);
        addSurfaceNoise(ctx, w, h, 22, 61);
    }, { repeat, srgb: false });
    const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughnessMap: roughTex,
        roughness: kind === 'carpet-tile' || kind === 'aisle-carpet' ? 0.92 : kind === 'concrete' ? 0.36 : 0.48,
        metalness: kind === 'concrete' ? 0.06 : 0.02,
    });
    matCache.set(key, mat);
    return mat;
}
export function getUniversityWallMaterial(hexColor = '#cfd2cd', wear = 0.2): THREE.MeshStandardMaterial {
    const bucket = Math.round(wear * 4);
    const key = `uwall-${hexColor}-${bucket}`;
    const hit = matCache.get(key) as THREE.MeshStandardMaterial | undefined;
    if (hit)
        return hit;
    const base = new THREE.Color(hexColor);
    const r = Math.min(216, Math.round(base.r * 255));
    const g = Math.min(216, Math.round(base.g * 255));
    const b = Math.min(216, Math.round(base.b * 255));
    const tex = createCanvasTex(`uwalltex-${key}`, 128, 128, (ctx, w, h) => {
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(0, 0, w, h);
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, 'rgba(0,0,0,0.06)');
        grad.addColorStop(0.25, 'rgba(0,0,0,0)');
        grad.addColorStop(0.88, 'rgba(0,0,0,0.04)');
        grad.addColorStop(1, `rgba(28,24,22,${0.08 + wear * 0.14})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        addSurfaceNoise(ctx, w, h, 8, 41 + bucket);
    }, { repeat: [2, 1] });
    const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.86,
        metalness: 0.0,
    });
    matCache.set(key, mat);
    return mat;
}
export function getSharedUniMat(key: string, factory: () => THREE.Material): THREE.Material {
    let m = matCache.get(key);
    if (!m) {
        m = factory();
        matCache.set(key, m);
    }
    return m;
}
export function getCampusMonitorTexture(variant: 'lms' | 'directory' | 'library' | 'faculty', label: string): THREE.CanvasTexture {
    return createCanvasTex(`umon-${variant}-${label}`, 512, 320, (ctx, w, h) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, w, 38);
        ctx.fillStyle = '#d4af37';
        ctx.fillRect(0, 38, w, 3);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 16px system-ui, sans-serif';
        ctx.fillText(`OPEN UNIVERSITY · ${label.toUpperCase()}`, 16, 25);
        if (variant === 'directory') {
            const rows = [
                'G  | LH-100 LECTURE HALL A · COMP SYSTEMS',
                'G  | RM-101 STANDARD CLASSROOM · COMMONS CAFE',
                '1F | LIB-200 UNIVERSITY LIBRARY & READING ROOM',
                '1F | SEM-201 COLLOQUIUM · RM-202 APPLIED MATH',
                '2F | FAC-301..305 FACULTY OFFICES · BOARDROOM 302',
            ];
            rows.forEach((line, i) => {
                ctx.fillStyle = i % 2 === 0 ? '#172236' : '#131d2e';
                ctx.fillRect(16, 56 + i * 44, w - 32, 36);
                ctx.fillStyle = '#cbd5e1';
                ctx.font = '600 13px "JetBrains Mono", monospace';
                ctx.fillText(line, 26, 79 + i * 44);
            });
        }
        else if (variant === 'library') {
            ctx.fillStyle = '#172236';
            ctx.fillRect(16, 56, w - 32, 42);
            ctx.fillStyle = '#93c5fd';
            ctx.font = '600 14px system-ui, sans-serif';
            ctx.fillText('CATALOG SEARCH 18,420 VOLUMES AVAILABLE', 28, 82);
            for (let i = 0; i < 4; i++) {
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(16, 112 + i * 44, w - 32, 36);
                ctx.fillStyle = '#e2e8f0';
                ctx.font = '500 13px system-ui, sans-serif';
                ctx.fillText(`QA-${204 + i}: Algorithms, Graphics & Architecture [SHELF ${i + 1}]`, 28, 134 + i * 44);
            }
        }
        else {
            ctx.fillStyle = '#182438';
            ctx.fillRect(18, 56, 150, 236);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(182, 56, 312, 112);
            ctx.fillRect(182, 180, 312, 112);
            ctx.fillStyle = '#fbbf24';
            ctx.font = '700 13px system-ui, sans-serif';
            ctx.fillText('WEEK 09 SYLLABUS', 30, 82);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '500 12px system-ui, sans-serif';
            ctx.fillText('09:00 Lecture A', 30, 114);
            ctx.fillText('11:30 Office Hours', 30, 140);
            ctx.fillText('14:00 Seminar 201', 30, 166);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '600 14px system-ui, sans-serif';
            ctx.fillText('CS-304 Distributed Systems & 3D Graphics', 196, 86);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '500 12px system-ui, sans-serif';
            ctx.fillText('Midterm Review Room: LH-100 · Ground Floor', 196, 114);
            ctx.fillText('Assignment 4 Grade Matrix Verified · 30 Enrolled', 196, 138);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillText('Campus Portal · No Unread Announcements', 196, 212);
        }
    });
}
export function getBulletinBoardTexture(seed = 1): THREE.CanvasTexture {
    return createCanvasTex(`ubull-${seed}`, 256, 192, (ctx, w, h) => {
        ctx.fillStyle = '#8b6844';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#4a3522';
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, w - 8, h - 8);
        const rnd = rng(seed * 37);
        const papers = ['#e5e2d9', '#dbe4ee', '#eae4cc', '#dde5d7'];
        for (let i = 0; i < 6; i++) {
            const px = 18 + (i % 3) * 76 + (rnd() - 0.5) * 8;
            const py = 20 + Math.floor(i / 3) * 76 + (rnd() - 0.5) * 6;
            ctx.fillStyle = papers[i % papers.length];
            ctx.fillRect(px, py, 60, 62);
            ctx.fillStyle = i === 0 ? '#1e3a8a' : '#334155';
            ctx.fillRect(px + 6, py + 7, 48, 8);
            ctx.fillStyle = '#64748b';
            for (let ln = 0; ln < 4; ln++) {
                ctx.fillRect(px + 6, py + 22 + ln * 8, 44 - (ln % 2) * 10, 3);
            }
            ctx.fillStyle = i % 2 === 0 ? '#b91c1c' : '#d97706';
            ctx.beginPath();
            ctx.arc(px + 30, py + 4, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
    });
}
export function getCampusMenuTexture(): THREE.CanvasTexture {
    return createCanvasTex('ucafe-menu', 512, 256, (ctx, w, h) => {
        ctx.fillStyle = '#191d24';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 4;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 22px system-ui, sans-serif';
        ctx.fillText('COMMONS CAFE DAILY BOARD', 26, 46);
        ctx.fillStyle = '#d6d3d1';
        ctx.font = '500 15px "JetBrains Mono", monospace';
        const items = [
            'ESPRESSO / DRIP COFFEE .................. $2.50',
            'GRILLED CIABATTA PANINI ................. $6.80',
            'HARVEST GRAIN BOWL ...................... $7.40',
            'PASTRY / MUFFIN / FRUIT CUP ............. $3.20',
        ];
        items.forEach((txt, i) => ctx.fillText(txt, 26, 92 + i * 36));
    });
}
export function getRoomPlaqueTexture(text: string): THREE.CanvasTexture {
    return createCanvasTex(`uplaque-${text}`, 256, 72, (ctx, w, h) => {
        ctx.fillStyle = '#1b2029';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, w - 4, h - 4);
        ctx.fillStyle = '#e5e7eb';
        ctx.font = '700 16px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, w / 2, h / 2, w - 20);
    });
}
export function getExitSignTexture(): THREE.CanvasTexture {
    return createCanvasTex('uexit-sign', 192, 64, (ctx, w, h) => {
        ctx.fillStyle = '#052e16';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 3;
        ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.fillStyle = '#86efac';
        ctx.font = '800 28px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('EXIT', w / 2, h / 2);
    });
}
export function getWhiteboardContentTexture(variant: 'cs' | 'math' | 'seminar', seed = 1): THREE.CanvasTexture {
    return createCanvasTex(`uwb-${variant}-${seed}`, 512, 256, (ctx, w, h) => {
        ctx.fillStyle = '#dee2dc';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#1e293b';
        ctx.font = '700 18px system-ui, sans-serif';
        if (variant === 'cs') {
            ctx.fillText('CS-304 RENDERING PIPELINE & SPATIAL HASH', 20, 34);
            ctx.strokeStyle = '#1d4ed8';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(26, 54, 120, 48);
            ctx.strokeRect(184, 54, 120, 48);
            ctx.strokeRect(342, 54, 130, 48);
            ctx.fillStyle = '#334155';
            ctx.font = '500 14px "JetBrains Mono", monospace';
            ctx.fillText('Scene Graph', 42, 82);
            ctx.fillText('Instancing', 202, 82);
            ctx.fillText('ACES Filmic', 358, 82);
            ctx.fillText('Target: 16.6 ms (60 FPS)', 26, 152);
            ctx.fillText('Albedo clamp: <= 0.85 linear diffuse', 26, 182);
        }
        else if (variant === 'math') {
            ctx.fillText('MATH-214 EIGENVALUES & LINEAR OPERATORS', 20, 34);
            ctx.fillStyle = '#1e3a8a';
            ctx.font = '600 16px serif';
            ctx.fillText('det(A - λI) = 0   =>   Av = λv', 26, 86);
            ctx.fillText('Σ = Q Λ Qᵀ  (Symmetric PSD)', 26, 124);
            ctx.strokeStyle = '#b91c1c';
            ctx.beginPath();
            ctx.moveTo(26, 198);
            ctx.bezierCurveTo(140, 110, 260, 210, 440, 145);
            ctx.stroke();
        }
        else {
            ctx.fillText('SYSTEM ARCHITECTURE COLLOQUIUM', 20, 34);
            ctx.fillStyle = '#334155';
            ctx.font = '500 14px system-ui, sans-serif';
            ctx.fillText('1. Data-Driven Campus Layout Config', 26, 80);
            ctx.fillText('2. Portal & Room Visibility Culling', 26, 114);
            ctx.fillText('3. Physically Calibrated Lighting Levels', 26, 148);
        }
    });
}
