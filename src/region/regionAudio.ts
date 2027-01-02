export class RegionAudioEngine {
  private ctx: AudioContext | null = null;
  private railGain: GainNode | null = null;
  private railFilter: BiquadFilterNode | null = null;
  private muted = false;
  private lastDoorState: boolean | null = null;
  private lastLiftPhases: Record<string, string> = {};

  unlock() {
    if (this.ctx || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 140;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();

      this.ctx = ctx;
      this.railFilter = filter;
      this.railGain = gain;
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted && this.railGain && this.ctx) {
      this.railGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
  }

  updateRail(speedKmh: number, inJourney: boolean, inTunnel: boolean, doorsOpen: boolean) {
    if (!this.ctx || !this.railGain || !this.railFilter) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    const targetGain = !this.muted && inJourney && speedKmh > 1
      ? Math.min(0.06, (speedKmh / 130) * 0.045)
      : 0;
    const targetFreq = inTunnel ? 195 + speedKmh * 1.4 : 115 + speedKmh * 0.9;
    this.railGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.14);
    this.railFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.14);

    if (inJourney && this.lastDoorState !== null && this.lastDoorState !== doorsOpen && !this.muted) {
      this.playChime(doorsOpen ? [659.25, 523.25] : [440, 349.23], 0.16);
    }
    this.lastDoorState = inJourney ? doorsOpen : null;
  }

  updateLift(liftId: string, phase: string, active: boolean) {
    const prev = this.lastLiftPhases[liftId];
    this.lastLiftPhases[liftId] = phase;
    if (active && prev === 'moving' && phase === 'opening' && !this.muted) {
      this.playChime([783.99], 0.22);
    }
  }

  private playChime(freqs: number[], dur: number) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const t0 = now + idx * (dur * 0.85);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.05, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  }

  dispose() {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.railGain = null;
      this.railFilter = null;
    }
  }
}
