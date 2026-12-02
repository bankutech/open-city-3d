import { TRACKS, type TrackId, type TrackLevel, TRACK_LEVEL_GAIN } from './trackCatalog';
const FADE_MS = 1200;
const STEP_MS = 60;
export class TrackPlayer {
    private elements: [
        HTMLAudioElement,
        HTMLAudioElement
    ] | null = null;
    private active = 0;
    private current: TrackId | null = null;
    private timers = new Map<HTMLAudioElement, ReturnType<typeof setInterval>>();
    private unlock: (() => void) | null = null;
    private ensure(): [
        HTMLAudioElement,
        HTMLAudioElement
    ] | null {
        if (typeof Audio === 'undefined')
            return null;
        if (!this.elements) {
            const a = new Audio();
            const b = new Audio();
            a.loop = true;
            b.loop = true;
            a.preload = 'none';
            b.preload = 'none';
            a.volume = 0;
            b.volume = 0;
            this.elements = [a, b];
        }
        return this.elements;
    }
    play(id: TrackId, level: TrackLevel): void {
        const els = this.ensure();
        if (!els)
            return;
        const target = TRACK_LEVEL_GAIN[level];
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
    stop(): void {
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
    }
    private startPlayback(el: HTMLAudioElement): void {
        const attempt = el.play();
        if (attempt && typeof attempt.catch === 'function') {
            attempt.catch(() => this.waitForGesture());
        }
    }
    private waitForGesture(): void {
        if (typeof window === 'undefined' || this.unlock)
            return;
        this.unlock = () => {
            this.detachUnlock();
            const els = this.elements;
            if (!els || !this.current)
                return;
            const el = els[this.active];
            if (!el.src)
                return;
            const attempt = el.play();
            if (attempt && typeof attempt.catch === 'function')
                attempt.catch(() => { });
        };
        window.addEventListener('pointerdown', this.unlock, { once: true });
        window.addEventListener('keydown', this.unlock, { once: true });
    }
    private detachUnlock(): void {
        if (!this.unlock || typeof window === 'undefined')
            return;
        window.removeEventListener('pointerdown', this.unlock);
        window.removeEventListener('keydown', this.unlock);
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
