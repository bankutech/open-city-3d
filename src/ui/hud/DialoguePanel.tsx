import { X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import type { NpcDialogueState } from '../../social/npcDialogue';
import { closeNpcInteraction, replyToNpcInteraction } from '../../social/npcSession';

export interface DialoguePanelProps {
    dialogue: NpcDialogueState;
}

export function DialoguePanel({ dialogue }: DialoguePanelProps) {
    return (
        <section
            aria-label={`Dialogue with ${dialogue.name}`}
            className="hud-arch pointer-events-auto fixed bottom-32 left-1/2 z-30 w-[min(460px,calc(100vw-24px))] -translate-x-1/2 border-l-2 border-l-[#34d399] bg-[#070b14]/95 p-3.5 shadow-2xl md:bottom-16"
        >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-bold tracking-wide text-[#34d399]">{dialogue.name}</span>
                    <span className="text-white/25">·</span>
                    <span className="text-slate-300">{dialogue.occupation ?? dialogue.role}</span>
                    {dialogue.isResident && (
                        <span className="rounded-[2px] border border-[#34d399]/40 bg-[#34d399]/15 px-1.5 py-0.5 text-[11px] font-bold text-[#34d399]">
                            RESIDENT
                        </span>
                    )}
                    {typeof dialogue.meetings === 'number' && dialogue.meetings > 0 && (
                        <span className="rounded-[2px] border border-cyan-400/35 bg-cyan-500/12 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                            Met {dialogue.meetings}×
                        </span>
                    )}
                </div>
                <button
                    type="button"
                    onClick={() => {
                        audioEngine.playUiConfirm();
                        closeNpcInteraction(true);
                    }}
                    aria-label="Close NPC dialogue"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-slate-300 hover:border-[#ffc23a] hover:text-white"
                >
                    <X className="h-4 w-4" aria-hidden="true" />
                </button>
            </div>

            {(dialogue.needSummary || dialogue.rememberedNote) && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    {dialogue.needSummary && (
                        <span className="rounded bg-white/5 px-2 py-0.5 text-amber-200/90">
                            {dialogue.needSummary}
                        </span>
                    )}
                    {dialogue.rememberedNote && (
                        <span className="truncate text-cyan-200/80">Memory: {dialogue.rememberedNote}</span>
                    )}
                </div>
            )}

            <p className="mt-2 text-sm leading-relaxed text-slate-100">“{dialogue.text}”</p>

            <div className="mt-3 flex flex-wrap gap-1.5">
                <button
                    type="button"
                    onClick={() => replyToNpcInteraction('area')}
                    className="font-mono-hud inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border border-[#ffc23a]/50 bg-[#ffc23a]/12 px-2.5 py-1 text-xs font-bold text-[#ffc23a] uppercase transition hover:bg-[#ffc23a]/25"
                >
                    <span className="rounded-[2px] bg-[#ffc23a] px-1 text-[#070a10]">1</span>
                    Area Tip
                </button>
                <button
                    type="button"
                    onClick={() => replyToNpcInteraction('smalltalk')}
                    className="font-mono-hud inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border border-white/20 bg-white/5 px-2.5 py-1 text-xs font-bold text-white uppercase transition hover:border-cyan-400"
                >
                    <span className="rounded-[2px] bg-white/15 px-1 text-slate-100">2</span>
                    Chat
                </button>
                <button
                    type="button"
                    onClick={() => replyToNpcInteraction('curiosity')}
                    className="font-mono-hud inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border border-cyan-400/40 bg-cyan-500/12 px-2.5 py-1 text-xs font-bold text-cyan-200 uppercase transition hover:bg-cyan-500/25"
                >
                    <span className="rounded-[2px] bg-cyan-400/20 px-1 text-cyan-100">3</span>
                    Curiosity
                </button>
                <button
                    type="button"
                    onClick={() => replyToNpcInteraction('needs')}
                    className="font-mono-hud inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border border-emerald-400/40 bg-emerald-500/12 px-2.5 py-1 text-xs font-bold text-emerald-200 uppercase transition hover:bg-emerald-500/25"
                >
                    <span className="rounded-[2px] bg-emerald-400/20 px-1 text-emerald-100">4</span>
                    Routine
                </button>
                <button
                    type="button"
                    onClick={() => replyToNpcInteraction('bye')}
                    className="font-mono-hud inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-300 uppercase transition hover:border-white/40 hover:text-white"
                >
                    <span className="rounded-[2px] bg-white/10 px-1 text-slate-300">5</span>
                    Goodbye
                </button>
            </div>
        </section>
    );
}
