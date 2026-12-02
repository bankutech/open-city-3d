import { X } from 'lucide-react';
import type { ConversationHistoryEntry } from '../../social/conversationDirector';

export interface CommsDrawerProps {
    history: readonly ConversationHistoryEntry[];
    onClose: () => void;
}

export function CommsDrawer({ history, onClose }: CommsDrawerProps) {
    return (
        <aside
            aria-label="Nearby city conversation log"
            className="hud-arch pointer-events-auto fixed top-[66px] left-3 z-20 max-h-64 w-[min(340px,calc(100vw-24px))] overflow-hidden border-l-2 border-l-[#34d399] p-3.5 sm:top-[82px] sm:left-6 sm:w-88 md:top-24"
        >
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                <span className="font-mono-hud text-xs font-bold tracking-[0.1em] text-[#34d399] uppercase">
                    Conversation Log
                </span>
                <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">{history.length} saved</span>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close conversation log"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-slate-300 hover:border-[#34d399] hover:text-white"
                    >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                </div>
            </div>

            {history.length === 0 ? (
                <p className="text-xs leading-relaxed text-slate-300">
                    Walk near Maya on Meridian Plaza or any resident along the sidewalk and press E to chat.
                </p>
            ) : (
                <ul className="max-h-44 space-y-2 overflow-y-auto pr-1 text-xs">
                    {history.map((entry) => (
                        <li
                            key={entry.id}
                            className={`rounded-[2px] border px-2.5 py-2 ${
                                entry.isResident
                                    ? 'border-[#34d399]/40 bg-[#34d399]/10'
                                    : 'border-white/10 bg-black/35'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <span
                                    className={
                                        entry.isResident
                                            ? 'font-semibold text-[#34d399]'
                                            : 'font-semibold text-[#ffc23a]'
                                    }
                                >
                                    {entry.speakerName} · {entry.role}
                                </span>
                                {entry.isResident && (
                                    <span className="rounded bg-[#34d399]/20 px-1.5 py-0.5 text-[11px] font-semibold text-[#34d399]">
                                        Resident
                                    </span>
                                )}
                            </div>
                            <p className="mt-1 leading-snug text-slate-200">{entry.text}</p>
                        </li>
                    ))}
                </ul>
            )}
        </aside>
    );
}
