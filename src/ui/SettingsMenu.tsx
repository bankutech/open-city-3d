import { useState } from 'react';
import { ChevronDown, Music, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { useGameStore, type WeatherType } from '../store/useGameStore';
import { audioEngine } from '../audio/AudioEngine';
import { unlockActiveTrackPlayer } from '../audio/trackPlayer';
import { MUSIC_STATIONS } from '../audio/MusicComposer';
import { ModalDialog } from './shared/ModalDialog';
const WEATHER_OPTIONS: {
    id: WeatherType;
    label: string;
}[] = [
    { id: 'clear', label: 'Clear' },
    { id: 'cloudy', label: 'Cloudy' },
    { id: 'rain', label: 'Rain' },
    { id: 'heavy-rain', label: 'Heavy Rain' },
    { id: 'fog', label: 'Fog' },
    { id: 'storm', label: 'Storm' },
];
const TIME_PRESETS = [
    { label: 'Sunrise', hour: 6.25 },
    { label: 'Noon', hour: 12.5 },
    { label: 'Sunset', hour: 18.05 },
    { label: 'Night', hour: 23.25 },
];
export function SettingsMenu() {
    const isPaused = useGameStore((s) => s.isPaused);
    const setPaused = useGameStore((s) => s.setPaused);
    const quality = useGameStore((s) => s.quality);
    const autoQuality = useGameStore((s) => s.autoQuality);
    const applyQualityPreset = useGameStore((s) => s.applyQualityPreset);
    const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
    const reflectionsEnabled = useGameStore((s) => s.reflectionsEnabled);
    const antiAliasing = useGameStore((s) => s.antiAliasing);
    const motionBlur = useGameStore((s) => s.motionBlur);
    const renderScale = useGameStore((s) => s.renderScale);
    const renderDistance = useGameStore((s) => s.renderDistance);
    const fpsLimit = useGameStore((s) => s.fpsLimit);
    const cameraSensitivity = useGameStore((s) => s.cameraSensitivity);
    const timeOfDay = useGameStore((s) => s.timeOfDay);
    const autoTimeCycle = useGameStore((s) => s.autoTimeCycle);
    const syncRealTime = useGameStore((s) => s.syncRealTime);
    const weather = useGameStore((s) => s.weather);
    const fps = useGameStore((s) => s.fps);
    const cameraPerspective = useGameStore((s) => s.cameraPerspective);
    const togglePhotoMode = useGameStore((s) => s.togglePhotoMode);
    const setCameraPerspective = useGameStore((s) => s.setCameraPerspective);
    const masterVolume = useGameStore((s) => s.masterVolume);
    const musicVolume = useGameStore((s) => s.musicVolume);
    const ambienceVolume = useGameStore((s) => s.ambienceVolume);
    const sfxVolume = useGameStore((s) => s.sfxVolume);
    const muted = useGameStore((s) => s.muted);
    const musicStation = useGameStore((s) => s.musicStation);
    const trackMusicLevel = useGameStore((s) => s.trackMusicLevel);
    const [quickJumpOpen, setQuickJumpOpen] = useState(false);
    const [confirmProgressReset, setConfirmProgressReset] = useState(false);
    const reducedCameraMotion = useGameStore((s) => s.reducedCameraMotion);
    const setReducedCameraMotion = useGameStore((s) => s.setReducedCameraMotion);
    const resetCamera = useGameStore((s) => s.resetCamera);
    const returnToCentralPlaza = useGameStore((s) => s.returnToCentralPlaza);
    const resetSettings = useGameStore((s) => s.resetSettings);
    const resetProgress = useGameStore((s) => s.resetProgress);
    const updateSettings = useGameStore((s) => s.updateSettings);
    const setMusicStation = useGameStore((s) => s.setMusicStation);
    const setTimeOfDay = useGameStore((s) => s.setTimeOfDay);
    const setAutoTimeCycle = useGameStore((s) => s.setAutoTimeCycle);
    const setSyncRealTime = useGameStore((s) => s.setSyncRealTime);
    const setWeather = useGameStore((s) => s.setWeather);
    const fastTravelTo = useGameStore((s) => s.fastTravelTo);
    if (!isPaused)
        return null;
    return (<ModalDialog open={isPaused} onClose={() => setPaused(false)} label="FreeCity Settings and World Menu" backdropClass="bg-black/90" containerClass="w-full max-w-4xl">
      <div className="hud-arch flex max-h-[90vh] w-full flex-col overflow-hidden border border-white/15 max-sm:h-full max-sm:max-h-full">
        <div className="flex flex-col-reverse gap-2 border-b border-white/10 bg-black/45 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-3.5">
          <div className="min-w-0 border-l-2 border-[#ffc23a] pl-3">
            <div className="font-mono-hud text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffc23a]">
              FREECITY SYSTEM CONTROL
            </div>
            <h2 className="font-display text-sm font-bold tracking-wider text-white uppercase sm:text-lg">
              Graphics, World &amp; Audio Settings
            </h2>
          </div>
          <div className="flex shrink-0 items-center justify-end gap-2">
            <button type="button" onClick={() => setPaused(false)} className="font-mono-hud whitespace-nowrap rounded-[2px] bg-[#ffc23a] px-3 py-2.5 text-xs font-bold text-[#070a10] uppercase hover:brightness-110 sm:px-4">
              Resume City
            </button>
            <button type="button" onClick={() => setPaused(false)} aria-label="Close settings menu" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-white hover:border-[#ffc23a]">
              <X className="h-5 w-5"/>
            </button>
          </div>
        </div>

        <div className="grid flex-1 gap-6 overflow-y-auto p-4 sm:p-5 md:grid-cols-2">

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#ffc23a]">
                Graphics Quality
              </h3>
              <span className="font-mono-hud text-[10px] text-slate-400">
                LIVE TELEMETRY: {fps} FPS
              </span>
            </div>
            <div className="space-y-2">
              <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Graphics quality presets">
                {(['LOW', 'MEDIUM', 'HIGH', 'ULTRA'] as const).map((preset) => {
            const active = quality === preset;
            return (<button key={preset} type="button" aria-pressed={active} onClick={() => {
                    audioEngine.playUiConfirm();
                    applyQualityPreset(preset);
                }} className={`min-h-[38px] rounded-[2px] border px-2 py-2 font-mono-hud text-[11px] font-bold tracking-wider uppercase transition ${active
                    ? 'border-[#ffc23a] bg-[#ffc23a] text-[#0b1018]'
                    : 'border-white/15 bg-white/5 text-slate-200 hover:border-[#ffc23a]/60'}`}>
                      {preset}
                    </button>);
        })}
              </div>
              <button type="button" aria-pressed={autoQuality} onClick={() => updateSettings({ autoQuality: !autoQuality })} className={`flex w-full items-center justify-between rounded-[2px] border px-3 py-2 text-xs ${autoQuality ? 'border-cyan-400/60 bg-cyan-500/10 text-cyan-100' : 'border-white/10 bg-white/5 text-slate-300'}`}>
                <span>Adaptive Auto-Quality</span>
                <span className="font-mono-hud font-bold">{autoQuality ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {([
            ['shadowsEnabled', 'Dynamic Shadows', shadowsEnabled],
            ['reflectionsEnabled', 'Reflections & Bloom', reflectionsEnabled],
            ['antiAliasing', 'Anti-Aliasing', antiAliasing],
            ['motionBlur', 'Cinematic Vignette', motionBlur],
        ] as const).map(([key, label, val]) => (<button key={key} type="button" onClick={() => updateSettings({ [key]: !val })} className={`flex items-center justify-between rounded-[2px] border px-3 py-2 ${val ? 'border-[#ffc23a]/60 bg-[#ffc23a]/10 text-white' : 'border-white/10 bg-white/5 text-slate-400'}`}>
                  <span>{label}</span>
                  <span className="font-bold">{val ? 'ON' : 'OFF'}</span>
                </button>))}
            </div>

            <div className="space-y-3 rounded-[2px] border border-white/10 bg-white/5 p-3.5 text-xs">
              <label className="block">
                <div className="mb-1 flex justify-between text-slate-300">
                  <span>Resolution Scale</span>
                  <span className="font-mono text-[#ffc23a]">{Math.round(renderScale * 100)}%</span>
                </div>
                <input type="range" min={0.5} max={1.5} step={0.05} value={renderScale} onChange={(e) => updateSettings({ renderScale: parseFloat(e.target.value) })} className="w-full accent-[#ffc23a]"/>
              </label>

              <label className="block">
                <div className="mb-1 flex justify-between text-slate-300">
                  <span>Render Distance</span>
                  <span className="font-mono text-[#ffc23a]">{renderDistance} m</span>
                </div>
                <input type="range" min={300} max={1250} step={50} value={renderDistance} onChange={(e) => updateSettings({ renderDistance: parseInt(e.target.value, 10) })} className="w-full accent-[#ffc23a]"/>
              </label>

              <label className="block">
                <div className="mb-1 flex justify-between text-slate-300">
                  <span>Camera Sensitivity</span>
                  <span className="font-mono text-[#ffc23a]">{cameraSensitivity.toFixed(1)}x</span>
                </div>
                <input type="range" min={0.4} max={2.0} step={0.1} value={cameraSensitivity} onChange={(e) => updateSettings({ cameraSensitivity: parseFloat(e.target.value) })} className="w-full accent-[#ffc23a]"/>
              </label>

              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-300">FPS Limit</span>
                <div className="flex gap-1.5">
                  {[30, 60, 120].map((cap) => (<button key={cap} type="button" onClick={() => updateSettings({ fpsLimit: cap })} className={`rounded px-2.5 py-1 text-[11px] font-bold ${fpsLimit === cap ? 'bg-[#ffc23a] text-[#0b1018]' : 'bg-white/10 text-slate-300'}`}>
                      {cap}
                    </button>))}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#ffc23a]">
              Time of Day & Weather
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {TIME_PRESETS.map((tp) => (<button key={tp.label} type="button" onClick={() => setTimeOfDay(tp.hour)} className="min-h-[40px] rounded-[2px] border border-white/15 bg-white/5 py-2 text-xs font-semibold text-white hover:border-[#ffc23a]">
                  {tp.label}
                </button>))}
            </div>

            <div className="rounded-[2px] border border-white/10 bg-white/5 p-3.5 text-xs">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-hud text-slate-200">
                  24H Clock:{' '}
                  <strong className="text-[#ffc23a] tabular-nums">
                    {(() => {
            const totalMin = Math.round((((timeOfDay % 24) + 24) % 24) * 60) % 1440;
            const hh = Math.floor(totalMin / 60);
            const mm = totalMin % 60;
            return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        })()}
                  </strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => {
            if (syncRealTime)
                setSyncRealTime(false);
            setAutoTimeCycle(!autoTimeCycle);
        }} className={`min-h-[40px] rounded px-2.5 py-1 text-[11px] font-bold ${autoTimeCycle && !syncRealTime ? 'bg-[#ffc23a] text-[#0b1018]' : 'bg-white/10 text-slate-300'}`}>
                    Auto 24h: {autoTimeCycle && !syncRealTime ? 'ON' : 'OFF'}
                  </button>
                  <button type="button" onClick={() => {
            const next = !syncRealTime;
            setSyncRealTime(next);
            if (next) {
                const d = new Date();
                updateSettings({
                    timeOfDay: d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600,
                });
            }
        }} className={`min-h-[40px] rounded px-2.5 py-1 text-[11px] font-bold ${syncRealTime ? 'bg-cyan-400 text-[#0b1018]' : 'bg-white/10 text-slate-300'}`}>
                    Real Clock: {syncRealTime ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
              <input type="range" min={0} max={23.95} step={0.05} value={timeOfDay} onChange={(e) => setTimeOfDay(parseFloat(e.target.value))} className="w-full accent-[#ffc23a]"/>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => {
            const order = ['third-person', 'first-person', 'aerial', 'cinematic'] as const;
            const next = order[(order.indexOf(cameraPerspective) + 1) % order.length];
            setCameraPerspective(next);
        }} className="min-h-[38px] rounded-[2px] border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white uppercase hover:border-[#ffc23a]">
                Cam: {cameraPerspective.replace('-', ' ')}
              </button>
              <button type="button" onClick={() => {
            setPaused(false);
            togglePhotoMode();
        }} className="min-h-[38px] rounded-[2px] border border-cyan-400/35 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-200 uppercase hover:border-cyan-300">
                Photo Mode
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {WEATHER_OPTIONS.map((w) => (<button key={w.id} type="button" onClick={() => setWeather(w.id)} className={`min-h-[40px] rounded-[2px] border py-2 text-xs font-semibold transition ${weather === w.id
                ? 'border-[#ffc23a] bg-[#ffc23a]/20 text-white'
                : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'}`}>
                  {w.label}
                </button>))}
            </div>

            <h3 className="text-xs font-bold uppercase tracking-wider text-[#ffc23a]">Audio & Radio</h3>
            <div className="space-y-3 rounded-[2px] border border-white/10 bg-white/5 p-3.5 text-xs">
              <div>
                <div className="mb-2 flex items-center justify-between text-slate-300">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <Music className="h-3.5 w-3.5 text-[#ffc23a]"/> Background Track
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">Car radio: FM 9.23</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['off', 'low', 'high'] as const).map((lvl) => {
            const active = trackMusicLevel === lvl;
            return (<button key={lvl} type="button" aria-pressed={active} onClick={() => {
                    audioEngine.resume();
                    if (lvl !== 'off') {
                        unlockActiveTrackPlayer();
                    }
                    updateSettings({ trackMusicLevel: lvl, ...(lvl !== 'off' && muted ? { muted: false } : {}) });
                }} className={`rounded-[2px] border px-2 py-2 font-mono text-[11px] uppercase tracking-wider ${active ? 'border-[#ffc23a] bg-[#ffc23a]/15 text-[#ffc23a]' : 'border-white/10 bg-white/5 text-slate-300'}`}>
                        {lvl}
                      </button>);
        })}
                </div>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between text-slate-300">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <Music className="h-3.5 w-3.5 text-[#ffc23a]"/> Radio Station
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">Hotkey [R]</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {MUSIC_STATIONS.map((st) => {
            const active = trackMusicLevel === 'off' && musicStation === st.id;
            return (<button key={st.id} type="button" onClick={() => {
                    audioEngine.resume();
                    audioEngine.playUiConfirm();
                    setMusicStation(st.id);
                    updateSettings({ trackMusicLevel: 'off', ...(st.id !== 'off' && muted ? { muted: false } : {}) });
                }} className={`rounded-[2px] border px-2.5 py-1.5 text-left transition ${active
                    ? 'border-[#ffc23a] bg-[#ffc23a]/15 text-white'
                    : 'border-white/10 bg-black/25 text-slate-300 hover:border-white/25'}`}>
                        <div className="text-[11px] leading-tight font-bold">{st.name}</div>
                        <div className="truncate text-[10px] text-slate-400">
                          {st.bpm > 0 ? `${st.bpm} BPM` : st.genre}
                        </div>
                      </button>);
        })}
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button type="button" onClick={() => {
            audioEngine.resume();
            updateSettings({ muted: !muted });
        }} aria-label="Toggle mute" className="rounded-[2px] border border-white/15 bg-white/5 p-2 text-white hover:border-[#ffc23a]">
                  {muted ? <VolumeX className="h-4 w-4 text-rose-400"/> : <Volume2 className="h-4 w-4 text-[#ffc23a]"/>}
                </button>
                <label className="flex-1">
                  <div className="mb-1 flex justify-between text-slate-300">
                    <span>Master Volume</span>
                    <span className="font-mono text-[#ffc23a]">{Math.round(masterVolume * 100)}%</span>
                  </div>
                  <input type="range" min={0} max={1} step={0.05} value={masterVolume} onChange={(e) => {
            audioEngine.resume();
            updateSettings({ masterVolume: parseFloat(e.target.value) });
        }} className="w-full accent-[#ffc23a]"/>
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {[
            { key: 'musicVolume' as const, label: 'Music', val: musicVolume },
            { key: 'ambienceVolume' as const, label: 'Ambience', val: ambienceVolume },
            { key: 'sfxVolume' as const, label: 'SFX', val: sfxVolume },
        ].map(({ key, label, val }) => (<label key={key} className="block">
                    <div className="mb-1 flex justify-between text-[11px] text-slate-300">
                      <span>{label}</span>
                      <span className="font-mono text-[#ffc23a]">{Math.round(val * 100)}%</span>
                    </div>
                    <input type="range" min={0} max={1} step={0.05} value={val} onChange={(e) => {
                audioEngine.resume();
                updateSettings({ [key]: parseFloat(e.target.value) });
            }} className="w-full accent-[#ffc23a]"/>
                  </label>))}
              </div>
            </div>

            <div>
              <button type="button" onClick={() => setQuickJumpOpen((v) => !v)} aria-expanded={quickJumpOpen} className="flex min-h-[40px] w-full items-center justify-between rounded-[2px] border border-white/15 bg-white/5 px-3 py-2 text-left text-xs font-bold uppercase tracking-[0.12em] text-[#ffc23a] hover:border-[#ffc23a]/60">
                <span>Quick Destination Jump ({BUILDING_DESTINATIONS.length} Landmarks)</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${quickJumpOpen ? 'rotate-180' : ''}`}/>
              </button>
              {quickJumpOpen && (<div className="mt-2 grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
                  {BUILDING_DESTINATIONS.map((d) => (<button key={d.id} type="button" onClick={() => {
                    audioEngine.playUiConfirm();
                    fastTravelTo(d);
                }} className="font-mono-hud min-h-[36px] truncate rounded-[2px] border border-white/10 bg-white/5 px-2.5 py-1.5 text-left text-[11px] font-semibold text-slate-200 uppercase hover:border-[#ffc23a]">
                      {d.signText}
                    </button>))}
                </div>)}
            </div>

            <div className="space-y-3 border-t border-white/10 pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                Accessibility, Comfort &amp; Recovery
              </h3>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  aria-pressed={reducedCameraMotion}
                  onClick={() => setReducedCameraMotion(!reducedCameraMotion)}
                  className={`flex min-h-[42px] items-center justify-between rounded-[2px] border px-3 py-2 text-xs font-semibold ${
                    reducedCameraMotion
                      ? 'border-cyan-400 bg-cyan-400/15 text-cyan-100'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  <span>Reduced Camera Motion</span>
                  <span className="font-bold">{reducedCameraMotion ? 'ON' : 'OFF'}</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    resetCamera();
                    setPaused(false);
                  }}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset Camera
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    returnToCentralPlaza();
                  }}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-[2px] border border-amber-400/40 bg-amber-400/15 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-400/25"
                >
                  Return to Plaza
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 border-t border-white/10 pt-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiConfirm();
                    resetSettings();
                  }}
                  className="min-h-[40px] rounded-[2px] border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-[#ffc23a]"
                >
                  Reset Audio &amp; Graphics
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!confirmProgressReset) {
                      setConfirmProgressReset(true);
                      return;
                    }
                    audioEngine.playUiConfirm();
                    resetProgress();
                    setConfirmProgressReset(false);
                  }}
                  className={`min-h-[40px] rounded-[2px] border px-3 py-2 text-xs font-semibold ${
                    confirmProgressReset
                      ? 'border-rose-500 bg-rose-500/25 text-rose-100'
                      : 'border-rose-500/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
                  }`}
                >
                  {confirmProgressReset ? 'Click Again to Confirm Reset Progress' : 'Reset Exploration Progress'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>);
}
