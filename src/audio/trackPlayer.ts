import { TRACKS, type TrackId, type TrackLevel, TRACK_LEVEL_GAIN } from './trackCatalog';
const FADE_MS = 1200;
const STEP_MS = 60;
const UNLOCK_EVENTS: readonly (keyof WindowEventMap)[] = ['pointerdown', 'click', 'touchend', 'keydown'];
let activePlayerRef: TrackPlayer | null = null;
export function registerActiveTrackPlayer(player: TrackPlayer | null): void {
    activePlayerRef = player;
}
export function unlockActiveTrackPlayer(): void {
    activePlayerRef?.unlockNow();
}
export class TrackPlayer {
    private elements: [
        HTMLAudioElement,
        HTMLAudioElement
    ] | null = null;
    private active = 0;
    private current: TrackId | null = null;
    private timers = new Map<HTMLAudioElement, ReturnType<typeof setInterval>>();
    private unlock: (() => void) | null = null;
    private desiredPlaying = false;
    private onPlaybackError?: () => void;
    constructor(onPlaybackError?: () => void) {
        this.onPlaybackError = onPlaybackError;
    }
    setOnPlaybackError(handler: (() => void) | undefined): void {
        this.onPlaybackError = handler;
    }
    private ensure(): [
        HTMLAudioElement,
        HTMLAudioElement
    ] | null {
        if (typeof Audio === 'undefined')
            return null;
        if (!this.elements) {
            const a = new Audio();
            const b = new Audio();
            for (const el of [a, b]) {
                el.loop = true;
                el.preload = 'metadata';
                el.volume = 0;
                el.addEventListener('error', () => {
                    if (this.elements?.[this.active] === el && this.desiredPlaying && el.getAttribute('src')) {
                        this.onPlaybackError?.();
                    }
                });
            }
            this.elements = [a, b];
        }
        return this.elements;
    }
    play(id: TrackId, level: TrackLevel, volumeMultiplier = 1): void {
        const els = this.ensure();
        if (!els)
            return;
        const mul = Number.isFinite(volumeMultiplier) ? Math.max(0, Math.min(1, volumeMultiplier)) : 1;
        const target = Math.min(1, TRACK_LEVEL_GAIN[level] * mul);
        this.desiredPlaying = target > 0;
        if (!this.desiredPlaying) {
            this.stop();
            return;
        }
        if (this.current === id) {
            const el = els[this.active];
            if (el.paused)
                this.startPlayback(el);
            this.fadeTo(el, target);
            return;
        }
        const meta = TRACKS.find((t) => t.id === id);
        if (!meta)
            return;
        const prev = els[this.active];
        const next = els[1 - this.active];
        next.src = meta.file;
        next.volume = 0;
        this.active = 1 - this.active;
        this.current = id;
        this.startPlayback(next);
        this.fadeTo(next, target);
        this.fadeTo(prev, 0, () => prev.pause());
    }
    unlockNow(): void {
        const els = this.elements;
        if (!els || !this.current || !this.desiredPlaying)
            return;
        const el = els[this.active];
        if (!el.getAttribute('src'))
            return;
        if (!el.paused) {
            this.detachUnlock();
            return;
        }
        this.startPlayback(el);
    }
    stop(): void {
        this.desiredPlaying = false;
        const els = this.elements;
        if (!els)
            return;
        for (const el of els) {
            this.fadeTo(el, 0, () => el.pause());
        }
        this.current = null;
        this.detachUnlock();
    }
    dispose(): void {
        this.desiredPlaying = false;
        for (const t of this.timers.values())
            clearInterval(t);
        this.timers.clear();
        if (this.elements) {
            for (const el of this.elements) {
                el.pause();
                el.removeAttribute('src');
            }
        }
        this.elements = null;
        this.current = null;
        this.detachUnlock();
        if (activePlayerRef === this)
            activePlayerRef = null;
    }
    private startPlayback(el: HTMLAudioElement): void {
        const attempt = el.play();
        if (attempt && typeof attempt.then === 'function') {
            attempt.then(() => {
                if (this.elements?.[this.active] === el && this.desiredPlaying) {
                    this.detachUnlock();
                }
            }).catch((err: unknown) => {
                const name = err && typeof err === 'object' && 'name' in err ? String((err as {
                    name: unknown;
                }).name) : '';
                if (name === 'AbortError')
                    return;
                if (this.desiredPlaying)
                    this.waitForGesture();
            });
        }
    }
    private waitForGesture(): void {
        if (typeof window === 'undefined' || this.unlock)
            return;
        this.unlock = () => {
            const els = this.elements;
            if (!els || !this.current || !this.desiredPlaying) {
                this.detachUnlock();
                return;
            }
            const el = els[this.active];
            if (!el.getAttribute('src'))
                return;
            this.startPlayback(el);
        };
        for (const evt of UNLOCK_EVENTS) {
            window.addEventListener(evt, this.unlock, { capture: true, passive: true });
        }
    }
    private detachUnlock(): void {
        if (!this.unlock || typeof window === 'undefined')
            return;
        for (const evt of UNLOCK_EVENTS) {
            window.removeEventListener(evt, this.unlock, { capture: true });
        }
        this.unlock = null;
    }
    private fadeTo(el: HTMLAudioElement, target: number, done?: () => void): void {
        const existing = this.timers.get(el);
        if (existing)
            clearInterval(existing);
        const steps = Math.max(1, Math.round(FADE_MS / STEP_MS));
        const start = el.volume;
        let step = 0;
        const timer = setInterval(() => {
            step += 1;
            el.volume = Math.min(1, Math.max(0, start + ((target - start) * step) / steps));
            if (step >= steps) {
                clearInterval(timer);
                this.timers.delete(el);
                el.volume = target;
                done?.();
            }
        }, STEP_MS);
        this.timers.set(el, timer);
    }
}
