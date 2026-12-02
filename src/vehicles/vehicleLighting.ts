import * as THREE from 'three';

export type TurnSignalState = 'off' | 'left' | 'right' | 'hazard';

let glowTextureCache: THREE.CanvasTexture | null = null;
let beamTextureCache: THREE.CanvasTexture | null = null;

export function isIndicatorBlinkOn(elapsedSec: number, signal: TurnSignalState): boolean {
    if (signal === 'off')
        return false;
    return Math.sin(elapsedSec * Math.PI * 3.2) >= -0.25;
}

export function isLeftIndicatorLit(signal: TurnSignalState, elapsedSec: number): boolean {
    if (signal !== 'left' && signal !== 'hazard')
        return false;
    return isIndicatorBlinkOn(elapsedSec, signal);
}

export function isRightIndicatorLit(signal: TurnSignalState, elapsedSec: number): boolean {
    if (signal !== 'right' && signal !== 'hazard')
        return false;
    return isIndicatorBlinkOn(elapsedSec, signal);
}

export function nextTurnSignalAfterSteer(
    current: TurnSignalState,
    peakSteer: number,
    currentSteer: number,
): { nextSignal: TurnSignalState; nextPeak: number } {
    if (current === 'off' || current === 'hazard') {
        return { nextSignal: current, nextPeak: 0 };
    }
    const signMatch = current === 'left' ? currentSteer > 0.05 : currentSteer < -0.05;
    const absSteer = Math.abs(currentSteer);
    const updatedPeak = signMatch ? Math.max(peakSteer, absSteer) : peakSteer;
    if (updatedPeak > 0.2 && absSteer < 0.08) {
        return { nextSignal: 'off', nextPeak: 0 };
    }
    return { nextSignal: current, nextPeak: updatedPeak };
}

export function computeAiTurnSignal(
    curAxis: 'x' | 'z',
    curDir: 1 | -1,
    nextAxis: 'x' | 'z',
    nextDir: 1 | -1,
): TurnSignalState {
    if (curAxis === nextAxis)
        return 'off';
    const fwdX = curAxis === 'x' ? curDir : 0;
    const fwdZ = curAxis === 'z' ? curDir : 0;
    const nextX = nextAxis === 'x' ? nextDir : 0;
    const nextZ = nextAxis === 'z' ? nextDir : 0;
    const cross = nextX * fwdZ - nextZ * fwdX;
    if (cross > 0.1)
        return 'left';
    if (cross < -0.1)
        return 'right';
    return 'off';
}

export function getLightGlowTexture(): THREE.CanvasTexture | null {
    if (glowTextureCache)
        return glowTextureCache;
    if (typeof document === 'undefined')
        return null;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.32, 'rgba(255,255,255,0.72)');
        g.addColorStop(0.7, 'rgba(255,255,255,0.2)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    glowTextureCache = tex;
    return tex;
}

export function getHeadlightBeamTexture(): THREE.CanvasTexture | null {
    if (beamTextureCache)
        return beamTextureCache;
    if (typeof document === 'undefined')
        return null;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.clearRect(0, 0, 128, 128);
        for (const cx of [44, 84]) {
            ctx.save();
            ctx.translate(cx, 66);
            ctx.scale(0.58, 1.0);
            const g = ctx.createRadialGradient(0, 20, 2, 0, -4, 58);
            g.addColorStop(0, 'rgba(255,244,210,0.82)');
            g.addColorStop(0.32, 'rgba(255,244,210,0.42)');
            g.addColorStop(0.7, 'rgba(255,244,210,0.1)');
            g.addColorStop(1, 'rgba(255,244,210,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, -4, 58, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    beamTextureCache = tex;
    return tex;
}
