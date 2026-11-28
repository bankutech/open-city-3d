import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { useGameStore, type CinemaScreenMode } from '../store/useGameStore';
import { registerCinemaScreenMesh } from './cinemaCamera';
import {
  CINEMA_SCREEN_CENTER_Y,
  CINEMA_SCREEN_HEIGHT,
  CINEMA_SCREEN_WIDTH,
  CINEMA_SCREEN_Z,
} from './cinemaLayout';
import { cinemaScreenGlowState, getCinemaQualityConfig } from './cinemaQuality';

const SAMPLE_W = 16;
const SAMPLE_H = 9;
const INNER_SCREEN_W = CINEMA_SCREEN_WIDTH - 0.4;
const INNER_SCREEN_H = CINEMA_SCREEN_HEIGHT - 0.225;

const cornerScratch = [
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
];
const camDirScratch = new THREE.Vector3();

let rectAreaInitialized = false;
function ensureRectAreaInit() {
  if (rectAreaInitialized) return;
  try {
    RectAreaLightUniformsLib.init();
    rectAreaInitialized = true;
  } catch {
    // No-op in headless/mock test environments
  }
}

/**
 * Computes contain-style [scaleX, scaleY, 1] factors so a source frame with
 * `sourceWidth x sourceHeight` fits completely inside `targetAspect` with zero
 * stretching or cropping (leaving black letterbox/pillarbox bars on excess axes).
 */
export function computeContainFitScale(
  sourceWidth: number,
  sourceHeight: number,
  targetAspect = 16 / 9,
): [number, number, number] {
  if (!Number.isFinite(sourceWidth) || !Number.isFinite(sourceHeight) || sourceWidth <= 0 || sourceHeight <= 0) {
    return [1, 1, 1];
  }
  const srcAspect = sourceWidth / sourceHeight;
  if (Math.abs(srcAspect - targetAspect) < 0.002) {
    return [1, 1, 1];
  }
  if (srcAspect > targetAspect) {
    // Wider than 16:9 -> letterbox top/bottom
    return [1, targetAspect / srcAspect, 1];
  }
  // Narrower than 16:9 -> pillarbox left/right
  return [srcAspect / targetAspect, 1, 1];
}

function paintCinemaReelFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: CinemaScreenMode,
  t: number,
) {
  ctx.clearRect(0, 0, w, h);

  if (mode === 'dusk-reel') {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.55, '#9a3412');
    sky.addColorStop(1, '#fbbf24');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const sunX = w * 0.5 + Math.sin(t * 0.18) * 90;
    const sunGrad = ctx.createRadialGradient(sunX, h * 0.54, 12, sunX, h * 0.54, 190);
    sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#090d16';
    for (let i = 0; i < 20; i++) {
      const bx = (((i * 62 - t * 32) % (w + 90)) + (w + 90)) % (w + 90) - 60;
      const bh = 80 + ((i * 53) % 175);
      ctx.fillRect(bx, h * 0.68 - bh, 46, bh);
      ctx.fillStyle = 'rgba(255, 212, 120, 0.48)';
      for (let wy = h * 0.68 - bh + 14; wy < h * 0.66; wy += 18) {
        if ((i + Math.floor(wy)) % 3 === 0) ctx.fillRect(bx + 8, wy, 7, 9);
        if ((i + Math.floor(wy)) % 2 === 0) ctx.fillRect(bx + 26, wy, 7, 9);
      }
      ctx.fillStyle = '#090d16';
    }

    const sea = ctx.createLinearGradient(0, h * 0.68, 0, h);
    sea.addColorStop(0, '#1e293b');
    sea.addColorStop(1, '#050811');
    ctx.fillStyle = sea;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);

    ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
    for (let s = 0; s < 16; s++) {
      const ry = h * 0.71 + s * 9;
      const rw = 140 - s * 6 + Math.sin(t * 3 + s) * 24;
      ctx.fillRect(sunX - rw * 0.5, ry, rw, 3);
    }
  } else if (mode === 'storm-cut') {
    const flash = Math.sin(t * 2.1) > 0.94 ? 0.55 : 0;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, flash > 0 ? '#334155' : '#050814');
    sky.addColorStop(0.65, '#1e1b4b');
    sky.addColorStop(1, '#09090b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 18; i++) {
      const bx = (((i * 68 - t * 44) % (w + 90)) + (w + 90)) % (w + 90) - 60;
      const bh = 95 + ((i * 71) % 195);
      ctx.fillStyle = '#090b14';
      ctx.fillRect(bx, h * 0.7 - bh, 50, bh);
      ctx.fillStyle = i % 2 === 0 ? '#22d3ee' : '#f43f5e';
      ctx.fillRect(bx + 6, h * 0.7 - bh + 8, 38, 4);
      ctx.globalAlpha = 0.25;
      ctx.fillRect(bx + 8, h * 0.72, 34, 80);
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let r = 0; r < 65; r++) {
      const rx = ((r * 109 + t * 320) % (w + 50)) - 25;
      const ry = (r * 73 + t * 560) % h;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 14, ry + 30);
    }
    ctx.stroke();

    if (flash > 0) {
      ctx.fillStyle = `rgba(224, 242, 254, ${flash * 0.35})`;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (mode === 'countdown') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, w, h);

    const sec = Math.floor(t) % 6;
    const num = Math.max(1, 5 - sec);
    const sweep = (t % 1) * Math.PI * 2 - Math.PI / 2;

    ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2);
    ctx.arc(w / 2, h / 2, 210, -Math.PI / 2, sweep);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#d4d4d8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 168, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2 - 205, h / 2);
    ctx.lineTo(w / 2 + 205, h / 2);
    ctx.moveTo(w / 2, h / 2 - 205);
    ctx.lineTo(w / 2, h / 2 + 205);
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 156px "Oswald", system-ui, sans-serif';
    ctx.fillText(sec === 5 ? '★' : String(num), w / 2, h / 2 + 6);
  } else {
    // Feature mode ambient glow synthesis canvas (synced warm/cool film palette for 16x9 glow sampler)
    const phase = t * 0.35;
    const warm = 0.5 + 0.5 * Math.sin(phase);
    const bg = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, w * 0.65);
    bg.addColorStop(0, warm > 0.5 ? '#5c3c24' : '#2a3758');
    bg.addColorStop(0.55, '#1e192e');
    bg.addColorStop(1, '#080a12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, w - 72, h - 72);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText('GRAND CINEMA PALACE · IMAX 70MM', w / 2, h / 2 - 28);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 44px "Oswald", system-ui, sans-serif';
    ctx.fillText('FEATURE PRESENTATION NOW SHOWING', w / 2, h / 2 + 26);
  }

  if (mode !== 'feature') {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.88)';
    ctx.textAlign = 'left';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    const label =
      mode === 'dusk-reel'
        ? 'REEL 01 // MERIDIAN WATERFRONT DUSK (4K MASTER)'
        : mode === 'storm-cut'
          ? 'REEL 02 // STORMFRONT & RAIN REFLECTIONS CUT'
          : 'REEL 03 // 70MM LEADER & APERTURE TEST';
    ctx.fillText(label, 28, 28);
  }
}

function CinemaCurtains({ open }: { open: boolean }) {
  const leftRef = useRef<THREE.Group>(null);
  const rightRef = useRef<THREE.Group>(null);
  const progressRef = useRef(open ? 1 : 0);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const target = open ? 1 : 0;
    progressRef.current += (target - progressRef.current) * Math.min(1, dt * 3.2);
    const p = progressRef.current;
    const cx = 5.15 + p * 5.75;
    const sx = 1.0 - p * 0.76;
    if (leftRef.current) {
      leftRef.current.position.x = -cx;
      leftRef.current.scale.x = sx;
    }
    if (rightRef.current) {
      rightRef.current.position.x = cx;
      rightRef.current.scale.x = sx;
    }
  });

  const pleats = useMemo(() => Array.from({ length: 14 }, (_, i) => -4.7 + i * 0.72), []);

  return (
    <group position={[0, 0, CINEMA_SCREEN_Z + 0.55]}>
      {Array.from({ length: 28 }).map((_, i) => (
        <mesh key={`val-${i}`} position={[-10.6 + i * 0.78, 12.15, 0.14]}>
          <cylinderGeometry args={[0.46, 0.42, 1.15, 10]} />
          <meshStandardMaterial color="#6b0f22" roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[0, 11.58, 0.2]}>
        <boxGeometry args={[22.4, 0.1, 0.18]} />
        <meshStandardMaterial color="#d4af37" metalness={0.82} roughness={0.28} />
      </mesh>

      {[leftRef, rightRef].map((ref, side) => (
        <group key={side} ref={ref} position={[side === 0 ? -10.9 : 10.9, CINEMA_SCREEN_CENTER_Y, 0]}>
          {pleats.map((px, i) => (
            <mesh key={i} position={[px, 0, (i % 2) * 0.06]}>
              <cylinderGeometry args={[0.4, 0.42, 11.2, 10]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#7f1d1d' : '#65101f'} roughness={0.9} />
            </mesh>
          ))}
          <mesh position={[side === 0 ? 4.95 : -4.95, 0, 0.16]}>
            <boxGeometry args={[0.14, 11.2, 0.2]} />
            <meshStandardMaterial color="#d97706" metalness={0.78} roughness={0.28} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Planar 16:9 IMAX screen centered squarely with zero Y rotation relative to seats:
 * - Registers screen mesh world position & normal for skew-free seated camera aiming
 * - Supports metadata-driven contain fitting with black letterbox matte backing (sRGB, flipY=true)
 * - Samples active video/canvas into a 16x9 WebGLRenderTarget once per frame to tint a cheap
 *   RectAreaLight + emissive proscenium spill backdrop scaled by graphics quality
 * - Plays YouTube feature presentation with audio unmuted by default (`cinemaMuted = false`)
 */
export function CinemaScreen({ hideHtml, videoSourceUrl }: { hideHtml: boolean; videoSourceUrl?: string }) {
  const { gl, camera, size } = useThree();
  const cinemaCurtainsOpen = useGameStore((s) => s.cinemaCurtainsOpen);
  const cinemaScreenMode = useGameStore((s) => s.cinemaScreenMode);
  const cinemaMuted = useGameStore((s) => s.cinemaMuted);
  const quality = useGameStore((s) => s.quality);
  const qualityCfg = getCinemaQualityConfig(quality);

  const screenMeshRef = useRef<THREE.Mesh>(null);
  const rectLightRef = useRef<THREE.RectAreaLight>(null);
  const spillBackdropMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const [sourceDims, setSourceDims] = useState<{ width: number; height: number }>({ width: 960, height: 540 });
  const [htmlVideoTex, setHtmlVideoTex] = useState<THREE.VideoTexture | null>(null);

  useEffect(() => {
    ensureRectAreaInit();
  }, []);

  const showLiveYoutube = !videoSourceUrl && cinemaScreenMode === 'feature' && cinemaCurtainsOpen && !hideHtml;

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        const box = document.getElementById('cinema-video-box');
        if (box) box.style.display = 'none';
      }
    };
  }, [showLiveYoutube]);

  useLayoutEffect(() => {
    registerCinemaScreenMesh(screenMeshRef.current);
    return () => registerCinemaScreenMesh(null);
  }, [showLiveYoutube]);

  // Orient RectAreaLight forward along +Z into the auditorium (RectAreaLight emits along local -Z)
  useLayoutEffect(() => {
    if (rectLightRef.current) {
      rectLightRef.current.lookAt(0, CINEMA_SCREEN_CENTER_Y - 0.9, 4);
    }
  }, [qualityCfg.enableAreaLight]);

  // Exact planar 16:9 screen planes (zero curvature parallax shear & zero Y rotation)
  const screenGeo = useMemo(() => new THREE.PlaneGeometry(INNER_SCREEN_W, INNER_SCREEN_H), []);
  const maskGeo = useMemo(() => new THREE.PlaneGeometry(CINEMA_SCREEN_WIDTH + 1.2, CINEMA_SCREEN_HEIGHT + 1.0), []);

  // Alpha-0 depth cutout allowing behind-canvas live YouTube video to show strictly within screen frame
  const cutoutMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.FrontSide,
        blending: THREE.NoBlending,
        depthWrite: true,
        depthTest: true,
        vertexShader: `
          void main() {
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          void main() {
            gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
          }
        `,
      }),
    [],
  );

  // sRGB 16:9 procedural CanvasTexture (flipY = true so image is upright)
  const canvasData = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d')!;
    paintCinemaReelFrame(ctx, canvas.width, canvas.height, 'feature', 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = true;
    tex.needsUpdate = true;
    return { canvas, ctx, tex };
  }, []);

  // Optional HTML5 video texture loader: scales plane from actual video metadata & uses sRGB/flipY=true
  useEffect(() => {
    if (!videoSourceUrl) {
      setHtmlVideoTex(null);
      setSourceDims({ width: 960, height: 540 });
      return;
    }
    const video = document.createElement('video');
    video.src = videoSourceUrl;
    video.crossOrigin = 'anonymous';
    video.loop = true;
    video.playsInline = true;
    video.muted = cinemaMuted;
    const onMeta = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        setSourceDims({ width: video.videoWidth, height: video.videoHeight });
      }
    };
    video.addEventListener('loadedmetadata', onMeta);
    const vTex = new THREE.VideoTexture(video);
    vTex.colorSpace = THREE.SRGBColorSpace;
    vTex.flipY = true;
    vTex.minFilter = THREE.LinearFilter;
    vTex.magFilter = THREE.LinearFilter;
    vTex.generateMipmaps = false;
    void video.play().catch(() => {});
    setHtmlVideoTex(vTex);
    return () => {
      video.removeEventListener('loadedmetadata', onMeta);
      video.pause();
      video.src = '';
      vTex.dispose();
    };
  }, [videoSourceUrl]);

  // 16x9 offscreen RenderTarget + pre-allocated readback buffer for once-per-frame video tint sampling
  const rtSampler = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(SAMPLE_W, SAMPLE_H, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
      stencilBuffer: false,
    });
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geo = new THREE.PlaneGeometry(2, 2);
    const mat = new THREE.MeshBasicMaterial({ map: canvasData.tex });
    const quad = new THREE.Mesh(geo, mat);
    scene.add(quad);
    const pixels = new Uint8Array(SAMPLE_W * SAMPLE_H * 4);
    const targetColor = new THREE.Color('#fde68a');
    return { rt, scene, cam, geo, mat, pixels, targetColor };
  }, [canvasData.tex]);

  useEffect(() => {
    return () => {
      screenGeo.dispose();
      maskGeo.dispose();
      cutoutMat.dispose();
      canvasData.tex.dispose();
      rtSampler.rt.dispose();
      rtSampler.geo.dispose();
      rtSampler.mat.dispose();
    };
  }, [screenGeo, maskGeo, cutoutMat, canvasData, rtSampler]);

  const activeTex = htmlVideoTex ?? canvasData.tex;
  useEffect(() => {
    const img = htmlVideoTex?.image;
    if (img && typeof HTMLVideoElement !== 'undefined' && img instanceof HTMLVideoElement) {
      img.muted = cinemaMuted;
    }
  }, [htmlVideoTex, cinemaMuted]);
  const containScale = useMemo(
    () => computeContainFitScale(sourceDims.width, sourceDims.height, INNER_SCREEN_W / INNER_SCREEN_H),
    [sourceDims],
  );

  const lastPaintRef = useRef(0);
  const frameCountRef = useRef(0);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const playingReel = cinemaCurtainsOpen && cinemaScreenMode !== 'feature';

    // Project 3D screen corners cleanly onto a flat 2D backdrop behind WebGL canvas (zero preserve-3d bugs)
    const boxEl = typeof document !== 'undefined' ? document.getElementById('cinema-video-box') : null;
    if (boxEl && showLiveYoutube) {
      camera.getWorldDirection(camDirScratch);
      const facingScreen = camera.position.z > CINEMA_SCREEN_Z + 0.5 && camDirScratch.z < 0.25;
      if (!facingScreen) {
        boxEl.style.display = 'none';
      } else {
        const hw = INNER_SCREEN_W * 0.5;
        const hh = INNER_SCREEN_H * 0.5;
        cornerScratch[0].set(-hw, CINEMA_SCREEN_CENTER_Y + hh, CINEMA_SCREEN_Z);
        cornerScratch[1].set(hw, CINEMA_SCREEN_CENTER_Y + hh, CINEMA_SCREEN_Z);
        cornerScratch[2].set(-hw, CINEMA_SCREEN_CENTER_Y - hh, CINEMA_SCREEN_Z);
        cornerScratch[3].set(hw, CINEMA_SCREEN_CENTER_Y - hh, CINEMA_SCREEN_Z);

        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        for (let i = 0; i < 4; i++) {
          cornerScratch[i].project(camera);
          const sx = (cornerScratch[i].x * 0.5 + 0.5) * size.width;
          const sy = (-cornerScratch[i].y * 0.5 + 0.5) * size.height;
          if (sx < minX) minX = sx;
          if (sx > maxX) maxX = sx;
          if (sy < minY) minY = sy;
          if (sy > maxY) maxY = sy;
        }
        const rawW = Math.max(0, maxX - minX);
        const rawH = Math.max(0, maxY - minY);
        if (rawW < 4 || rawH < 4 || maxX < 0 || minX > size.width || maxY < 0 || minY > size.height) {
          boxEl.style.display = 'none';
        } else {
          // Maintain contain-safe 16:9 ratio matching physical screen so WebGL cutout trims only occluded edges
          const targetAspect = 16 / 9;
          let boxW = rawW;
          let boxH = rawH;
          if (boxW / Math.max(1, boxH) > targetAspect) {
            boxH = boxW / targetAspect;
          } else {
            boxW = boxH * targetAspect;
          }
          const cx = (minX + maxX) * 0.5;
          const cy = (minY + maxY) * 0.5;
          boxEl.style.display = 'block';
          boxEl.style.left = `${(cx - boxW * 0.5).toFixed(1)}px`;
          boxEl.style.top = `${(cy - boxH * 0.5).toFixed(1)}px`;
          boxEl.style.width = `${boxW.toFixed(1)}px`;
          boxEl.style.height = `${boxH.toFixed(1)}px`;
        }
      }
    } else if (boxEl) {
      boxEl.style.display = 'none';
    }
    const paintInterval = quality === 'LOW' ? 0.066 : 0.04;
    if (!htmlVideoTex) {
      if (playingReel && t - lastPaintRef.current >= paintInterval) {
        lastPaintRef.current = t;
        paintCinemaReelFrame(canvasData.ctx, canvasData.canvas.width, canvasData.canvas.height, cinemaScreenMode, t);
        canvasData.tex.needsUpdate = true;
      } else if (!playingReel && t - lastPaintRef.current >= 0.35) {
        lastPaintRef.current = t;
        paintCinemaReelFrame(canvasData.ctx, canvasData.canvas.width, canvasData.canvas.height, 'feature', t);
        canvasData.tex.needsUpdate = true;
      }
    }

    frameCountRef.current += 1;
    if (cinemaCurtainsOpen && frameCountRef.current % qualityCfg.sampleIntervalFrames === 0) {
      // Sample current video/reel frame into 16x9 render target once per frame cadence
      if (rtSampler.mat.map !== activeTex) {
        rtSampler.mat.map = activeTex;
        rtSampler.mat.needsUpdate = true;
      }
      const prevTarget = gl.getRenderTarget();
      try {
        gl.setRenderTarget(rtSampler.rt);
        gl.render(rtSampler.scene, rtSampler.cam);
        gl.readRenderTargetPixels(rtSampler.rt, 0, 0, SAMPLE_W, SAMPLE_H, rtSampler.pixels);
      } finally {
        gl.setRenderTarget(prevTarget);
      }

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      const totalPx = SAMPLE_W * SAMPLE_H;
      const buf = rtSampler.pixels;
      for (let i = 0; i < totalPx * 4; i += 4) {
        sumR += buf[i];
        sumG += buf[i + 1];
        sumB += buf[i + 2];
      }
      const inv = 1 / (totalPx * 255);
      const r = Math.min(1, Math.max(0.18, sumR * inv * 1.35));
      const g = Math.min(1, Math.max(0.16, sumG * inv * 1.3));
      const b = Math.min(1, Math.max(0.14, sumB * inv * 1.28));
      rtSampler.targetColor.setRGB(r, g, b);
      cinemaScreenGlowState.color.lerp(rtSampler.targetColor, 0.25);
      cinemaScreenGlowState.luminance = 0.299 * r + 0.587 * g + 0.114 * b;
      cinemaScreenGlowState.active = true;
    } else if (!cinemaCurtainsOpen) {
      cinemaScreenGlowState.active = false;
    }

    const glowFactor = cinemaCurtainsOpen ? qualityCfg.glowIntensity : 0.12;
    if (rectLightRef.current) {
      rectLightRef.current.color.copy(cinemaScreenGlowState.color);
      rectLightRef.current.intensity =
        (cinemaCurtainsOpen ? qualityCfg.areaLightPower * (0.75 + cinemaScreenGlowState.luminance * 0.65) : 0.25);
    }
    if (spillBackdropMatRef.current) {
      spillBackdropMatRef.current.color.copy(cinemaScreenGlowState.color);
      spillBackdropMatRef.current.opacity = cinemaCurtainsOpen ? Math.min(0.32, 0.16 * glowFactor) : 0.03;
    }
  });

  return (
    <group>
      {/* Pure matte-black proscenium letterbox & masking border */}
      <mesh position={[0, CINEMA_SCREEN_CENTER_Y, CINEMA_SCREEN_Z - 0.12]} geometry={maskGeo}>
        <meshStandardMaterial color="#020306" roughness={0.92} metalness={0.08} />
      </mesh>

      {/* Single cheap emissive screen spill halo tinted by the sampled video average color */}
      <mesh position={[0, CINEMA_SCREEN_CENTER_Y, CINEMA_SCREEN_Z - 0.18]}>
        <planeGeometry args={[CINEMA_SCREEN_WIDTH + 2.4, CINEMA_SCREEN_HEIGHT + 2.0]} />
        <meshBasicMaterial
          ref={spillBackdropMatRef}
          color="#fde68a"
          transparent
          opacity={0.18}
          depthWrite={false}
        />
      </mesh>

      {/* Gold & Obsidian Proscenium Fluted Side Columns */}
      {[-11.2, 11.2].map((px) => (
        <group key={`prosc-${px}`} position={[px, 6.4, CINEMA_SCREEN_Z + 0.55]}>
          <mesh castShadow>
            <boxGeometry args={[1.25, 12.6, 0.95]} />
            <meshStandardMaterial color="#160e1d" roughness={0.6} />
          </mesh>
          <mesh position={[px < 0 ? 0.64 : -0.64, 0, 0.28]}>
            <boxGeometry args={[0.16, 12.4, 0.22]} />
            <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* Main Front Speaker Towers beside Proscenium */}
      {[-13.4, 13.4].map((sx) => (
        <group key={`spk-${sx}`} position={[sx, 4.4, CINEMA_SCREEN_Z + 0.7]}>
          <mesh castShadow>
            <boxGeometry args={[2.3, 7.8, 0.8]} />
            <meshStandardMaterial color="#0b0910" roughness={0.88} />
          </mesh>
          {Array.from({ length: 7 }).map((_, g) => (
            <mesh key={g} position={[0, -2.7 + g * 0.9, 0.41]}>
              <boxGeometry args={[1.9, 0.09, 0.04]} />
              <meshStandardMaterial color="#b45309" metalness={0.65} roughness={0.35} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Planar 16:9 Screen Surface: zero Y rotation relative to seats & registered for camera aiming */}
      {showLiveYoutube ? (
        <mesh
          ref={screenMeshRef}
          position={[0, CINEMA_SCREEN_CENTER_Y, CINEMA_SCREEN_Z]}
          rotation={[0, 0, 0]}
          geometry={screenGeo}
          material={cutoutMat}
        />
      ) : (
        <group position={[0, CINEMA_SCREEN_CENTER_Y, CINEMA_SCREEN_Z]}>
          {/* Solid black letterbox/pillarbox backing fills unused screen frame cleanly */}
          <mesh position={[0, 0, -0.02]} geometry={screenGeo}>
            <meshBasicMaterial color="#000000" />
          </mesh>
          {/* Contain-fitted video/canvas surface scaled dynamically from source metadata */}
          <mesh ref={screenMeshRef} scale={containScale} rotation={[0, 0, 0]} geometry={screenGeo}>
            <meshStandardMaterial
              color="#000000"
              emissive="#ffffff"
              emissiveMap={activeTex}
              emissiveIntensity={cinemaCurtainsOpen ? 1.15 : 0.18}
              roughness={0.3}
            />
          </mesh>
        </group>
      )}

      {/* Motorized Velvet Proscenium Curtains */}
      <CinemaCurtains open={cinemaCurtainsOpen} />

      {/* Cheap sampled RectAreaLight washing walls, stage apron, and seat tops (0 extra point lights) */}
      {qualityCfg.enableAreaLight && (
        <rectAreaLight
          ref={rectLightRef}
          position={[0, CINEMA_SCREEN_CENTER_Y, CINEMA_SCREEN_Z + 0.45]}
          width={CINEMA_SCREEN_WIDTH}
          height={CINEMA_SCREEN_HEIGHT}
          intensity={qualityCfg.areaLightPower}
          color="#fde68a"
        />
      )}
    </group>
  );
}
