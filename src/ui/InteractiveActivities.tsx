import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ExternalLink, Film, Gamepad2, Music2, Pause, Play, Repeat, RotateCcw, Send, Sparkles } from 'lucide-react';
import { FEATURED_CINEMA_MOVIE, GITHUB_PROJECTS, PORTFOLIO_PROFILE } from '../config/destinations';
import { audioEngine } from '../audio/AudioEngine';
import { resolveSafeStorage } from '../store/safeStorage';
import { useGameStore } from '../store/useGameStore';
const BEST_SCORE_KEY = 'open_city_arcade_best_v1';
function readSavedBest(): number {
    try {
        const raw = Number(resolveSafeStorage().getItem(BEST_SCORE_KEY) ?? '0');
        return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
    }
    catch {
        return 0;
    }
}
function saveBest(score: number) {
    try {
        resolveSafeStorage().setItem(BEST_SCORE_KEY, String(Math.floor(score)));
    }
    catch {
    }
}
export function ArcadeMiniGame() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [running, setRunning] = useState(false);
    const [score, setScore] = useState(0);
    const [bestScore, setBestScore] = useState(() => readSavedBest());
    const [gameOver, setGameOver] = useState(false);
    const stateRef = useRef({
        paddleX: 190,
        ballX: 240,
        ballY: 180,
        vx: 3.1,
        vy: -3.2,
        bricks: [] as {
            x: number;
            y: number;
            w: number;
            h: number;
            alive: boolean;
            color: string;
        }[],
        score: 0,
        moveDir: 0,
    });
    const resetBoard = () => {
        const colors = ['#22d3ee', '#ffc23a', '#a78bfa', '#34d399'];
        const bricks: typeof stateRef.current.bricks = [];
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 8; c++) {
                bricks.push({
                    x: 20 + c * 56,
                    y: 22 + r * 20,
                    w: 48,
                    h: 13,
                    alive: true,
                    color: colors[r % colors.length],
                });
            }
        }
        stateRef.current = {
            paddleX: 196,
            ballX: 240,
            ballY: 185,
            vx: 3.0,
            vy: -3.2,
            bricks,
            score: 0,
            moveDir: 0,
        };
        setScore(0);
        setGameOver(false);
    };
    useEffect(() => {
        resetBoard();
    }, []);
    useEffect(() => {
        if (!running)
            return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA')
                stateRef.current.moveDir = -1;
            if (e.code === 'ArrowRight' || e.code === 'KeyD')
                stateRef.current.moveDir = 1;
        };
        const onKeyUp = (e: KeyboardEvent) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
                stateRef.current.moveDir = 0;
            }
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        let raf = 0;
        const tick = () => {
            const canvas = canvasRef.current;
            const ctx = canvas?.getContext('2d');
            const s = stateRef.current;
            if (canvas && ctx) {
                s.paddleX = Math.max(8, Math.min(480 - 96, s.paddleX + s.moveDir * 6.4));
                s.ballX += s.vx;
                s.ballY += s.vy;
                if (s.ballX <= 8 || s.ballX >= 472) {
                    s.vx *= -1;
                    audioEngine.playSynthNote(360, 'sine', 0.06, 0.05);
                }
                if (s.ballY <= 8) {
                    s.vy *= -1;
                    audioEngine.playSynthNote(440, 'sine', 0.06, 0.05);
                }
                if (s.vy > 0 && s.ballY >= 208 && s.ballY <= 220 && s.ballX >= s.paddleX - 4 && s.ballX <= s.paddleX + 92) {
                    const hitOffset = (s.ballX - (s.paddleX + 44)) / 44;
                    s.vx = hitOffset * 4.4;
                    s.vy = -Math.abs(s.vy);
                    audioEngine.playSynthNote(520, 'triangle', 0.09, 0.07);
                }
                for (const b of s.bricks) {
                    if (!b.alive)
                        continue;
                    if (s.ballX >= b.x && s.ballX <= b.x + b.w && s.ballY >= b.y && s.ballY <= b.y + b.h) {
                        b.alive = false;
                        s.vy *= -1;
                        s.score += 100;
                        setScore(s.score);
                        audioEngine.playSynthNote(640 + (s.score % 400), 'square', 0.09, 0.06);
                        if (s.score > bestScore) {
                            setBestScore(s.score);
                            saveBest(s.score);
                        }
                        break;
                    }
                }
                if (s.bricks.every((b) => !b.alive)) {
                    s.vx *= 1.08;
                    s.vy *= -1.08;
                    s.bricks.forEach((b) => {
                        b.alive = true;
                    });
                    audioEngine.playTokenCollect();
                }
                if (s.ballY > 246) {
                    setRunning(false);
                    setGameOver(true);
                    audioEngine.playSynthNote(140, 'sawtooth', 0.25, 0.08);
                }
                ctx.fillStyle = '#090b14';
                ctx.fillRect(0, 0, 480, 240);
                ctx.strokeStyle = 'rgba(139, 92, 246, 0.14)';
                for (let gx = 0; gx < 480; gx += 32) {
                    ctx.beginPath();
                    ctx.moveTo(gx, 0);
                    ctx.lineTo(gx, 240);
                    ctx.stroke();
                }
                for (const b of s.bricks) {
                    if (!b.alive)
                        continue;
                    ctx.fillStyle = b.color;
                    ctx.fillRect(b.x, b.y, b.w, b.h);
                }
                ctx.fillStyle = '#ffc23a';
                ctx.fillRect(s.paddleX, 214, 88, 10);
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(s.ballX, s.ballY, 6, 0, Math.PI * 2);
                ctx.fill();
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
        };
    }, [running, bestScore]);
    return (<div className="mb-4 rounded-[2px] border border-violet-400/35 bg-[#090d1a] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono-hud flex items-center gap-2 text-[11px] font-bold tracking-wider text-violet-300 uppercase">
            <Gamepad2 className="h-4 w-4"/> NEON HORIZON BREAKER · PLAYABLE ARCADE CABINET
          </div>
          <p className="mt-0.5 text-xs text-slate-400">Move with Arrow Keys / A-D or slide/buttons below</p>
        </div>
        <div className="font-mono-hud flex items-center gap-3 text-xs">
          <span className="text-slate-300">
            SCORE <strong className="text-[#ffc23a]">{score}</strong>
          </span>
          <span className="text-slate-400">
            BEST <strong className="text-cyan-300">{bestScore}</strong>
          </span>
          <button type="button" onClick={() => {
            audioEngine.resume();
            if (gameOver)
                resetBoard();
            setRunning((v) => !v);
        }} className="inline-flex items-center gap-1 rounded-[2px] bg-violet-500 px-3 py-1.5 text-[11px] font-bold text-white uppercase hover:bg-violet-400">
            {running ? <Pause className="h-3.5 w-3.5"/> : <Play className="h-3.5 w-3.5"/>}
            {running ? 'Pause' : gameOver ? 'Play Again' : 'Start Game'}
          </button>
          <button type="button" onClick={() => {
            setRunning(false);
            resetBoard();
        }} aria-label="Reset arcade game" className="rounded-[2px] border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:border-white/35">
            <RotateCcw className="h-3.5 w-3.5"/>
          </button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-[2px] border border-violet-500/30 bg-[#070911]">
        <canvas ref={canvasRef} width={480} height={240} onPointerMove={(e) => {
            if (!running)
                return;
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * 480;
            stateRef.current.paddleX = Math.max(8, Math.min(480 - 96, relX - 44));
        }} className="h-44 w-full object-contain sm:h-52"/>
        {!running && (<div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/45">
            <span className="font-mono-hud border border-violet-400/50 bg-[#0b101b]/90 px-4 py-2 text-xs font-bold tracking-widest text-white uppercase">
              {gameOver ? `GAME OVER · SCORE ${score}` : 'PRESS START GAME TO PLAY'}
            </span>
          </div>)}
      </div>

      <div className="mt-2.5 flex justify-center gap-3 sm:hidden">
        <button type="button" onPointerDown={() => (stateRef.current.moveDir = -1)} onPointerUp={() => (stateRef.current.moveDir = 0)} onPointerCancel={() => (stateRef.current.moveDir = 0)} onPointerLeave={() => (stateRef.current.moveDir = 0)} className="font-mono-hud min-h-[44px] flex-1 rounded-[2px] border border-white/15 bg-white/10 py-2 text-xs font-bold text-white uppercase">
          ◀ Left
        </button>
        <button type="button" onPointerDown={() => (stateRef.current.moveDir = 1)} onPointerUp={() => (stateRef.current.moveDir = 0)} onPointerCancel={() => (stateRef.current.moveDir = 0)} onPointerLeave={() => (stateRef.current.moveDir = 0)} className="font-mono-hud min-h-[44px] flex-1 rounded-[2px] border border-white/15 bg-white/10 py-2 text-xs font-bold text-white uppercase">
          Right ▶
        </button>
      </div>
    </div>);
}
const SYNTH_PADS: {
    id: string;
    keyHint: string;
    label: string;
    freq: number;
    wave: OscillatorType;
    dur: number;
    color: string;
}[] = [
    { id: 'bass', keyHint: '1', label: 'SUB BASS C2', freq: 65.41, wave: 'sawtooth', dur: 0.35, color: '#10b981' },
    { id: 'chord1', keyHint: '2', label: 'RHODES EM9', freq: 329.63, wave: 'triangle', dur: 0.42, color: '#22d3ee' },
    { id: 'chord2', keyHint: '3', label: 'PLUCK A4', freq: 440, wave: 'triangle', dur: 0.3, color: '#38bdf8' },
    { id: 'lead', keyHint: '4', label: 'SYNTH D5', freq: 587.33, wave: 'sawtooth', dur: 0.28, color: '#ffc23a' },
    { id: 'arp1', keyHint: '5', label: 'ARP G5', freq: 783.99, wave: 'sine', dur: 0.22, color: '#a78bfa' },
    { id: 'arp2', keyHint: '6', label: 'SHIMMER B5', freq: 987.77, wave: 'sine', dur: 0.26, color: '#f472b6' },
    { id: 'kick', keyHint: '7', label: 'PUNCH KICK', freq: 88, wave: 'sine', dur: 0.16, color: '#fb7185' },
    { id: 'chime', keyHint: '8', label: 'DROP CHIME', freq: 659.25, wave: 'triangle', dur: 0.38, color: '#f59e0b' },
];
export function SoundstageMixer() {
    const [activePad, setActivePad] = useState<string | null>(null);
    const firePad = (pad: (typeof SYNTH_PADS)[number]) => {
        audioEngine.resume();
        audioEngine.playSynthNote(pad.freq, pad.wave, pad.dur, 0.13);
        setActivePad(pad.id);
        window.setTimeout(() => {
            setActivePad((curr) => (curr === pad.id ? null : curr));
        }, 180);
    };
    return (<div className="rounded-[2px] border border-emerald-400/25 bg-[#091318] p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="font-mono-hud flex items-center gap-2 text-xs font-bold tracking-wider text-emerald-300 uppercase">
          <Music2 className="h-4 w-4"/> LIVE STUDIO SYNTH PADS · TAP TO JAM
        </div>
        <span className="font-mono-hud text-[10px] text-slate-400 uppercase">WebAudio Realtime</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SYNTH_PADS.map((pad) => {
            const lit = activePad === pad.id;
            return (<button key={pad.id} type="button" onClick={() => firePad(pad)} style={{ borderColor: lit ? pad.color : 'rgba(255,255,255,0.12)' }} className={`rounded-[2px] border px-3 py-3 text-left transition ${lit ? 'scale-[0.98] bg-white/15' : 'bg-white/5 hover:bg-white/10'}`}>
              <div className="font-mono-hud flex items-center justify-between text-[10px] font-bold text-slate-400">
                <span>PAD {pad.keyHint}</span>
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: pad.color }}/>
              </div>
              <div className="mt-1 text-xs font-bold text-white">{pad.label}</div>
            </button>);
        })}
      </div>
    </div>);
}
export function answerAiLabQuery(rawQuery: string): string {
    const q = rawQuery.trim().toLowerCase();
    if (!q) {
        return `${PORTFOLIO_PROFILE.ownerName} is a ${PORTFOLIO_PROFILE.role} pursuing ${PORTFOLIO_PROFILE.education[0].title} at ${PORTFOLIO_PROFILE.education[0].institution}. Ask about Bodha AI, tech stack, experience, hackathons, or FreeCity architecture.`;
    }
    if (q.includes('bodha') || q.includes('pricing') || q.includes('commerce') || q.includes('flipkart')) {
        const p = GITHUB_PROJECTS.find((g) => g.id === 'bodha-ai') ?? GITHUB_PROJECTS[0];
        return `${p.title}: ${p.description} Key outcome: ${p.highlight} (Stack: ${p.technologies.join(', ')}).`;
    }
    if (q.includes('freecity') || q.includes('open city') || q.includes('city') || q.includes('3d') || q.includes('webgl') || q.includes('npc') || q.includes('architecture')) {
        return `FreeCity 3D runs on React Three Fiber + Three.js with instanced buildings, raised 3.5m pedestrian sidewalks, 210+ autonomous NPCs, cannon-es prop physics, procedural Web Audio radio, Floor 1/25/30 Personal HQ with 3D hologram, and a Node + SQLite backend.`;
    }
    if (q.includes('stack') || q.includes('python') || q.includes('sql') || q.includes('skill') || q.includes('db')) {
        return PORTFOLIO_PROFILE.skills.map((g) => `${g.group}: ${g.items.join(', ')}`).join(' | ');
    }
    if (q.includes('intern') || q.includes('work') || q.includes('experience') || q.includes('accemberg')) {
        const e = PORTFOLIO_PROFILE.experience[0];
        return `${e.role} at ${e.org} (${e.period}) — ${e.summary}`;
    }
    if (q.includes('award') || q.includes('hack') || q.includes('cert') || q.includes('cgpa') || q.includes('education')) {
        return `${PORTFOLIO_PROFILE.education[0].title}. Highlights: ${PORTFOLIO_PROFILE.achievements.join('; ')}. Certs: ${PORTFOLIO_PROFILE.certificates.join(', ')}.`;
    }
    const projectMatch = GITHUB_PROJECTS.find((p) => p.title.toLowerCase().includes(q) || p.technologies.some((t) => t.toLowerCase().includes(q)));
    if (projectMatch) {
        return `${projectMatch.title}: ${projectMatch.tagline}. ${projectMatch.description}`;
    }
    return `Matched Profile Summary: ${PORTFOLIO_PROFILE.bio} Projects indexed: ${GITHUB_PROJECTS.map((p) => p.title).join(' · ')}.`;
}
const QUICK_AI_PROMPTS = [
    'How does Bodha AI work?',
    'Explain FreeCity 3D architecture',
    'Summarize Python & SQL stack',
    'Hackathon wins & Accemberg role',
];
export function AiLabExplorer() {
    const [query, setQuery] = useState('');
    const [reply, setReply] = useState(() => answerAiLabQuery(''));
    const submitQuery = (e: FormEvent) => {
        e.preventDefault();
        audioEngine.playUiConfirm();
        setReply(answerAiLabQuery(query));
    };
    return (<div className="mb-4 rounded-[2px] border border-teal-400/35 bg-[#07151c] p-4">
      <div className="font-mono-hud flex items-center gap-2 text-xs font-bold tracking-wider text-teal-300 uppercase">
        <Sparkles className="h-4 w-4"/> NEURAL INDEX CONSOLE · SAGNIK ARCHITECTURE Q&A
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {QUICK_AI_PROMPTS.map((p) => (<button key={p} type="button" onClick={() => {
                audioEngine.playUiConfirm();
                setQuery(p);
                setReply(answerAiLabQuery(p));
            }} className="font-mono-hud min-h-[36px] rounded-[2px] border border-teal-400/25 bg-teal-500/10 px-2.5 py-1 text-[10px] font-semibold text-teal-200 hover:border-teal-300">
            {p}
          </button>))}
      </div>
      <form onSubmit={submitQuery} className="mt-3 flex gap-2">
        <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ask about projects, SQL/Python stack, or FreeCity 3D..." className="min-h-[44px] flex-1 rounded-[2px] border border-white/15 bg-black/40 px-3 py-2 text-xs text-white focus:border-teal-400 focus:outline-none"/>
        <button type="submit" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[2px] bg-teal-500 px-3.5 py-2 text-xs font-bold text-[#041014] uppercase hover:bg-teal-400">
          <Send className="h-3.5 w-3.5"/> Query
        </button>
      </form>
      <div className="mt-3 rounded-[2px] border border-white/10 bg-black/35 p-3 text-xs leading-relaxed text-slate-200">
        {reply}
      </div>
    </div>);
}
export function CinemaScreeningPanel() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [stageMode, setStageMode] = useState<'youtube' | 'backdrop'>('youtube');
    const [looping, setLooping] = useState(true);
    const [playing, setPlaying] = useState(true);
    const cinemaLightingMode = useGameStore((s) => s.cinemaLightingMode);
    const setCinemaLightingMode = useGameStore((s) => s.setCinemaLightingMode);
    const reducedCameraMotion = useGameStore((s) => s.reducedCameraMotion);
    const houseDimmed = cinemaLightingMode !== 'intermission';
    useEffect(() => {
        if (stageMode !== 'backdrop' || !playing)
            return;
        let raf = 0;
        const renderFrame = (timeMs: number) => {
            const c = canvasRef.current;
            const ctx = c?.getContext('2d');
            if (c && ctx) {
                const t = reducedCameraMotion ? 0 : timeMs * 0.001;
                const grad = ctx.createLinearGradient(0, 0, 0, 150);
                grad.addColorStop(0, houseDimmed ? '#090d1a' : '#1e293b');
                grad.addColorStop(0.6, '#7c2d12');
                grad.addColorStop(1, '#f59e0b');
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, 480, 150);
                ctx.fillStyle = '#0f172a';
                for (let i = 0; i < 14; i++) {
                    const bx = ((i * 42 - t * 22) % 520 + 520) % 520 - 30;
                    const bh = 35 + ((i * 29) % 75);
                    ctx.fillRect(bx, 150 - bh, 26, bh);
                }
                ctx.fillStyle = 'rgba(255, 194, 58, 0.9)';
                ctx.font = '700 13px system-ui, sans-serif';
                ctx.fillText('FREECITY FEATURED REEL STAGE', 18, 28);
            }
            if (!reducedCameraMotion) {
                raf = requestAnimationFrame(renderFrame);
            }
        };
        raf = requestAnimationFrame(renderFrame);
        return () => cancelAnimationFrame(raf);
    }, [stageMode, playing, houseDimmed, reducedCameraMotion]);
    const embedSrc = looping ? FEATURED_CINEMA_MOVIE.embedLoopUrl : FEATURED_CINEMA_MOVIE.embedSingleUrl;
    return (<div className={`rounded-[2px] border border-amber-400/25 p-3.5 transition-colors ${houseDimmed ? 'bg-[#07060d]' : 'bg-[#12101d]'}`}>
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono-hud flex items-center gap-2 text-xs font-bold tracking-wider text-[#ffc23a] uppercase">
          <Film className="h-4 w-4"/> GRAND AUDITORIUM · NOW SHOWING
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setLooping((v) => !v)} aria-pressed={looping} className={`font-mono-hud inline-flex items-center gap-1 rounded-[2px] border px-2.5 py-1 text-[10px] font-bold uppercase ${looping
            ? 'border-[#22d3ee]/60 bg-[#22d3ee]/15 text-cyan-300'
            : 'border-white/15 bg-white/5 text-slate-300'}`}>
            <Repeat className="h-3 w-3"/>
            {looping ? 'Repeat: ON (∞)' : 'Repeat: OFF'}
          </button>
          <button type="button" onClick={() => setCinemaLightingMode(houseDimmed ? 'intermission' : 'movie')} className="font-mono-hud rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-slate-200 uppercase">
            {houseDimmed ? 'Lights: Dimmed' : 'Lights: House'}
          </button>
          <button type="button" onClick={() => setStageMode((m) => (m === 'youtube' ? 'backdrop' : 'youtube'))} className="font-mono-hud rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-slate-200 uppercase">
            {stageMode === 'youtube' ? 'Stage Canvas' : 'Movie Screen'}
          </button>
          {stageMode === 'backdrop' && (<button type="button" onClick={() => setPlaying((v) => !v)} className="font-mono-hud inline-flex items-center gap-1 rounded-[2px] bg-[#ffc23a] px-2.5 py-1 text-[10px] font-bold text-[#070a10] uppercase">
              {playing ? <Pause className="h-3 w-3"/> : <Play className="h-3 w-3"/>}
              {playing ? 'Pause Reel' : 'Play Reel'}
            </button>)}
        </div>
      </div>

      {stageMode === 'youtube' ? (<div className="space-y-2">
          <div className="aspect-video w-full overflow-hidden rounded-[2px] border border-amber-400/20 bg-black shadow-2xl">
            <iframe key={embedSrc} src={embedSrc} title="Grand Cinema Featured Movie" className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
            <span>Auto-repeat enabled — continuous screening in Grand Cinema.</span>
            <a href={FEATURED_CINEMA_MOVIE.shareUrl} target="_blank" rel="noopener noreferrer" className="font-mono-hud inline-flex items-center gap-1 text-[10px] font-bold text-[#ffc23a] uppercase hover:underline">
              Watch on YouTube <ExternalLink className="h-3 w-3"/>
            </a>
          </div>
        </div>) : (<canvas ref={canvasRef} width={480} height={150} className="h-36 w-full rounded-[2px] object-cover"/>)}
    </div>);
}
