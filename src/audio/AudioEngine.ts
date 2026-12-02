import { WATER_START_Z } from '../config/cityLayout';
import type { AcousticLevel } from '../config/buildingGuide2060';
import type { WeatherType } from '../store/useGameStore';
import { planStationStep, type MusicStationId, type SynthVoiceNote } from './MusicComposer';
function finiteOr(value: number, fallback: number): number {
    return Number.isFinite(value) ? value : fallback;
}
export function computeStereoPan(dx: number, dz: number, playerYaw: number): number {
    if (!Number.isFinite(dx) || !Number.isFinite(dz) || !Number.isFinite(playerYaw))
        return 0;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.001)
        return 0;
    const rightX = Math.cos(playerYaw);
    const rightZ = -Math.sin(playerYaw);
    const raw = (dx * rightX + dz * rightZ) / dist;
    return Math.max(-1, Math.min(1, raw));
}
export class ProceduralAudioEngine {
    private ctx: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private ambienceGain: GainNode | null = null;
    private sfxGain: GainNode | null = null;
    private musicGain: GainNode | null = null;
    private musicFilter: BiquadFilterNode | null = null;
    private noiseBuffer: AudioBuffer | null = null;
    private citySource: AudioBufferSourceNode | null = null;
    private cityFilter: BiquadFilterNode | null = null;
    private cityLevel: GainNode | null = null;
    private oceanSource: AudioBufferSourceNode | null = null;
    private oceanFilter: BiquadFilterNode | null = null;
    private oceanLevel: GainNode | null = null;
    private oceanPanner: StereoPannerNode | null = null;
    private rainSource: AudioBufferSourceNode | null = null;
    private rainFilter: BiquadFilterNode | null = null;
    private rainLevel: GainNode | null = null;
    private engineOsc: OscillatorNode | null = null;
    private engineSubOsc: OscillatorNode | null = null;
    private engineFilter: BiquadFilterNode | null = null;
    private engineLevel: GainNode | null = null;
    private started = false;
    private lastStepTime = 0;
    private musicStation: MusicStationId = 'skyline-lofi';
    private musicVolume = 0.55;
    private muted = false;
    private videoSilenced = false;
    private musicStepIndex = 0;
    private nextMusicStepTime = 0;
    private musicTimerId: number | null = null;
    private proceduralMusicEnabled = true;
    private paSpeechTimerId: number | null = null;
    private activeVoices: {
        endTime: number;
        oscs: OscillatorNode[];
        env: GainNode;
    }[] = [];
    private statusListeners = new Set<() => void>();
    private currentStatus: 'uninitialized' | 'suspended' | 'running' = 'uninitialized';
    private syncStatus() {
        const next: 'uninitialized' | 'suspended' | 'running' = !this.ctx
            ? 'uninitialized'
            : this.ctx.state === 'running'
                ? 'running'
                : 'suspended';
        if (next !== this.currentStatus) {
            this.currentStatus = next;
            this.statusListeners.forEach((l) => l());
        }
    }
    getPlaybackStatus = (): 'uninitialized' | 'suspended' | 'running' => {
        return this.currentStatus;
    };
    subscribeStatus = (listener: () => void): (() => void) => {
        this.statusListeners.add(listener);
        return () => {
            this.statusListeners.delete(listener);
        };
    };
    init() {
        if (this.started || typeof window === 'undefined')
            return;
        const AudioCtx = window.AudioContext || (window as unknown as {
            webkitAudioContext: typeof AudioContext;
        }).webkitAudioContext;
        if (!AudioCtx)
            return;
        try {
            const ctx = new AudioCtx();
            this.ctx = ctx;
            ctx.addEventListener?.('statechange', () => this.syncStatus());
            const master = ctx.createGain();
            master.gain.value = this.videoSilenced || this.muted ? 0 : 0.65;
            master.connect(ctx.destination);
            this.masterGain = master;
            const ambience = ctx.createGain();
            ambience.gain.value = this.videoSilenced || this.muted ? 0 : 0.7;
            ambience.connect(master);
            this.ambienceGain = ambience;
            const sfx = ctx.createGain();
            sfx.gain.value = this.videoSilenced || this.muted ? 0 : 0.85;
            sfx.connect(master);
            this.sfxGain = sfx;
            const musicGain = ctx.createGain();
            musicGain.gain.value =
                this.videoSilenced || this.muted || this.musicStation === 'off'
                    ? 0
                    : this.musicVolume * 2.15;
            const musicFilter = ctx.createBiquadFilter();
            musicFilter.type = 'lowpass';
            musicFilter.frequency.value = 3800;
            const comp = typeof ctx.createDynamicsCompressor === 'function'
                ? (() => {
                    const c = ctx.createDynamicsCompressor();
                    c.threshold.value = -14;
                    c.knee.value = 12;
                    c.ratio.value = 4;
                    c.attack.value = 0.005;
                    c.release.value = 0.18;
                    return c;
                })()
                : null;
            const postFilterTarget: AudioNode = comp ?? musicGain;
            if (comp)
                comp.connect(musicGain);
            const dryBus = ctx.createGain();
            dryBus.gain.value = 0.88;
            musicFilter.connect(dryBus);
            dryBus.connect(postFilterTarget);
            if (typeof ctx.createDelay === 'function' && typeof ctx.createStereoPanner === 'function') {
                const delayL = ctx.createDelay(1.0);
                const delayR = ctx.createDelay(1.0);
                delayL.delayTime.value = 0.27;
                delayR.delayTime.value = 0.41;
                const dampL = ctx.createBiquadFilter();
                const dampR = ctx.createBiquadFilter();
                dampL.type = 'lowpass';
                dampR.type = 'lowpass';
                dampL.frequency.value = 1650;
                dampR.frequency.value = 1450;
                const fbL = ctx.createGain();
                const fbR = ctx.createGain();
                fbL.gain.value = 0.28;
                fbR.gain.value = 0.28;
                const wetSend = ctx.createGain();
                wetSend.gain.value = 0.34;
                const panL = ctx.createStereoPanner();
                const panR = ctx.createStereoPanner();
                panL.pan.value = -0.58;
                panR.pan.value = 0.58;
                musicFilter.connect(wetSend);
                wetSend.connect(delayL);
                delayL.connect(dampL).connect(panL).connect(postFilterTarget);
                dampL.connect(fbL).connect(delayR);
                delayR.connect(dampR).connect(panR).connect(postFilterTarget);
                dampR.connect(fbR).connect(delayL);
            }
            musicGain.connect(master);
            this.musicGain = musicGain;
            this.musicFilter = musicFilter;
            const length = ctx.sampleRate * 2;
            const buf = ctx.createBuffer(1, length, ctx.sampleRate);
            const data = buf.getChannelData(0);
            let b0 = 0;
            let b1 = 0;
            let b2 = 0;
            for (let i = 0; i < length; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.997 * b0 + white * 0.029;
                b1 = 0.985 * b1 + white * 0.032;
                b2 = 0.95 * b2 + white * 0.048;
                data[i] = (b0 + b1 + b2 + white * 0.04) * 1.4;
            }
            this.noiseBuffer = buf;
            this.citySource = ctx.createBufferSource();
            this.citySource.buffer = buf;
            this.citySource.loop = true;
            this.cityFilter = ctx.createBiquadFilter();
            this.cityFilter.type = 'lowpass';
            this.cityFilter.frequency.value = 280;
            this.cityLevel = ctx.createGain();
            this.cityLevel.gain.value = 0.055;
            this.citySource.connect(this.cityFilter).connect(this.cityLevel).connect(ambience);
            this.citySource.start();
            this.oceanSource = ctx.createBufferSource();
            this.oceanSource.buffer = buf;
            this.oceanSource.loop = true;
            this.oceanFilter = ctx.createBiquadFilter();
            this.oceanFilter.type = 'bandpass';
            this.oceanFilter.frequency.value = 340;
            this.oceanFilter.Q.value = 0.7;
            this.oceanLevel = ctx.createGain();
            this.oceanLevel.gain.value = 0.0;
            if (typeof ctx.createStereoPanner === 'function') {
                this.oceanPanner = ctx.createStereoPanner();
                this.oceanPanner.pan.value = 0;
                this.oceanSource.connect(this.oceanFilter).connect(this.oceanLevel).connect(this.oceanPanner).connect(ambience);
            }
            else {
                this.oceanSource.connect(this.oceanFilter).connect(this.oceanLevel).connect(ambience);
            }
            this.oceanSource.start();
            this.rainSource = ctx.createBufferSource();
            this.rainSource.buffer = buf;
            this.rainSource.loop = true;
            this.rainFilter = ctx.createBiquadFilter();
            this.rainFilter.type = 'highpass';
            this.rainFilter.frequency.value = 1100;
            this.rainLevel = ctx.createGain();
            this.rainLevel.gain.value = 0.0;
            this.rainSource.connect(this.rainFilter).connect(this.rainLevel).connect(ambience);
            this.rainSource.start();
            this.engineOsc = ctx.createOscillator();
            this.engineOsc.type = 'sawtooth';
            this.engineOsc.frequency.value = 55;
            this.engineSubOsc = ctx.createOscillator();
            this.engineSubOsc.type = 'triangle';
            this.engineSubOsc.frequency.value = 28;
            this.engineFilter = ctx.createBiquadFilter();
            this.engineFilter.type = 'lowpass';
            this.engineFilter.frequency.value = 190;
            this.engineLevel = ctx.createGain();
            this.engineLevel.gain.value = 0;
            this.engineOsc.connect(this.engineFilter);
            this.engineSubOsc.connect(this.engineFilter);
            this.engineFilter.connect(this.engineLevel).connect(sfx);
            this.engineOsc.start();
            this.engineSubOsc.start();
            this.started = true;
            this.ensureMusicLoop();
            if (this.videoSilenced && ctx.state === 'running' && typeof ctx.suspend === 'function') {
                void ctx.suspend().then(() => this.syncStatus()).catch(() => { });
            }
            this.syncStatus();
        }
        catch {
            this.syncStatus();
        }
    }
    private silenceGain(param: AudioParam | undefined, now: number) {
        if (!param)
            return;
        param.cancelScheduledValues?.(now);
        param.setValueAtTime(0, now);
        param.setTargetAtTime(0, now, 0.015);
    }
    private silenceAllBuses(now: number) {
        this.fadeOutActiveVoices(now);
        this.silenceGain(this.masterGain?.gain, now);
        this.silenceGain(this.musicGain?.gain, now);
        this.silenceGain(this.ambienceGain?.gain, now);
        this.silenceGain(this.sfxGain?.gain, now);
        this.silenceGain(this.engineLevel?.gain, now);
    }
    setVideoSilenced(silenced: boolean) {
        const changed = this.videoSilenced !== silenced;
        this.videoSilenced = silenced;
        if (!this.ctx) {
            if (changed)
                this.syncStatus();
            return;
        }
        const now = this.ctx.currentTime;
        if (silenced) {
            if (Number.isFinite(now)) {
                this.silenceAllBuses(now);
            }
            if (this.ctx.state === 'running' && typeof this.ctx.suspend === 'function') {
                void this.ctx.suspend().then(() => this.syncStatus()).catch(() => { });
            }
            else if (changed) {
                this.syncStatus();
            }
            return;
        }
        if (!changed)
            return;
        if (!this.muted && this.started) {
            this.resume();
        }
        else {
            this.syncStatus();
        }
    }
    resume() {
        if (this.videoSilenced) {
            this.syncStatus();
            return;
        }
        if (!this.started)
            this.init();
        this.syncStatus();
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().then(() => {
                if (!this.videoSilenced)
                    this.scheduleMusicAhead();
                this.syncStatus();
            }).catch(() => { });
        }
        else if (this.ctx && this.ctx.state === 'running') {
            this.scheduleMusicAhead();
            this.syncStatus();
        }
    }
    private ensureMusicLoop() {
        if (this.musicTimerId !== null || typeof window === 'undefined')
            return;
        this.musicTimerId = window.setInterval(() => {
            this.scheduleMusicAhead();
        }, 75);
    }
    private fadeOutActiveVoices(now: number) {
        for (const v of this.activeVoices) {
            if (v.endTime <= now)
                continue;
            try {
                v.env.gain.cancelScheduledValues?.(now);
                v.env.gain.setTargetAtTime(0.0001, now, 0.02);
                for (const osc of v.oscs) {
                    osc.stop(now + 0.085);
                }
            }
            catch {
            }
        }
        this.activeVoices = [];
    }
    private triggerMusicVoice(time: number, note: SynthVoiceNote) {
        if (!this.ctx || !this.musicFilter)
            return;
        const startTime = time + (note.delaySec ?? 0);
        const noteFilter = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();
        const baseCutoff = Math.max(140, note.cutoffHz ?? 2200);
        const filterRatio = note.filterEnvRatio ?? 1.85;
        const startCutoff = Math.min(9200, baseCutoff * filterRatio);
        const sustainCutoff = Math.max(140, baseCutoff * 0.65);
        noteFilter.type = 'lowpass';
        noteFilter.Q.value = 0.85;
        noteFilter.frequency.setValueAtTime(startCutoff, startTime);
        const filterDecayEnd = startTime + Math.max(0.08, note.durationSec * 0.62);
        noteFilter.frequency.exponentialRampToValueAtTime(sustainCutoff, filterDecayEnd);
        const end = startTime + note.durationSec;
        const sustainPoint = startTime + Math.min(note.durationSec * 0.65, note.attackSec + note.durationSec * 0.55);
        const detune = note.detuneCents ?? 0;
        const oscs: OscillatorNode[] = [];
        if (detune > 0) {
            const oscA = this.ctx.createOscillator();
            const oscB = this.ctx.createOscillator();
            oscA.type = note.wave;
            oscB.type = note.wave;
            oscA.frequency.setValueAtTime(note.freq, startTime);
            oscB.frequency.setValueAtTime(note.freq, startTime);
            oscA.detune?.setValueAtTime(-detune, startTime);
            oscB.detune?.setValueAtTime(detune, startTime);
            env.gain.setValueAtTime(0.0001, startTime);
            env.gain.linearRampToValueAtTime(note.gain * 0.62, startTime + note.attackSec);
            env.gain.linearRampToValueAtTime(note.gain * 0.44, sustainPoint);
            env.gain.exponentialRampToValueAtTime(0.0001, end);
            oscA.connect(noteFilter);
            oscB.connect(noteFilter);
            oscA.start(startTime);
            oscB.start(startTime);
            oscA.stop(end + 0.025);
            oscB.stop(end + 0.025);
            oscs.push(oscA, oscB);
        }
        else {
            const osc = this.ctx.createOscillator();
            osc.type = note.wave;
            osc.frequency.setValueAtTime(note.freq, startTime);
            env.gain.setValueAtTime(0.0001, startTime);
            env.gain.linearRampToValueAtTime(note.gain, startTime + note.attackSec);
            env.gain.linearRampToValueAtTime(note.gain * 0.72, sustainPoint);
            env.gain.exponentialRampToValueAtTime(0.0001, end);
            osc.connect(noteFilter);
            osc.start(startTime);
            osc.stop(end + 0.025);
            oscs.push(osc);
        }
        const panVal = note.pan ?? 0;
        let panner: StereoPannerNode | null = null;
        if (panVal !== 0 && typeof this.ctx.createStereoPanner === 'function') {
            panner = this.ctx.createStereoPanner();
            panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, panVal)), startTime);
            noteFilter.connect(env).connect(panner).connect(this.musicFilter);
        }
        else {
            noteFilter.connect(env).connect(this.musicFilter);
        }
        const voiceRecord = { endTime: end + 0.03, oscs, env };
        this.activeVoices = this.activeVoices.filter((v) => v.endTime > this.ctx!.currentTime);
        this.activeVoices.push(voiceRecord);
        oscs[0].onended = () => {
            noteFilter.disconnect();
            env.disconnect();
            panner?.disconnect();
            this.activeVoices = this.activeVoices.filter((v) => v !== voiceRecord);
        };
    }
    private triggerDrum(time: number, type: 'kick' | 'snare' | 'hat', level: number) {
        if (!this.ctx || !this.musicFilter || level <= 0)
            return;
        if (type === 'kick') {
            const osc = this.ctx.createOscillator();
            const clickOsc = this.ctx.createOscillator();
            const env = this.ctx.createGain();
            const clickEnv = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(112, time);
            osc.frequency.exponentialRampToValueAtTime(42, time + 0.13);
            env.gain.setValueAtTime(0.26 * level, time);
            env.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);
            osc.connect(env).connect(this.musicFilter);
            osc.start(time);
            osc.stop(time + 0.25);
            clickOsc.type = 'triangle';
            clickOsc.frequency.setValueAtTime(175, time);
            clickOsc.frequency.exponentialRampToValueAtTime(64, time + 0.032);
            clickEnv.gain.setValueAtTime(0.085 * level, time);
            clickEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.038);
            clickOsc.connect(clickEnv).connect(this.musicFilter);
            clickOsc.start(time);
            clickOsc.stop(time + 0.045);
            return;
        }
        if (!this.noiseBuffer)
            return;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();
        if (type === 'snare') {
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(2400, time);
            env.gain.setValueAtTime(0.08 * level, time);
            env.gain.exponentialRampToValueAtTime(0.0001, time + 0.15);
            src.connect(filter).connect(env).connect(this.musicFilter);
            src.start(time);
            src.stop(time + 0.16);
            const body = this.ctx.createOscillator();
            const bodyEnv = this.ctx.createGain();
            body.type = 'triangle';
            body.frequency.setValueAtTime(195, time);
            body.frequency.exponentialRampToValueAtTime(118, time + 0.08);
            bodyEnv.gain.setValueAtTime(0.075 * level, time);
            bodyEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
            body.connect(bodyEnv).connect(this.musicFilter);
            body.start(time);
            body.stop(time + 0.1);
        }
        else {
            filter.type = 'highpass';
            filter.frequency.setValueAtTime(6400, time);
            env.gain.setValueAtTime(0.022 * level, time);
            env.gain.exponentialRampToValueAtTime(0.0001, time + 0.048);
            src.connect(filter).connect(env).connect(this.musicFilter);
            src.start(time);
            src.stop(time + 0.055);
        }
    }
    private scheduleMusicAhead() {
        if (!this.started || !this.ctx || this.ctx.state !== 'running')
            return;
        if (this.muted || this.videoSilenced || !this.proceduralMusicEnabled || this.musicVolume <= 0.005 || this.musicStation === 'off')
            return;
        if (typeof document !== 'undefined' && document.hidden)
            return;
        const now = this.ctx.currentTime;
        if (this.nextMusicStepTime < now - 0.12 || this.nextMusicStepTime > now + 1.0) {
            this.nextMusicStepTime = now + 0.03;
        }
        const horizon = now + 0.16;
        while (this.nextMusicStepTime < horizon) {
            const plan = planStationStep(this.musicStation, this.musicStepIndex);
            const t = this.nextMusicStepTime;
            for (const n of plan.notes) {
                this.triggerMusicVoice(t, n);
            }
            if (plan.drums.kick > 0)
                this.triggerDrum(t, 'kick', plan.drums.kick);
            if (plan.drums.snare > 0)
                this.triggerDrum(t, 'snare', plan.drums.snare);
            if (plan.drums.hat > 0)
                this.triggerDrum(t, 'hat', plan.drums.hat);
            this.nextMusicStepTime += plan.stepDurationSec;
            this.musicStepIndex = (this.musicStepIndex + 1) % 64;
        }
    }
    setMusicStation(station: MusicStationId) {
        if (this.musicStation !== station) {
            if (this.ctx) {
                this.fadeOutActiveVoices(this.ctx.currentTime);
                this.nextMusicStepTime = this.ctx.currentTime + 0.08;
            }
            this.musicStation = station;
            this.musicStepIndex = 0;
            if (!this.muted && !this.videoSilenced && this.proceduralMusicEnabled) {
                this.scheduleMusicAhead();
            }
        }
    }
    setProceduralMusicEnabled(enabled: boolean) {
        if (this.proceduralMusicEnabled === enabled)
            return;
        this.proceduralMusicEnabled = enabled;
        if (!this.ctx)
            return;
        const now = this.ctx.currentTime;
        if (!Number.isFinite(now))
            return;
        if (!enabled) {
            this.fadeOutActiveVoices(now);
            return;
        }
        this.musicStepIndex = 0;
        this.nextMusicStepTime = now + 0.08;
        if (!this.muted && !this.videoSilenced) {
            this.scheduleMusicAhead();
        }
    }
    isProceduralMusicEnabled() {
        return this.proceduralMusicEnabled;
    }
    updateFrame(params: {
        muted: boolean;
        masterVolume: number;
        musicVolume: number;
        musicStation: MusicStationId;
        ambienceVolume: number;
        sfxVolume: number;
        playerZ: number;
        playerYaw?: number;
        inInterior: boolean;
        activeInteriorId?: string | null;
        acousticLevel?: AcousticLevel;
        nearTrafficCount?: number;
        weather: WeatherType;
        driving: boolean;
        vehicleSpeed: number;
        timeSec: number;
    }) {
        if (!this.started || !this.ctx)
            return;
        const now = this.ctx.currentTime;
        if (!Number.isFinite(now))
            return;
        const wasMuted = this.muted;
        this.muted = params.muted;
        const silenced = params.muted || this.videoSilenced;
        if (silenced && !wasMuted) {
            this.fadeOutActiveVoices(now);
        }
        this.musicVolume = finiteOr(params.musicVolume, 0.55);
        if (this.musicStation !== params.musicStation) {
            this.setMusicStation(params.musicStation);
        }
        if (silenced) {
            this.silenceAllBuses(now);
            if (this.videoSilenced && this.ctx.state === 'running' && typeof this.ctx.suspend === 'function') {
                void this.ctx.suspend().then(() => this.syncStatus()).catch(() => { });
            }
            return;
        }
        const masterVol = finiteOr(params.masterVolume, 0.65);
        const ambienceVol = finiteOr(params.ambienceVolume, 0.7);
        const sfxVol = finiteOr(params.sfxVolume, 0.85);
        const acoustic = params.acousticLevel ?? 'moderate';
        const acousticAmbienceMul = params.inInterior
            ? acoustic === 'quiet'
                ? 0.25
                : acoustic === 'loud'
                    ? 1.15
                    : 0.75
            : 1.0;
        const acousticMusicMul = params.inInterior
            ? acoustic === 'quiet'
                ? 0.42
                : acoustic === 'loud'
                    ? 1.22
                    : 0.9
            : 1.0;
        this.masterGain?.gain.setTargetAtTime(Math.min(1.15, masterVol * 1.15), now, 0.08);
        this.ambienceGain?.gain.setTargetAtTime(ambienceVol * 0.8 * acousticAmbienceMul, now, 0.12);
        this.sfxGain?.gain.setTargetAtTime(sfxVol, now, 0.1);
        this.musicGain?.gain.setTargetAtTime(params.musicStation === 'off' || !this.proceduralMusicEnabled
            ? 0
            : this.musicVolume * 2.15 * acousticMusicMul, now, 0.18);
        if (this.musicFilter) {
            const targetCutoff = params.activeInteriorId === 'soundstage' || acoustic === 'loud'
                ? 5400
                : acoustic === 'quiet'
                    ? 1650
                    : params.inInterior
                        ? 2600
                        : 4000;
            this.musicFilter.frequency.setTargetAtTime(targetCutoff, now, 0.25);
        }
        this.scheduleMusicAhead();
        const nearTraffic = Math.max(0, Math.min(10, finiteOr(params.nearTrafficCount ?? 0, 0)));
        const cityAmp = params.inInterior
            ? acoustic === 'quiet'
                ? 0.008
                : 0.02
            : 0.042 + nearTraffic * 0.007;
        this.cityLevel?.gain.setTargetAtTime(cityAmp, now, 0.25);
        if (this.cityFilter) {
            this.cityFilter.frequency.setTargetAtTime(params.inInterior ? 130 : 240 + nearTraffic * 24, now, 0.25);
        }
        const playerZ = finiteOr(params.playerZ, 56);
        const playerYaw = finiteOr(params.playerYaw ?? 0, 0);
        const timeSec = finiteOr(params.timeSec, 0);
        const oceanDist = Math.max(0, WATER_START_Z - playerZ);
        const waveLfo = 0.7 + 0.3 * Math.sin(timeSec * 0.65);
        const oceanAmp = finiteOr(params.inInterior ? 0 : Math.max(0, 1 - oceanDist / 260) * 0.15 * waveLfo, 0);
        this.oceanLevel?.gain.setTargetAtTime(oceanAmp, now, 0.2);
        const oceanPan = params.inInterior || oceanDist <= 4 ? 0 : computeStereoPan(0, oceanDist, playerYaw) * 0.78;
        this.oceanPanner?.pan.setTargetAtTime(finiteOr(oceanPan, 0), now, 0.25);
        const rainStrength = params.weather === 'storm'
            ? 0.28
            : params.weather === 'heavy-rain'
                ? 0.22
                : params.weather === 'rain'
                    ? 0.13
                    : 0;
        this.rainLevel?.gain.setTargetAtTime(params.inInterior ? rainStrength * 0.2 : rainStrength, now, 0.3);
        if (params.driving) {
            const absSpeed = Math.abs(finiteOr(params.vehicleSpeed, 0));
            const baseHz = 44 + Math.min(absSpeed, 42) * 3.1;
            this.engineOsc?.frequency.setTargetAtTime(baseHz, now, 0.06);
            this.engineSubOsc?.frequency.setTargetAtTime(baseHz * 0.5, now, 0.06);
            this.engineFilter?.frequency.setTargetAtTime(160 + absSpeed * 12, now, 0.08);
            this.engineLevel?.gain.setTargetAtTime(0.055 + Math.min(absSpeed / 40, 1) * 0.055, now, 0.08);
        }
        else {
            this.engineLevel?.gain.setTargetAtTime(0, now, 0.08);
        }
    }
    playFootstep(sprinting: boolean, interior: boolean) {
        if (this.videoSilenced || this.muted || !this.started || !this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        const minInterval = sprinting ? 0.28 : 0.44;
        if (now - this.lastStepTime < minInterval)
            return;
        this.lastStepTime = now;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(interior ? 135 : 98 + Math.random() * 20, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.07);
        gain.gain.setValueAtTime(sprinting ? 0.08 : 0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain).connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.09);
    }
    playHorn() {
        if (this.videoSilenced || this.muted)
            return;
        this.resume();
        if (!this.started || !this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        for (const freq of [392, 493.88]) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now);
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 1100;
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.08, now + 0.02);
            gain.gain.setValueAtTime(0.08, now + 0.22);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
            osc.connect(filter).connect(gain).connect(this.sfxGain);
            osc.start(now);
            osc.stop(now + 0.36);
        }
    }
    playDoorTransition() {
        if (this.videoSilenced || this.muted)
            return;
        this.resume();
        if (!this.started || !this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.25);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain).connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.3);
    }
    playElevatorChime() {
        if (this.videoSilenced || this.muted)
            return;
        this.resume();
        if (!this.started || !this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        [587.33, 880].forEach((freq, idx) => {
            if (!this.ctx || !this.sfxGain)
                return;
            const t = now + idx * 0.14;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.1, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
            osc.connect(gain).connect(this.sfxGain);
            osc.start(t);
            osc.stop(t + 0.58);
        });
    }
    playThunder() {
        if (this.videoSilenced || this.muted || !this.started || !this.ctx || !this.ambienceGain || !this.noiseBuffer)
            return;
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(160, now);
        filter.frequency.exponentialRampToValueAtTime(48, now + 1.8);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.32, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
        src.connect(filter).connect(gain).connect(this.ambienceGain);
        src.start(now);
        src.stop(now + 2.2);
    }
    playUiConfirm() {
        if (this.videoSilenced || this.muted)
            return;
        this.resume();
        if (!this.started || !this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain).connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.09);
    }
    playWaterSplash(big = false) {
        if (this.videoSilenced || this.muted)
            return;
        this.resume();
        if (!this.started || !this.ctx || !this.sfxGain || !this.noiseBuffer)
            return;
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(big ? 1150 : 880, now);
        filter.frequency.exponentialRampToValueAtTime(220, now + (big ? 0.65 : 0.34));
        filter.Q.value = 0.85;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(big ? 0.24 : 0.12, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (big ? 0.72 : 0.36));
        src.connect(filter).connect(gain).connect(this.sfxGain);
        src.start(now);
        src.stop(now + (big ? 0.75 : 0.38));
    }
    playConversationBlip(pan = 0, isResident = false) {
        if (this.videoSilenced || this.muted || !this.started || !this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        const clampedPan = Math.max(-1, Math.min(1, finiteOr(pan, 0)));
        const dest: AudioNode = typeof this.ctx.createStereoPanner === 'function'
            ? (() => {
                const p = this.ctx!.createStereoPanner();
                p.pan.setValueAtTime(clampedPan, now);
                p.connect(this.sfxGain!);
                return p;
            })()
            : this.sfxGain;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = isResident ? 'triangle' : 'sine';
        const baseFreq = isResident ? 520 : 340 + (Math.abs(clampedPan) * 70);
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(isResident ? 640 : baseFreq * 1.16, now + 0.055);
        gain.gain.setValueAtTime(isResident ? 0.032 : 0.02, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
        osc.connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.095);
    }
    playCrash(strength: number) {
        if (this.videoSilenced || this.muted || !this.started || !this.ctx || !this.sfxGain || !this.noiseBuffer)
            return;
        const clamped = Math.min(1, Math.max(0.15, strength));
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(420 * clamped + 140, now);
        filter.frequency.exponentialRampToValueAtTime(70, now + 0.28);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.24 * clamped, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        src.connect(filter).connect(gain).connect(this.sfxGain);
        src.start(now);
        src.stop(now + 0.34);
    }
    playTokenCollect() {
        if (this.videoSilenced || this.muted)
            return;
        this.resume();
        if (!this.started || !this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        [659.25, 830.61, 987.77, 1318.51].forEach((freq, idx) => {
            if (!this.ctx || !this.sfxGain)
                return;
            const t = now + idx * 0.065;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
            osc.connect(gain).connect(this.sfxGain);
            osc.start(t);
            osc.stop(t + 0.3);
        });
    }
    playSirenPulse() {
        if (this.videoSilenced || this.muted)
            return;
        this.resume();
        if (!this.started || !this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.linearRampToValueAtTime(980, now + 0.24);
        osc.frequency.linearRampToValueAtTime(640, now + 0.48);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1100;
        filter.Q.value = 1.6;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
        osc.connect(filter).connect(gain).connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.55);
    }
    playSynthNote(freq: number, wave: OscillatorType = 'triangle', durationSec = 0.22, peakGain = 0.11) {
        if (this.videoSilenced || this.muted)
            return;
        this.resume();
        if (!this.started || !this.ctx || !this.sfxGain)
            return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(Math.max(40, Math.min(3200, freq)), now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(peakGain, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
        osc.connect(gain).connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + durationSec + 0.02);
    }
    playAirportAnnouncement(message: string, speechVolume = 0.72) {
        if (this.videoSilenced || this.muted || typeof window === 'undefined')
            return;
        this.resume();
        if (this.started && this.ctx && this.sfxGain) {
            const now = this.ctx.currentTime;
            [659.25, 830.61, 987.77, 1318.51].forEach((freq, idx) => {
                if (!this.ctx || !this.sfxGain)
                    return;
                const t = now + idx * 0.145;
                const osc = this.ctx.createOscillator();
                const harmonic = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, t);
                harmonic.type = 'triangle';
                harmonic.frequency.setValueAtTime(freq * 2, t);
                gain.gain.setValueAtTime(0.001, t);
                gain.gain.linearRampToValueAtTime(0.095, t + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
                osc.connect(gain);
                harmonic.connect(gain);
                gain.connect(this.sfxGain);
                osc.start(t);
                harmonic.start(t);
                osc.stop(t + 0.65);
                harmonic.stop(t + 0.65);
            });
        }
        if (this.paSpeechTimerId !== null) {
            window.clearTimeout(this.paSpeechTimerId);
            this.paSpeechTimerId = null;
        }
        if ('speechSynthesis' in window &&
            typeof window.SpeechSynthesisUtterance === 'function') {
            try {
                window.speechSynthesis.cancel();
            }
            catch {
            }
            this.paSpeechTimerId = window.setTimeout(() => {
                this.paSpeechTimerId = null;
                if (this.videoSilenced || this.muted || typeof window === 'undefined')
                    return;
                try {
                    const utterance = new window.SpeechSynthesisUtterance(message);
                    const voices = window.speechSynthesis.getVoices?.() ?? [];
                    const preferred = voices.find((v) => v.lang.toLowerCase().startsWith('en') &&
                        /female|aria|jenny|samantha|zira|victoria|google us english/i.test(v.name)) ?? voices.find((v) => v.lang.toLowerCase().startsWith('en'));
                    if (preferred)
                        utterance.voice = preferred;
                    utterance.rate = 0.94;
                    utterance.pitch = 1.04;
                    utterance.volume = Math.max(0.1, Math.min(1, finiteOr(speechVolume, 0.72)));
                    window.speechSynthesis.speak(utterance);
                }
                catch {
                }
            }, 520);
        }
    }
    dispose() {
        if (this.musicTimerId !== null && typeof window !== 'undefined') {
            window.clearInterval(this.musicTimerId);
            this.musicTimerId = null;
        }
        if (this.paSpeechTimerId !== null && typeof window !== 'undefined') {
            window.clearTimeout(this.paSpeechTimerId);
            this.paSpeechTimerId = null;
        }
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            try {
                window.speechSynthesis.cancel();
            }
            catch {
            }
        }
        if (this.ctx) {
            const now = this.ctx.currentTime;
            if (Number.isFinite(now)) {
                this.silenceAllBuses(now);
            }
            if (typeof this.ctx.close === 'function' && this.ctx.state !== 'closed') {
                void this.ctx.close().catch(() => { });
            }
            this.ctx = null;
        }
        this.started = false;
        this.syncStatus();
    }
}
export const audioEngine = new ProceduralAudioEngine();
if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        audioEngine.dispose();
    });
}
