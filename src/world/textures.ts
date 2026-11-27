import * as THREE from 'three';

export interface ProceduralTextureBundle {
  asphaltMap: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  glassTowerMap: THREE.CanvasTexture;
  glassTowerEmissive: THREE.CanvasTexture;
  glassTowerRoughness: THREE.CanvasTexture;
  travertineMap: THREE.CanvasTexture;
  travertineEmissive: THREE.CanvasTexture;
  brickMap: THREE.CanvasTexture;
  brickEmissive: THREE.CanvasTexture;
  artDecoMap: THREE.CanvasTexture;
  artDecoEmissive: THREE.CanvasTexture;
  industrialMap: THREE.CanvasTexture;
  storefrontMap: THREE.CanvasTexture;
  storefrontEmissive: THREE.CanvasTexture;
  helipadMap: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
}

let cachedBundle: ProceduralTextureBundle | null = null;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
): THREE.CanvasTexture {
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

export function getCityTextures(): ProceduralTextureBundle {
  if (cachedBundle) return cachedBundle;

  const [aspC, aspCtx] = makeCanvas(512, 512);
  const [aspRC, aspRCtx] = makeCanvas(512, 512);
  const [aspBC, aspBCtx] = makeCanvas(512, 512);
  aspCtx.fillStyle = '#24282f';
  aspCtx.fillRect(0, 0, 512, 512);
  aspRCtx.fillStyle = '#d4d4d4';
  aspRCtx.fillRect(0, 0, 512, 512);
  aspBCtx.fillStyle = '#808080';
  aspBCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 16000; i++) {
    const x = seeded(i * 3) * 512;
    const y = seeded(i * 3 + 1) * 512;
    const v = 26 + Math.floor(seeded(i * 3 + 2) * 32);
    aspCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    aspCtx.fillRect(x, y, 2, 2);
    const bv = 95 + Math.floor(seeded(i * 5) * 65);
    aspBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    aspBCtx.fillRect(x, y, 2, 2);
  }

  for (let p = 0; p < 18; p++) {
    const px = seeded(p * 17) * 512;
    const py = seeded(p * 19) * 512;
    const rx = 24 + seeded(p * 23) * 44;
    const ry = 8 + seeded(p * 29) * 16;
    const grad = aspRCtx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
    grad.addColorStop(0, 'rgba(175,175,175,0.28)');
    grad.addColorStop(0.7, 'rgba(195,195,195,0.14)');
    grad.addColorStop(1, 'rgba(212,212,212,0)');
    aspRCtx.fillStyle = grad;
    aspRCtx.beginPath();
    aspRCtx.ellipse(px, py, rx, ry, seeded(p) * 0.25, 0, Math.PI * 2);
    aspRCtx.fill();
  }

  const [swC, swCtx] = makeCanvas(256, 256);
  const [swBC, swBCtx] = makeCanvas(256, 256);
  swCtx.fillStyle = '#9aa0a6';
  swCtx.fillRect(0, 0, 256, 256);
  swBCtx.fillStyle = '#9a9a9a';
  swBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4500; i++) {
    const x = seeded(i * 7) * 256;
    const y = seeded(i * 11) * 256;
    const c = 135 + Math.floor(seeded(i * 13) * 35);
    swCtx.fillStyle = `rgb(${c},${c},${c - 2})`;
    swCtx.fillRect(x, y, 2, 2);
  }
  swCtx.strokeStyle = 'rgba(45,48,54,0.45)';
  swCtx.lineWidth = 2;
  swBCtx.strokeStyle = '#383838';
  swBCtx.lineWidth = 3;
  for (let g = 0; g <= 256; g += 64) {
    swCtx.beginPath(); swCtx.moveTo(g, 0); swCtx.lineTo(g, 256); swCtx.stroke();
    swCtx.beginPath(); swCtx.moveTo(0, g); swCtx.lineTo(256, g); swCtx.stroke();
    swBCtx.beginPath(); swBCtx.moveTo(g, 0); swBCtx.lineTo(g, 256); swBCtx.stroke();
    swBCtx.beginPath(); swBCtx.moveTo(0, g); swBCtx.lineTo(256, g); swBCtx.stroke();
  }

  const [glC, glCtx] = makeCanvas(1024, 1024);
  const [glEC, glECtx] = makeCanvas(1024, 1024);
  const [glRC, glRCtx] = makeCanvas(1024, 1024);
  glCtx.fillStyle = '#15202b';
  glCtx.fillRect(0, 0, 1024, 1024);
  glECtx.fillStyle = '#000000';
  glECtx.fillRect(0, 0, 1024, 1024);
  glRCtx.fillStyle = '#141414';
  glRCtx.fillRect(0, 0, 1024, 1024);

  const cols = 10;
  const rows = 20;
  const cw = 1024 / cols;
  const rh = 1024 / rows;
  for (let r = 0; r < rows; r++) {

    glCtx.fillStyle = '#0e151d';
    glCtx.fillRect(0, r * rh, 1024, 9);
    glCtx.fillStyle = '#263442';
    glCtx.fillRect(0, r * rh + 9, 1024, 2);
    glRCtx.fillStyle = '#999999';
    glRCtx.fillRect(0, r * rh, 1024, 11);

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

      const depthGrad = glCtx.createLinearGradient(x, y, x, y + h);
      const baseShade = 32 + Math.floor(rnd * 30);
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

  const [trC, trCtx] = makeCanvas(1024, 1024);
  const [trEC, trECtx] = makeCanvas(1024, 1024);
  trCtx.fillStyle = '#c8beb0';
  trCtx.fillRect(0, 0, 1024, 1024);
  trECtx.fillStyle = '#000000';
  trECtx.fillRect(0, 0, 1024, 1024);
  for (let r = 0; r < 14; r++) {
    const rowH = 1024 / 14;
    const y = r * rowH;
    trCtx.fillStyle = '#a89d8b';
    trCtx.fillRect(0, y, 1024, 6);
    trCtx.fillStyle = '#ddd5c8';
    trCtx.fillRect(0, y + 6, 1024, 3);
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
      if (seeded(r * 13 + c * 7) > 0.48) {
        trECtx.fillStyle = 'rgba(255, 214, 152, 0.9)';
        trECtx.fillRect(x + 4, y + 19, winW - 8, winH - 8);
      }
    }
  }

  const [brC, brCtx] = makeCanvas(1024, 1024);
  const [brEC, brECtx] = makeCanvas(1024, 1024);
  brCtx.fillStyle = '#b59f89';
  brCtx.fillRect(0, 0, 1024, 1024);
  brECtx.fillStyle = '#000000';
  brECtx.fillRect(0, 0, 1024, 1024);
  for (let row = 0; row < 128; row++) {
    brCtx.fillStyle = row % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
    brCtx.fillRect(0, row * 8, 1024, 7);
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
      if (seeded(r * 19 + c * 11 + 50) > 0.44) {
        brECtx.fillStyle = 'rgba(255, 202, 134, 0.9)';
        brECtx.fillRect(x + 4, y + 4, winW - 8, winH - 8);
      }
    }
  }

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
  indCtx.fillStyle = '#636b75';
  indCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    indCtx.fillStyle = 'rgba(255,255,255,0.07)';
    indCtx.fillRect(x, 0, 3, 256);
    indCtx.fillStyle = 'rgba(0,0,0,0.12)';
    indCtx.fillRect(x + 4, 0, 3, 256);
  }
  const grimeGrad = indCtx.createLinearGradient(0, 160, 0, 256);
  grimeGrad.addColorStop(0, 'rgba(20,22,25,0)');
  grimeGrad.addColorStop(1, 'rgba(20,22,25,0.45)');
  indCtx.fillStyle = grimeGrad;
  indCtx.fillRect(0, 160, 256, 96);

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
    } else {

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
  saCtx.fillStyle = '#d9c59b';
  saCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const x = seeded(i * 3 + 20) * 256;
    const y = seeded(i * 5 + 40) * 256;
    const c = 195 + Math.floor(seeded(i * 7) * 35);
    saCtx.fillStyle = `rgb(${c},${c - 18},${c - 54})`;
    saCtx.fillRect(x, y, 2, 2);
  }

  const [grC, grCtx] = makeCanvas(256, 256);
  grCtx.fillStyle = '#365836';
  grCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const x = seeded(i * 11 + 8) * 256;
    const y = seeded(i * 13 + 9) * 256;
    const g = 72 + Math.floor(seeded(i * 17) * 36);
    grCtx.fillStyle = `rgb(${Math.floor(g * 0.62)},${g},${Math.floor(g * 0.56)})`;
    grCtx.fillRect(x, y, 2, 2);
  }

  cachedBundle = {
    asphaltMap: finalizeTexture(aspC, 12, 12, true),
    asphaltRoughness: finalizeTexture(aspRC, 12, 12, false),
    asphaltBump: finalizeTexture(aspBC, 12, 12, false),
    sidewalkMap: finalizeTexture(swC, 6, 6, true),
    sidewalkBump: finalizeTexture(swBC, 6, 6, false),
    glassTowerMap: finalizeTexture(glC, 1, 1, true),
    glassTowerEmissive: finalizeTexture(glEC, 1, 1, true),
    glassTowerRoughness: finalizeTexture(glRC, 1, 1, false),
    travertineMap: finalizeTexture(trC, 1, 1, true),
    travertineEmissive: finalizeTexture(trEC, 1, 1, true),
    brickMap: finalizeTexture(brC, 1, 1, true),
    brickEmissive: finalizeTexture(brEC, 1, 1, true),
    artDecoMap: finalizeTexture(adC, 1, 1, true),
    artDecoEmissive: finalizeTexture(adEC, 1, 1, true),
    industrialMap: finalizeTexture(indC, 2, 1, true),
    storefrontMap: finalizeTexture(sfC, 1, 1, true),
    storefrontEmissive: finalizeTexture(sfEC, 1, 1, true),
    helipadMap: finalizeTexture(hpC, 1, 1, true),
    sandMap: finalizeTexture(saC, 18, 6, true),
    grassMap: finalizeTexture(grC, 4, 4, true),
  };

  return cachedBundle;
}
