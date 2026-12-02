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

const FONT_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

function parseHex(hex: string): [number, number, number] {
    const clean = hex.replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
    const n = Number.parseInt(full, 16);
    if (!Number.isFinite(n)) return [255, 255, 255];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex: string): number {
    const [r, g, b] = parseHex(hex).map((c) => {
        const v = c / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function legibleColor(color: string, bgColor: string): string {
    const fg = luminance(color);
    const bg = luminance(bgColor);
    const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
    if (ratio >= 4.5) return color;
    const [r, g, b] = parseHex(color);
    const lift = (c: number) => Math.round(c + (255 - c) * 0.72);
    return `rgb(${lift(r)}, ${lift(g)}, ${lift(b)})`;
}

function fitFont(ctx: CanvasRenderingContext2D, label: string, maxWidth: number, startSize: number, weight: string, minSize: number): number {
    let size = startSize;
    ctx.font = `${weight} ${size}px ${FONT_STACK}`;
    while (ctx.measureText(label).width > maxWidth && size > minSize) {
        size -= 2;
        ctx.font = `${weight} ${size}px ${FONT_STACK}`;
    }
    return size;
}

function splitBalanced(label: string): [string, string] {
    const words = label.split(/\s+/).filter(Boolean);
    if (words.length < 2) return [label, ''];
    let best: [string, string] = [label, ''];
    let bestLen = Infinity;
    for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(' ');
        const b = words.slice(i).join(' ');
        const gap = Math.abs(a.length - b.length);
        if (gap < bestLen) {
            bestLen = gap;
            best = [a, b];
        }
    }
    return best;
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

        const ink = legibleColor(color, bgColor);
        const maxW = canvas.width - 104;
        ctx.fillStyle = ink;
        const label = text.toUpperCase();

        let startSize = subtext ? 64 : 78;
        let lines: string[] = [label];
        let size = fitFont(ctx, label, maxW, startSize, '800', subtext ? 30 : 34);
        if (ctx.measureText(label).width > maxW) {
            const [a, b] = splitBalanced(label);
            if (b) {
                lines = [a, b];
                startSize = subtext ? 52 : 64;
                const widest = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
                size = Math.min(fitFont(ctx, a, maxW, startSize, '800', 26), fitFont(ctx, b, maxW, startSize, '800', 26));
                if (widest > maxW) size = 26;
            }
        }
        ctx.font = `800 ${size}px ${FONT_STACK}`;
        if (subtext) {
            const lineHeight = size * 1.06;
            const blockTop = canvas.height * 0.34 - ((lines.length - 1) * lineHeight) / 2;
            lines.forEach((line, i) => {
                ctx.fillText(line, canvas.width / 2, blockTop + i * lineHeight);
            });
        } else {
            const lineHeight = size * 1.06;
            const blockTop = canvas.height / 2 - ((lines.length - 1) * lineHeight) / 2;
            lines.forEach((line, i) => {
                ctx.fillText(line, canvas.width / 2, blockTop + i * lineHeight);
            });
        }

        if (subtext) {
            const sub = subtext.toUpperCase();
            ctx.fillStyle = legibleColor('#cbd5e1', bgColor);
            const subSize = fitFont(ctx, sub, maxW, 30, '600', 18);
            ctx.font = `600 ${subSize}px ${FONT_STACK}`;
            ctx.fillText(sub, canvas.width / 2, canvas.height * 0.78);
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
    const boardW = Math.max(0.6, Math.min(28, width));
    const boardH = Math.max(0.24, Math.min(5.2, height));
    return (
        <mesh position={position} rotation={rotation}>
            <planeGeometry args={[boardW, boardH]} />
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
