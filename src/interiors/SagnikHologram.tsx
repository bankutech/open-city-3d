import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { clampDelta } from '../utils/frameDelta';
import type { HologramMode } from '../store/useGameStore';

interface SagnikHologramProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  variant?: 'executive' | 'lobby';
  mode?: HologramMode;
}

interface HologramPaletteSpec {
  primary: string;
  rim: string;
  accent: string;
  hair: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  leftEyebrow: string;
  leftTitle: string;
  leftSub: string;
  rightEyebrow: string;
  rightTitle: string;
  rightSub: string;
}

const MODE_SPECS: Record<HologramMode, HologramPaletteSpec> = {
  overview: {
    primary: '#22d3ee',
    rim: '#cffafe',
    accent: '#ffc23a',
    hair: '#0ea5e9',
    eyebrow: 'MODE [1] // HOLOGRAPHIC RECONSTRUCTION',
    title: 'SAGNIK MITRA',
    subtitle: 'B.TECH CSE (AI & ML) · PRESS [1-4] MODE · [E] DOSSIER',
    leftEyebrow: 'TECH STACK',
    leftTitle: 'PYTHON · SQL · REST',
    leftSub: 'CGPA 8.51 / 10 · SRM',
    rightEyebrow: 'CREDENTIALS',
    rightTitle: 'MAKE-A-THON 1ST',
    rightSub: 'ELITE HACK #1 · INTERN',
  },
  stack: {
    primary: '#10b981',
    rim: '#a7f3d0',
    accent: '#38bdf8',
    hair: '#059669',
    eyebrow: 'MODE [2] // ENGINEERING STACK MATRIX',
    title: 'PYTHON · SQL · NODE',
    subtitle: 'POSTGRES · SQLITE · PANDAS · SCIKIT-LEARN · PLAYWRIGHT',
    leftEyebrow: 'BACKEND & DB',
    leftTitle: 'POSTGRES · SQLITE',
    leftSub: 'REST APIS · EXPRESS · JWT',
    rightEyebrow: 'DATA & ML',
    rightTitle: 'PANDAS · NUMPY',
    rightSub: 'SCRAPING · SCIKIT · UNITTEST',
  },
  projects: {
    primary: '#8b5cf6',
    rim: '#ddd6fe',
    accent: '#ffc23a',
    hair: '#6d28d9',
    eyebrow: 'MODE [3] // FEATURED SOFTWARE SYSTEMS',
    title: 'BODHA AI & OPENCITY',
    subtitle: 'MULTI-MARKETPLACE PRICING · LIVING WEBGL2 3D WORLD',
    leftEyebrow: 'PRICING ENGINE',
    leftTitle: 'BODHA AI ENGINE',
    leftSub: 'AMAZON · FLIPKART · SNAPDEAL',
    rightEyebrow: 'THIS APPLICATION',
    rightTitle: 'OPEN CITY 3D',
    rightSub: 'R3F · 210+ NPCS · SQLITE API',
  },
  honors: {
    primary: '#f59e0b',
    rim: '#fef08a',
    accent: '#22d3ee',
    hair: '#d97706',
    eyebrow: 'MODE [4] // EXPERIENCE & HACKATHON HONORS',
    title: 'ACCEMBERG INTERN',
    subtitle: 'FULL STACK DEVELOPER · 3x HACKATHON PODIUM WINNER',
    leftEyebrow: 'COMPETITIONS',
    leftTitle: 'MAKE-A-THON 1ST',
    leftSub: 'ELITE HACK #1 · DIGISYS #2',
    rightEyebrow: 'CERTIFIED',
    rightTitle: 'ORACLE AI 2025',
    rightSub: 'ASSOCIATE · 8.51 CGPA',
  },
};

const VERTEX_HOLO_FIGURE = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vLocalY;

  void main() {
    vLocalY = position.y;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_HOLO_FIGURE = /* glsl */ `
  uniform float uTime;
  uniform float uMotion;
  uniform vec3 uColor;
  uniform vec3 uRimColor;
  uniform vec3 uScanColor;
  uniform float uOpacity;
  uniform float uSweepScale;

  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vLocalY;

  void main() {
    float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float fresnel = pow(1.0 - clamp(ndotv, 0.0, 1.0), 1.65);
    float t = uTime * uMotion;

    float fineScan = 0.5 + 0.5 * sin(vLocalY * 86.0 - t * 6.5);
    float subBand = 0.5 + 0.5 * sin(vLocalY * 18.0 + t * 2.1);
    float scanMask = mix(0.46, 1.0, fineScan * 0.78 + subBand * 0.22);

    float sweepPos = mod(t * 0.85, 2.4) - 0.15;
    float sweepDist = abs((vLocalY * uSweepScale + 0.9) - sweepPos);
    float sweepGlow = exp(-sweepDist * sweepDist * 30.0) * step(0.01, uMotion);

    float flicker = mix(1.0, 0.92 + 0.08 * sin(t * 19.0 + sin(t * 6.7)), uMotion);

    vec3 col = mix(uColor, uRimColor, fresnel * 0.86);
    col = mix(col, uScanColor, sweepGlow * 0.65);

    float alpha = (0.18 + fresnel * 0.80 + sweepGlow * 0.34) * scanMask * uOpacity * flicker;
    gl_FragColor = vec4(col * (1.05 + fresnel * 0.9 + sweepGlow * 0.6), clamp(alpha, 0.0, 0.95));
  }
`;

const VERTEX_HOLO_BEAM = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_HOLO_BEAM = /* glsl */ `
  uniform float uTime;
  uniform float uMotion;
  uniform vec3 uColor;
  uniform float uAlpha;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    float t = uTime * uMotion;
    float edgeFade = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.15);
    float verticalFade = smoothstep(0.0, 0.08, vUv.y) * pow(1.0 - vUv.y, 1.35);
    float streakA = 0.55 + 0.45 * sin(vUv.x * 37.699 + t * 1.3);
    float streakB = 0.65 + 0.35 * sin(vUv.x * 75.398 - t * 0.9);
    float riseScan = 0.72 + 0.28 * sin(vUv.y * 28.0 - t * 4.2);

    float intensity = edgeFade * verticalFade * streakA * streakB * riseScan * uAlpha;
    gl_FragColor = vec4(uColor * 1.25, clamp(intensity, 0.0, 0.85));
  }
`;

function createLensTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const cx = 256;
  const cy = 256;

  const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 245);
  grad.addColorStop(0, '#e0f2fe');
  grad.addColorStop(0.18, '#38bdf8');
  grad.addColorStop(0.55, '#0369a1');
  grad.addColorStop(0.85, '#082f49');
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(165, 243, 252, 0.7)';
  [54, 102, 152, 206, 236].forEach((r, idx) => {
    ctx.lineWidth = idx === 2 ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.strokeStyle = 'rgba(255, 194, 58, 0.85)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 184 : 196;
    const r1 = 224;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(103, 232, 249, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(28, cy);
  ctx.lineTo(484, cy);
  ctx.moveTo(cx, 28);
  ctx.lineTo(cx, 484);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawFittedHoloText(
  ctx: CanvasRenderingContext2D,
  label: string,
  centerX: number,
  centerY: number,
  maxWidth: number,
  initialSize: number,
  weight: string,
) {
  let size = initialSize;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  while (ctx.measureText(label).width > maxWidth && size > 14) {
    size -= 2;
    ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  }
  ctx.fillText(label, centerX, centerY);
}

function createHoloCardTexture(
  width: number,
  height: number,
  eyebrow: string,
  title: string,
  subtitle: string,
  accent: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(4, 20, 38, 0.86)';
  ctx.fillRect(8, 8, width - 16, height - 16);

  ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
  for (let y = 12; y < height - 12; y += 8) {
    ctx.fillRect(10, y, width - 20, 2);
  }

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  const cLen = 28;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10, 10 + cLen);
  ctx.lineTo(10, 10);
  ctx.lineTo(10 + cLen, 10);

  ctx.moveTo(width - 10 - cLen, 10);
  ctx.lineTo(width - 10, 10);
  ctx.lineTo(width - 10, 10 + cLen);

  ctx.moveTo(10, height - 10 - cLen);
  ctx.lineTo(10, height - 10);
  ctx.lineTo(10 + cLen, height - 10);

  ctx.moveTo(width - 10 - cLen, height - 10);
  ctx.lineTo(width - 10, height - 10);
  ctx.lineTo(width - 10, height - 10 - cLen);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const maxW = width - 76;

  ctx.fillStyle = accent;
  drawFittedHoloText(ctx, eyebrow, width / 2, height * 0.24, maxW, Math.round(height * 0.13), '700');

  ctx.fillStyle = '#e0f2fe';
  drawFittedHoloText(ctx, title, width / 2, height * 0.52, maxW, Math.round(height * 0.23), '800');

  ctx.fillStyle = '#7dd3fc';
  drawFittedHoloText(ctx, subtitle, width / 2, height * 0.78, maxW, Math.round(height * 0.135), '600');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function HoloCard({
  texture,
  width,
  height,
  position,
  rotation = [0, 0, 0],
}: {
  texture: THREE.CanvasTexture;
  width: number;
  height: number;
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0.004]} renderOrder={6}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} transparent opacity={0.96} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, -0.004]} rotation={[0, Math.PI, 0]} renderOrder={6}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} transparent opacity={0.96} depthWrite={false} />
      </mesh>
    </group>
  );
}

const EMITTER_ANGLES = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2);

const PARTICLE_SEEDS = Array.from({ length: 24 }, (_, i) => ({
  angle: (i / 24) * Math.PI * 2 * 2.5,
  radius: 0.34 + ((i * 37) % 100) / 170,
  phase: ((i * 53) % 100) / 100,
  speed: 0.24 + ((i * 19) % 10) * 0.018,
  amber: i % 5 === 0,
}));

export function SagnikHologram({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  variant = 'executive',
  mode = 'overview',
}: SagnikHologramProps) {
  const modeSpec = MODE_SPECS[mode];
  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const figureGroupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const palmOrbRef = useRef<THREE.Group>(null);
  const gyroOuterRef = useRef<THREE.Mesh>(null);
  const gyroInnerRef = useRef<THREE.Mesh>(null);
  const scanRingLowerRef = useRef<THREE.Mesh>(null);
  const scanRingUpperRef = useRef<THREE.Mesh>(null);
  const moteRefs = useRef<(THREE.Mesh | null)[]>([]);
  const elapsedRef = useRef(0);

  const lensTex = useMemo(() => createLensTexture(), []);
  const bannerTex = useMemo(
    () =>
      createHoloCardTexture(
        1024,
        240,
        variant === 'lobby' && mode === 'overview' ? 'PERSONAL HQ // WELCOME PROJECTION' : modeSpec.eyebrow,
        modeSpec.title,
        modeSpec.subtitle,
        modeSpec.accent,
      ),
    [variant, mode, modeSpec],
  );
  const leftCardTex = useMemo(
    () => createHoloCardTexture(640, 272, modeSpec.leftEyebrow, modeSpec.leftTitle, modeSpec.leftSub, modeSpec.primary),
    [modeSpec],
  );
  const rightCardTex = useMemo(
    () => createHoloCardTexture(640, 272, modeSpec.rightEyebrow, modeSpec.rightTitle, modeSpec.rightSub, modeSpec.accent),
    [modeSpec],
  );

  useEffect(() => {
    return () => {
      lensTex.dispose();
      bannerTex.dispose();
      leftCardTex.dispose();
      rightCardTex.dispose();
    };
  }, [lensTex, bannerTex, leftCardTex, rightCardTex]);

  const materials = useMemo(() => {
    const motion = reducedMotion ? 0 : 1;
    const holoBodyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMotion: { value: motion },
        uColor: { value: new THREE.Color('#22d3ee') },
        uRimColor: { value: new THREE.Color('#cffafe') },
        uScanColor: { value: new THREE.Color('#ffc23a') },
        uOpacity: { value: 0.78 },
        uSweepScale: { value: 1.0 },
      },
      vertexShader: VERTEX_HOLO_FIGURE,
      fragmentShader: FRAGMENT_HOLO_FIGURE,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const holoAccentMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMotion: { value: motion },
        uColor: { value: new THREE.Color('#f59e0b') },
        uRimColor: { value: new THREE.Color('#fef08a') },
        uScanColor: { value: new THREE.Color('#67e8f9') },
        uOpacity: { value: 0.96 },
        uSweepScale: { value: 1.0 },
      },
      vertexShader: VERTEX_HOLO_FIGURE,
      fragmentShader: FRAGMENT_HOLO_FIGURE,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const holoHairMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMotion: { value: motion },
        uColor: { value: new THREE.Color('#0ea5e9') },
        uRimColor: { value: new THREE.Color('#7dd3fc') },
        uScanColor: { value: new THREE.Color('#ffc23a') },
        uOpacity: { value: 0.85 },
        uSweepScale: { value: 1.0 },
      },
      vertexShader: VERTEX_HOLO_FIGURE,
      fragmentShader: FRAGMENT_HOLO_FIGURE,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const wireMat = new THREE.MeshBasicMaterial({
      color: '#67e8f9',
      wireframe: true,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const beamOuterMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMotion: { value: motion },
        uColor: { value: new THREE.Color('#38bdf8') },
        uAlpha: { value: 0.24 },
      },
      vertexShader: VERTEX_HOLO_BEAM,
      fragmentShader: FRAGMENT_HOLO_BEAM,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const beamInnerMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMotion: { value: motion },
        uColor: { value: new THREE.Color('#a5f3fc') },
        uAlpha: { value: 0.16 },
      },
      vertexShader: VERTEX_HOLO_BEAM,
      fragmentShader: FRAGMENT_HOLO_BEAM,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    return { holoBodyMat, holoAccentMat, holoHairMat, wireMat, beamOuterMat, beamInnerMat };
  }, [reducedMotion]);

  useEffect(() => {
    materials.holoBodyMat.uniforms.uColor.value.set(modeSpec.primary);
    materials.holoBodyMat.uniforms.uRimColor.value.set(modeSpec.rim);
    materials.holoBodyMat.uniforms.uScanColor.value.set(modeSpec.accent);
    materials.holoAccentMat.uniforms.uColor.value.set(modeSpec.accent);
    materials.holoHairMat.uniforms.uColor.value.set(modeSpec.hair);
    materials.holoHairMat.uniforms.uRimColor.value.set(modeSpec.rim);
    materials.beamOuterMat.uniforms.uColor.value.set(modeSpec.primary);
    materials.beamInnerMat.uniforms.uColor.value.set(modeSpec.rim);
    materials.wireMat.color.set(modeSpec.rim);
  }, [materials, modeSpec]);

  useEffect(() => {
    return () => {
      materials.holoBodyMat.dispose();
      materials.holoAccentMat.dispose();
      materials.holoHairMat.dispose();
      materials.wireMat.dispose();
      materials.beamOuterMat.dispose();
      materials.beamInnerMat.dispose();
    };
  }, [materials]);

  useFrame((_, rawDelta) => {
    const dt = clampDelta(rawDelta);
    if (reducedMotion) return;

    elapsedRef.current += dt;
    const t = elapsedRef.current;

    materials.holoBodyMat.uniforms.uTime.value = t;
    materials.holoAccentMat.uniforms.uTime.value = t;
    materials.holoHairMat.uniforms.uTime.value = t;
    materials.beamOuterMat.uniforms.uTime.value = t;
    materials.beamInnerMat.uniforms.uTime.value = t;

    if (figureGroupRef.current) {
      figureGroupRef.current.position.y = 0.88 + Math.sin(t * 1.65) * 0.04;
      figureGroupRef.current.rotation.y = 0.22 + t * 0.34;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.85) * 0.12;
      headRef.current.rotation.x = Math.sin(t * 1.1) * 0.03;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = -0.78 + Math.sin(t * 1.8) * 0.06;
    }
    if (palmOrbRef.current) {
      palmOrbRef.current.rotation.y = -t * 1.9;
      palmOrbRef.current.rotation.x = t * 1.1;
    }
    if (gyroOuterRef.current) {
      gyroOuterRef.current.rotation.z = t * 0.42;
      gyroOuterRef.current.rotation.y = t * 0.28;
    }
    if (gyroInnerRef.current) {
      gyroInnerRef.current.rotation.z = -t * 0.56;
      gyroInnerRef.current.rotation.x = 0.45 + Math.sin(t * 0.4) * 0.14;
    }

    const updateScanRing = (mesh: THREE.Mesh | null, phase: number) => {
      if (!mesh) return;
      const u = (t * 0.34 + phase) % 1;
      const y = 0.78 + u * 2.15;
      const r = 0.56 + u * 0.44;
      mesh.position.y = y;
      mesh.scale.set(r, r, 1);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(u * Math.PI) * 0.55;
    };
    updateScanRing(scanRingLowerRef.current, 0);
    updateScanRing(scanRingUpperRef.current, 0.5);

    PARTICLE_SEEDS.forEach((seed, idx) => {
      const m = moteRefs.current[idx];
      if (!m) return;
      const u = (t * seed.speed + seed.phase) % 1;
      const ang = seed.angle + t * 0.45;
      const rad = seed.radius * (0.75 + u * 0.65);
      m.position.set(Math.cos(ang) * rad, 0.8 + u * 2.55, Math.sin(ang) * rad);
      const s = Math.sin(u * Math.PI);
      m.scale.setScalar(0.5 + s * 0.9);
    });
  });

  const figScale = 1.14;

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Floor holographic spill */}
      <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <ringGeometry args={[0.92, 1.48, 48]} />
        <meshBasicMaterial
          color="#22d3ee"
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Armored Octagonal Projector Pedestal */}
      <mesh position={[0, 0.11, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.02, 1.12, 0.22, 8]} />
        <meshStandardMaterial color="#0b1220" metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.96, 0.025, 10, 40]} />
        <meshStandardMaterial color="#ffc23a" emissive="#ffc23a" emissiveIntensity={0.85} metalness={0.6} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.84, 0.94, 0.36, 8]} />
        <meshStandardMaterial color="#182234" metalness={0.72} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.63, 0]} castShadow>
        <cylinderGeometry args={[0.78, 0.84, 0.08, 32]} />
        <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.78, 0.02, 10, 40]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.5} />
      </mesh>

      {/* Optical emitter lens dish */}
      <mesh position={[0, 0.675, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.72, 40]} />
        <meshBasicMaterial map={lensTex} toneMapped={false} />
      </mesh>

      {/* 8 radial laser emitter vents */}
      {EMITTER_ANGLES.map((angle, i) => (
        <group key={i} position={[Math.cos(angle) * 0.78, 0.67, Math.sin(angle) * 0.78]} rotation={[0, -angle, 0.38]}>
          <mesh>
            <boxGeometry args={[0.14, 0.08, 0.1]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[-0.06, 0.04, 0]}>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#38bdf8' : '#ffc23a'} />
          </mesh>
        </group>
      ))}

      {/* Volumetric projection cones */}
      <mesh position={[0, 2.02, 0]} material={materials.beamOuterMat} renderOrder={2}>
        <cylinderGeometry args={[1.38, 0.68, 2.7, 40, 1, true]} />
      </mesh>
      <mesh position={[0, 1.92, 0]} material={materials.beamInnerMat} renderOrder={2}>
        <cylinderGeometry args={[0.85, 0.42, 2.5, 32, 1, true]} />
      </mesh>

      {/* Traveling laser scan rings */}
      <mesh ref={scanRingLowerRef} position={[0, 1.4, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={3}>
        <torusGeometry args={[1, 0.018, 8, 48]} />
        <meshBasicMaterial
          color="#67e8f9"
          transparent
          opacity={0.48}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={scanRingUpperRef} position={[0, 2.5, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={3}>
        <torusGeometry args={[1, 0.015, 8, 48]} />
        <meshBasicMaterial
          color="#ffc23a"
          transparent
          opacity={0.4}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Gyroscopic orbital telemetry rings */}
      <mesh ref={gyroOuterRef} position={[0, 1.9, 0]} rotation={[0.38, 0.2, 0.25]} renderOrder={3}>
        <torusGeometry args={[1.18, 0.012, 8, 64]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={gyroInnerRef} position={[0, 1.75, 0]} rotation={[-0.45, -0.3, 0.1]} renderOrder={3}>
        <torusGeometry args={[0.96, 0.01, 8, 56]} />
        <meshBasicMaterial
          color="#ffc23a"
          transparent
          opacity={0.46}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Rising holographic dust motes */}
      {PARTICLE_SEEDS.map((seed, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            moteRefs.current[idx] = el;
          }}
          position={[Math.cos(seed.angle) * seed.radius, 0.8 + seed.phase * 2.4, Math.sin(seed.angle) * seed.radius]}
          renderOrder={3}
        >
          <octahedronGeometry args={[0.022, 0]} />
          <meshBasicMaterial
            color={seed.amber ? '#ffc23a' : '#a5f3fc'}
            transparent
            opacity={0.8}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Articulated 3D Holographic Sagnik Figure */}
      <group ref={figureGroupRef} position={[0, 0.88, 0]} rotation={[0, 0.22, 0]} scale={figScale}>
        {/* Left leg - stepped forward stance */}
        <group position={[-0.1, 0.88, 0.05]} rotation={[-0.08, 0, 0]}>
          <mesh position={[0, -0.21, 0]} material={materials.holoBodyMat} renderOrder={4}>
            <boxGeometry args={[0.135, 0.42, 0.145]} />
          </mesh>
          <mesh position={[0, -0.62, 0.01]} material={materials.holoBodyMat} renderOrder={4}>
            <boxGeometry args={[0.115, 0.42, 0.125]} />
          </mesh>
          <mesh position={[0, -0.84, 0.04]} material={materials.holoBodyMat} renderOrder={4}>
            <boxGeometry args={[0.125, 0.085, 0.21]} />
          </mesh>
        </group>

        {/* Right leg - grounded support */}
        <group position={[0.1, 0.88, -0.04]} rotation={[0.07, -0.08, 0]}>
          <mesh position={[0, -0.21, 0]} material={materials.holoBodyMat} renderOrder={4}>
            <boxGeometry args={[0.135, 0.42, 0.145]} />
          </mesh>
          <mesh position={[0, -0.62, 0]} material={materials.holoBodyMat} renderOrder={4}>
            <boxGeometry args={[0.115, 0.42, 0.125]} />
          </mesh>
          <mesh position={[0, -0.84, 0.04]} material={materials.holoBodyMat} renderOrder={4}>
            <boxGeometry args={[0.125, 0.085, 0.21]} />
          </mesh>
        </group>

        {/* Torso & Blazer */}
        <group position={[0, 0.94, 0]}>
          <mesh position={[0, -0.02, 0]} material={materials.holoBodyMat} renderOrder={4}>
            <boxGeometry args={[0.31, 0.14, 0.20]} />
          </mesh>
          {/* Belt trim */}
          <mesh position={[0, 0.02, 0]} material={materials.holoAccentMat} renderOrder={4}>
            <boxGeometry args={[0.33, 0.035, 0.215]} />
          </mesh>
          {/* Tailored Jacket */}
          <RoundedBox args={[0.37, 0.45, 0.22]} radius={0.03} smoothness={2} position={[0, 0.24, 0]} material={materials.holoBodyMat} renderOrder={4} />
          <mesh position={[0, 0.24, 0]} scale={[1.01, 1.01, 1.01]} material={materials.wireMat} renderOrder={4}>
            <boxGeometry args={[0.37, 0.45, 0.22]} />
          </mesh>
          {/* Shirt placket + glowing lapels */}
          <mesh position={[0, 0.26, 0.098]} material={materials.holoAccentMat} renderOrder={4}>
            <boxGeometry args={[0.11, 0.34, 0.035]} />
          </mesh>
          <mesh position={[-0.08, 0.31, 0.108]} rotation={[0, 0, -0.18]} material={materials.holoBodyMat} renderOrder={4}>
            <boxGeometry args={[0.06, 0.24, 0.025]} />
          </mesh>
          <mesh position={[0.08, 0.31, 0.108]} rotation={[0, 0, 0.18]} material={materials.holoBodyMat} renderOrder={4}>
            <boxGeometry args={[0.06, 0.24, 0.025]} />
          </mesh>
          {/* Collar */}
          <mesh position={[0, 0.46, -0.02]} material={materials.holoBodyMat} renderOrder={4}>
            <boxGeometry args={[0.25, 0.08, 0.19]} />
          </mesh>

          {/* Left Arm - relaxed executive posture */}
          <group position={[-0.24, 0.38, 0]} rotation={[0.08, 0, 0.12]}>
            <mesh position={[0, -0.14, 0]} material={materials.holoBodyMat} renderOrder={4}>
              <boxGeometry args={[0.10, 0.28, 0.11]} />
            </mesh>
            <group position={[0, -0.28, 0]} rotation={[-0.28, 0, -0.08]}>
              <mesh position={[0, -0.12, 0]} material={materials.holoBodyMat} renderOrder={4}>
                <boxGeometry args={[0.085, 0.24, 0.095]} />
              </mesh>
              <mesh position={[0, -0.26, 0]} material={materials.holoBodyMat} renderOrder={4}>
                <boxGeometry args={[0.075, 0.08, 0.08]} />
              </mesh>
            </group>
          </group>

          {/* Right Arm - projecting floating holographic orb */}
          <group ref={rightArmRef} position={[0.24, 0.38, 0]} rotation={[-0.78, -0.15, -0.12]}>
            <mesh position={[0, -0.14, 0]} material={materials.holoBodyMat} renderOrder={4}>
              <boxGeometry args={[0.10, 0.28, 0.11]} />
            </mesh>
            <group position={[0, -0.28, 0]} rotation={[-0.68, 0, 0.06]}>
              <mesh position={[0, -0.12, 0]} material={materials.holoBodyMat} renderOrder={4}>
                <boxGeometry args={[0.085, 0.24, 0.095]} />
              </mesh>
              <mesh position={[0, -0.26, 0]} material={materials.holoBodyMat} renderOrder={4}>
                <boxGeometry args={[0.08, 0.07, 0.09]} />
              </mesh>
              {/* Spinning miniature hologram core above palm */}
              <group ref={palmOrbRef} position={[0, -0.26, 0.16]}>
                <mesh material={materials.holoAccentMat} renderOrder={5}>
                  <icosahedronGeometry args={[0.085, 0]} />
                </mesh>
                <mesh scale={[1.18, 1.18, 1.18]} material={materials.wireMat} renderOrder={5}>
                  <icosahedronGeometry args={[0.085, 1]} />
                </mesh>
              </group>
            </group>
          </group>

          {/* Sculpted Head, Hair & Signature Glasses */}
          <group ref={headRef} position={[0, 0.56, 0]}>
            <mesh position={[0, -0.05, 0]} material={materials.holoBodyMat} renderOrder={4}>
              <cylinderGeometry args={[0.056, 0.066, 0.1, 10]} />
            </mesh>
            <RoundedBox args={[0.20, 0.23, 0.215]} radius={0.036} smoothness={2} position={[0, 0.08, 0]} material={materials.holoBodyMat} renderOrder={4} />
            <mesh position={[0, 0.08, 0]} scale={[1.012, 1.012, 1.012]} material={materials.wireMat} renderOrder={4}>
              <boxGeometry args={[0.20, 0.23, 0.215]} />
            </mesh>

            {/* Stylized Hair Crown & Swept Fringe */}
            <mesh position={[0, 0.185, -0.008]} material={materials.holoHairMat} renderOrder={4}>
              <boxGeometry args={[0.215, 0.085, 0.235]} />
            </mesh>
            <mesh position={[-0.02, 0.195, 0.075]} rotation={[0.18, 0.08, -0.12]} material={materials.holoHairMat} renderOrder={4}>
              <boxGeometry args={[0.17, 0.065, 0.09]} />
            </mesh>
            <mesh position={[0, 0.115, -0.10]} material={materials.holoHairMat} renderOrder={4}>
              <boxGeometry args={[0.205, 0.13, 0.042]} />
            </mesh>

            {/* Signature Golden-Amber Glasses */}
            <group position={[0, 0.105, 0.112]}>
              <mesh position={[-0.048, 0, 0]} material={materials.holoAccentMat} renderOrder={5}>
                <boxGeometry args={[0.072, 0.042, 0.022]} />
              </mesh>
              <mesh position={[0.048, 0, 0]} material={materials.holoAccentMat} renderOrder={5}>
                <boxGeometry args={[0.072, 0.042, 0.022]} />
              </mesh>
              <mesh position={[0, 0.006, 0.002]} material={materials.holoAccentMat} renderOrder={5}>
                <boxGeometry args={[0.028, 0.014, 0.018]} />
              </mesh>
              <mesh position={[-0.094, 0.006, -0.048]} material={materials.holoAccentMat} renderOrder={5}>
                <boxGeometry args={[0.012, 0.012, 0.095]} />
              </mesh>
              <mesh position={[0.094, 0.006, -0.048]} material={materials.holoAccentMat} renderOrder={5}>
                <boxGeometry args={[0.012, 0.012, 0.095]} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* Dual-sided floating Jurassic-style holographic HUD cards */}
      <HoloCard texture={bannerTex} width={2.4} height={0.56} position={[0, 3.28, 0]} />
      <HoloCard
        texture={leftCardTex}
        width={1.36}
        height={0.58}
        position={[-1.52, 2.08, 0.24]}
        rotation={[0, 0.36, 0]}
      />
      <HoloCard
        texture={rightCardTex}
        width={1.36}
        height={0.58}
        position={[1.52, 2.08, 0.24]}
        rotation={[0, -0.36, 0]}
      />

      {/* Local cyan projection fill light */}
      <pointLight position={[0, 2.1, 0]} color={modeSpec.primary} intensity={3.2} distance={8.5} decay={2} />
    </group>
  );
}
