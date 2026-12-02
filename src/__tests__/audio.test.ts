import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeStereoPan, ProceduralAudioEngine } from '../audio/AudioEngine';
import { isCityAudioMutedForVideo } from '../store/useGameStore';
function createMockAudioContext() {
    const paramLog: {
        target: string;
        value: number;
    }[] = [];
    const makeParam = (target: string, initial = 0) => ({
        value: initial,
        setValueAtTime: vi.fn((v: number) => {
            paramLog.push({ target, value: v });
        }),
        setTargetAtTime: vi.fn((v: number) => {
            if (!Number.isFinite(v))
                throw new Error(`Non-finite AudioParam target for ${target}: ${v}`);
            paramLog.push({ target, value: v });
        }),
        linearRampToValueAtTime: vi.fn((v: number) => {
            paramLog.push({ target, value: v });
        }),
        exponentialRampToValueAtTime: vi.fn((v: number) => {
            if (!Number.isFinite(v))
                throw new Error(`Non-finite AudioParam ramp for ${target}: ${v}`);
            paramLog.push({ target, value: v });
        }),
    });
    const makeNode = () => ({
        connect: vi.fn(function (this: unknown, dest: unknown) {
            return dest ?? this;
        }),
        disconnect: vi.fn(),
    });
    const ctx = {
        state: 'running' as AudioContextState,
        sampleRate: 44100,
        currentTime: 1.5,
        destination: makeNode(),
        resume: vi.fn(() => Promise.resolve()),
        createGain: vi.fn(() => ({ ...makeNode(), gain: makeParam('gain', 1) })),
        createDynamicsCompressor: vi.fn(() => ({
            ...makeNode(),
            threshold: makeParam('threshold', -14),
            knee: makeParam('knee', 12),
            ratio: makeParam('ratio', 3),
            attack: makeParam('attack', 0.008),
            release: makeParam('release', 0.22),
        })),
        createAnalyser: vi.fn(() => ({
            ...makeNode(),
            fftSize: 256,
            smoothingTimeConstant: 0.78,
            frequencyBinCount: 128,
            getByteFrequencyData: vi.fn(),
        })),
        createBuffer: vi.fn((channels: number, length: number) => {
            const data = new Float32Array(length);
            return {
                numberOfChannels: channels,
                length,
                getChannelData: () => data,
            };
        }),
        createBufferSource: vi.fn(() => ({
            ...makeNode(),
            buffer: null,
            loop: false,
            playbackRate: makeParam('playbackRate', 1),
            start: vi.fn(),
            stop: vi.fn(),
        })),
        createBiquadFilter: vi.fn(() => ({
            ...makeNode(),
            type: 'lowpass' as BiquadFilterType,
            frequency: makeParam('frequency', 400),
            Q: makeParam('Q', 1),
        })),
        createOscillator: vi.fn(() => ({
            ...makeNode(),
            type: 'sine' as OscillatorType,
            frequency: makeParam('frequency', 440),
            detune: makeParam('detune', 0),
            start: vi.fn(),
            stop: vi.fn(),
        })),
        createDelay: vi.fn(() => ({
            ...makeNode(),
            delayTime: makeParam('delayTime', 0.25),
        })),
        createStereoPanner: vi.fn(() => ({
            ...makeNode(),
            pan: makeParam('pan', 0),
        })),
    };
    return { ctx, paramLog };
}
describe('spatial audio & WebAudio safety', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });
    it('computes accurate signed stereo pan relative to camera yaw and tolerates NaN', () => {
        expect(computeStereoPan(10, 0, 0)).toBeCloseTo(1, 5);
        expect(computeStereoPan(-10, 0, 0)).toBeCloseTo(-1, 5);
        expect(computeStereoPan(0, 10, 0)).toBeCloseTo(0, 5);
        expect(computeStereoPan(0, 50, Math.PI / 2)).toBeCloseTo(-1, 5);
        expect(computeStereoPan(0, 50, -Math.PI / 2)).toBeCloseTo(1, 5);
        expect(computeStereoPan(Number.NaN, 10, 0)).toBe(0);
        expect(computeStereoPan(0, 0, 0)).toBe(0);
    });
    it('initializes stereo ocean panning and guards updateFrame against non-finite inputs', () => {
        const { ctx, paramLog } = createMockAudioContext();
        const AudioCtxCtor = vi.fn(function () {
            return ctx;
        });
        vi.stubGlobal('window', {
            AudioContext: AudioCtxCtor,
            setInterval: vi.fn(() => 1),
            clearInterval: vi.fn(),
        });
        const engine = new ProceduralAudioEngine();
        engine.resume();
        expect(AudioCtxCtor).toHaveBeenCalledTimes(1);
        expect(ctx.createDelay).toHaveBeenCalledTimes(2);
        expect(ctx.createStereoPanner.mock.calls.length).toBeGreaterThanOrEqual(3);
        expect(() => engine.updateFrame({
            muted: false,
            masterVolume: Number.NaN,
            musicVolume: 0.5,
            musicStation: 'skyline-lofi',
            ambienceVolume: 0.7,
            sfxVolume: Number.POSITIVE_INFINITY,
            playerZ: Number.NaN,
            playerYaw: Number.NaN,
            inInterior: false,
            weather: 'clear',
            driving: true,
            vehicleSpeed: Number.NaN,
            timeSec: Number.NaN,
        })).not.toThrow();
        engine.updateFrame({
            muted: false,
            masterVolume: 0.8,
            musicVolume: 0.4,
            musicStation: 'coastal-synth',
            ambienceVolume: 0.7,
            sfxVolume: 0.8,
            playerZ: 460,
            playerYaw: -Math.PI / 2,
            inInterior: false,
            weather: 'rain',
            driving: false,
            vehicleSpeed: 0,
            timeSec: 4.0,
        });
        const panEntries = paramLog.filter((p) => p.target === 'pan');
        expect(panEntries.some((p) => p.value > 0.5)).toBe(true);
        expect(paramLog.some((p) => p.target === 'detune' && p.value !== 0)).toBe(true);
        const panCountBefore = ctx.createStereoPanner.mock.calls.length;
        engine.playConversationBlip(-0.6, true);
        engine.playUiConfirm();
        engine.playCrash(0.7);
        expect(ctx.createStereoPanner.mock.calls.length).toBe(panCountBefore + 1);
        expect(ctx.createOscillator).toHaveBeenCalled();
    });
    it('tracks reactive playback status transitions from uninitialized to suspended to running', async () => {
        const { ctx } = createMockAudioContext();
        ctx.state = 'suspended';
        ctx.resume = vi.fn(async () => {
            ctx.state = 'running';
        });
        vi.stubGlobal('window', {
            AudioContext: vi.fn(function () {
                return ctx;
            }),
            setInterval: vi.fn(() => 1),
            clearInterval: vi.fn(),
        });
        const engine = new ProceduralAudioEngine();
        const statusSpy = vi.fn();
        const unsubscribe = engine.subscribeStatus(statusSpy);
        expect(engine.getPlaybackStatus()).toBe('uninitialized');
        engine.resume();
        expect(engine.getPlaybackStatus()).toBe('suspended');
        await Promise.resolve();
        await Promise.resolve();
        expect(engine.getPlaybackStatus()).toBe('running');
        expect(statusSpy).toHaveBeenCalledTimes(2);
        unsubscribe();
    });
    it('fades out previous sustaining station voices cleanly on station change without overlap clash', () => {
        const { ctx, paramLog } = createMockAudioContext();
        vi.stubGlobal('window', {
            AudioContext: vi.fn(function () {
                return ctx;
            }),
            setInterval: vi.fn(() => 1),
            clearInterval: vi.fn(),
        });
        const engine = new ProceduralAudioEngine();
        engine.resume();
        paramLog.length = 0;
        engine.setMusicStation('coastal-synth');
        const fadedOut = paramLog.some((p) => p.target === 'gain' && p.value === 0.0001);
        expect(fadedOut).toBe(true);
    });
    it('gates the generative station so it never plays over the streamed soundtrack', () => {
        const { ctx } = createMockAudioContext();
        vi.stubGlobal('window', {
            AudioContext: vi.fn(function () {
                return ctx;
            }),
            setInterval: vi.fn(() => 1),
            clearInterval: vi.fn(),
        });
        const engine = new ProceduralAudioEngine();
        engine.resume();
        const baseFrame = {
            muted: false,
            masterVolume: 0.8,
            musicVolume: 0.5,
            musicStation: 'skyline-lofi' as const,
            ambienceVolume: 0.7,
            sfxVolume: 0.8,
            playerZ: 40,
            inInterior: false,
            weather: 'clear' as const,
            driving: false,
            vehicleSpeed: 0,
            timeSec: 6,
        };
        engine.setProceduralMusicEnabled(false);
        expect(engine.isProceduralMusicEnabled()).toBe(false);
        const quietCount = ctx.createOscillator.mock.calls.length;
        engine.updateFrame(baseFrame);
        engine.updateFrame({ ...baseFrame, musicStation: 'coastal-synth' });
        expect(ctx.createOscillator.mock.calls.length).toBe(quietCount);

        engine.setProceduralMusicEnabled(true);
        expect(engine.isProceduralMusicEnabled()).toBe(true);
        expect(ctx.createOscillator.mock.calls.length).toBeGreaterThan(quietCount);
    });
    it('silences city background audio whenever Cinema theater or video overlay is active', () => {
        expect(isCityAudioMutedForVideo({ activeInteriorId: null, websiteOverlay: null })).toBe(false);
        expect(isCityAudioMutedForVideo({ activeInteriorId: 'personal-hq', websiteOverlay: null })).toBe(false);
        expect(isCityAudioMutedForVideo({ activeInteriorId: 'grand-cinema', websiteOverlay: null })).toBe(true);
        expect(isCityAudioMutedForVideo({
            activeInteriorId: null,
            websiteOverlay: { title: 'Cinema', subtitle: 'Screening', kind: 'cinema' },
        })).toBe(true);
        expect(isCityAudioMutedForVideo({
            activeInteriorId: 'youtube-studio',
            websiteOverlay: { title: 'YouTube', subtitle: 'Channel', kind: 'youtube' },
        })).toBe(true);
    });
    it('hard-silences buses, suspends AudioContext, and blocks resume/music/SFX while videoSilenced', () => {
        const { ctx, paramLog } = createMockAudioContext();
        let ctxState: AudioContextState = 'running';
        Object.defineProperty(ctx, 'state', {
            configurable: true,
            get: () => ctxState,
            set: (next: AudioContextState) => {
                ctxState = next;
            },
        });
        const resumeSpy = vi.spyOn(ctx, 'resume').mockImplementation(() => {
            ctxState = 'running';
            return Promise.resolve();
        });
        const suspendSpy = vi.fn(() => {
            ctxState = 'suspended';
            return Promise.resolve();
        });
        (ctx as unknown as {
            suspend: () => Promise<void>;
        }).suspend = suspendSpy;
        vi.stubGlobal('window', {
            AudioContext: vi.fn(function () {
                return ctx;
            }),
            setInterval: vi.fn(() => 1),
            clearInterval: vi.fn(),
        });
        const engine = new ProceduralAudioEngine();
        engine.resume();
        paramLog.length = 0;
        resumeSpy.mockClear();
        const oscSpy = vi.spyOn(ctx, 'createOscillator');
        oscSpy.mockClear();
        engine.setVideoSilenced(true);
        expect(suspendSpy).toHaveBeenCalledTimes(1);
        expect(paramLog.filter((p) => p.target === 'gain' && p.value === 0).length).toBeGreaterThanOrEqual(5);
        paramLog.length = 0;
        engine.resume();
        engine.playUiConfirm();
        engine.updateFrame({
            muted: false,
            masterVolume: 0.75,
            musicVolume: 0.85,
            musicStation: 'skyline-lofi',
            ambienceVolume: 0.65,
            sfxVolume: 0.9,
            playerZ: 0,
            inInterior: true,
            activeInteriorId: 'grand-cinema',
            weather: 'clear',
            driving: false,
            vehicleSpeed: 0,
            timeSec: 12,
        });
        expect(resumeSpy).not.toHaveBeenCalled();
        expect(oscSpy).not.toHaveBeenCalled();
        expect(paramLog.some((p) => p.target === 'gain' && p.value > 0.001)).toBe(false);
        engine.setVideoSilenced(false);
        expect(resumeSpy).toHaveBeenCalledTimes(1);
        engine.dispose();
    });
});
