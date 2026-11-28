import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { paintAndTransformGeometry } from './architectureGeo';
import { liveAtmosphere } from './AtmosphereSystem';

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

const TS_SIDEWALK_ZONES = [
  { x0: -48, x1: 48, z: 165.5, dir: 'x' as const },
  { x0: 74, x1: 165, z: 165.5, dir: 'x' as const },
  { x0: -48, x1: 48, z: 194.5, dir: 'x' as const },
  { x0: 74, x1: 165, z: 194.5, dir: 'x' as const },
  { z0: 76, z1: 164, x: 45.5, dir: 'z' as const },
  { z0: 76, z1: 164, x: 74.5, dir: 'z' as const },
];

export function TimesSquareDistrict() {
  const ads = useMemo(() => createDynamicAdScreens(), []);
  const weather = useGameStore((s) => s.weather);
  const isWetWeather = weather === 'rain' || weather === 'heavy-rain' || weather === 'storm';

  const adMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const anamorphicCarRef = useRef<THREE.Group>(null);
  const anamorphicPhoneRef = useRef<THREE.Group>(null);
  const anamorphicCubeRef = useRef<THREE.Group>(null);
  const holoRefs = useRef<(THREE.Group | null)[]>([]);
  const holoPartRefs = useRef<(THREE.Group | null)[]>([]);
  const crowdBodyRef = useRef<THREE.InstancedMesh>(null);
  const crowdHeadRef = useRef<THREE.InstancedMesh>(null);
  const flashLightRef = useRef<THREE.PointLight>(null);
  const lightSpillRefs = useRef<(THREE.PointLight | null)[]>([]);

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

  const holoParticleGeo = useMemo(() => {
    const count = 48;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 * 3;
      const rad = 2.4 + (i % 5) * 1.1;
      arr[i * 3] = Math.cos(ang) * rad;
      arr[i * 3 + 1] = ((i / count) - 0.5) * 8.5;
      arr[i * 3 + 2] = Math.sin(ang) * rad;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);

  const crowdAgents = useMemo(() => {
    const out: {
      zoneIdx: number;
      pos: number;
      dir: number;
      speed: number;
      isPhotographer: boolean;
      color: string;
    }[] = [];
    const colors = ['#ec4899', '#38bdf8', '#f97316', '#facc15', '#2dd4bf', '#e2e8f0', '#a855f7'];
    for (let i = 0; i < 48; i++) {
      const zIdx = i % TS_SIDEWALK_ZONES.length;
      const isPhotographer = i % 5 === 0;
      out.push({
        zoneIdx: zIdx,
        pos: (i * 17) % 86,
        dir: i % 2 === 0 ? 1 : -1,
        speed: isPhotographer ? 0.25 : 1.3 + (i % 4) * 0.35,
        isPhotographer,
        color: colors[i % colors.length],
      });
    }
    return out;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    if (crowdBodyRef.current) {
      crowdAgents.forEach((a, i) => {
        tmpColor.set(a.color);
        crowdBodyRef.current!.setColorAt(i, tmpColor);
      });
      if (crowdBodyRef.current.instanceColor) crowdBodyRef.current.instanceColor.needsUpdate = true;
    }
    return () => {
      ads.forEach((a) => a.tex.dispose());
      towerGeo.dispose();
      glassTrimGeo.dispose();
      interiorBandGeo.dispose();
      holoParticleGeo.dispose();
    };
  }, [ads, crowdAgents, tmpColor, towerGeo, glassTrimGeo, interiorBandGeo, holoParticleGeo]);

  useFrame((state, rawDelta) => {
    const dt = clampDelta(rawDelta);
    const t = state.clock.elapsedTime;
    const night = liveAtmosphere.nightFactor;

    adTickRef.current += dt;
    if (adTickRef.current >= 0.085) {
      adTickRef.current = 0;
      const idx = adCycleIndexRef.current % ads.length;
      ads[idx].draw(t);
      adCycleIndexRef.current++;
    }

    const screenEmissive = 0.92 + night * 1.35;
    for (const m of adMatRefs.current) {
      if (m) m.emissiveIntensity = screenEmissive;
    }

    if (anamorphicCarRef.current) {
      anamorphicCarRef.current.rotation.y = Math.sin(t * 1.1) * 0.42;
      anamorphicCarRef.current.position.z = 2.6 + Math.sin(t * 2.2) * 0.75;
    }
    if (anamorphicPhoneRef.current) {
      anamorphicPhoneRef.current.rotation.y = t * 0.85;
      anamorphicPhoneRef.current.position.x = -2.6 - Math.sin(t * 2.0) * 0.65;
    }
    if (anamorphicCubeRef.current) {
      anamorphicCubeRef.current.rotation.x = t * 0.65;
      anamorphicCubeRef.current.rotation.y = t * 0.95;
      anamorphicCubeRef.current.position.z = -2.4 - Math.cos(t * 1.8) * 0.65;
    }

    holoRefs.current.forEach((hg, idx) => {
      if (!hg) return;
      hg.rotation.y = t * (0.45 + idx * 0.08);
      hg.position.y = Math.sin(t * 1.4 + idx) * 1.4;
    });
    holoPartRefs.current.forEach((hp, idx) => {
      if (hp) hp.rotation.y = -t * (0.35 + idx * 0.05);
    });

    const flashPulse = Math.sin(t * 7.5) > 0.965;
    if (flashLightRef.current) {
      flashLightRef.current.intensity = flashPulse ? 14 : 0;
      if (flashPulse) {
        flashLightRef.current.position.set(
          Math.sin(t * 13) * 32,
          2.2,
          165.5 + (Math.cos(t * 11) > 0 ? 0 : 29),
        );
      }
    }

    const spillBase = (0.35 + night * 1.15) * (isWetWeather ? 1.25 : 1.0);
    lightSpillRefs.current.forEach((pl, idx) => {
      if (pl) {
        pl.intensity = spillBase * (18 + Math.sin(t * 1.8 + idx * 1.5) * 5);
      }
    });

    if (crowdBodyRef.current && crowdHeadRef.current) {
      crowdAgents.forEach((a, i) => {
        const zone = TS_SIDEWALK_ZONES[a.zoneIdx];
        if (zone.dir === 'x') {
          const span = zone.x1 - zone.x0;
          a.pos = (a.pos + a.dir * a.speed * dt + span) % span;
          const px = zone.x0 + a.pos;
          const pz = zone.z + ((i % 3) - 1) * 1.1;
          const yaw = a.isPhotographer ? Math.PI : a.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
          dummy.position.set(px, SIDEWALK_HEIGHT + 0.72, pz);
          dummy.rotation.set(0, yaw, 0);
          dummy.updateMatrix();
          crowdBodyRef.current!.setMatrixAt(i, dummy.matrix);
          dummy.position.set(px, SIDEWALK_HEIGHT + 1.54, pz);
          dummy.updateMatrix();
          crowdHeadRef.current!.setMatrixAt(i, dummy.matrix);
        } else {
          const span = zone.z1 - zone.z0;
          a.pos = (a.pos + a.dir * a.speed * dt + span) % span;
          const pz = zone.z0 + a.pos;
          const px = zone.x + ((i % 3) - 1) * 1.1;
          const yaw = a.isPhotographer ? -Math.PI * 0.5 : a.dir > 0 ? 0 : Math.PI;
          dummy.position.set(px, SIDEWALK_HEIGHT + 0.72, pz);
          dummy.rotation.set(0, yaw, 0);
          dummy.updateMatrix();
          crowdBodyRef.current!.setMatrixAt(i, dummy.matrix);
          dummy.position.set(px, SIDEWALK_HEIGHT + 1.54, pz);
          dummy.updateMatrix();
          crowdHeadRef.current!.setMatrixAt(i, dummy.matrix);
        }
      });
      crowdBodyRef.current.instanceMatrix.needsUpdate = true;
      crowdHeadRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const registerMat = (idx: number) => (el: THREE.MeshStandardMaterial | null) => {
    adMatRefs.current[idx] = el;
  };

  return (
    <group>
      <mesh geometry={towerGeo} castShadow receiveShadow>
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

      <group position={[21, SIDEWALK_HEIGHT + 24, 156.2]}>
        <mesh>
          <boxGeometry args={[26, 14, 1.4]} />
          <meshStandardMaterial color="#05080f" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.75]}>
          <planeGeometry args={[24.4, 12.6]} />
          <meshStandardMaterial
            ref={registerMat(6)}
            map={ads[1].tex}
            emissiveMap={ads[1].tex}
            emissive="#ffffff"
            emissiveIntensity={1.45}
          />
        </mesh>
        <group ref={anamorphicCarRef} position={[0, -0.6, 2.6]}>
          <mesh castShadow>
            <boxGeometry args={[8.2, 2.1, 3.8]} />
            <meshPhysicalMaterial color="#f97316" metalness={0.65} roughness={0.18} clearcoat={0.95} />
          </mesh>
          <mesh position={[-0.6, 1.4, 0]}>
            <boxGeometry args={[4.4, 1.2, 3.2]} />
            <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.12} />
          </mesh>
          <mesh position={[4.2, 0.1, 0]}>
            <boxGeometry args={[0.3, 0.5, 3.6]} />
            <meshBasicMaterial color="#fef08a" />
          </mesh>
          {[-2.4, 2.4].map((wx) =>
            [-1.9, 1.9].map((wz, wi) => (
              <mesh key={`${wx}-${wi}`} position={[wx, -0.9, wz]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.95, 0.95, 0.55, 16]} />
                <meshStandardMaterial color="#111827" roughness={0.8} />
              </mesh>
            )),
          )}
        </group>
      </group>

      <group position={[99, SIDEWALK_HEIGHT, 141]}>
        <group position={[-9.5, 24, 8.8]}>
          <mesh>
            <cylinderGeometry args={[7.8, 7.8, 26, 22, 1, true, Math.PI * 1.47, Math.PI * 0.56]} />
            <meshStandardMaterial
              ref={registerMat(7)}
              map={ads[5].tex}
              emissiveMap={ads[5].tex}
              emissive="#ffffff"
              emissiveIntensity={1.45}
              side={THREE.DoubleSide}
              roughness={0.2}
            />
          </mesh>
        </group>

        <group position={[-15.4, 22, -2]} rotation={[0, 0, 0]}>
          <mesh>
            <boxGeometry args={[1.4, 16, 24]} />
            <meshStandardMaterial color="#05080f" metalness={0.5} />
          </mesh>
          <mesh position={[-0.75, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[22.4, 14.4]} />
            <meshStandardMaterial
              ref={registerMat(8)}
              map={ads[0].tex}
              emissiveMap={ads[0].tex}
              emissive="#ffffff"
              emissiveIntensity={1.45}
            />
          </mesh>
          <group ref={anamorphicPhoneRef} position={[-2.6, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.8, 9.2, 4.6]} />
              <meshPhysicalMaterial color="#0ea5e9" metalness={0.7} roughness={0.12} emissive="#0284c7" emissiveIntensity={0.6} />
            </mesh>
            <mesh>
              <torusGeometry args={[5.4, 0.24, 10, 28]} />
              <meshBasicMaterial color="#38bdf8" />
            </mesh>
          </group>
        </group>

        <mesh position={[-15.5, 48, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[26, 3.6]} />
          <meshStandardMaterial
            ref={registerMat(9)}
            map={ads[6].tex}
            emissiveMap={ads[6].tex}
            emissive="#ffffff"
            emissiveIntensity={1.45}
          />
        </mesh>
      </group>

      <group position={[0, SIDEWALK_HEIGHT + 28, 215.6]}>
        <mesh>
          <boxGeometry args={[34, 15, 1.8]} />
          <meshStandardMaterial color="#070a12" metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, -0.95]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[32, 13.4]} />
          <meshStandardMaterial
            ref={registerMat(10)}
            map={ads[3].tex}
            emissiveMap={ads[3].tex}
            emissive="#ffffff"
            emissiveIntensity={1.45}
          />
        </mesh>
        <group ref={anamorphicCubeRef} position={[0, 0, -2.4]}>
          <mesh>
            <octahedronGeometry args={[3.6, 0]} />
            <meshStandardMaterial color="#e879f9" emissive="#c026d3" emissiveIntensity={0.85} roughness={0.2} metalness={0.7} />
          </mesh>
          <mesh>
            <torusGeometry args={[5.2, 0.25, 10, 24]} />
            <meshBasicMaterial color="#22d3ee" />
          </mesh>
        </group>
      </group>

      <group position={[219, SIDEWALK_HEIGHT, -120]}>
        <group position={[-10.2, 34, 24.5]}>
          <mesh>
            <cylinderGeometry args={[8.8, 8.8, 34, 22, 1, true, Math.PI * 1.47, Math.PI * 0.56]} />
            <meshStandardMaterial
              ref={registerMat(11)}
              map={ads[5].tex}
              emissiveMap={ads[5].tex}
              emissive="#ffffff"
              emissiveIntensity={1.5}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
        <mesh position={[-15.4, 34, -8]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[40, 22]} />
          <meshStandardMaterial
            ref={registerMat(12)}
            map={ads[4].tex}
            emissiveMap={ads[4].tex}
            emissive="#ffffff"
            emissiveIntensity={1.45}
          />
        </mesh>
        <mesh position={[-15.4, 58, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[54, 4.2]} />
          <meshStandardMaterial
            ref={registerMat(13)}
            map={ads[6].tex}
            emissiveMap={ads[6].tex}
            emissive="#ffffff"
            emissiveIntensity={1.5}
          />
        </mesh>
      </group>

      {[
        { pos: [0, 36, 180] as [number, number, number], col: '#38bdf8', col2: '#e879f9', scale: 1.15 },
        { pos: [60, 38, 180] as [number, number, number], col: '#f43f5e', col2: '#ffc23a', scale: 1.05 },
        { pos: [-56, 35, 180] as [number, number, number], col: '#2dd4bf', col2: '#818cf8', scale: 0.95 },
        { pos: [188, 44, -120] as [number, number, number], col: '#a855f7', col2: '#22d3ee', scale: 1.25 },
      ].map((h, idx) => (
        <group key={idx} position={h.pos} scale={h.scale}>
          <mesh position={[0, -10, 0]}>
            <cylinderGeometry args={[0.4, 11.5, 22, 20, 1, true]} />
            <meshBasicMaterial
              color={h.col}
              transparent
              opacity={0.14}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <group
            ref={(el) => {
              holoRefs.current[idx] = el;
            }}
          >
            <mesh>
              <icosahedronGeometry args={[3.8, 0]} />
              <meshBasicMaterial
                color={h.col}
                wireframe
                transparent
                opacity={0.85}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
            <mesh>
              <octahedronGeometry args={[2.2, 0]} />
              <meshBasicMaterial
                color={h.col2}
                transparent
                opacity={0.55}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh rotation={[Math.PI * 0.35, 0, 0]}>
              <torusGeometry args={[6.4, 0.18, 8, 32]} />
              <meshBasicMaterial color={h.col2} transparent opacity={0.78} blending={THREE.AdditiveBlending} />
            </mesh>
            <mesh rotation={[-Math.PI * 0.35, 0, Math.PI * 0.25]}>
              <torusGeometry args={[7.4, 0.14, 8, 32]} />
              <meshBasicMaterial color={h.col} transparent opacity={0.62} blending={THREE.AdditiveBlending} />
            </mesh>
          </group>
          <group
            ref={(el) => {
              holoPartRefs.current[idx] = el;
            }}
          >
            <points geometry={holoParticleGeo}>
              <pointsMaterial
                color={h.col}
                size={0.55}
                transparent
                opacity={0.8}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </points>
          </group>
        </group>
      ))}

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

      <instancedMesh ref={crowdBodyRef} args={[undefined, undefined, crowdAgents.length]} castShadow>
        <boxGeometry args={[0.42, 0.92, 0.26]} />
        <meshStandardMaterial roughness={0.72} />
      </instancedMesh>
      <instancedMesh ref={crowdHeadRef} args={[undefined, undefined, crowdAgents.length]}>
        <boxGeometry args={[0.26, 0.26, 0.26]} />
        <meshStandardMaterial color="#f1c27d" roughness={0.68} />
      </instancedMesh>

      <pointLight ref={flashLightRef} color="#ffffff" intensity={0} distance={24} decay={2} />
      {[
        [-10, 16, 170, '#38bdf8'],
        [72, 18, 170, '#f43f5e'],
        [10, 16, 195, '#ffc23a'],
        [200, 22, -110, '#a855f7'],
      ].map(([lx, ly, lz, lcol], idx) => (
        <pointLight
          key={idx}
          ref={(el) => {
            lightSpillRefs.current[idx] = el;
          }}
          position={[lx as number, ly as number, lz as number]}
          color={lcol as string}
          intensity={18}
          distance={78}
          decay={2}
        />
      ))}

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
