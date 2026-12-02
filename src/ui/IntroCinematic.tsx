import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Music, Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { audioEngine } from '../audio/AudioEngine';
import { unlockActiveTrackPlayer } from '../audio/trackPlayer';
import { MUSIC_STATIONS, getStationMeta } from '../audio/MusicComposer';
import { clampDelta } from '../utils/frameDelta';
import { buildIntroPath, getIntroShotCue, INTRO_SHOT_CUES, type IntroShotCue } from './introPath';
let currentShotCue: IntroShotCue = INTRO_SHOT_CUES[0];
const shotListeners = new Set<() => void>();
function publishShotCue(cue: IntroShotCue) {
    if (currentShotCue.code === cue.code)
        return;
    currentShotCue = cue;
    shotListeners.forEach((fn) => fn());
}
function subscribeShotCue(listener: () => void): () => void {
    shotListeners.add(listener);
    return () => {
        shotListeners.delete(listener);
    };
}
function getShotCueSnapshot(): IntroShotCue {
    return currentShotCue;
}
export function IntroCameraRig() {
    const introPlaying = useGameStore((s) => s.introPlaying);
    const reducedCameraMotion = useGameStore((s) => s.reducedCameraMotion);
    const camera = useThree((s) => s.camera);
    const path = useMemo(() => buildIntroPath(), []);
    const osReducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
    const reducedMotion = osReducedMotion || reducedCameraMotion;
    const elapsedRef = useRef(0);
    useFrame((_, rawDelta) => {
        if (!introPlaying)
            return;
        if (camera instanceof THREE.PerspectiveCamera && camera.near !== 2.0) {
            camera.near = 2.0;
            camera.updateProjectionMatrix();
        }
        const { count, position, look, durationSeconds } = path;
        if (reducedMotion) {
            camera.position.set(position[0], position[1], position[2]);
            camera.lookAt(look[0], look[1], look[2]);
            return;
        }
        elapsedRef.current += clampDelta(rawDelta);
        const norm = (((elapsedRef.current / durationSeconds) % 1) + 1) % 1;
        publishShotCue(getIntroShotCue(norm));
        const f = norm * count;
        const i0 = Math.floor(f);
        const t = f - i0;
        const a = ((i0 % count) + count) % count;
        const b = (a + 1) % count;
        const ax = a * 3;
        const bx = b * 3;
        const px = position[ax] + (position[bx] - position[ax]) * t;
        const py = position[ax + 1] + (position[bx + 1] - position[ax + 1]) * t;
        const pz = position[ax + 2] + (position[bx + 2] - position[ax + 2]) * t;
        const lx = look[ax] + (look[bx] - look[ax]) * t;
        const ly = look[ax + 1] + (look[bx + 1] - look[ax + 1]) * t;
        const lz = look[ax + 2] + (look[bx + 2] - look[ax + 2]) * t;
        if (Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz)) {
            camera.position.set(px, py, pz);
        }
        if (Number.isFinite(lx) && Number.isFinite(ly) && Number.isFinite(lz)) {
            camera.lookAt(lx, ly, lz);
        }
    });
    return null;
}
function formatIntroTime(hourFloat: number) {
    const h = ((hourFloat % 24) + 24) % 24;
    const hh = Math.floor(h);
    const mm = Math.floor((h - hh) * 60);
    const phase = h >= 5 && h < 10 ? 'MORNING' : h >= 10 && h < 16.5 ? 'DAYLIGHT' : h >= 16.5 && h < 19.5 ? 'GOLDEN HOUR' : 'NIGHT';
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · ${phase}`;
}
const LANDING_STATIONS = MUSIC_STATIONS.filter((s) => s.id !== 'off');
export function IntroCinematicOverlay() {
    const introPlaying = useGameStore((s) => s.introPlaying);
    const timeOfDay = useGameStore((s) => s.timeOfDay);
    const weather = useGameStore((s) => s.weather);
    const muted = useGameStore((s) => s.muted);
    const trackMusicLevel = useGameStore((s) => s.trackMusicLevel);
    const musicStation = useGameStore((s) => s.musicStation);
    const setMusicStation = useGameStore((s) => s.setMusicStation);
    const updateSettings = useGameStore((s) => s.updateSettings);
    const finishIntro = useGameStore((s) => s.finishIntro);
    const audioStatus = useSyncExternalStore(audioEngine.subscribeStatus, audioEngine.getPlaybackStatus, audioEngine.getPlaybackStatus);
    const shotCue = useSyncExternalStore(subscribeShotCue, getShotCueSnapshot, getShotCueSnapshot);
    useEffect(() => {
        if (!introPlaying)
            return;
        const unlockOnGesture = () => {
            audioEngine.resume();
            unlockActiveTrackPlayer();
        };
        window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
        window.addEventListener('touchstart', unlockOnGesture, { passive: true });
        window.addEventListener('wheel', unlockOnGesture, { passive: true });
        const onKey = (e: KeyboardEvent) => {
            audioEngine.resume();
            unlockActiveTrackPlayer();
            const target = e.target instanceof Element ? (e.target as HTMLElement) : null;
            const onInteractiveControl = Boolean(target?.closest('button')) && target?.id !== 'enter-world-btn';
            if ((e.key === ' ' || e.key === 'Enter') && onInteractiveControl)
                return;
            if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') {
                e.preventDefault();
                audioEngine.playUiConfirm();
                finishIntro();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => {
            window.removeEventListener('pointerdown', unlockOnGesture);
            window.removeEventListener('touchstart', unlockOnGesture);
            window.removeEventListener('wheel', unlockOnGesture);
            window.removeEventListener('keydown', onKey);
        };
    }, [introPlaying, finishIntro]);
    if (!introPlaying)
        return null;
    const activeStation = getStationMeta(musicStation === 'off' ? 'skyline-lofi' : musicStation);
    const isAudioPlaying = audioStatus === 'running' && !muted && (trackMusicLevel !== 'off' || musicStation !== 'off');
    const enterCity = () => {
        audioEngine.resume();
        unlockActiveTrackPlayer();
        audioEngine.playUiConfirm();
        finishIntro();
    };
    const toggleLandingAudio = () => {
        if (audioStatus !== 'running') {
            if (muted)
                updateSettings({ muted: false });
            if (trackMusicLevel === 'off' && musicStation === 'off') {
                setMusicStation('skyline-lofi');
                audioEngine.setMusicStation('skyline-lofi');
            }
            else if (musicStation !== 'off') {
                audioEngine.setMusicStation(musicStation);
            }
            audioEngine.resume();
            unlockActiveTrackPlayer();
            return;
        }
        const nextMuted = !muted;
        updateSettings({ muted: nextMuted });
        if (!nextMuted && trackMusicLevel === 'off' && musicStation === 'off') {
            setMusicStation('skyline-lofi');
            audioEngine.setMusicStation('skyline-lofi');
        }
        if (!nextMuted) {
            audioEngine.resume();
            unlockActiveTrackPlayer();
            audioEngine.playUiConfirm();
        }
    };
    const cycleLandingStation = () => {
        const idx = LANDING_STATIONS.findIndex((s) => s.id === musicStation);
        const next = LANDING_STATIONS[(idx + 1) % LANDING_STATIONS.length];
        updateSettings({ muted: false, trackMusicLevel: 'off' });
        setMusicStation(next.id);
        audioEngine.setMusicStation(next.id);
        audioEngine.resume();
        audioEngine.playUiConfirm();
    };
    return (<div className="fixed inset-0 z-50 flex flex-col justify-between pointer-events-none" role="dialog" aria-label="FreeCity Introduction">

      <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#05080e]/85 via-[#05080e]/40 to-transparent"/>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-[#05080e]/95 via-[#05080e]/65 to-transparent"/>

      <header className="relative z-10 flex items-start justify-between gap-2 p-4 sm:p-8 lg:p-12">

        <div className="min-w-0">
          <div className="border-l-2 border-[#ffc23a] bg-[#05080e]/75 py-1 pl-3 pr-2 sm:bg-transparent sm:p-0 sm:pl-3">
            <div className="font-mono-hud text-[10px] font-medium tracking-[0.14em] text-slate-100 uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] sm:text-[11px] sm:tracking-[0.16em]">
              25.7617° N · 80.1918° W
            </div>
            <div className="font-mono-hud mt-0.5 text-[9px] tracking-[0.1em] text-slate-300 uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] sm:text-[10px] sm:tracking-[0.14em]">
              SECTOR 01 · EAST MERIDIAN AVE · {formatIntroTime(timeOfDay)} · {weather.toUpperCase()}
            </div>
            <div className="font-mono-hud mt-1 inline-flex items-center gap-1.5 text-[9px] font-semibold tracking-[0.12em] text-[#ffc23a] uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] sm:text-[10px]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-rose-500 motion-safe:animate-pulse"/>
              <span>{shotCue.code} · {shotCue.label}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-3">
          <div className="pointer-events-auto flex items-center divide-x divide-white/15 rounded-[2px] border border-white/15 bg-[#05080e]/90">
            <button type="button" onClick={toggleLandingAudio} aria-label={isAudioPlaying ? 'Mute landing soundtrack' : 'Enable landing soundtrack'} title={isAudioPlaying ? 'Mute soundtrack' : 'Enable soundtrack'} className={`font-mono-hud inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase transition-colors sm:text-[11px] ${isAudioPlaying
            ? 'text-[#ffc23a] hover:bg-white/5'
            : audioStatus !== 'running'
                ? 'text-[#ffc23a] hover:bg-[#ffc23a]/10'
                : 'text-slate-400 hover:text-white'}`}>
              {isAudioPlaying ? (<Volume2 className="h-3.5 w-3.5 shrink-0"/>) : audioStatus !== 'running' ? (<Volume2 className="h-3.5 w-3.5 shrink-0 motion-safe:animate-pulse"/>) : (<VolumeX className="h-3.5 w-3.5 shrink-0 text-rose-400"/>)}
              <span>
                {audioStatus !== 'running' ? 'Play Music' : isAudioPlaying ? 'Audio' : 'Muted'}
              </span>
            </button>

            <button type="button" onClick={cycleLandingStation} aria-label={`Switch soundtrack station (current: ${activeStation.name})`} title="Switch landing music station" className="font-mono-hud hidden items-center gap-1.5 px-2.5 py-1 text-[10px] font-medium tracking-[0.12em] text-slate-200 uppercase transition-colors hover:bg-white/5 hover:text-[#ffc23a] sm:inline-flex sm:text-[11px]">
              <Music className="h-3 w-3 shrink-0" style={{ color: activeStation.accent }}/>
              <span>{activeStation.shortName}</span>
            </button>
          </div>

          <button type="button" onClick={enterCity} className="font-mono-hud pointer-events-auto group relative whitespace-nowrap rounded-[2px] border border-white/15 bg-[#05080e]/90 px-2.5 py-1.5 text-[10px] font-medium tracking-[0.14em] text-slate-200 uppercase transition-colors hover:border-[#ffc23a] hover:text-[#ffc23a] sm:text-[11px] sm:tracking-[0.18em]">
            <span>[ ESC / SKIP ]</span>
          </button>
        </div>
      </header>

      <footer className="relative z-10 grid grid-cols-12 items-end gap-y-6 p-5 sm:p-12">

        <div className="col-span-12 lg:col-span-6">
          <div className="mb-3 h-px w-12 bg-[#ffc23a]"/>
          <h1 id="introTitle" className="font-display text-[clamp(3.25rem,8vw,6.25rem)] leading-[0.88] font-bold tracking-[-0.02em] text-white uppercase">
            FREE<span className="text-[#ffc23a]">CITY</span>
          </h1>
          <p className="mt-3 max-w-md text-sm font-normal tracking-wide text-slate-300 sm:text-base">
            A living coastal metropolis where websites exist as physical places.
          </p>
        </div>

        <div className="col-span-12 flex flex-col items-start justify-end gap-4 lg:col-span-6 lg:items-end">
          <button type="button" id="enter-world-btn" onClick={enterCity} className="btn-arch pointer-events-auto group relative inline-flex items-center gap-6 px-8 py-4 text-left">

            <span className="corner-tick pointer-events-none absolute top-0 left-0 z-10 h-2.5 w-2.5 border-t-2 border-l-2 border-[#ffc23a]"/>
            <span className="corner-tick pointer-events-none absolute right-0 bottom-0 z-10 h-2.5 w-2.5 border-r-2 border-b-2 border-[#ffc23a]"/>

            <span className="font-display text-xl font-bold tracking-[0.14em] uppercase sm:text-2xl">
              Enter City
            </span>
            <span className="font-mono-hud text-xs font-bold tracking-[0.2em] uppercase">
              →
            </span>
          </button>

          <div className="font-mono-hud flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[2px] border border-white/10 bg-[#05080e]/90 px-3 py-2 text-[11px] tracking-[0.1em] text-slate-200">
            <span className="inline-flex items-center gap-1">
              {['W', 'A', 'S', 'D'].map((k) => (<kbd key={k} className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[2px] border border-white/30 bg-black/70 px-1.5 text-[11px] leading-none font-bold text-white">
                  {k}
                </kbd>))}
              <span className="ml-1 text-slate-400">MOVE</span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <kbd className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[2px] border border-[#ffc23a]/50 bg-black/70 px-1.5 text-[11px] leading-none font-bold text-[#ffc23a]">
                F
              </kbd>
              <span className="text-slate-400">VEHICLE</span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <kbd className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[2px] border border-[#ffc23a]/50 bg-black/70 px-1.5 text-[11px] leading-none font-bold text-[#ffc23a]">
                E
              </kbd>
              <span className="text-slate-400">ENTER</span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <kbd className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[2px] border border-white/30 bg-black/70 px-1.5 text-[11px] leading-none font-bold text-white">
                M
              </kbd>
              <span className="text-slate-400">MAP</span>
            </span>
          </div>
        </div>
      </footer>
    </div>);
}
