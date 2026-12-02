export type MusicStationId = 'skyline-lofi' | 'coastal-synth' | 'rain-jazz' | 'ambient-pulse' | 'off';
export interface MusicStationMeta {
    id: MusicStationId;
    name: string;
    shortName: string;
    genre: string;
    bpm: number;
    accent: string;
    description: string;
}
export const MUSIC_STATIONS: readonly MusicStationMeta[] = [
    {
        id: 'skyline-lofi',
        name: 'Meridian Lo-Fi',
        shortName: 'MERIDIAN LO-FI',
        genre: 'Warm Rhodes & Chillhop',
        bpm: 82,
        accent: '#ffc23a',
        description: 'Sunlit electric-piano chords, dusty groove drums, and relaxed downtown rooftop ambience.',
    },
    {
        id: 'coastal-synth',
        name: 'Sunset Drive FM',
        shortName: 'SUNSET DRIVE FM',
        genre: 'Outrun Synthwave',
        bpm: 104,
        accent: '#ff7b54',
        description: 'Golden-hour analog pads, rolling Moog basslines, and coastal highway drive melodies.',
    },
    {
        id: 'rain-jazz',
        name: 'Bayview Midnight',
        shortName: 'BAYVIEW NIGHT',
        genre: 'Nocturnal Nu-Jazz',
        bpm: 72,
        accent: '#2ec4b6',
        description: 'Late-night extended jazz voicings, walking sub-bass, and brushed cymbal texture.',
    },
    {
        id: 'ambient-pulse',
        name: 'Focus Signal',
        shortName: 'FOCUS SIGNAL',
        genre: 'Ambient Electronica',
        bpm: 92,
        accent: '#4da3ff',
        description: 'Minimal marimba plucks and warm harmonic drones tuned for exploring studios and labs.',
    },
    {
        id: 'off',
        name: 'Radio Off',
        shortName: 'RADIO OFF',
        genre: 'Ambience Only',
        bpm: 0,
        accent: '#94a3b8',
        description: 'Silence the music stream while keeping city ambience, surf, weather, and vehicle SFX active.',
    },
] as const;
export const MUSIC_STATION_ORDER: readonly MusicStationId[] = MUSIC_STATIONS.map((s) => s.id);
export function getStationMeta(id: MusicStationId): MusicStationMeta {
    return MUSIC_STATIONS.find((s) => s.id === id) ?? MUSIC_STATIONS[0];
}
export function getNextStation(current: MusicStationId): MusicStationId {
    const idx = MUSIC_STATION_ORDER.indexOf(current);
    return MUSIC_STATION_ORDER[(idx + 1) % MUSIC_STATION_ORDER.length];
}
export function midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
}
export interface SynthVoiceNote {
    freq: number;
    wave: OscillatorType;
    gain: number;
    durationSec: number;
    attackSec: number;
    cutoffHz?: number;
    detuneCents?: number;
    pan?: number;
    filterEnvRatio?: number;
    delaySec?: number;
}
export interface DrumTriggers {
    kick: number;
    snare: number;
    hat: number;
}
export interface ScheduledStepPlan {
    stepDurationSec: number;
    notes: SynthVoiceNote[];
    drums: DrumTriggers;
}
interface StationPattern {
    bpm: number;
    stepsPerBar: number;
    chords: readonly number[][];
    bassRoots: readonly number[];
    leadScaleOffsets: readonly number[];
    kickMask: readonly number[];
    snareMask: readonly number[];
    hatMask: readonly number[];
    padWave: OscillatorType;
    leadWave: OscillatorType;
    chordGain: number;
    bassGain: number;
    leadGain: number;
}
const STATION_PATTERNS: Record<Exclude<MusicStationId, 'off'>, StationPattern> = {
    'skyline-lofi': {
        bpm: 82,
        stepsPerBar: 16,
        chords: [
            [53, 60, 64, 67, 69],
            [52, 59, 62, 66, 67],
            [50, 57, 60, 64, 65],
            [48, 55, 59, 62, 64],
        ],
        bassRoots: [41, 40, 38, 36],
        leadScaleOffsets: [0, 4, 7, 11, 14, 11, 7, 4],
        kickMask: [1, 0, 0, 0, 0, 0, 0.5, 0, 0, 0, 0.85, 0, 0, 0, 0.35, 0],
        snareMask: [0, 0, 0, 0, 0.72, 0, 0, 0, 0, 0, 0, 0, 0.78, 0, 0, 0.18],
        hatMask: [0.35, 0, 0.22, 0, 0.32, 0, 0.18, 0.22, 0.35, 0, 0.22, 0, 0.32, 0, 0.2, 0.15],
        padWave: 'triangle',
        leadWave: 'triangle',
        chordGain: 0.088,
        bassGain: 0.19,
        leadGain: 0.082,
    },
    'coastal-synth': {
        bpm: 104,
        stepsPerBar: 16,
        chords: [
            [57, 60, 64, 67],
            [53, 57, 60, 64],
            [48, 55, 60, 64],
            [55, 59, 62, 64],
        ],
        bassRoots: [33, 29, 36, 31],
        leadScaleOffsets: [12, 16, 19, 16, 14, 12, 19, 24],
        kickMask: [1, 0, 0, 0, 0.9, 0, 0, 0, 1, 0, 0, 0, 0.9, 0, 0, 0.4],
        snareMask: [0, 0, 0, 0, 0.88, 0, 0, 0, 0, 0, 0, 0, 0.88, 0, 0, 0],
        hatMask: [0.3, 0, 0.44, 0, 0.3, 0, 0.44, 0, 0.3, 0, 0.44, 0, 0.3, 0, 0.44, 0.22],
        padWave: 'sawtooth',
        leadWave: 'triangle',
        chordGain: 0.068,
        bassGain: 0.21,
        leadGain: 0.092,
    },
    'rain-jazz': {
        bpm: 72,
        stepsPerBar: 16,
        chords: [
            [50, 57, 60, 64, 65],
            [55, 59, 64, 67, 69],
            [48, 55, 59, 62, 64],
            [45, 52, 57, 60, 62],
        ],
        bassRoots: [38, 43, 36, 33],
        leadScaleOffsets: [7, 10, 14, 15, 14, 12, 9, 5],
        kickMask: [0.75, 0, 0, 0, 0, 0, 0.4, 0, 0, 0, 0.6, 0, 0, 0, 0, 0],
        snareMask: [0, 0, 0, 0, 0.36, 0, 0, 0, 0, 0, 0, 0, 0.44, 0, 0.24, 0],
        hatMask: [0.28, 0, 0, 0.16, 0.32, 0, 0.2, 0, 0.28, 0, 0, 0.16, 0.32, 0, 0.22, 0],
        padWave: 'triangle',
        leadWave: 'sine',
        chordGain: 0.092,
        bassGain: 0.195,
        leadGain: 0.084,
    },
    'ambient-pulse': {
        bpm: 92,
        stepsPerBar: 16,
        chords: [
            [52, 59, 62, 66, 67],
            [48, 55, 59, 64, 66],
            [55, 59, 62, 66, 69],
            [50, 57, 62, 64, 69],
        ],
        bassRoots: [40, 36, 43, 38],
        leadScaleOffsets: [12, 14, 19, 23, 19, 14, 16, 12],
        kickMask: [0.6, 0, 0, 0, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0, 0.28, 0],
        snareMask: [0, 0, 0, 0, 0.26, 0, 0, 0, 0, 0, 0, 0, 0.3, 0, 0, 0],
        hatMask: [0.2, 0.1, 0.22, 0.1, 0.2, 0.1, 0.24, 0.1, 0.2, 0.1, 0.22, 0.1, 0.2, 0.1, 0.24, 0.14],
        padWave: 'triangle',
        leadWave: 'triangle',
        chordGain: 0.082,
        bassGain: 0.175,
        leadGain: 0.078,
    },
};
export function planStationStep(station: MusicStationId, stepIndex: number): ScheduledStepPlan {
    if (station === 'off') {
        return { stepDurationSec: 0.25, notes: [], drums: { kick: 0, snare: 0, hat: 0 } };
    }
    const pat = STATION_PATTERNS[station];
    const stepDurationSec = 60 / pat.bpm / 4;
    const stepInBar = ((stepIndex % pat.stepsPerBar) + pat.stepsPerBar) % pat.stepsPerBar;
    const barIndex = Math.floor(Math.max(0, stepIndex) / pat.stepsPerBar) % pat.chords.length;
    const chord = pat.chords[barIndex];
    const bassRoot = pat.bassRoots[barIndex];
    const notes: SynthVoiceNote[] = [];
    if (stepInBar === 0) {
        const chordDur = stepDurationSec * 15.6;
        for (let i = 0; i < chord.length; i++) {
            const spread = chord.length > 1 ? (i / (chord.length - 1) - 0.5) * 0.56 : 0;
            notes.push({
                freq: midiToFreq(chord[i]),
                wave: pat.padWave,
                gain: pat.chordGain * (i === 0 ? 1.08 : 0.92),
                durationSec: chordDur,
                attackSec: station === 'coastal-synth' ? 0.045 : 0.018,
                cutoffHz: station === 'coastal-synth' ? 1650 : 1400,
                detuneCents: station === 'coastal-synth' ? 11 : 7,
                pan: spread,
                filterEnvRatio: station === 'coastal-synth' ? 1.85 : 2.15,
                delaySec: i * 0.011,
            });
        }
    }
    else if (stepInBar === 10 && (station === 'skyline-lofi' || station === 'rain-jazz')) {
        const accentDur = stepDurationSec * 5.6;
        for (let i = 1; i < chord.length; i++) {
            const spread = chord.length > 1 ? (i / (chord.length - 1) - 0.5) * 0.5 : 0;
            notes.push({
                freq: midiToFreq(chord[i]),
                wave: pat.padWave,
                gain: pat.chordGain * 0.72,
                durationSec: accentDur,
                attackSec: 0.012,
                cutoffHz: 1350,
                detuneCents: 6,
                pan: spread,
                filterEnvRatio: 2.0,
                delaySec: (i - 1) * 0.009,
            });
        }
    }
    if (station === 'coastal-synth') {
        if (stepInBar % 2 === 0) {
            const octaveBump = stepInBar % 4 === 2 ? 12 : 0;
            notes.push({
                freq: midiToFreq(bassRoot + octaveBump),
                wave: 'sawtooth',
                gain: pat.bassGain * (stepInBar % 4 === 0 ? 1.0 : 0.72),
                durationSec: stepDurationSec * 1.75,
                attackSec: 0.006,
                cutoffHz: 520,
                detuneCents: 0,
                pan: 0,
                filterEnvRatio: 1.9,
            });
        }
    }
    else {
        if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10 || (station === 'rain-jazz' && stepInBar === 14)) {
            const fifth = stepInBar === 14 ? 7 : stepInBar === 6 ? 12 : 0;
            notes.push({
                freq: midiToFreq(bassRoot + fifth),
                wave: 'triangle',
                gain: pat.bassGain * (stepInBar === 0 ? 1.0 : 0.8),
                durationSec: stepDurationSec * (stepInBar === 0 ? 5.6 : 3.4),
                attackSec: 0.01,
                cutoffHz: 440,
                detuneCents: 0,
                pan: 0,
                filterEnvRatio: 1.4,
            });
        }
    }
    const arpSlots = station === 'ambient-pulse'
        ? [0, 2, 4, 6, 8, 10, 12, 14]
        : barIndex === 3
            ? [2, 6, 9, 11, 14]
            : [2, 6, 11, 14];
    const slotIdx = arpSlots.indexOf(stepInBar);
    if (slotIdx >= 0) {
        const offset = pat.leadScaleOffsets[(barIndex * 3 + slotIdx) % pat.leadScaleOffsets.length];
        const baseMidi = chord[0] + 12 + offset;
        const stereoPan = slotIdx % 2 === 0 ? -0.32 : 0.32;
        notes.push({
            freq: midiToFreq(baseMidi),
            wave: pat.leadWave,
            gain: pat.leadGain,
            durationSec: stepDurationSec * (station === 'ambient-pulse' ? 2.8 : 3.8),
            attackSec: 0.008,
            cutoffHz: 2400,
            detuneCents: 5,
            pan: stereoPan,
            filterEnvRatio: 2.35,
        });
    }
    return {
        stepDurationSec,
        notes,
        drums: {
            kick: pat.kickMask[stepInBar],
            snare: pat.snareMask[stepInBar],
            hat: pat.hatMask[stepInBar],
        },
    };
}
