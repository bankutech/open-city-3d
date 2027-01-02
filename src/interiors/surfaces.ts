import * as THREE from 'three';
type Painter = (ctx: CanvasRenderingContext2D, size: number) => void;
const cache = new Map<string, THREE.CanvasTexture>();
export function rng(seed: number) {
    let s = seed >>> 0 || 1;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}
function canvasTexture(key: string, size: number, paint: Painter, repeat: [
    number,
    number
] = [1, 1]) {
    const cacheKey = key + ':' + repeat.join(',');
    const hit = cache.get(cacheKey);
    if (hit)
        return hit;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    paint(c.getContext('2d')!, size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 8;
    cache.set(cacheKey, t);
    return t;
}
function grain(ctx: CanvasRenderingContext2D, size: number, amount: number, seed: number) {
    const img = ctx.getImageData(0, 0, size, size);
    const d = img.data;
    const rnd = rng(seed);
    for (let i = 0; i < d.length; i += 4) {
        const n = (rnd() - 0.5) * amount;
        d[i] = Math.max(0, Math.min(255, d[i] + n));
        d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
        d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(img, 0, 0);
}
function woodPaint(base: [
    number,
    number,
    number
], planks: number): Painter {
    return (ctx, s) => {
        const rnd = rng(11);
        const pw = s / planks;
        for (let i = 0; i < planks; i++) {
            const k = 0.84 + rnd() * 0.26;
            ctx.fillStyle = `rgb(${(base[0] * k) | 0},${(base[1] * k) | 0},${(base[2] * k) | 0})`;
            ctx.fillRect(i * pw, 0, pw, s);
            for (let g = 0; g < 26; g++) {
                const x = i * pw + rnd() * pw;
                ctx.strokeStyle = `rgba(40,20,8,${0.05 + rnd() * 0.1})`;
                ctx.lineWidth = 0.5 + rnd() * 1.2;
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.bezierCurveTo(x + (rnd() - 0.5) * 8, s * 0.33, x + (rnd() - 0.5) * 8, s * 0.66, x + (rnd() - 0.5) * 5, s);
                ctx.stroke();
            }
            ctx.fillStyle = 'rgba(20,10,4,0.45)';
            ctx.fillRect(i * pw, 0, 2, s);
        }
        grain(ctx, s, 10, 3);
    };
}
function marblePaint(base: string, vein: string): Painter {
    return (ctx, s) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, s, s);
        const rnd = rng(21);
        for (let v = 0; v < 14; v++) {
            ctx.strokeStyle = vein;
            ctx.globalAlpha = 0.07 + rnd() * 0.12;
            ctx.lineWidth = 0.8 + rnd() * 2.2;
            ctx.beginPath();
            let x = rnd() * s;
            let y = 0;
            ctx.moveTo(x, y);
            while (y < s) {
                y += s / 10;
                x += (rnd() - 0.5) * 50;
                ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(70,70,70,0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, s, s);
        grain(ctx, s, 6, 5);
    };
}
function tilePaint(base: string, grout: string, tiles: number): Painter {
    return (ctx, s) => {
        ctx.fillStyle = grout;
        ctx.fillRect(0, 0, s, s);
        const t = s / tiles;
        const rnd = rng(31);
        for (let y = 0; y < tiles; y++) {
            for (let x = 0; x < tiles; x++) {
                const k = 0.94 + rnd() * 0.08;
                ctx.globalAlpha = k;
                ctx.fillStyle = base;
                ctx.fillRect(x * t + 1.5, y * t + 1.5, t - 3, t - 3);
            }
        }
        ctx.globalAlpha = 1;
        grain(ctx, s, 8, 7);
    };
}
function carpetPaint(base: [
    number,
    number,
    number
]): Painter {
    return (ctx, s) => {
        ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
        ctx.fillRect(0, 0, s, s);
        grain(ctx, s, 34, 9);
    };
}
function plasterPaint(base: [
    number,
    number,
    number
]): Painter {
    return (ctx, s) => {
        ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
        ctx.fillRect(0, 0, s, s);
        grain(ctx, s, 9, 13);
    };
}
export type FloorKind = 'walnut' | 'oak' | 'marble' | 'dark-tile' | 'carpet' | 'concrete';
const FLOOR_SPECS: Record<FloorKind, (r: [
    number,
    number
]) => THREE.CanvasTexture> = {
    walnut: (r) => canvasTexture('walnut', 512, woodPaint([92, 58, 36], 6), r),
    oak: (r) => canvasTexture('oak', 512, woodPaint([176, 130, 84], 7), r),
    marble: (r) => canvasTexture('marble', 512, marblePaint('#e7e1d6', '#9a948b'), r),
    'dark-tile': (r) => canvasTexture('dark-tile', 512, tilePaint('#2a2d33', '#15171b', 4), r),
    carpet: (r) => canvasTexture('carpet', 256, carpetPaint([58, 62, 74]), r),
    concrete: (r) => canvasTexture('concrete', 256, plasterPaint([120, 122, 126]), r),
};
export function floorTexture(kind: FloorKind, repeat: [
    number,
    number
]) {
    return FLOOR_SPECS[kind](repeat);
}
export function wallTexture(color: string) {
    const hex = new THREE.Color(color).getHex();
    const r = (hex >> 16) & 255;
    const g = (hex >> 8) & 255;
    const b = hex & 255;
    return canvasTexture(`wall-${r}-${g}-${b}`, 256, plasterPaint([r, g, b]), [2, 2]);
}
export function contactShadowTexture() {
    return canvasTexture('contact', 128, (ctx, s) => {
        const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        g.addColorStop(0, 'rgba(0,0,0,0.85)');
        g.addColorStop(0.55, 'rgba(0,0,0,0.4)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
    });
}
export function screenTexture(variant: 'code' | 'chart' | 'dashboard' | 'map' | 'brand', accent: string, seed = 1) {
    return canvasTexture(`screen-${variant}-${accent}-${seed}`, 512, (ctx, s) => {
        ctx.fillStyle = '#070b12';
        ctx.fillRect(0, 0, s, s);
        const rnd = rng(seed * 97 + 5);
        if (variant === 'code') {
            for (let i = 0; i < 26; i++) {
                ctx.fillStyle = i % 4 === 0 ? accent : `rgba(148,163,184,${0.25 + rnd() * 0.35})`;
                ctx.fillRect(40 + (rnd() * 0.3) * s, 30 + i * 18, 60 + rnd() * 300, 7);
            }
        }
        else if (variant === 'chart') {
            ctx.strokeStyle = accent;
            ctx.lineWidth = 4;
            ctx.beginPath();
            for (let x = 0; x <= s; x += 8) {
                const y = s * 0.6 - Math.sin(x * 0.02 + seed) * 90 - x * 0.12 - rnd() * 14;
                if (x === 0)
                    ctx.moveTo(x, y);
                else
                    ctx.lineTo(x, y);
            }
            ctx.stroke();
            for (let i = 0; i < 6; i++) {
                ctx.fillStyle = `rgba(59,130,246,${0.35 + rnd() * 0.4})`;
                ctx.fillRect(60 + i * 75, s - 60 - rnd() * 180, 44, 180);
            }
        }
        else if (variant === 'dashboard') {
            for (let i = 0; i < 4; i++) {
                ctx.fillStyle = 'rgba(30,41,59,0.9)';
                ctx.fillRect(24 + (i % 2) * 250, 24 + Math.floor(i / 2) * 250, 230, 220);
                ctx.fillStyle = accent;
                ctx.fillRect(40 + (i % 2) * 250, 300 + Math.floor(i / 2) * 250 - 250, 60 + rnd() * 140, 12);
            }
        }
        else if (variant === 'map') {
            ctx.strokeStyle = 'rgba(96,165,250,0.35)';
            for (let i = 0; i < 18; i++) {
                ctx.lineWidth = 2 + rnd() * 3;
                ctx.beginPath();
                ctx.moveTo(rnd() * s, rnd() * s);
                ctx.lineTo(rnd() * s, rnd() * s);
                ctx.stroke();
            }
            ctx.fillStyle = accent;
            for (let i = 0; i < 9; i++) {
                ctx.beginPath();
                ctx.arc(rnd() * s, rnd() * s, 7, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        else {
            const g = ctx.createLinearGradient(0, 0, 0, s);
            g.addColorStop(0, '#0b1018');
            g.addColorStop(1, accent);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, s, s);
        }
    });
}
export function rugTexture(main: string, border: string, seed = 2) {
    return canvasTexture(`rug-${main}-${border}-${seed}`, 512, (ctx, s) => {
        ctx.fillStyle = main;
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = border;
        ctx.lineWidth = s * 0.05;
        ctx.strokeRect(s * 0.06, s * 0.06, s * 0.88, s * 0.88);
        ctx.lineWidth = s * 0.012;
        ctx.strokeRect(s * 0.12, s * 0.12, s * 0.76, s * 0.76);
        const g = ctx.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s * 0.22);
        g.addColorStop(0, border);
        g.addColorStop(1, main);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s / 2, s / 2, s * 0.22, 0, Math.PI * 2);
        ctx.fill();
        grain(ctx, s, 22, seed);
    });
}
export function artTexture(a: string, b: string, seed = 3) {
    return canvasTexture(`art-${a}-${b}-${seed}`, 512, (ctx, s) => {
        const g = ctx.createLinearGradient(0, 0, s, s);
        g.addColorStop(0, a);
        g.addColorStop(1, b);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        const rnd = rng(seed);
        for (let i = 0; i < 5; i++) {
            ctx.fillStyle = `rgba(255,255,255,${0.08 + rnd() * 0.15})`;
            ctx.beginPath();
            ctx.arc(rnd() * s, rnd() * s, 40 + rnd() * 140, 0, Math.PI * 2);
            ctx.fill();
        }
    });
}
export function cinemaCarpetTexture(repeat: [
    number,
    number
] = [8, 9], seed = 42) {
    return canvasTexture(`cinema-carpet-${repeat[0]}-${repeat[1]}-${seed}`, 512, (ctx, s) => {
        ctx.fillStyle = '#380912';
        ctx.fillRect(0, 0, s, s);
        const step = s / 4;
        ctx.strokeStyle = 'rgba(217, 155, 48, 0.28)';
        ctx.lineWidth = 3;
        for (let y = 0; y <= s; y += step) {
            for (let x = 0; x <= s; x += step) {
                ctx.beginPath();
                ctx.moveTo(x + step / 2, y + 6);
                ctx.lineTo(x + step - 6, y + step / 2);
                ctx.lineTo(x + step / 2, y + step - 6);
                ctx.lineTo(x + 6, y + step / 2);
                ctx.closePath();
                ctx.stroke();
                ctx.fillStyle = 'rgba(255, 194, 58, 0.18)';
                ctx.beginPath();
                ctx.arc(x + step / 2, y + step / 2, 7, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.strokeStyle = 'rgba(12, 8, 18, 0.35)';
        ctx.lineWidth = 6;
        for (let i = 0; i < 4; i++) {
            ctx.strokeRect(i * step + 18, i * step + 18, step - 36, step - 36);
        }
        grain(ctx, s, 26, seed);
    }, repeat);
}
export function cinemaAcousticWallTexture(base = '#17101b', rib = '#271729', seed = 55) {
    return canvasTexture(`cinema-acoustic-${base}-${rib}-${seed}`, 256, (ctx, s) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, s, s);
        const cols = 16;
        const cw = s / cols;
        for (let i = 0; i < cols; i++) {
            ctx.fillStyle = i % 2 === 0 ? rib : base;
            ctx.fillRect(i * cw, 0, cw * 0.72, s);
            ctx.fillStyle = 'rgba(0,0,0,0.38)';
            ctx.fillRect(i * cw + cw * 0.72, 0, cw * 0.28, s);
        }
        grain(ctx, s, 14, seed);
    }, [2, 1]);
}
export function cinemaPosterTexture(title: string, subtitle: string, accent: string, bgTop: string, bgBottom: string, seed = 71) {
    const key = `poster-${title}-${accent}-${seed}`;
    
    const hit = cache.get(key);
    if (hit)
        return hit;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 768;
    const ctx = c.getContext('2d')!;
    const rnd = rng(seed);
    const g = ctx.createLinearGradient(0, 0, 0, 768);
    g.addColorStop(0, bgTop);
    g.addColorStop(0.58, bgBottom);
    g.addColorStop(1, '#07080d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 768);
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(80, 768);
    ctx.lineTo(290, 60);
    ctx.lineTo(420, 60);
    ctx.lineTo(190, 768);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(256, 285, 112, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#090b12';
    for (let i = 0; i < 11; i++) {
        const bw = 34 + rnd() * 26;
        const bh = 120 + rnd() * 210;
        const bx = 24 + i * 44;
        ctx.fillRect(bx, 560 - bh, bw, bh);
        ctx.fillStyle = 'rgba(255, 224, 140, 0.45)';
        for (let wy = 560 - bh + 18; wy < 540; wy += 22) {
            if (rnd() > 0.45)
                ctx.fillRect(bx + 8, wy, 7, 9);
            if (rnd() > 0.45)
                ctx.fillRect(bx + bw - 16, wy, 7, 9);
        }
        ctx.fillStyle = '#090b12';
    }
    ctx.fillRect(0, 540, 512, 228);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, 476, 732);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, 452, 708);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 19px "JetBrains Mono", monospace';
    ctx.fillText('GRAND CINEMA IMAX 70MM', 256, 78);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 46px "Oswald", system-ui, sans-serif';
    ctx.fillText(title.toUpperCase(), 256, 616);
    ctx.fillStyle = accent;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(subtitle.toUpperCase(), 256, 662);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText('NOW SHOWING · DOLBY ATMOS', 256, 708);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    cache.set(key, tex);
    return tex;
}


