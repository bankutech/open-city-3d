import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TrackPlayer } from '../audio/trackPlayer';

class FakeAudio {
    src = '';
    loop = false;
    preload = '';
    volume = 1;
    paused = true;
    playCalls = 0;
    play() {
        this.playCalls += 1;
        this.paused = false;
        return Promise.reject(new Error('autoplay blocked'));
    }
    pause() {
        this.paused = true;
    }
    removeAttribute(name: string) {
        if (name === 'src')
            this.src = '';
    }
}

type Listener = () => void;

describe('track player', () => {
    let listeners: Map<string, Listener>;

    beforeEach(() => {
        vi.useFakeTimers();
        listeners = new Map();
        vi.stubGlobal('window', {
            addEventListener: (type: string, handler: Listener) => listeners.set(type, handler),
            removeEventListener: (type: string) => listeners.delete(type),
        });
        vi.stubGlobal('Audio', FakeAudio);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    const elements = (player: TrackPlayer) => (player as unknown as { elements: [FakeAudio, FakeAudio] | null }).elements!;
    const active = (player: TrackPlayer) => (player as unknown as { active: number }).active;

    it('retries the current element after a blocked autoplay so the soundtrack does not go silent', async () => {
        const player = new TrackPlayer();
        player.play('gemini_music', 'low');
        const els = elements(player);
        expect(els[1].src).toContain('gemini_music');
        expect(els[1].playCalls).toBe(1);
        await Promise.resolve();

        const gesture = listeners.get('pointerdown');
        expect(gesture).toBeTypeOf('function');
        gesture!();

        expect(els[1].playCalls).toBe(2);
        expect(listeners.size).toBe(0);
        player.dispose();
    });

    it('retries the track that is live at gesture time, not the one that was blocked', async () => {
        const player = new TrackPlayer();
        player.play('gemini_music', 'low');
        await Promise.resolve();
        const els = elements(player);
        const blockedElement = els[1];
        player.play('glass_and_velvet', 'low');
        await Promise.resolve();
        expect(els[active(player)].src).toContain('glass_and_velvet');
        const blockedCalls = blockedElement.playCalls;

        listeners.get('pointerdown')!();

        expect(els[active(player)].playCalls).toBeGreaterThan(1);
        expect(blockedElement.playCalls).toBe(blockedCalls);
        player.dispose();
    });

    it('restarts a paused current track and stops the pending gesture retry', async () => {
        const player = new TrackPlayer();
        player.play('gemini_music', 'low');
        await Promise.resolve();
        const els = elements(player);
        const live = els[1];
        live.paused = true;
        player.play('gemini_music', 'high');
        expect(live.playCalls).toBe(2);

        player.stop();
        expect(listeners.size).toBe(0);
        player.dispose();
    });
});
