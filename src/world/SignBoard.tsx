import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface SignBoardProps {
  text: string;
  subtext?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  width?: number;
  height?: number;
  color?: string;
  bgColor?: string;
  emissiveIntensity?: number;
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  label: string,
  centerX: number,
  centerY: number,
  maxWidth: number,
  initialSize: number,
  weight: string,
) {
  let size = initialSize;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  while (ctx.measureText(label).width > maxWidth && size > 18) {
    size -= 2;
    ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  }
  ctx.fillText(label, centerX, centerY);
}

export function SignBoard({
  text,
  subtext,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  width = 10,
  height = 1.6,
  color = '#ffc23a',
  bgColor = '#0b1018',
  emissiveIntensity = 0.85,
}: SignBoardProps) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = subtext ? 256 : 192;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maxW = canvas.width - 96;

    ctx.fillStyle = color;
    drawFittedText(
      ctx,
      text,
      canvas.width / 2,
      subtext ? canvas.height * 0.37 : canvas.height / 2,
      maxW,
      subtext ? 68 : 78,
      '800',
    );

    if (subtext) {
      ctx.fillStyle = '#cbd5e1';
      drawFittedText(ctx, subtext, canvas.width / 2, canvas.height * 0.72, maxW, 32, '600');
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [text, subtext, color, bgColor]);

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial
        map={texture}
        emissiveMap={texture}
        emissive="#ffffff"
        emissiveIntensity={emissiveIntensity}
        roughness={0.35}
      />
    </mesh>
  );
}
