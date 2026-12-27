import * as THREE from 'three';
export interface ProceduralTextureBundle {
    asphaltMap: THREE.CanvasTexture;
    asphaltRoughness: THREE.CanvasTexture;
    asphaltBump: THREE.CanvasTexture;
    asphaltNormalMap: THREE.CanvasTexture;
    asphaltAoMap: THREE.CanvasTexture;
    sidewalkMap: THREE.CanvasTexture;
    sidewalkBump: THREE.CanvasTexture;
    sidewalkNormalMap: THREE.CanvasTexture;
    sidewalkRoughness: THREE.CanvasTexture;
    concreteMap: THREE.CanvasTexture;
    concreteNormalMap: THREE.CanvasTexture;
    concreteRoughness: THREE.CanvasTexture;
    concreteAoMap: THREE.CanvasTexture;
    glassTowerMap: THREE.CanvasTexture;
    glassTowerEmissive: THREE.CanvasTexture;
    glassTowerRoughness: THREE.CanvasTexture;
    glassTowerNormalMap: THREE.CanvasTexture;
    travertineMap: THREE.CanvasTexture;
    travertineEmissive: THREE.CanvasTexture;
    travertineNormalMap: THREE.CanvasTexture;
    brickMap: THREE.CanvasTexture;
    brickEmissive: THREE.CanvasTexture;
    brickNormalMap: THREE.CanvasTexture;
    artDecoMap: THREE.CanvasTexture;
    artDecoEmissive: THREE.CanvasTexture;
    industrialMap: THREE.CanvasTexture;
    industrialNormalMap: THREE.CanvasTexture;
    storefrontMap: THREE.CanvasTexture;
    storefrontEmissive: THREE.CanvasTexture;
    woodMap: THREE.CanvasTexture;
    woodNormalMap: THREE.CanvasTexture;
    woodRoughness: THREE.CanvasTexture;
    woodAoMap: THREE.CanvasTexture;
    helipadMap: THREE.CanvasTexture;
    sandMap: THREE.CanvasTexture;
    sandNormalMap: THREE.CanvasTexture;
    grassMap: THREE.CanvasTexture;
    grassNormalMap: THREE.CanvasTexture;
}
let cachedBundle: ProceduralTextureBundle | null = null;
function makeCanvas(w: number, h: number): [
    HTMLCanvasElement,
    CanvasRenderingContext2D
] {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    return [canvas, ctx];
}
function finalizeTexture(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, isColor: boolean): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
}
function seeded(i: number): number {
    const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
}
function heightCanvasToNormalCanvas(src: HTMLCanvasElement, strength: number): HTMLCanvasElement {
    const w = src.width;
    const h = src.height;
    const srcCtx = src.getContext('2d')!;
    const srcData = srcCtx.getImageData(0, 0, w, h).data;
    const [outCanvas, outCtx] = makeCanvas(w, h);
    const outImg = outCtx.createImageData(w, h);
    const out = outImg.data;
    for (let y = 0; y < h; y++) {
        const ym = (y - 1 + h) % h;
        const yp = (y + 1) % h;
        for (let x = 0; x < w; x++) {
            const xm = (x - 1 + w) % w;
            const xp = (x + 1) % w;
            const l = srcData[(y * w + xm) * 4] / 255;
            const r = srcData[(y * w + xp) * 4] / 255;
            const u = srcData[(ym * w + x) * 4] / 255;
            const d = srcData[(yp * w + x) * 4] / 255;
            const dx = (l - r) * strength;
            const dy = (u - d) * strength;
            const invLen = 1 / Math.hypot(dx, dy, 1);
            const idx = (y * w + x) * 4;
            out[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
            out[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
            out[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
            out[idx + 3] = 255;
        }
    }
    outCtx.putImageData(outImg, 0, 0);
    return outCanvas;
}
function heightCanvasToAoCanvas(src: HTMLCanvasElement, strength = 1.6): HTMLCanvasElement {
    const w = src.width;
    const h = src.height;
    const srcCtx = src.getContext('2d')!;
    const srcData = srcCtx.getImageData(0, 0, w, h).data;
    const [outCanvas, outCtx] = makeCanvas(w, h);
    const outImg = outCtx.createImageData(w, h);
    const out = outImg.data;
    for (let y = 0; y < h; y++) {
        const ym = (y - 1 + h) % h;
        const yp = (y + 1) % h;
        for (let x = 0; x < w; x++) {
            const xm = (x - 1 + w) % w;
            const xp = (x + 1) % w;
            const idx = (y * w + x) * 4;
            const c = srcData[idx] / 255;
            const avg =
                (srcData[(ym * w + x) * 4] +
                    srcData[(yp * w + x) * 4] +
                    srcData[(y * w + xm) * 4] +
                    srcData[(y * w + xp) * 4]) /
                (4 * 255);
            const cavity = Math.max(0, avg - c);
            const shade = Math.max(0.5, Math.min(1, 1 - cavity * strength - (0.5 - c) * 0.12));
            const v = Math.round(shade * 255);
            out[idx] = v;
            out[idx + 1] = v;
            out[idx + 2] = v;
            out[idx + 3] = 255;
        }
    }
    outCtx.putImageData(outImg, 0, 0);
    return outCanvas;
}
function finalizeAoTexture(canvas: HTMLCanvasElement, repeatX: number, repeatY: number): THREE.CanvasTexture {
    const tex = finalizeTexture(canvas, repeatX, repeatY, false);
    tex.channel = 0;
    return tex;
}
export function getCityTextures(): ProceduralTextureBundle {
    if (cachedBundle)
        return cachedBundle;
    const [aspC, aspCtx] = makeCanvas(512, 512);
    const [aspRC, aspRCtx] = makeCanvas(512, 512);
    const [aspBC, aspBCtx] = makeCanvas(512, 512);
    aspCtx.fillStyle = '#2d323b';
    aspCtx.fillRect(0, 0, 512, 512);
    aspRCtx.fillStyle = '#d8d8d8';
    aspRCtx.fillRect(0, 0, 512, 512);
    aspBCtx.fillStyle = '#808080';
    aspBCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 20000; i++) {
        const x = seeded(i * 3) * 512;
        const y = seeded(i * 3 + 1) * 512;
        const v = 34 + Math.floor(seeded(i * 3 + 2) * 34);
        aspCtx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
        aspCtx.fillRect(x, y, 2, 2);
        const bv = 92 + Math.floor(seeded(i * 5) * 72);
        aspBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        aspBCtx.fillRect(x, y, 2, 2);
    }
    for (let p = 0; p < 22; p++) {
        const px = seeded(p * 17) * 512;
        const py = seeded(p * 19) * 512;
        const rx = 24 + seeded(p * 23) * 44;
        const ry = 8 + seeded(p * 29) * 16;
        const grad = aspRCtx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
        grad.addColorStop(0, 'rgba(165,165,165,0.32)');
        grad.addColorStop(0.7, 'rgba(195,195,195,0.16)');
        grad.addColorStop(1, 'rgba(216,216,216,0)');
        aspRCtx.fillStyle = grad;
        aspRCtx.beginPath();
        aspRCtx.ellipse(px, py, rx, ry, seeded(p) * 0.25, 0, Math.PI * 2);
        aspRCtx.fill();
    }
    const aspNC = heightCanvasToNormalCanvas(aspBC, 2.2);
    const [swC, swCtx] = makeCanvas(256, 256);
    const [swBC, swBCtx] = makeCanvas(256, 256);
    swCtx.fillStyle = '#a2a7ad';
    swCtx.fillRect(0, 0, 256, 256);
    swBCtx.fillStyle = '#a8a8a8';
    swBCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
        const x = seeded(i * 7) * 256;
        const y = seeded(i * 11) * 256;
        const c = 142 + Math.floor(seeded(i * 13) * 34);
        swCtx.fillStyle = `rgb(${c},${c},${c - 2})`;
        swCtx.fillRect(x, y, 2, 2);
        const b = 148 + Math.floor(seeded(i * 17 + 9) * 32);
        swBCtx.fillStyle = `rgb(${b},${b},${b})`;
        swBCtx.fillRect(x, y, 2, 2);
    }
    swCtx.strokeStyle = 'rgba(54,58,66,0.48)';
    swCtx.lineWidth = 2;
    swBCtx.strokeStyle = '#363636';
    swBCtx.lineWidth = 3;
    for (let g = 0; g <= 256; g += 64) {
        swCtx.beginPath();
        swCtx.moveTo(g, 0);
        swCtx.lineTo(g, 256);
        swCtx.stroke();
        swCtx.beginPath();
        swCtx.moveTo(0, g);
        swCtx.lineTo(256, g);
        swCtx.stroke();
        swBCtx.beginPath();
        swBCtx.moveTo(g, 0);
        swBCtx.lineTo(g, 256);
        swBCtx.stroke();
        swBCtx.beginPath();
        swBCtx.moveTo(0, g);
        swBCtx.lineTo(256, g);
        swBCtx.stroke();
    }
    const swNC = heightCanvasToNormalCanvas(swBC, 2.5);
    const [conC, conCtx] = makeCanvas(256, 256);
    const [conHC, conHCtx] = makeCanvas(256, 256);
    const [conRC, conRCtx] = makeCanvas(256, 256);
    conCtx.fillStyle = '#cfd4da';
    conCtx.fillRect(0, 0, 256, 256);
    conHCtx.fillStyle = '#9c9c9c';
    conHCtx.fillRect(0, 0, 256, 256);
    conRCtx.fillStyle = '#cfcfcf';
    conRCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
        const x = seeded(i * 5 + 31) * 256;
        const y = seeded(i * 9 + 17) * 256;
        const s = 188 + Math.floor(seeded(i * 11) * 36);
        conCtx.fillStyle = `rgb(${s},${s},${s - 2})`;
        conCtx.fillRect(x, y, 2, 2);
        const hVal = 138 + Math.floor(seeded(i * 19) * 38);
        conHCtx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
        conHCtx.fillRect(x, y, 2, 2);
    }
    conCtx.strokeStyle = 'rgba(72,78,86,0.28)';
    conCtx.lineWidth = 2;
    conHCtx.strokeStyle = '#484848';
    conHCtx.lineWidth = 2;
    for (let y = 0; y <= 256; y += 64) {
        conCtx.beginPath();
        conCtx.moveTo(0, y);
        conCtx.lineTo(256, y);
        conCtx.stroke();
        conHCtx.beginPath();
        conHCtx.moveTo(0, y);
        conHCtx.lineTo(256, y);
        conHCtx.stroke();
    }
    for (let x = 0; x <= 256; x += 128) {
        conCtx.beginPath();
        conCtx.moveTo(x, 0);
        conCtx.lineTo(x, 256);
        conCtx.stroke();
        conHCtx.beginPath();
        conHCtx.moveTo(x, 0);
        conHCtx.lineTo(x, 256);
        conHCtx.stroke();
    }
    const conNC = heightCanvasToNormalCanvas(conHC, 2.4);
    const [glC, glCtx] = makeCanvas(1024, 1024);
    const [glEC, glECtx] = makeCanvas(1024, 1024);
    const [glRC, glRCtx] = makeCanvas(1024, 1024);
    const [glHC, glHCtx] = makeCanvas(512, 512);
    glCtx.fillStyle = '#15202b';
    glCtx.fillRect(0, 0, 1024, 1024);
    glECtx.fillStyle = '#000000';
    glECtx.fillRect(0, 0, 1024, 1024);
    glRCtx.fillStyle = '#141414';
    glRCtx.fillRect(0, 0, 1024, 1024);
    glHCtx.fillStyle = '#747474';
    glHCtx.fillRect(0, 0, 512, 512);
    const cols = 10;
    const rows = 20;
    const cw = 1024 / cols;
    const rh = 1024 / rows;
    for (let r = 0; r < rows; r++) {
        glCtx.fillStyle = '#0f161f';
        glCtx.fillRect(0, r * rh, 1024, 9);
        glCtx.fillStyle = '#2c3c4c';
        glCtx.fillRect(0, r * rh + 9, 1024, 2);
        glRCtx.fillStyle = '#999999';
        glRCtx.fillRect(0, r * rh, 1024, 11);
        glHCtx.fillStyle = '#e0e0e0';
        glHCtx.fillRect(0, (r * rh) * 0.5, 512, 5.5);
        for (let c = 0; c < cols; c++) {
            const idx = r * cols + c;
            const rnd = seeded(idx + 300);
            const x = c * cw + 4;
            const y = r * rh + 11;
            const w = cw - 8;
            const h = rh - 13;
            glRCtx.fillStyle = '#8a8a8a';
            glRCtx.fillRect(c * cw, y, 4, h);
            glRCtx.fillRect(c * cw + cw - 4, y, 4, h);
            glHCtx.fillStyle = '#d0d0d0';
            glHCtx.fillRect(c * cw * 0.5, y * 0.5, 2.5, h * 0.5);
            glHCtx.fillRect((c * cw + cw - 4) * 0.5, y * 0.5, 2.5, h * 0.5);
            const depthGrad = glCtx.createLinearGradient(x, y, x, y + h);
            const baseShade = 32 + Math.floor(rnd * 28);
            depthGrad.addColorStop(0, `rgb(${baseShade + 22},${baseShade + 42},${baseShade + 58})`);
            depthGrad.addColorStop(0.65, `rgb(${baseShade},${baseShade + 18},${baseShade + 34})`);
            depthGrad.addColorStop(1, `rgb(${Math.max(12, baseShade - 10)},${baseShade + 4},${baseShade + 18})`);
            glCtx.fillStyle = depthGrad;
            glCtx.fillRect(x, y, w, h);
            if (rnd > 0.58) {
                glCtx.fillStyle = 'rgba(215, 232, 245, 0.16)';
                const blindH = h * (0.28 + seeded(idx + 71) * 0.35);
                glCtx.fillRect(x, y, w, blindH);
                glCtx.fillStyle = 'rgba(15, 25, 36, 0.22)';
                for (let b = y + 4; b < y + blindH; b += 4) {
                    glCtx.fillRect(x, b, w, 1);
                }
            }
            if (rnd > 0.46) {
                const hueRoll = seeded(idx + 911);
                const bright = 0.52 + seeded(idx + 1200) * 0.48;
                glECtx.fillStyle =
                    hueRoll > 0.42
                        ? `rgba(255, 218, 152, ${bright.toFixed(2)})`
                        : hueRoll > 0.18
                            ? `rgba(255, 239, 210, ${(bright * 0.92).toFixed(2)})`
                            : `rgba(176, 224, 255, ${(bright * 0.86).toFixed(2)})`;
                glECtx.fillRect(x + 3, y + 3, w - 6, h - 6);
                glECtx.fillStyle = 'rgba(12, 16, 24, 0.35)';
                glECtx.fillRect(x + 3, y + h * 0.68, w * (0.35 + seeded(idx + 41) * 0.4), h * 0.25);
            }
        }
    }
    const glNC = heightCanvasToNormalCanvas(glHC, 3.0);
    const [trC, trCtx] = makeCanvas(1024, 1024);
    const [trEC, trECtx] = makeCanvas(1024, 1024);
    const [trHC, trHCtx] = makeCanvas(512, 512);
    trCtx.fillStyle = '#c8beb0';
    trCtx.fillRect(0, 0, 1024, 1024);
    trECtx.fillStyle = '#000000';
    trECtx.fillRect(0, 0, 1024, 1024);
    trHCtx.fillStyle = '#d4d4d4';
    trHCtx.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 14; r++) {
        const rowH = 1024 / 14;
        const y = r * rowH;
        trCtx.fillStyle = '#a89d8b';
        trCtx.fillRect(0, y, 1024, 6);
        trCtx.fillStyle = '#ddd5c8';
        trCtx.fillRect(0, y + 6, 1024, 3);
        trHCtx.fillStyle = '#8e8e8e';
        trHCtx.fillRect(0, y * 0.5, 512, 3);
        for (let c = 0; c < 10; c++) {
            const colW = 1024 / 10;
            const x = c * colW + 14;
            const winW = colW - 28;
            const winH = rowH - 28;
            trCtx.fillStyle = '#22313f';
            trCtx.fillRect(x, y + 15, winW, winH);
            trCtx.strokeStyle = '#6c6358';
            trCtx.lineWidth = 3;
            trCtx.strokeRect(x, y + 15, winW, winH);
            trHCtx.fillStyle = '#4a4a4a';
            trHCtx.fillRect(x * 0.5, (y + 15) * 0.5, winW * 0.5, winH * 0.5);
            if (seeded(r * 13 + c * 7) > 0.48) {
                trECtx.fillStyle = 'rgba(255, 214, 152, 0.9)';
                trECtx.fillRect(x + 4, y + 19, winW - 8, winH - 8);
            }
        }
    }
    const trNC = heightCanvasToNormalCanvas(trHC, 3.2);
    const [brC, brCtx] = makeCanvas(1024, 1024);
    const [brEC, brECtx] = makeCanvas(1024, 1024);
    const [brHC, brHCtx] = makeCanvas(512, 512);
    brCtx.fillStyle = '#b59f89';
    brCtx.fillRect(0, 0, 1024, 1024);
    brECtx.fillStyle = '#000000';
    brECtx.fillRect(0, 0, 1024, 1024);
    brHCtx.fillStyle = '#cfcfcf';
    brHCtx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 128; row++) {
        brCtx.fillStyle = row % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
        brCtx.fillRect(0, row * 8, 1024, 7);
        brHCtx.fillStyle = row % 2 === 0 ? '#a8a8a8' : '#dadada';
        brHCtx.fillRect(0, row * 4, 512, 3.5);
    }
    for (let r = 0; r < 10; r++) {
        const rowH = 1024 / 10;
        const y = r * rowH + 18;
        brCtx.fillStyle = '#8b7b6a';
        brCtx.fillRect(0, r * rowH, 1024, 5);
        for (let c = 0; c < 8; c++) {
            const colW = 1024 / 8;
            const x = c * colW + 22;
            const winW = colW - 44;
            const winH = rowH - 38;
            brCtx.fillStyle = '#202933';
            brCtx.fillRect(x, y, winW, winH);
            brCtx.fillStyle = '#e5ded3';
            brCtx.fillRect(x - 4, y + winH, winW + 8, 6);
            brHCtx.fillStyle = '#383838';
            brHCtx.fillRect(x * 0.5, y * 0.5, winW * 0.5, winH * 0.5);
            brHCtx.fillStyle = '#f5f5f5';
            brHCtx.fillRect((x - 4) * 0.5, (y + winH) * 0.5, (winW + 8) * 0.5, 3.5);
            if (seeded(r * 19 + c * 11 + 50) > 0.44) {
                brECtx.fillStyle = 'rgba(255, 202, 134, 0.9)';
                brECtx.fillRect(x + 4, y + 4, winW - 8, winH - 8);
            }
        }
    }
    const brNC = heightCanvasToNormalCanvas(brHC, 3.0);
    const [adC, adCtx] = makeCanvas(512, 512);
    const [adEC, adECtx] = makeCanvas(512, 512);
    adCtx.fillStyle = '#ebe1d5';
    adCtx.fillRect(0, 0, 512, 512);
    adECtx.fillStyle = '#000000';
    adECtx.fillRect(0, 0, 512, 512);
    for (let c = 0; c < 16; c++) {
        adCtx.fillStyle = c % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.04)';
        adCtx.fillRect(c * 32, 0, 12, 512);
    }
    for (let r = 0; r < 8; r++) {
        const y = r * 64 + 14;
        adCtx.fillStyle = '#ffffff';
        adCtx.fillRect(0, r * 64, 512, 5);
        for (let c = 0; c < 6; c++) {
            const x = c * 85 + 18;
            adCtx.fillStyle = '#1e3545';
            adCtx.fillRect(x, y, 46, 36);
            if (seeded(r * 23 + c * 5 + 77) > 0.42) {
                adECtx.fillStyle = seeded(r + c) > 0.5 ? 'rgba(255, 206, 152, 0.88)' : 'rgba(130, 232, 235, 0.65)';
                adECtx.fillRect(x + 2, y + 2, 42, 32);
            }
        }
    }
    const [indC, indCtx] = makeCanvas(256, 256);
    const [indHC, indHCtx] = makeCanvas(256, 256);
    indCtx.fillStyle = '#636b75';
    indCtx.fillRect(0, 0, 256, 256);
    indHCtx.fillStyle = '#808080';
    indHCtx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) {
        indCtx.fillStyle = 'rgba(255,255,255,0.07)';
        indCtx.fillRect(x, 0, 3, 256);
        indCtx.fillStyle = 'rgba(0,0,0,0.12)';
        indCtx.fillRect(x + 4, 0, 3, 256);
        indHCtx.fillStyle = '#c8c8c8';
        indHCtx.fillRect(x, 0, 4, 256);
        indHCtx.fillStyle = '#505050';
        indHCtx.fillRect(x + 4, 0, 4, 256);
    }
    const grimeGrad = indCtx.createLinearGradient(0, 160, 0, 256);
    grimeGrad.addColorStop(0, 'rgba(20,22,25,0)');
    grimeGrad.addColorStop(1, 'rgba(20,22,25,0.45)');
    indCtx.fillStyle = grimeGrad;
    indCtx.fillRect(0, 160, 256, 96);
    const indNC = heightCanvasToNormalCanvas(indHC, 2.8);
    const [sfC, sfCtx] = makeCanvas(1024, 512);
    const [sfEC, sfECtx] = makeCanvas(1024, 512);
    sfCtx.fillStyle = '#383e46';
    sfCtx.fillRect(0, 0, 1024, 512);
    sfECtx.fillStyle = '#000000';
    sfECtx.fillRect(0, 0, 1024, 512);
    sfCtx.fillStyle = '#525a65';
    sfCtx.fillRect(0, 0, 1024, 62);
    sfCtx.fillStyle = '#242930';
    sfCtx.fillRect(0, 448, 1024, 64);
    const bayCount = 4;
    const bayW = 1024 / bayCount;
    for (let b = 0; b < bayCount; b++) {
        const bx = b * bayW;
        sfCtx.fillStyle = '#6d737c';
        sfCtx.fillRect(bx, 62, 22, 386);
        sfCtx.fillRect(bx + bayW - 22, 62, 22, 386);
        const winX = bx + 26;
        const winW = bayW - 52;
        const isDoorBay = b === 1 || b === 2;
        if (isDoorBay) {
            sfCtx.fillStyle = '#1b2632';
            sfCtx.fillRect(winX, 72, winW, 376);
            const warmGrad = sfECtx.createLinearGradient(winX, 78, winX, 448);
            warmGrad.addColorStop(0, 'rgba(255, 226, 174, 0.92)');
            warmGrad.addColorStop(1, 'rgba(255, 198, 128, 0.45)');
            sfECtx.fillStyle = warmGrad;
            sfECtx.fillRect(winX + 6, 78, winW - 12, 368);
            sfCtx.fillStyle = '#141920';
            sfCtx.fillRect(winX + winW * 0.5 - 4, 155, 8, 293);
            sfCtx.fillRect(winX, 150, winW, 8);
            sfECtx.fillStyle = '#000000';
            sfECtx.fillRect(winX + winW * 0.5 - 4, 155, 8, 293);
            sfECtx.fillRect(winX, 150, winW, 8);
        }
        else {
            sfCtx.fillStyle = '#1e2c3a';
            sfCtx.fillRect(winX, 74, winW, 315);
            const shopGrad = sfECtx.createLinearGradient(winX, 80, winX, 388);
            shopGrad.addColorStop(0, 'rgba(255, 232, 186, 0.85)');
            shopGrad.addColorStop(1, 'rgba(240, 185, 115, 0.35)');
            sfECtx.fillStyle = shopGrad;
            sfECtx.fillRect(winX + 6, 80, winW - 12, 304);
            sfCtx.fillStyle = '#161c24';
            sfCtx.fillRect(winX + winW * 0.5 - 3, 74, 6, 315);
            sfECtx.fillStyle = '#000000';
            sfECtx.fillRect(winX + winW * 0.5 - 3, 74, 6, 315);
        }
    }
    const [wdC, wdCtx] = makeCanvas(256, 256);
    const [wdHC, wdHCtx] = makeCanvas(256, 256);
    wdCtx.fillStyle = '#73573f';
    wdCtx.fillRect(0, 0, 256, 256);
    wdHCtx.fillStyle = '#b4b4b4';
    wdHCtx.fillRect(0, 0, 256, 256);
    for (let p = 0; p < 16; p++) {
        const py = p * 16;
        const tone = 92 + Math.floor(seeded(p * 17 + 3) * 28);
        wdCtx.fillStyle = `rgb(${tone + 18},${tone},${tone - 22})`;
        wdCtx.fillRect(0, py + 1, 256, 14);
        wdCtx.fillStyle = 'rgba(28,18,10,0.45)';
        wdCtx.fillRect(0, py, 256, 2);
        wdHCtx.fillStyle = '#404040';
        wdHCtx.fillRect(0, py, 256, 2);
    }
    const wdNC = heightCanvasToNormalCanvas(wdHC, 2.8);
    const [hpC, hpCtx] = makeCanvas(256, 256);
    hpCtx.fillStyle = '#313740';
    hpCtx.fillRect(0, 0, 256, 256);
    hpCtx.strokeStyle = '#ffc23a';
    hpCtx.lineWidth = 10;
    hpCtx.beginPath();
    hpCtx.arc(128, 128, 92, 0, Math.PI * 2);
    hpCtx.stroke();
    hpCtx.fillStyle = '#f8fafc';
    hpCtx.fillRect(84, 72, 20, 112);
    hpCtx.fillRect(152, 72, 20, 112);
    hpCtx.fillRect(84, 118, 88, 20);
    const [saC, saCtx] = makeCanvas(256, 256);
    const [saHC, saHCtx] = makeCanvas(256, 256);
    saCtx.fillStyle = '#d4bf96';
    saCtx.fillRect(0, 0, 256, 256);
    saHCtx.fillStyle = '#909090';
    saHCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
        const wave = Math.sin(y * 0.24) * 14;
        const shade = Math.round(128 + wave);
        saHCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
        saHCtx.fillRect(0, y, 256, 2);
    }
    for (let i = 0; i < 6500; i++) {
        const x = seeded(i * 3 + 20) * 256;
        const y = seeded(i * 5 + 40) * 256;
        const c = 190 + Math.floor(seeded(i * 7) * 34);
        saCtx.fillStyle = `rgb(${c},${c - 18},${c - 52})`;
        saCtx.fillRect(x, y, 2, 2);
    }
    const saNC = heightCanvasToNormalCanvas(saHC, 1.8);
    const [grC, grCtx] = makeCanvas(256, 256);
    const [grHC, grHCtx] = makeCanvas(256, 256);
    grCtx.fillStyle = '#3a5d39';
    grCtx.fillRect(0, 0, 256, 256);
    grHCtx.fillStyle = '#888888';
    grHCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6800; i++) {
        const x = seeded(i * 11 + 8) * 256;
        const y = seeded(i * 13 + 9) * 256;
        const g = 74 + Math.floor(seeded(i * 17) * 34);
        grCtx.fillStyle = `rgb(${Math.floor(g * 0.64)},${g},${Math.floor(g * 0.56)})`;
        grCtx.fillRect(x, y, 2, 2);
        const hVal = 110 + Math.floor(seeded(i * 19 + 5) * 65);
        grHCtx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
        grHCtx.fillRect(x, y, 2, 2);
    }
    const grNC = heightCanvasToNormalCanvas(grHC, 1.8);
    const aspAOC = heightCanvasToAoCanvas(aspBC, 1.8);
    const swRC = heightCanvasToAoCanvas(swBC, 1.4);
    const conAOC = heightCanvasToAoCanvas(conRC, 1.6);
    const wdAOC = heightCanvasToAoCanvas(wdHC, 2.2);
    const wdRC = heightCanvasToAoCanvas(wdHC, 1.2);
    cachedBundle = {
        asphaltMap: finalizeTexture(aspC, 12, 12, true),
        asphaltRoughness: finalizeTexture(aspRC, 12, 12, false),
        asphaltBump: finalizeTexture(aspBC, 12, 12, false),
        asphaltNormalMap: finalizeTexture(aspNC, 12, 12, false),
        asphaltAoMap: finalizeAoTexture(aspAOC, 12, 12),
        sidewalkMap: finalizeTexture(swC, 6, 6, true),
        sidewalkBump: finalizeTexture(swBC, 6, 6, false),
        sidewalkNormalMap: finalizeTexture(swNC, 6, 6, false),
        sidewalkRoughness: finalizeTexture(swRC, 6, 6, false),
        concreteMap: finalizeTexture(conC, 2, 2, true),
        concreteNormalMap: finalizeTexture(conNC, 2, 2, false),
        concreteRoughness: finalizeTexture(conRC, 2, 2, false),
        concreteAoMap: finalizeAoTexture(conAOC, 2, 2),
        glassTowerMap: finalizeTexture(glC, 1, 1, true),
        glassTowerEmissive: finalizeTexture(glEC, 1, 1, true),
        glassTowerRoughness: finalizeTexture(glRC, 1, 1, false),
        glassTowerNormalMap: finalizeTexture(glNC, 1, 1, false),
        travertineMap: finalizeTexture(trC, 1, 1, true),
        travertineEmissive: finalizeTexture(trEC, 1, 1, true),
        travertineNormalMap: finalizeTexture(trNC, 1, 1, false),
        brickMap: finalizeTexture(brC, 1, 1, true),
        brickEmissive: finalizeTexture(brEC, 1, 1, true),
        brickNormalMap: finalizeTexture(brNC, 1, 1, false),
        artDecoMap: finalizeTexture(adC, 1, 1, true),
        artDecoEmissive: finalizeTexture(adEC, 1, 1, true),
        industrialMap: finalizeTexture(indC, 2, 1, true),
        industrialNormalMap: finalizeTexture(indNC, 2, 1, false),
        storefrontMap: finalizeTexture(sfC, 1, 1, true),
        storefrontEmissive: finalizeTexture(sfEC, 1, 1, true),
        woodMap: finalizeTexture(wdC, 24, 2, true),
        woodNormalMap: finalizeTexture(wdNC, 24, 2, false),
        woodRoughness: finalizeTexture(wdRC, 24, 2, false),
        woodAoMap: finalizeAoTexture(wdAOC, 24, 2),
        helipadMap: finalizeTexture(hpC, 1, 1, true),
        sandMap: finalizeTexture(saC, 18, 6, true),
        sandNormalMap: finalizeTexture(saNC, 18, 6, false),
        grassMap: finalizeTexture(grC, 4, 4, true),
        grassNormalMap: finalizeTexture(grNC, 4, 4, false),
    };
    return cachedBundle;
}
