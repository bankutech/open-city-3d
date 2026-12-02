import { useState, type FormEvent } from 'react';
import { PORTFOLIO_PROFILE } from '../../config/destinations';
import {
    clearContactInquiries,
    saveContactInquiry,
    validateInquiryDraft,
    writeLocalInquiries,
    type StoredInquiry,
} from '../../utils/inquiryStorage';
import { deleteServerInquiry, submitServerInquiry } from '../../utils/apiClient';

export interface ContactInquiryFormProps {
    backendOnline: boolean | null;
    emailRelayConfigured: boolean;
    inquiries: StoredInquiry[];
    onSetInquiries: (list: StoredInquiry[]) => void;
    onSetBackendStatus: (online: boolean, emailRelay?: boolean) => void;
}

export function ContactInquiryForm({
    backendOnline,
    emailRelayConfigured,
    inquiries,
    onSetInquiries,
    onSetBackendStatus,
}: ContactInquiryFormProps) {
    const [contactName, setContactName] = useState('');
    const [contactEmail, setContactEmail] = useState('');
    const [contactMessage, setContactMessage] = useState('');
    const [honeypot, setHoneypot] = useState('');
    const [contactSent, setContactSent] = useState(false);
    const [contactStatusNote, setContactStatusNote] = useState<string | null>(null);
    const [contactError, setContactError] = useState<string | null>(null);
    const [contactSubmitting, setContactSubmitting] = useState(false);
    const [copiedEmail, setCopiedEmail] = useState(false);

    return (
        <div className="max-w-lg space-y-4">
            <p className="text-sm text-slate-300">
                Reach out directly at{' '}
                <a href={`mailto:${PORTFOLIO_PROFILE.email}`} className="font-semibold text-[#ffc23a] underline">
                    {PORTFOLIO_PROFILE.email}
                </a>{' '}
                or compose an inquiry below.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-white/10 bg-black/35 px-3 py-2 text-xs">
                <span className="font-mono-hud flex items-center gap-2 text-xs uppercase">
                    <span
                        className={`h-2 w-2 rounded-full ${
                            backendOnline === true
                                ? 'bg-emerald-400'
                                : backendOnline === false
                                  ? 'bg-amber-400'
                                  : 'bg-slate-400'
                        }`}
                    />
                    <span className="text-slate-200">
                        {backendOnline === true
                            ? emailRelayConfigured
                                ? 'Backend Online · SQLite + Email Relay'
                                : 'Backend Online · SQLite Database'
                            : backendOnline === false
                              ? 'Backend Offline · Local Fallback'
                              : 'Checking Backend Status…'}
                    </span>
                </span>
                <a
                    href={`mailto:${PORTFOLIO_PROFILE.email}`}
                    className="font-mono-hud text-xs text-[#ffc23a] uppercase underline"
                >
                    Open Mail Client
                </a>
            </div>
            <form
                className="space-y-3"
                noValidate
                onSubmit={async (e: FormEvent) => {
                    e.preventDefault();
                    if (contactSubmitting) return;
                    const result = validateInquiryDraft(contactName, contactEmail, contactMessage);
                    if (!result.ok) {
                        setContactError(result.error ?? 'Please fill in all inquiry fields.');
                        setContactSent(false);
                        setContactStatusNote(null);
                        return;
                    }
                    setContactError(null);
                    setContactSubmitting(true);
                    const serverRes = await submitServerInquiry({
                        name: result.cleanName,
                        email: result.cleanEmail,
                        message: result.cleanMessage,
                        _gotcha: honeypot,
                    });
                    setContactSubmitting(false);
                    if (serverRes.ok) {
                        const nextList = [
                            serverRes.inquiry,
                            ...inquiries.filter((x) => x.id !== serverRes.inquiry.id),
                        ].slice(0, 15);
                        onSetInquiries(nextList);
                        writeLocalInquiries(nextList);
                        onSetBackendStatus(true, serverRes.emailRelayConfigured);
                        setContactName('');
                        setContactEmail('');
                        setContactMessage('');
                        setContactSent(true);
                        setContactStatusNote(
                            serverRes.inquiry.deliveryMode === 'email-relayed'
                                ? `Dispatched by email & archived in SQLite (${serverRes.inquiry.id}).`
                                : serverRes.inquiry.deliveryMode === 'webhook-relayed'
                                  ? `Relayed via webhook & archived in SQLite (${serverRes.inquiry.id}).`
                                  : `Saved securely to server SQLite database (${serverRes.inquiry.id}).`,
                        );
                        return;
                    }
                    if (!serverRes.offline) {
                        setContactError(serverRes.error);
                        setContactSent(false);
                        setContactStatusNote(null);
                        return;
                    }
                    onSetBackendStatus(false);
                    const fallbackList = saveContactInquiry(
                        result.cleanName,
                        result.cleanEmail,
                        result.cleanMessage,
                    );
                    onSetInquiries(fallbackList);
                    setContactName('');
                    setContactEmail('');
                    setContactMessage('');
                    setContactSent(true);
                    setContactStatusNote('Server unreachable — saved locally in browser storage.');
                }}
            >
                <input
                    type="text"
                    name="_gotcha"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="sr-only"
                />
                <input
                    type="text"
                    required
                    aria-label="Your name"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Your name"
                    className="min-h-[44px] w-full rounded-[2px] border border-white/15 bg-black/45 px-3.5 py-2 text-sm text-white outline-none focus:border-[#ffc23a]"
                />
                <input
                    type="email"
                    required
                    aria-label="Your email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="Your email"
                    className="min-h-[44px] w-full rounded-[2px] border border-white/15 bg-black/45 px-3.5 py-2 text-sm text-white outline-none focus:border-[#ffc23a]"
                />
                <textarea
                    required
                    rows={3}
                    aria-label="Inquiry message"
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Project or collaboration details…"
                    className="w-full rounded-[2px] border border-white/15 bg-black/45 px-3.5 py-2 text-sm text-white outline-none focus:border-[#ffc23a]"
                />
                {contactError && (
                    <div
                        role="alert"
                        className="rounded-[2px] border border-rose-400/50 bg-rose-950/50 px-3 py-2 text-xs text-rose-200"
                    >
                        {contactError}
                    </div>
                )}
                {contactSent && contactStatusNote && (
                    <div
                        role="status"
                        className="rounded-[2px] border border-emerald-400/40 bg-emerald-950/35 px-3 py-2 text-xs text-emerald-200"
                    >
                        {contactStatusNote}
                    </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="submit"
                        disabled={contactSubmitting}
                        className="font-mono-hud min-h-[44px] rounded-[2px] bg-[#ffc23a] px-4 py-2 text-xs font-bold text-[#070a10] uppercase hover:brightness-110 disabled:opacity-60"
                    >
                        {contactSubmitting ? 'Sending…' : contactSent ? 'Inquiry Saved ✓' : 'Submit Inquiry'}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                                void navigator.clipboard.writeText(PORTFOLIO_PROFILE.email);
                                setCopiedEmail(true);
                            }
                        }}
                        className="font-mono-hud min-h-[44px] rounded-[2px] border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white uppercase hover:border-[#ffc23a]"
                    >
                        {copiedEmail ? 'Email Copied ✓' : 'Copy Email'}
                    </button>
                </div>
            </form>
            {inquiries.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                    <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-hud font-semibold tracking-wider text-slate-300 uppercase">
                            Submitted Inquiries ({inquiries.length})
                        </span>
                        <button
                            type="button"
                            onClick={async () => {
                                if (backendOnline) {
                                    await Promise.all(inquiries.map((inq) => deleteServerInquiry(inq.id)));
                                }
                                clearContactInquiries();
                                onSetInquiries([]);
                            }}
                            className="font-mono-hud min-h-[36px] text-xs text-slate-300 uppercase hover:text-rose-300"
                        >
                            Clear Log
                        </button>
                    </div>
                    <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                        {inquiries.map((inq) => (
                            <div
                                key={inq.id}
                                className="rounded-[2px] border border-white/10 bg-black/35 px-3 py-2 text-xs"
                            >
                                <div className="flex items-center justify-between gap-2 text-xs text-[#ffc23a]">
                                    <span className="truncate font-semibold">{inq.name}</span>
                                    <div className="flex shrink-0 items-center gap-2">
                                        <span className="font-mono-hud text-[10px] text-emerald-300 uppercase">
                                            {inq.deliveryMode === 'email-relayed'
                                                ? 'Emailed'
                                                : inq.deliveryMode === 'webhook-relayed'
                                                  ? 'Relayed'
                                                  : inq.deliveryMode === 'database-stored'
                                                    ? 'SQLite'
                                                    : 'Local'}
                                        </span>
                                        <span className="font-mono-hud text-[11px] text-slate-400">{inq.email}</span>
                                        <button
                                            type="button"
                                            aria-label={`Delete inquiry from ${inq.name}`}
                                            onClick={async () => {
                                                if (backendOnline) {
                                                    await deleteServerInquiry(inq.id);
                                                }
                                                const next = inquiries.filter((x) => x.id !== inq.id);
                                                onSetInquiries(next);
                                                writeLocalInquiries(next);
                                            }}
                                            className="font-mono-hud text-xs text-slate-400 hover:text-rose-300"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                </div>
                                <p className="mt-1 line-clamp-2 text-slate-300">{inq.message}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
