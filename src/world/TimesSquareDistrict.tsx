import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { paintAndTransformGeometry } from './architectureGeo';
import { liveAtmosphere } from './AtmosphereSystem';
import { livePlayer } from '../vehicles/liveMotion';

interface DynamicAdScreen {
  id: string;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  draw: (time: number) => void;
}

function createDynamicAdScreens(): DynamicAdScreen[] {
  const specs: {
    id: string;
    w: number;
    h: number;
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;
  }[] = [
    {
      id: 'tech-apex',
      w: 512,
      h: 256,
      draw: (ctx, w, h, t) => {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#041428');
        g.addColorStop(0.55, '#0b3b6e');
        g.addColorStop(1, '#06b6d4');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        for (let i = 0; i < 6; i++) {
          const px = ((i * 95 + t * 65) % (w + 80)) - 40;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
          ctx.fillRect(px, 0, 26, h);
        }

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.strokeRect(326, 36 + Math.sin(t * 2.2) * 8, 126, 184);
        ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
        ctx.fillRect(334, 46 + Math.sin(t * 2.2) * 8, 110, 164);

        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 42px sans-serif';
        ctx.fillText('APEX X1 PRO', 28, 88);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 22px monospace';
        ctx.fillText('QUANTUM 3NM · HOLO-CAM', 28, 130);
        ctx.fillStyle = '#ffc23a';
        ctx.font = 'bold 20px monospace';
        ctx.fillText('AVAILABLE AT FREECITY PLAZA', 28, 188);
      },
    },
    {
      id: 'auto-veloce',
      w: 512,
      h: 256,
      draw: (ctx, w, h, t) => {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#180510');
        g.addColorStop(0.6, '#6d0e2f');
        g.addColorStop(1, '#f97316');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(255, 194, 58, 0.45)';
        ctx.lineWidth = 3;
        for (let r = 0; r < 5; r++) {
          const sx = (t * 220 + r * 120) % (w + 180) - 180;
          ctx.beginPath();
          ctx.moveTo(sx, 200);
          ctx.lineTo(sx + 160, 200);
          ctx.stroke();
        }

        ctx.fillStyle = '#fff7ed';
        ctx.font = 'bold 46px sans-serif';
        ctx.fillText('VELOCE HYPER-EV', 26, 92);
        ctx.fillStyle = '#fb923c';
        ctx.font = 'bold 24px monospace';
        ctx.fillText('0 - 100 KM/H · 1.8 SEC', 26, 138);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 18px monospace';
        ctx.fillText('TEST DRIVE · EAST DRIFT CIRCUIT', 26, 178);
      },
    },
    {
      id: 'fashion-aura',
      w: 512,
      h: 256,
      draw: (ctx, w, h, t) => {
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.4);
        ctx.fillStyle = '#120f16';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = `rgba(236, 72, 153, ${0.18 + pulse * 0.16})`;
        ctx.beginPath();
        ctx.arc(390, 128, 92 + pulse * 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 3;
        ctx.strokeRect(16, 16, w - 32, h - 32);

        ctx.fillStyle = '#fef3c7';
        ctx.font = 'italic bold 54px Georgia, serif';
        ctx.fillText('AURA', 40, 102);
        ctx.fillStyle = '#f9a8d4';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText('NYC · FREECITY FLAGSHIP', 42, 146);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '18px monospace';
        ctx.fillText('LUMINOUS COUTURE 2026', 42, 186);
      },
    },
    {
      id: 'gaming-nebula',
      w: 512,
      h: 256,
      draw: (ctx, w, h, t) => {
        ctx.fillStyle = '#0c0424';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2;
        for (let y = 0; y < h; y += 28) {
          ctx.beginPath();
          ctx.moveTo(0, (y + t * 24) % h);
          ctx.lineTo(w, (y + t * 24) % h);
          ctx.stroke();
        }
        ctx.fillStyle = '#e879f9';
        ctx.font = 'bold 44px sans-serif';
        ctx.fillText('NEBULA ARENA', 28, 94);
        ctx.fillStyle = '#22d3ee';
        ctx.font = 'bold 24px monospace';
        ctx.fillText('CHAMPIONSHIP LIVE TONIGHT', 28, 138);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 20px monospace';
        ctx.fillText('$5M PRIZE · TIMES SQ BOWL', 28, 184);
      },
    },
    {
      id: 'broadway-live',
      w: 512,
      h: 256,
      draw: (ctx, w, h, t) => {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#2a0808');
        g.addColorStop(1, '#b91c1c');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        for (let b = 0; b < 14; b++) {
          const bh = 24 + Math.abs(Math.sin(t * 5.2 + b * 0.7)) * 78;
          ctx.fillStyle = b % 2 === 0 ? '#ffc23a' : '#fef08a';
          ctx.fillRect(28 + b * 32, h - 22 - bh, 20, bh);
        }

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 42px sans-serif';
        ctx.fillText('BROADWAY LIVE', 28, 72);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 22px monospace';
        ctx.fillText('ELECTRIC HORIZON · 20:00 SHOW', 28, 112);
      },
    },
    {
      id: 'kinetix-ai',
      w: 512,
      h: 512,
      draw: (ctx, w, h, t) => {
        ctx.fillStyle = '#04121b';
        ctx.fillRect(0, 0, w, h);
        const nodes = [
          [110, 140],
          [260, 90],
          [390, 170],
          [150, 340],
          [340, 380],
        ];
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.55)';
        ctx.lineWidth = 3;
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          const b = nodes[(i + 1) % nodes.length];
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
        nodes.forEach(([nx, ny], idx) => {
          const r = 10 + Math.sin(t * 3 + idx) * 4;
          ctx.fillStyle = '#2dd4bf';
          ctx.beginPath();
          ctx.arc(nx, ny, r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 48px sans-serif';
        ctx.fillText('KINETIX', 46, 238);
        ctx.fillStyle = '#5eead4';
        ctx.font = 'bold 28px monospace';
        ctx.fillText('NEURAL OS 2.0', 46, 282);
        ctx.fillStyle = '#ffc23a';
        ctx.font = 'bold 20px monospace';
        ctx.fillText('TIMES SQUARE CORE TOWER', 46, 456);
      },
    },
    {
      id: 'broadway-ticker',
      w: 1024,
      h: 128,
      draw: (ctx, w, h, t) => {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(0, 0, w, 10);
        ctx.fillRect(0, h - 10, w, 10);

        const msg =
          '  FREECITY TIMES SQUARE  ★  APEX +4.8%  ★  VELOCE EV +6.2%  ★  BROADWAY SHOWTIME 20:00  ★  NEBULA FINALS LIVE  ★  EAST DRIFT OPEN  ';
        ctx.font = 'bold 48px monospace';
        const tw = ctx.measureText(msg).width;
        const off = -((t * 140) % tw);
        ctx.fillStyle = '#ffc23a';
        ctx.fillText(msg, off, 80);
        ctx.fillText(msg, off + tw, 80);
      },
    },
  ];

  return specs.map((s) => {
    const canvas = document.createElement('canvas');
    canvas.width = s.w;
    canvas.height = s.h;
    const ctx = canvas.getContext('2d')!;
    s.draw(ctx, s.w, s.h, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return {
      id: s.id,
      canvas,
      ctx,
      tex,
      draw: (t: number) => {
        s.draw(ctx, s.w, s.h, t);
        tex.needsUpdate = true;
      },
    };
  });
}

function getSkyscraperExtensions() {
  return [
    {
      id: 'ts-one-times-sq',
      x: -21,
      z: 141,
      baseY: 64,
      tiers: [
        { w: 30, h: 38, d: 30, col: '#131d2c', trim: '#38bdf8' },
        { w: 20, h: 28, d: 20, col: '#0f172a', trim: '#f43f5e' },
        { w: 10, h: 16, d: 10, col: '#1e293b', trim: '#ffc23a' },
      ],
      spireH: 22,
    },
    {
      id: 'ts-east-tower',
      x: 21,
      z: 141,
      baseY: 16,
      tiers: [
        { w: 30, h: 52, d: 30, col: '#172538', trim: '#ec4899' },
        { w: 22, h: 34, d: 22, col: '#101b29', trim: '#22d3ee' },
        { w: 12, h: 18, d: 12, col: '#0b1320', trim: '#f59e0b' },
      ],
      spireH: 18,
    },
    {
      id: 'ts-broadway-north',
      x: 99,
      z: 141,
      baseY: 14,
      tiers: [
        { w: 30, h: 66, d: 28, col: '#1a2738', trim: '#38bdf8' },
        { w: 22, h: 40, d: 22, col: '#0f172a', trim: '#a855f7' },
      ],
      spireH: 16,
    },
    {
      id: 'ts-meridian-corner',
      x: 141,
      z: 141,
      baseY: 16,
      tiers: [
        { w: 30, h: 48, d: 30, col: '#162030', trim: '#f97316' },
        { w: 20, h: 32, d: 20, col: '#101824', trim: '#38bdf8' },
      ],
      spireH: 14,
    },
    {
      id: 'ts-long-west-tower',
      x: 219,
      z: -120,
      baseY: 72,
      tiers: [
        { w: 30, h: 34, d: 64, col: '#0f1e30', trim: '#22d3ee' },
        { w: 20, h: 24, d: 40, col: '#09121e', trim: '#f43f5e' },
      ],
      spireH: 20,
    },
    {
      id: 'ts-long-east-tower',
      x: 261,
      z: -120,
      baseY: 54,
      tiers: [
        { w: 30, h: 38, d: 64, col: '#122134', trim: '#a855f7' },
        { w: 20, h: 24, d: 38, col: '#0a1421', trim: '#ffc23a' },
      ],
      spireH: 16,
    },
  ];
}

interface CornerWrapCampaign {
  id: string;
  leftTex: THREE.CanvasTexture;
  rightTex: THREE.CanvasTexture;
}

function drawContourCokeBottle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  variant: 'classic' | 'zero',
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Outer bottle contour silhouette
  ctx.fillStyle = variant === 'zero' ? '#0b0b0e' : '#3a0608';
  ctx.beginPath();
  ctx.moveTo(-18, -150);
  ctx.lineTo(18, -150);
  ctx.lineTo(24, -105);
  ctx.bezierCurveTo(32, -62, 54, -36, 52, 8);
  ctx.bezierCurveTo(50, 52, 40, 82, 44, 128);
  ctx.lineTo(44, 156);
  ctx.quadraticCurveTo(0, 166, -44, 156);
  ctx.lineTo(-44, 128);
  ctx.bezierCurveTo(-40, 82, -50, 52, -52, 8);
  ctx.bezierCurveTo(-54, -36, -32, -62, -24, -105);
  ctx.closePath();
  ctx.fill();

  // Glass highlight sheen
  const glassGrad = ctx.createLinearGradient(-46, 0, 46, 0);
  glassGrad.addColorStop(0, 'rgba(255,255,255,0.28)');
  glassGrad.addColorStop(0.28, 'rgba(255,255,255,0.06)');
  glassGrad.addColorStop(0.75, 'rgba(255,255,255,0.04)');
  glassGrad.addColorStop(1, 'rgba(255,255,255,0.22)');
  ctx.fillStyle = glassGrad;
  ctx.fill();

  // Signature red/black band label
  ctx.fillStyle = variant === 'zero' ? '#111827' : '#dc2626';
  ctx.fillRect(-48, -28, 96, 58);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-48, -28, 96, 4);
  ctx.fillRect(-48, 26, 96, 4);

  // Bottle cap
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(-20, -162, 40, 14);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-20, -162, 40, 5);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Coca-Cola', 0, 1);

  ctx.restore();
}

function createCornerWrapCampaigns(): CornerWrapCampaign[] {
  const makePair = (
    id: string,
    drawLeft: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    drawRight: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  ): CornerWrapCampaign => {
    const build = (fn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) => {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 512;
      const ctx = canvas.getContext('2d')!;
      fn(ctx, canvas.width, canvas.height);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    };
    return { id, leftTex: build(drawLeft), rightTex: build(drawRight) };
  };

  // Campaign 1: Bold Coca-Cola Corner Wrap
  const cocaColaClassic = makePair(
    'coca-cola-classic',
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#991b1b');
      grad.addColorStop(0.55, '#dc2626');
      grad.addColorStop(1, '#b91c1c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle chilled condensation bubbles
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.arc((i * 137) % w, (i * 89) % h, 6 + (i % 5) * 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dynamic white ribbon wave exiting cleanly at y = 340 on right corner edge
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(0, 415);
      ctx.bezierCurveTo(320, 440, 680, 290, w, 340);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.font = '900 72px "Segoe UI", Arial, sans-serif';
      ctx.fillText('TASTE', 54, 118);
      ctx.fillText('THE FEELING', 54, 198);
      ctx.fillStyle = '#fee2e2';
      ctx.font = 'bold 30px monospace';
      ctx.fillText('ICE-COLD REFRESHMENT · FREECITY PLAZA', 56, 256);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic bold 76px Georgia, serif';
      ctx.fillText('Coca-Cola', 54, 466);

      drawContourCokeBottle(ctx, 845, 252, 1.32, 'classic');
    },
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#b91c1c');
      grad.addColorStop(0.5, '#dc2626');
      grad.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.arc((i * 113) % w, (i * 97) % h, 5 + (i % 4) * 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Continuous white ribbon picking up cleanly at y = 340 on left corner edge
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(0, 340);
      ctx.bezierCurveTo(320, 390, 720, 255, w, 285);
      ctx.stroke();

      drawContourCokeBottle(ctx, 188, 255, 1.24, 'classic');

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.font = 'italic bold 112px Georgia, serif';
      ctx.fillText('Coca-Cola', 355, 224);

      ctx.fillStyle = '#fef2f2';
      ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
      ctx.fillText('ORIGINAL TASTE · REAL MAGIC', 362, 284);

      ctx.fillStyle = '#fecaca';
      ctx.font = 'bold 24px monospace';
      ctx.fillText('CHILLED & READY EVERYWHERE IN FREECITY', 362, 434);
    },
  );

  // Campaign 2: Matte Charcoal Architectural Corner Banner matching user reference photo
  const athleteCorner = makePair(
    'athletic-corner',
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#1e1c21');
      grad.addColorStop(1, '#2c2930');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle gym backdrop vertical framing
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(460, 0, 140, h);
      ctx.fillRect(720, 0, 180, h);

      // Stacked editorial headline ("FOR THE REPS THAT REDEFINE YOU" style)
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'left';
      ctx.font = '900 58px Impact, "Arial Narrow", sans-serif';
      ctx.fillText('FOR THE', 46, 108);
      ctx.fillText('REPS THAT', 46, 174);
      ctx.fillText('REDEFINE', 46, 240);
      ctx.fillText('YOU', 46, 306);

      ctx.fillStyle = '#f59e0b';
      ctx.font = 'italic 900 44px sans-serif';
      ctx.fillText('APEX NUTRITION', 46, 456);

      // Flat editorial illustration of athlete holding barbell
      ctx.save();
      ctx.translate(650, 275);
      // Warm key highlight glow painted flat into artwork
      const glow = ctx.createRadialGradient(-20, -90, 10, -20, -60, 220);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-260, -240, 520, 440);

      // Silhouette torso/head/arms
      ctx.fillStyle = '#3f2e26';
      ctx.beginPath();
      ctx.arc(0, -145, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.fillRect(-52, -108, 104, 130);
      ctx.fillStyle = '#4a3428';
      ctx.fillRect(-94, -95, 36, 140);
      ctx.fillRect(58, -95, 36, 140);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-46, 24, 38, 130);
      ctx.fillRect(8, 24, 38, 130);

      // Barbell bar + red bumper plates
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(-250, 42, 500, 12);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(-220, -22, 48, 140);
      ctx.fillRect(172, -22, 48, 140);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-190, -14, 18, 124);
      ctx.fillRect(172, -14, 18, 124);
      ctx.restore();
    },
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#2c2930');
      grad.addColorStop(1, '#19181d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Product graphic silhouettes on left side near corner
      // Gold shaker
      ctx.fillStyle = '#d97706';
      ctx.fillRect(92, 165, 86, 200);
      ctx.fillStyle = '#111827';
      ctx.fillRect(88, 132, 94, 36);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('APEX', 135, 265);

      // Matte black tub
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(210, 125, 165, 250);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(204, 102, 177, 28);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(218, 238, 148, 86);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 42px sans-serif';
      ctx.fillText('APEX', 292, 194);
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('ISOLATE PRO', 292, 282);

      // Brand lockup on right ("APEX | MADE FOR ATHLETES")
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 900 88px sans-serif';
      ctx.fillText('APEX', 450, 268);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(708, 185, 4, 118);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '700 38px sans-serif';
      ctx.fillText('MADE FOR', 734, 232);
      ctx.fillText('ATHLETES', 734, 280);
    },
  );

  // Campaign 3: Coca-Cola Zero Sugar Midnight Corner Wrap
  const cocaZero = makePair(
    'coca-cola-zero',
    (ctx, w, h) => {
      ctx.fillStyle = '#111114';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 0, w, 24);
      ctx.fillRect(0, h - 24, w, 24);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(0, 370);
      ctx.bezierCurveTo(360, 410, 720, 265, w, 315);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.font = 'italic bold 82px Georgia, serif';
      ctx.fillText('Coca-Cola', 52, 148);
      ctx.fillStyle = '#ef4444';
      ctx.font = '900 62px sans-serif';
      ctx.fillText('ZERO SUGAR', 54, 232);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('BEST EVER TASTE? · OPEN FREECITY', 56, 442);
      drawContourCokeBottle(ctx, 842, 250, 1.3, 'zero');
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#111114';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 0, w, 24);
      ctx.fillRect(0, h - 24, w, 24);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(0, 315);
      ctx.bezierCurveTo(320, 355, 680, 245, w, 285);
      ctx.stroke();

      drawContourCokeBottle(ctx, 185, 254, 1.24, 'zero');
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(360, 118, 590, 175);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.font = 'italic bold 96px Georgia, serif';
      ctx.fillText('Coca-Cola', 392, 224);
      ctx.font = '900 42px sans-serif';
      ctx.fillText('ZERO SUGAR · REAL MAGIC', 362, 368);
    },
  );

  return [cocaColaClassic, athleteCorner, cocaZero];
}

function CornerWrapBanner({
  cornerX,
  cornerZ,
  baseY,
  height,
  leftWidth,
  rightWidth,
  dirX,
  dirZ,
  campaign,
  registerMat,
  matIdxStart,
}: {
  cornerX: number;
  cornerZ: number;
  baseY: number;
  height: number;
  leftWidth: number;
  rightWidth: number;
  dirX: 1 | -1;
  dirZ: 1 | -1;
  campaign: CornerWrapCampaign;
  registerMat: (idx: number) => (el: THREE.MeshStandardMaterial | null) => void;
  matIdxStart: number;
}) {
  // Flush panels meeting seamlessly at corner (cornerX, cornerZ)
  // Left panel spans along X axis from cornerX inward toward dirX * leftWidth
  // Right panel spans along Z axis from cornerZ inward toward dirZ * rightWidth
  const leftRotY = dirZ > 0 ? 0 : Math.PI;
  const rightRotY = dirX > 0 ? Math.PI / 2 : -Math.PI / 2;
  const lampCountL = 4;
  const lampCountR = 4;

  return (
    <group>
      {/* Top dark roof coping band across the wrap */}
      <mesh position={[cornerX - dirX * (leftWidth * 0.5), baseY + height + 0.35, cornerZ + dirZ * 0.08]}>
        <boxGeometry args={[leftWidth + 0.4, 0.7, 0.2]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[cornerX + dirX * 0.08, baseY + height + 0.35, cornerZ - dirZ * (rightWidth * 0.5)]}>
        <boxGeometry args={[0.2, 0.7, rightWidth + 0.4]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.3} />
      </mesh>

      {/* Left architectural wall banner panel (Viewer-left wall meeting corner cleanly on its right edge) */}
      <mesh
        position={[cornerX - dirX * (leftWidth * 0.5), baseY + height * 0.5, cornerZ + dirZ * 0.16]}
        rotation={[0, leftRotY, 0]}
      >
        <planeGeometry args={[leftWidth, height]} />
        <meshStandardMaterial
          ref={registerMat(matIdxStart)}
          map={dirX === dirZ ? campaign.leftTex : campaign.rightTex}
          emissiveMap={dirX === dirZ ? campaign.leftTex : campaign.rightTex}
          emissive="#ffffff"
          emissiveIntensity={0.48}
          roughness={0.32}
          metalness={0.05}
        />
      </mesh>

      {/* Right architectural wall banner panel wrapping cleanly around 90° corner */}
      <mesh
        position={[cornerX + dirX * 0.16, baseY + height * 0.5, cornerZ - dirZ * (rightWidth * 0.5)]}
        rotation={[0, rightRotY, 0]}
      >
        <planeGeometry args={[rightWidth, height]} />
        <meshStandardMaterial
          ref={registerMat(matIdxStart + 1)}
          map={dirX === dirZ ? campaign.rightTex : campaign.leftTex}
          emissiveMap={dirX === dirZ ? campaign.rightTex : campaign.leftTex}
          emissive="#ffffff"
          emissiveIntensity={0.48}
          roughness={0.32}
          metalness={0.05}
        />
      </mesh>

      {/* Overhead gooseneck floodlights illuminating Left wall */}
      {Array.from({ length: lampCountL }, (_, li) => {
        const lx = cornerX - dirX * ((li + 0.5) * (leftWidth / lampCountL));
        return (
          <group
            key={`lamp-l-${li}`}
            position={[lx, baseY + height + 0.9, cornerZ + dirZ * 0.65]}
            rotation={[dirZ * 0.35, 0, 0]}
          >
            <mesh>
              <boxGeometry args={[0.14, 0.14, 1.4]} />
              <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.4} />
            </mesh>
            <mesh position={[0, -0.1, dirZ * 0.68]}>
              <boxGeometry args={[0.45, 0.18, 0.32]} />
              <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={1.2} />
            </mesh>
          </group>
        );
      })}

      {/* Overhead gooseneck floodlights illuminating Right wall */}
      {Array.from({ length: lampCountR }, (_, ri) => {
        const lz = cornerZ - dirZ * ((ri + 0.5) * (rightWidth / lampCountR));
        return (
          <group
            key={`lamp-r-${ri}`}
            position={[cornerX + dirX * 0.65, baseY + height + 0.9, lz]}
            rotation={[0, 0, -dirX * 0.35]}
          >
            <mesh>
              <boxGeometry args={[1.4, 0.14, 0.14]} />
              <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.4} />
            </mesh>
            <mesh position={[dirX * 0.68, -0.1, 0]}>
              <boxGeometry args={[0.32, 0.18, 0.45]} />
              <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={1.2} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

const TS_SIDEWALK_ZONES = [
  { x0: -48, x1: 48, z: 167.4, dir: 'x' as const },
  { x0: 74, x1: 165, z: 167.4, dir: 'x' as const },
  { x0: -48, x1: 48, z: 192.6, dir: 'x' as const },
  { x0: 74, x1: 165, z: 192.6, dir: 'x' as const },
  { z0: 76, z1: 164, x: 47.2, dir: 'z' as const },
  { z0: 76, z1: 164, x: 72.8, dir: 'z' as const },
];

export function TimesSquareDistrict() {
  const ads = useMemo(() => createDynamicAdScreens(), []);
  const cornerWraps = useMemo(() => createCornerWrapCampaigns(), []);
  const weather = useGameStore((s) => s.weather);
  const isWetWeather = weather === 'rain' || weather === 'heavy-rain' || weather === 'storm';

  const adMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const crowdLegLRef = useRef<THREE.InstancedMesh>(null);
  const crowdLegRRef = useRef<THREE.InstancedMesh>(null);
  const crowdArmLRef = useRef<THREE.InstancedMesh>(null);
  const crowdArmRRef = useRef<THREE.InstancedMesh>(null);
  const crowdTorsoRef = useRef<THREE.InstancedMesh>(null);
  const crowdHeadRef = useRef<THREE.InstancedMesh>(null);
  const crowdHairRef = useRef<THREE.InstancedMesh>(null);
  const plazaLightRef = useRef<THREE.PointLight>(null);

  const adTickRef = useRef(0);
  const adCycleIndexRef = useRef(0);

  const extensions = useMemo(() => getSkyscraperExtensions(), []);

  const { towerGeo, glassTrimGeo, interiorBandGeo } = useMemo(() => {
    const towerGeos: THREE.BufferGeometry[] = [];
    const trimGeos: THREE.BufferGeometry[] = [];
    const bandGeos: THREE.BufferGeometry[] = [];

    for (const sk of extensions) {
      let cy = SIDEWALK_HEIGHT + sk.baseY;
      for (const tier of sk.tiers) {
        towerGeos.push(
          paintAndTransformGeometry(
            new THREE.BoxGeometry(tier.w, tier.h, tier.d),
            sk.x,
            cy + tier.h * 0.5,
            sk.z,
            tier.col,
          ),
        );
        for (let wy = 4; wy < tier.h - 2; wy += 6.5) {
          bandGeos.push(
            paintAndTransformGeometry(
              new THREE.BoxGeometry(tier.w + 0.35, 1.4, tier.d + 0.35),
              sk.x,
              cy + wy,
              sk.z,
              wy % 13 === 4 ? '#fef3c7' : '#bae6fd',
            ),
          );
        }
        trimGeos.push(
          paintAndTransformGeometry(
            new THREE.BoxGeometry(tier.w + 0.9, 0.85, tier.d + 0.9),
            sk.x,
            cy + tier.h,
            sk.z,
            tier.trim,
          ),
        );
        cy += tier.h;
      }
      trimGeos.push(
        paintAndTransformGeometry(
          new THREE.CylinderGeometry(0.18, 0.7, sk.spireH, 8),
          sk.x,
          cy + sk.spireH * 0.5,
          sk.z,
          '#e2e8f0',
        ),
      );
    }

    towerGeos.push(
      paintAndTransformGeometry(
        new THREE.BoxGeometry(44, 18, 22),
        240,
        SIDEWALK_HEIGHT + 58,
        -120,
        '#0f2035',
      ),
    );
    bandGeos.push(
      paintAndTransformGeometry(
        new THREE.BoxGeometry(44.5, 9, 22.5),
        240,
        SIDEWALK_HEIGHT + 58,
        -120,
        '#38bdf8',
      ),
    );

    const mergeSafe = (list: THREE.BufferGeometry[]) => {
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      return merged;
    };

    return {
      towerGeo: mergeSafe(towerGeos),
      glassTrimGeo: mergeSafe(trimGeos),
      interiorBandGeo: mergeSafe(bandGeos),
    };
  }, [extensions]);

  const crowdAgents = useMemo(() => {
    const out: {
      zoneIdx: number;
      pos: number;
      dir: number;
      speed: number;
      isPhotographer: boolean;
      color: string;
      pantsColor: string;
      skinColor: string;
      hairColor: string;
      phase: number;
    }[] = [];
    const colors = ['#ec4899', '#38bdf8', '#f97316', '#facc15', '#2dd4bf', '#e2e8f0', '#a855f7'];
    const pants = ['#1e293b', '#334155', '#292524', '#0f172a', '#475569'];
    const skins = ['#d6a587', '#c68b6e', '#a67153', '#e8c4a8', '#8d5a3c'];
    const hairs = ['#1c1917', '#3b2416', '#5c3a21', '#92400e', '#111827'];
    for (let i = 0; i < 48; i++) {
      const zIdx = i % TS_SIDEWALK_ZONES.length;
      const isPhotographer = i % 5 === 0;
      out.push({
        zoneIdx: zIdx,
        pos: (i * 17) % 86,
        dir: i % 2 === 0 ? 1 : -1,
        speed: isPhotographer ? 0.25 : 1.25 + (i % 4) * 0.3,
        isPhotographer,
        color: colors[i % colors.length],
        pantsColor: pants[i % pants.length],
        skinColor: skins[i % skins.length],
        hairColor: hairs[i % hairs.length],
        phase: i * 0.7,
      });
    }
    return out;
  }, []);

  const crowdGeo = useMemo(
    () => ({
      leg: new THREE.BoxGeometry(0.11, 0.82, 0.12),
      arm: new THREE.BoxGeometry(0.095, 0.48, 0.105),
      torso: new THREE.BoxGeometry(0.35, 0.58, 0.19),
      head: new THREE.BoxGeometry(0.19, 0.21, 0.19),
      hair: new THREE.BoxGeometry(0.205, 0.085, 0.21),
    }),
    [],
  );

  const crowdScratch = useMemo(
    () => ({
      base: new THREE.Matrix4(),
      local: new THREE.Matrix4(),
      out: new THREE.Matrix4(),
      pos: new THREE.Vector3(),
      lp: new THREE.Vector3(),
      qYaw: new THREE.Quaternion(),
      qRot: new THREE.Quaternion(),
      up: new THREE.Vector3(0, 1, 0),
      xAxis: new THREE.Vector3(1, 0, 0),
      one: new THREE.Vector3(1, 1, 1),
      legL: new THREE.Vector3(-0.08, 0.41, 0),
      legR: new THREE.Vector3(0.08, 0.41, 0),
      armL: new THREE.Vector3(-0.23, 1.13, 0),
      armR: new THREE.Vector3(0.23, 1.13, 0),
      torso: new THREE.Vector3(0, 1.12, 0),
      head: new THREE.Vector3(0, 1.5, 0),
      hair: new THREE.Vector3(0, 1.6, -0.01),
    }),
    [],
  );
  const tmpColor = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    const applyPalette = (mesh: THREE.InstancedMesh | null, pick: (a: (typeof crowdAgents)[number]) => string) => {
      if (!mesh) return;
      crowdAgents.forEach((a, i) => {
        tmpColor.set(pick(a));
        mesh.setColorAt(i, tmpColor);
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    applyPalette(crowdLegLRef.current, (a) => a.pantsColor);
    applyPalette(crowdLegRRef.current, (a) => a.pantsColor);
    applyPalette(crowdArmLRef.current, (a) => a.color);
    applyPalette(crowdArmRRef.current, (a) => a.color);
    applyPalette(crowdTorsoRef.current, (a) => a.color);
    applyPalette(crowdHeadRef.current, (a) => a.skinColor);
    applyPalette(crowdHairRef.current, (a) => a.hairColor);
  }, [crowdAgents, tmpColor]);

  useEffect(() => {
    return () => {
      ads.forEach((a) => a.tex.dispose());
      cornerWraps.forEach((cw) => {
        cw.leftTex.dispose();
        cw.rightTex.dispose();
      });
      towerGeo.dispose();
      glassTrimGeo.dispose();
      interiorBandGeo.dispose();
      crowdGeo.leg.dispose();
      crowdGeo.arm.dispose();
      crowdGeo.torso.dispose();
      crowdGeo.head.dispose();
      crowdGeo.hair.dispose();
    };
  }, [ads, cornerWraps, towerGeo, glassTrimGeo, interiorBandGeo, crowdGeo]);

  useFrame((state, rawDelta) => {
    const dt = clampDelta(rawDelta);
    const t = state.clock.elapsedTime;
    const night = liveAtmosphere.nightFactor;
    const distSq = (livePlayer.position.x - 45) ** 2 + (livePlayer.position.z - 165) ** 2;
    const nearDistrict = distSq < 420 * 420;

    if (nearDistrict) {
      adTickRef.current += dt;
      if (adTickRef.current >= 0.22) {
        adTickRef.current = 0;
        const idx = adCycleIndexRef.current % ads.length;
        ads[idx].draw(t);
        adCycleIndexRef.current++;
      }

      const screenEmissive = 0.65 + night * 0.95;
      for (const m of adMatRefs.current) {
        if (m) m.emissiveIntensity = screenEmissive;
      }
    }

    if (plazaLightRef.current) {
      plazaLightRef.current.intensity = (0.35 + night * 1.15) * (isWetWeather ? 1.25 : 1.0) * 14;
    }

    const legL = crowdLegLRef.current;
    const legR = crowdLegRRef.current;
    const armL = crowdArmLRef.current;
    const armR = crowdArmRRef.current;
    const torso = crowdTorsoRef.current;
    const head = crowdHeadRef.current;
    const hair = crowdHairRef.current;
    if (legL && legR && armL && armR && torso && head && hair) {
      const viewDist = Math.hypot(state.camera.position.x - 45, state.camera.position.z - 165);
      const showCrowd = viewDist < 320;
      legL.visible = showCrowd;
      legR.visible = showCrowd;
      armL.visible = showCrowd;
      armR.visible = showCrowd;
      torso.visible = showCrowd;
      head.visible = showCrowd;
      hair.visible = showCrowd;
      if (!showCrowd) return;

      const { base, local, out, pos, lp, qYaw, qRot, up, xAxis, one } = crowdScratch;
      const writeLimb = (m: THREE.InstancedMesh, slot: number, offset: THREE.Vector3, rotX: number) => {
        qRot.setFromAxisAngle(xAxis, rotX);
        lp.copy(offset);
        local.compose(lp, qRot, one);
        out.multiplyMatrices(base, local);
        m.setMatrixAt(slot, out);
      };

      for (let i = 0; i < crowdAgents.length; i++) {
        const a = crowdAgents[i];
        const zone = TS_SIDEWALK_ZONES[a.zoneIdx];
        let px: number;
        let pz: number;
        let yaw: number;
        if (zone.dir === 'x') {
          const span = zone.x1 - zone.x0;
          a.pos += a.dir * a.speed * dt;
          if (a.pos >= span) {
            a.pos = span;
            a.dir = -1;
          } else if (a.pos <= 0) {
            a.pos = 0;
            a.dir = 1;
          }
          px = zone.x0 + a.pos;
          pz = zone.z + ((i % 3) - 1) * 0.65;
          yaw = a.isPhotographer ? Math.PI : a.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        } else {
          const span = zone.z1 - zone.z0;
          a.pos += a.dir * a.speed * dt;
          if (a.pos >= span) {
            a.pos = span;
            a.dir = -1;
          } else if (a.pos <= 0) {
            a.pos = 0;
            a.dir = 1;
          }
          pz = zone.z0 + a.pos;
          px = zone.x + ((i % 3) - 1) * 0.65;
          yaw = a.isPhotographer ? -Math.PI * 0.5 : a.dir > 0 ? 0 : Math.PI;
        }

        a.phase += dt * (a.isPhotographer ? 1.5 : 7.2);
        const swing = a.isPhotographer ? Math.sin(a.phase) * 0.08 : Math.sin(a.phase) * 0.44;
        const armRaise = a.isPhotographer ? -0.95 : -swing * 0.85;

        pos.set(px, SIDEWALK_HEIGHT, pz);
        qYaw.setFromAxisAngle(up, yaw);
        base.compose(pos, qYaw, one);

        writeLimb(legL, i, crowdScratch.legL, swing);
        writeLimb(legR, i, crowdScratch.legR, -swing);
        writeLimb(armL, i, crowdScratch.armL, armRaise);
        writeLimb(armR, i, crowdScratch.armR, a.isPhotographer ? -0.95 : swing * 0.85);
        writeLimb(torso, i, crowdScratch.torso, 0);
        writeLimb(head, i, crowdScratch.head, a.isPhotographer ? -0.25 : 0);
        writeLimb(hair, i, crowdScratch.hair, a.isPhotographer ? -0.25 : 0);
      }

      legL.instanceMatrix.needsUpdate = true;
      legR.instanceMatrix.needsUpdate = true;
      armL.instanceMatrix.needsUpdate = true;
      armR.instanceMatrix.needsUpdate = true;
      torso.instanceMatrix.needsUpdate = true;
      head.instanceMatrix.needsUpdate = true;
      hair.instanceMatrix.needsUpdate = true;
    }
  });

  const registerMat = (idx: number) => (el: THREE.MeshStandardMaterial | null) => {
    adMatRefs.current[idx] = el;
  };

  return (
    <group>
      <mesh geometry={towerGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.34} metalness={0.58} />
      </mesh>
      <mesh geometry={glassTrimGeo}>
        <meshStandardMaterial vertexColors roughness={0.22} metalness={0.75} emissive="#ffffff" emissiveIntensity={0.08} />
      </mesh>
      <mesh geometry={interiorBandGeo}>
        <meshStandardMaterial vertexColors emissive="#fef08a" emissiveIntensity={0.62} roughness={0.18} />
      </mesh>

      <group position={[-21, SIDEWALK_HEIGHT, 141]}>
        {[
          [14, 24, 0, ads[0].tex, 0],
          [32, 24, 0, ads[1].tex, 1],
          [52, 22, 0, ads[3].tex, 2],
          [72, 18, 0, ads[4].tex, 3],
        ].map(([by, bw, , tex, midx], idx) => (
          <group key={idx} position={[0, by as number, 15.6]}>
            <mesh>
              <boxGeometry args={[(bw as number) + 1.2, 12.6, 1.2]} />
              <meshStandardMaterial color="#090d16" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.66]}>
              <planeGeometry args={[bw as number, 11.4]} />
              <meshStandardMaterial
                ref={registerMat(midx as number)}
                map={tex as THREE.CanvasTexture}
                emissiveMap={tex as THREE.CanvasTexture}
                emissive="#ffffff"
                emissiveIntensity={1.4}
                roughness={0.18}
              />
            </mesh>
          </group>
        ))}

        <mesh position={[0, 6.8, 15.8]}>
          <planeGeometry args={[28, 3.8]} />
          <meshStandardMaterial
            ref={registerMat(4)}
            map={ads[6].tex}
            emissiveMap={ads[6].tex}
            emissive="#ffffff"
            emissiveIntensity={1.5}
          />
        </mesh>

        <group position={[10.5, 24, 10.5]}>
          <mesh>
            <cylinderGeometry args={[7.8, 7.8, 22, 22, 1, true, -0.05, Math.PI * 0.56]} />
            <meshStandardMaterial
              ref={registerMat(5)}
              map={ads[2].tex}
              emissiveMap={ads[2].tex}
              emissive="#ffffff"
              emissiveIntensity={1.4}
              side={THREE.DoubleSide}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 11.2, 0]}>
            <cylinderGeometry args={[8.1, 8.1, 0.7, 22, 1, false, -0.05, Math.PI * 0.56]} />
            <meshStandardMaterial color="#0f172a" metalness={0.7} />
          </mesh>
          <mesh position={[0, -11.2, 0]}>
            <cylinderGeometry args={[8.1, 8.1, 0.7, 22, 1, false, -0.05, Math.PI * 0.56]} />
            <meshStandardMaterial color="#0f172a" metalness={0.7} />
          </mesh>
        </group>
      </group>

      {/* Flush Flat Coca-Cola Classic Corner Wrap on East Tower SW Corner ([21, 141] -> corner x=6, z=156) */}
      <CornerWrapBanner
        cornerX={5.92}
        cornerZ={156.08}
        baseY={SIDEWALK_HEIGHT + 17.5}
        height={18}
        leftWidth={30.1}
        rightWidth={30.1}
        dirX={-1}
        dirZ={1}
        campaign={cornerWraps[0]}
        registerMat={registerMat}
        matIdxStart={6}
      />

      {/* Flush Flat Athletic / Pro-Nutrition Corner Wrap on One Times Sq SE Corner ([-21, 141] -> corner x=-6, z=156) */}
      <CornerWrapBanner
        cornerX={-5.92}
        cornerZ={156.08}
        baseY={SIDEWALK_HEIGHT + 14.0}
        height={17.5}
        leftWidth={29.8}
        rightWidth={29.8}
        dirX={1}
        dirZ={1}
        campaign={cornerWraps[1]}
        registerMat={registerMat}
        matIdxStart={8}
      />

      {/* Flush Flat Coca-Cola Zero Sugar Corner Wrap on Broadway North SW Corner ([99, 141] -> corner x=84, z=155) */}
      <CornerWrapBanner
        cornerX={83.92}
        cornerZ={155.08}
        baseY={SIDEWALK_HEIGHT + 17.5}
        height={18}
        leftWidth={30.1}
        rightWidth={28.1}
        dirX={-1}
        dirZ={1}
        campaign={cornerWraps[2]}
        registerMat={registerMat}
        matIdxStart={10}
      />

      {/* Flush Flat Northward Billboard Facing Times Square Intersection */}
      <group position={[0, SIDEWALK_HEIGHT + 28, 215.6]}>
        <mesh>
          <boxGeometry args={[34, 15, 0.9]} />
          <meshStandardMaterial color="#070a12" metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, -0.5]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[32, 13.4]} />
          <meshStandardMaterial
            ref={registerMat(12)}
            map={ads[1].tex}
            emissiveMap={ads[1].tex}
            emissive="#ffffff"
            emissiveIntensity={0.85}
          />
        </mesh>
      </group>

      {/* Flush Flat Meridian Tower Wall Wraps (East District, No 3D Projections) */}
      <group position={[219, SIDEWALK_HEIGHT, -120]}>
        <mesh position={[-15.4, 34, -8]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[40, 22]} />
          <meshStandardMaterial
            ref={registerMat(13)}
            map={cornerWraps[0].rightTex}
            emissiveMap={cornerWraps[0].rightTex}
            emissive="#ffffff"
            emissiveIntensity={0.6}
          />
        </mesh>
        <mesh position={[-15.4, 58, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[54, 4.2]} />
          <meshStandardMaterial
            ref={registerMat(14)}
            map={ads[6].tex}
            emissiveMap={ads[6].tex}
            emissive="#ffffff"
            emissiveIntensity={0.95}
          />
        </mesh>
      </group>

      {[
        [-38, 165.5, '#ef4444', 'HOTDOGS & PRETZELS'],
        [38, 165.5, '#06b6d4', 'ESPRESSO STAND'],
        [80, 194.5, '#f59e0b', 'BROADWAY TICKETS'],
        [-38, 194.5, '#22c55e', 'SUBWAY ENTRANCE'],
      ].map(([kx, kz, kcol], idx) => (
        <group key={idx} position={[kx as number, SIDEWALK_HEIGHT, kz as number]}>
          <mesh position={[0, 1.35, 0]} castShadow>
            <boxGeometry args={[4.4, 2.7, 2.8]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.85, 0]}>
            <boxGeometry args={[4.8, 0.32, 3.2]} />
            <meshStandardMaterial color={kcol as string} emissive={kcol as string} emissiveIntensity={0.6} />
          </mesh>
        </group>
      ))}

      <group position={[0, SIDEWALK_HEIGHT, 164.5]}>
        {[0, 1, 2, 3].map((st) => (
          <mesh key={st} position={[0, 0.35 + st * 0.55, -st * 0.9]} castShadow receiveShadow>
            <boxGeometry args={[12 - st * 0.8, 0.55, 1.1]} />
            <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.45} roughness={0.5} />
          </mesh>
        ))}
      </group>

      <instancedMesh ref={crowdLegLRef} args={[crowdGeo.leg, undefined, crowdAgents.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={crowdLegRRef} args={[crowdGeo.leg, undefined, crowdAgents.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={crowdArmLRef} args={[crowdGeo.arm, undefined, crowdAgents.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.72} />
      </instancedMesh>
      <instancedMesh ref={crowdArmRRef} args={[crowdGeo.arm, undefined, crowdAgents.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.72} />
      </instancedMesh>
      <instancedMesh ref={crowdTorsoRef} args={[crowdGeo.torso, undefined, crowdAgents.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={crowdHeadRef} args={[crowdGeo.head, undefined, crowdAgents.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.65} />
      </instancedMesh>
      <instancedMesh ref={crowdHairRef} args={[crowdGeo.hair, undefined, crowdAgents.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>

      <pointLight ref={plazaLightRef} position={[42, 22, 178]} color="#38bdf8" intensity={14} distance={95} decay={2} />

      {isWetWeather && (
        <group>
          {[
            [0, 0.048, 180, 32, 28, '#22d3ee'],
            [60, 0.048, 180, 30, 24, '#e879f9'],
            [0, 0.048, 130, 16, 36, '#ffc23a'],
          ].map(([px, py, pz, pw, pd, pcol], idx) => (
            <mesh key={idx} position={[px as number, py as number, pz as number]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[pw as number, pd as number]} />
              <meshStandardMaterial
                color={pcol as string}
                emissive={pcol as string}
                emissiveIntensity={0.28}
                roughness={0.05}
                metalness={0.9}
                transparent
                opacity={0.26}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
