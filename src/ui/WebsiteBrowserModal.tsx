import { useEffect, useState, type FormEvent } from 'react';
import {
  Award,
  Briefcase,
  Code2,
  ExternalLink,
  FolderGit2,
  Gamepad2,
  Globe,
  GraduationCap,
  Mail,
  Play,
  Radio,
  Share2,
  Sparkles,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AI_EXPERIMENTS,
  CINEMA_SHOWREELS,
  DESTINATIONS_URLS,
  GAMING_LIBRARY,
  GITHUB_PROJECTS,
  PORTFOLIO_PROFILE,
  SOCIAL_PROFILES,
  YOUTUBE_VIDEOS,
} from '../config/destinations';
import { useGameStore } from '../store/useGameStore';
import { audioEngine } from '../audio/AudioEngine';
import { MUSIC_STATIONS, getStationMeta } from '../audio/MusicComposer';
import {
  clearContactInquiries,
  readContactInquiries,
  saveContactInquiry,
  validateInquiryDraft,
  writeLocalInquiries,
  type StoredInquiry,
} from '../utils/inquiryStorage';
import {
  deleteServerInquiry,
  fetchServerInquiries,
  submitServerInquiry,
} from '../utils/apiClient';
import { safeExternalHref } from '../utils/safeUrl';
import {
  AiLabExplorer,
  ArcadeMiniGame,
  CinemaScreeningPanel,
  SoundstageMixer,
} from './InteractiveActivities';

type PortfolioTab = 'about' | 'projects' | 'resume' | 'education' | 'contact';

function resolveInitialTab(section?: string): PortfolioTab {
  if (section === 'projects') return 'projects';
  if (section === 'resume') return 'resume';
  if (section === 'education') return 'education';
  if (section === 'contact') return 'contact';
  return 'about';
}

export function WebsiteBrowserModal() {
  const overlay = useGameStore((s) => s.websiteOverlay);
  const openWebsiteOverlay = useGameStore((s) => s.openWebsiteOverlay);
  const spawnOrWarpVehicleNearPlayer = useGameStore((s) => s.spawnOrWarpVehicleNearPlayer);
  const setCameraPerspective = useGameStore((s) => s.setCameraPerspective);
  const exitBuilding = useGameStore((s) => s.exitBuilding);
  const musicStation = useGameStore((s) => s.musicStation);
  const musicVolume = useGameStore((s) => s.musicVolume);
  const muted = useGameStore((s) => s.muted);
  const setMusicStation = useGameStore((s) => s.setMusicStation);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const [tab, setTab] = useState<PortfolioTab>(() => resolveInitialTab(overlay?.section));
  const [selectedProjectId, setSelectedProjectId] = useState<string>(GITHUB_PROJECTS[0].id);
  const [contactSent, setContactSent] = useState(false);
  const [contactStatusNote, setContactStatusNote] = useState<string | null>(null);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [emailRelayConfigured, setEmailRelayConfigured] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [inquiries, setInquiries] = useState<StoredInquiry[]>(() => readContactInquiries());
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  useEffect(() => {
    if (!overlay) return;
    setTab(resolveInitialTab(overlay.section));
    if (overlay.projectId) {
      setSelectedProjectId(overlay.projectId);
    }
    setContactSent(false);
    setContactStatusNote(null);
    setContactError(null);
    let cancelled = false;
    void fetchServerInquiries().then((res) => {
      if (cancelled) return;
      setBackendOnline(res.online);
      setEmailRelayConfigured(res.emailRelayConfigured);
      if (res.online) {
        setInquiries(res.inquiries);
        writeLocalInquiries(res.inquiries);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [overlay]);

  if (!overlay) return null;

  const activeProject =
    GITHUB_PROJECTS.find((p) => p.id === selectedProjectId) ?? GITHUB_PROJECTS[0];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/88 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={overlay.title}
    >
      <div className="hud-arch relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden border border-white/15">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/45 px-4 py-3 sm:px-6">
          <div className="min-w-0 border-l-2 border-[#ffc23a] pl-3">
            <div className="font-mono-hud flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#ffc23a]">
              <Globe className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{overlay.subtitle}</span>
            </div>
            <h2 className="font-display truncate text-lg font-bold tracking-wide text-white uppercase sm:text-xl">
              {overlay.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {overlay.url && (
              <a
                href={safeExternalHref(overlay.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-hud inline-flex items-center gap-1.5 rounded-[2px] bg-[#ffc23a] px-3.5 py-2 text-xs font-bold text-[#070a10] uppercase transition hover:brightness-110"
              >
                Open Live Site <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => openWebsiteOverlay(null)}
              aria-label="Close terminal overlay"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-white/80 hover:border-[#ffc23a] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {overlay.kind === 'portfolio-section' && (
            <div className="space-y-5">

              <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
                {(
                  [
                    ['about', 'Profile', User],
                    ['projects', 'Projects', FolderGit2],
                    ['resume', 'Resume & Skills', Briefcase],
                    ['education', 'Education & Certs', GraduationCap],
                    ['contact', 'Contact', Mail],
                  ] as const
                ).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    className={`inline-flex items-center gap-1.5 rounded-[2px] px-3 py-1.5 text-xs font-semibold transition ${
                      tab === key
                        ? 'bg-[#ffc23a] text-[#0b1018]'
                        : 'border border-white/10 bg-white/5 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'about' && (
                <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
                  <div className="space-y-3">
                    <h3 className="text-xl font-bold text-white">{PORTFOLIO_PROFILE.ownerName}</h3>
                    <p className="text-sm font-medium text-[#ffc23a]">{PORTFOLIO_PROFILE.role}</p>
                    <p className="text-sm leading-relaxed text-slate-300">{PORTFOLIO_PROFILE.bio}</p>
                    <p className="text-xs text-slate-400">{PORTFOLIO_PROFILE.location}</p>
                  </div>
                  <div className="grid gap-3">
                    {PORTFOLIO_PROFILE.stats.map((st) => (
                      <div key={st.label} className="rounded-[2px] border border-white/10 bg-white/5 p-3.5">
                        <div className="text-2xl font-extrabold text-[#ffc23a]">{st.value}</div>
                        <div className="text-xs text-slate-400">{st.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'projects' && (
                <div className="grid gap-4 md:grid-cols-2">
                  {GITHUB_PROJECTS.map((proj) => (
                    <div
                      key={proj.id}
                      className="flex flex-col justify-between rounded-[2px] border border-white/10 bg-white/5 p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs text-[#ffc23a]">
                          <span>{proj.year}</span>
                          <span>{proj.highlight}</span>
                        </div>
                        <h4 className="mt-1 text-base font-bold text-white">{proj.title}</h4>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">{proj.description}</p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {proj.technologies.map((tech) => (
                            <span
                              key={tech}
                              className="rounded-[2px] bg-white/10 px-2 py-0.5 text-[11px] text-slate-200"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="mt-4 flex gap-2">
                        <a
                          href={safeExternalHref(proj.repoUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-[2px] border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:border-[#ffc23a]"
                        >
                          GitHub <ExternalLink className="h-3 w-3" />
                        </a>
                        <a
                          href={safeExternalHref(proj.liveUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-[2px] bg-[#ffc23a]/20 px-3 py-1.5 text-xs font-semibold text-[#ffc23a] hover:bg-[#ffc23a]/30"
                        >
                          Live Demo <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'resume' && (
                <div className="space-y-6">
                  <a
                    href="/resume.pdf"
                    download="Sagnik-Mitra-Resume.pdf"
                    className="inline-flex items-center gap-2 rounded-[2px] bg-[#ffc23a] px-4 py-2 text-xs font-bold text-[#0b1018] hover:bg-[#ffd25a]"
                  >
                    Download Resume (PDF)
                  </a>
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-[#ffc23a]">Experience</h4>
                      {PORTFOLIO_PROFILE.experience.map((exp) => (
                        <div key={exp.period} className="rounded-[2px] border border-white/10 bg-white/5 p-3.5">
                          <div className="text-xs text-slate-400">{exp.period} · {exp.org}</div>
                          <div className="font-semibold text-white">{exp.role}</div>
                          <p className="mt-1 text-xs text-slate-300">{exp.summary}</p>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-[#ffc23a]">Core Metrics &amp; Honors</h4>
                      <div className="grid grid-cols-3 gap-2">
                        {PORTFOLIO_PROFILE.stats.map((st) => (
                          <div key={st.label} className="rounded-[2px] border border-white/10 bg-white/5 p-2.5 text-center">
                            <div className="font-mono-hud text-xs font-bold text-[#ffc23a]">{st.value}</div>
                            <div className="mt-0.5 text-[10px] text-slate-400">{st.label}</div>
                          </div>
                        ))}
                      </div>
                      <ul className="space-y-1.5 pt-1 text-xs text-slate-300">
                        {PORTFOLIO_PROFILE.achievements.map((ach) => (
                          <li key={ach} className="rounded-[2px] border border-white/10 bg-black/30 px-3 py-2">
                            {ach}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold uppercase tracking-wider text-[#ffc23a]">Technical Stack</h4>
                    {PORTFOLIO_PROFILE.skills.map((grp) => (
                      <div key={grp.group} className="rounded-[2px] border border-white/10 bg-white/5 p-3.5">
                        <div className="text-xs font-semibold text-white">{grp.group}</div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {grp.items.map((item) => (
                            <span
                              key={item}
                              className="rounded-[2px] bg-white/10 px-2.5 py-1 text-xs text-slate-200"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                </div>
              )}

              {tab === 'education' && (
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold uppercase tracking-wider text-[#ffc23a]">Education</h4>
                    {PORTFOLIO_PROFILE.education.map((edu) => (
                      <div key={edu.title} className="rounded-[2px] border border-white/10 bg-white/5 p-3.5">
                        <div className="text-xs text-slate-400">{edu.year} · {edu.institution}</div>
                        <div className="font-semibold text-white">{edu.title}</div>
                        <p className="mt-1 text-xs text-slate-300">{edu.detail}</p>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold uppercase tracking-wider text-[#ffc23a]">Certifications</h4>
                    {PORTFOLIO_PROFILE.certificates.map((cert) => (
                      <div key={cert} className="flex items-center gap-2.5 rounded-[2px] border border-white/10 bg-white/5 p-3">
                        <Award className="h-4 w-4 shrink-0 text-[#ffc23a]" />
                        <span className="text-sm text-slate-200">{cert}</span>
                      </div>
                    ))}
                    <h4 className="pt-2 text-sm font-bold uppercase tracking-wider text-[#ffc23a]">Achievements</h4>
                    {PORTFOLIO_PROFILE.achievements.map((ach) => (
                      <div key={ach} className="flex items-center gap-2.5 rounded-[2px] border border-white/10 bg-white/5 p-3">
                        <Award className="h-4 w-4 shrink-0 text-[#ffc23a]" />
                        <span className="text-sm text-slate-200">{ach}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'contact' && (
                <div className="max-w-lg space-y-4">
                  <p className="text-sm text-slate-300">
                    Reach out directly at{' '}
                    <a
                      href={`mailto:${PORTFOLIO_PROFILE.email}`}
                      className="font-semibold text-[#ffc23a] underline"
                    >
                      {PORTFOLIO_PROFILE.email}
                    </a>{' '}
                    or compose an inquiry to open in your email client.
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-white/10 bg-black/35 px-3 py-2 text-xs">
                    <span className="font-mono-hud flex items-center gap-2 text-[10px] tracking-wider uppercase">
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
                      className="font-mono-hud text-[10px] text-[#ffc23a] uppercase underline"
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
                        setInquiries(nextList);
                        writeLocalInquiries(nextList);
                        setBackendOnline(true);
                        setEmailRelayConfigured(serverRes.emailRelayConfigured);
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

                      setBackendOnline(false);
                      const fallbackList = saveContactInquiry(
                        result.cleanName,
                        result.cleanEmail,
                        result.cleanMessage,
                      );
                      setInquiries(fallbackList);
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
                      className="w-full rounded-[2px] border border-white/15 bg-black/45 px-3.5 py-2 text-sm text-white outline-none focus:border-[#ffc23a]"
                    />
                    <input
                      type="email"
                      required
                      aria-label="Your email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="Your email"
                      className="w-full rounded-[2px] border border-white/15 bg-black/45 px-3.5 py-2 text-sm text-white outline-none focus:border-[#ffc23a]"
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
                        className="font-mono-hud rounded-[2px] bg-[#ffc23a] px-4 py-2 text-xs font-bold text-[#070a10] uppercase hover:brightness-110 disabled:opacity-60"
                      >
                        {contactSubmitting
                          ? 'Sending…'
                          : contactSent
                            ? 'Inquiry Saved ✓'
                            : 'Submit Inquiry'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                            void navigator.clipboard.writeText(PORTFOLIO_PROFILE.email);
                            setCopiedEmail(true);
                          }
                        }}
                        className="font-mono-hud rounded-[2px] border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white uppercase hover:border-[#ffc23a]"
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
                            setInquiries([]);
                          }}
                          className="font-mono-hud text-[10px] text-slate-400 uppercase hover:text-rose-300"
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
                            <div className="flex items-center justify-between gap-2 text-[11px] text-[#ffc23a]">
                              <span className="truncate font-semibold">{inq.name}</span>
                              <div className="flex shrink-0 items-center gap-2">
                                <span className="font-mono-hud text-[9px] text-emerald-300 uppercase">
                                  {inq.deliveryMode === 'email-relayed'
                                    ? 'Emailed'
                                    : inq.deliveryMode === 'webhook-relayed'
                                      ? 'Relayed'
                                      : inq.deliveryMode === 'database-stored'
                                        ? 'SQLite'
                                        : 'Local'}
                                </span>
                                <span className="font-mono-hud text-[10px] text-slate-400">{inq.email}</span>
                                <button
                                  type="button"
                                  aria-label={`Delete inquiry from ${inq.name}`}
                                  onClick={async () => {
                                    if (backendOnline) {
                                      await deleteServerInquiry(inq.id);
                                    }
                                    const next = inquiries.filter((x) => x.id !== inq.id);
                                    setInquiries(next);
                                    writeLocalInquiries(next);
                                  }}
                                  className="font-mono-hud text-[10px] text-slate-400 hover:text-rose-300"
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
              )}
            </div>
          )}

          {overlay.kind === 'youtube' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-rose-500/30 bg-rose-950/25 p-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-rose-400">Open City Studio</div>
                  <div className="text-sm text-slate-200">Engineering breakdowns, real-time shaders & open-world devlogs</div>
                </div>
                <a
                  href={safeExternalHref(overlay.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[2px] bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
                >
                  Subscribe on YouTube <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {YOUTUBE_VIDEOS.map((vid) => (
                  <a
                    key={vid.id}
                    href={safeExternalHref(vid.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-[2px] border border-white/10 bg-white/5 p-3.5 transition hover:border-rose-400/60"
                  >
                    <div className="flex aspect-video items-center justify-center rounded-[2px] bg-black/50">
                      <Play className="h-8 w-8 text-rose-400 transition group-hover:scale-110" />
                    </div>
                    <div className="mt-2.5 text-[11px] text-rose-300">{vid.playlist} · {vid.duration}</div>
                    <div className="mt-1 text-sm font-semibold text-white">{vid.title}</div>
                    <div className="mt-1 text-xs text-slate-400">{vid.views}</div>
                  </a>
                ))}
              </div>
            </div>
          )}

          {overlay.kind === 'project-lab' && (
            <div className="grid gap-4 md:grid-cols-[240px_1fr]">
              <div className="space-y-2">
                {GITHUB_PROJECTS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedProjectId(p.id)}
                    className={`w-full rounded-[2px] border p-3 text-left transition ${
                      activeProject.id === p.id
                        ? 'border-[#ffc23a] bg-[#ffc23a]/15 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-bold">{p.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{p.year}</div>
                  </button>
                ))}
              </div>
              <div className="rounded-[2px] border border-white/10 bg-white/5 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#ffc23a]">
                  <Code2 className="h-4 w-4" />
                  <span>{activeProject.highlight}</span>
                </div>
                <h3 className="mt-1 text-xl font-bold text-white">{activeProject.title}</h3>
                <p className="mt-1 text-sm text-slate-300">{activeProject.tagline}</p>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">{activeProject.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {activeProject.technologies.map((t) => (
                    <span key={t} className="rounded-[2px] bg-white/10 px-2.5 py-1 text-xs text-slate-200">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  <a
                    href={safeExternalHref(activeProject.repoUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[2px] bg-[#ffc23a] px-4 py-2 text-xs font-bold text-[#0b1018]"
                  >
                    View GitHub Repo <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={safeExternalHref(activeProject.liveUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-white/15 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Launch Demo <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {overlay.kind === 'ai-lab' && (
            <div>
              <AiLabExplorer />
              <div className="grid gap-4 md:grid-cols-3">
                {AI_EXPERIMENTS.map((exp) => (
                  <div key={exp.id} className="rounded-[2px] border border-teal-400/25 bg-teal-950/20 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-teal-300">
                      <Sparkles className="h-3.5 w-3.5" /> {exp.status}
                    </div>
                    <h4 className="mt-2 font-bold text-white">{exp.name}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">{exp.summary}</p>
                    <div className="mt-3 text-xs font-mono text-teal-200">{exp.metric}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {overlay.kind === 'gaming' && (
            <div>
              <ArcadeMiniGame />
              <div className="grid gap-4 md:grid-cols-3">
                {GAMING_LIBRARY.map((g) => (
                <div key={g.id} className="flex flex-col justify-between rounded-[2px] border border-violet-400/25 bg-violet-950/20 p-4">
                  <div>
                    <Gamepad2 className="h-6 w-6 text-violet-300" />
                    <h4 className="mt-2 font-bold text-white">{g.title}</h4>
                    <div className="text-xs text-violet-300">{g.genre}</div>
                    <p className="mt-2 text-xs text-slate-300">{g.status}</p>
                  </div>
                  {g.action === 'open-url' ? (
                    <a
                      href={safeExternalHref(overlay.url ?? DESTINATIONS_URLS.gaming)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center justify-center rounded-[2px] bg-violet-500 px-3 py-2 text-xs font-bold text-white hover:bg-violet-400"
                    >
                      Launch Experience
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (g.action === 'spawn-sportscar') {
                          spawnOrWarpVehicleNearPlayer('sports');
                        } else if (g.action === 'cinematic-mode') {
                          openWebsiteOverlay(null);
                          exitBuilding();
                          setCameraPerspective('cinematic');
                        }
                      }}
                      className="mt-4 rounded-[2px] bg-violet-500 px-3 py-2 text-xs font-bold text-white hover:bg-violet-400"
                    >
                      Launch Experience
                    </button>
                  )}
                </div>
              ))}
              </div>
            </div>
          )}

          {overlay.kind === 'social' && (
            <div className="grid gap-4 sm:grid-cols-2">
              {SOCIAL_PROFILES.map((sp) => (
                <a
                  key={sp.platform}
                  href={safeExternalHref(sp.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between rounded-[2px] border border-white/10 bg-white/5 p-4 transition hover:border-[#ffc23a]"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ffc23a]">
                      <Share2 className="h-3.5 w-3.5" /> {sp.platform}
                    </div>
                    <div className="mt-1 font-semibold text-white">{sp.handle}</div>
                    <div className="mt-1 text-xs text-slate-300">{sp.desc}</div>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
                </a>
              ))}
            </div>
          )}

          {overlay.kind === 'university' && (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <h4 className="text-sm font-bold uppercase tracking-wider text-[#ffc23a]">Academic Degrees</h4>
                {PORTFOLIO_PROFILE.education.map((edu) => (
                  <div key={edu.title} className="rounded-[2px] border border-white/10 bg-white/5 p-4">
                    <div className="text-xs text-slate-400">{edu.year} · {edu.institution}</div>
                    <div className="font-bold text-white">{edu.title}</div>
                    <p className="mt-1 text-xs text-slate-300">{edu.detail}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-3">
                <h4 className="text-sm font-bold uppercase tracking-wider text-[#ffc23a]">Honors & Certifications</h4>
                {PORTFOLIO_PROFILE.certificates.map((c) => (
                  <div key={c} className="flex items-center gap-2.5 rounded-[2px] border border-white/10 bg-white/5 p-3">
                    <Award className="h-4 w-4 shrink-0 text-[#ffc23a]" />
                    <span className="text-sm text-slate-200">{c}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {overlay.kind === 'soundstage' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-emerald-400/25 bg-emerald-950/20 p-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                    <Radio className="h-3.5 w-3.5" /> Open City Radio · Live WebAudio Deck
                  </div>
                  <div className="mt-1 text-sm text-slate-200">
                    Now spinning:{' '}
                    <span className="font-bold text-white">
                      {muted ? 'Muted' : getStationMeta(musicStation).name}
                    </span>{' '}
                    {getStationMeta(musicStation).bpm > 0 && !muted
                      ? `(${getStationMeta(musicStation).bpm} BPM)`
                      : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.resume();
                      updateSettings({ muted: !muted });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:border-emerald-400"
                  >
                    {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-300" />}
                    {muted ? 'Unmute' : 'Mute'}
                  </button>
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span>Music</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={musicVolume}
                      onChange={(e) => {
                        audioEngine.resume();
                        updateSettings({ musicVolume: parseFloat(e.target.value), muted: false });
                      }}
                      className="w-24 accent-emerald-400"
                    />
                  </label>
                </div>
              </div>

              <SoundstageMixer />

              <div className="grid gap-3 sm:grid-cols-2">
                {MUSIC_STATIONS.map((st) => {
                  const active = musicStation === st.id && !muted;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        audioEngine.resume();
                        audioEngine.playUiConfirm();
                        if (muted && st.id !== 'off') updateSettings({ muted: false });
                        setMusicStation(st.id);
                      }}
                      className={`flex flex-col justify-between rounded-[2px] border p-4 text-left transition ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/15'
                          : 'border-white/10 bg-white/5 hover:border-white/30'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold uppercase tracking-wider" style={{ color: st.accent }}>
                            {st.genre}
                          </span>
                          <span className="font-mono text-slate-400">
                            {st.bpm > 0 ? `${st.bpm} BPM` : 'SILENT'}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                          <h4 className="font-bold text-white">{st.name}</h4>
                          <span className="font-mono-hud text-[10px] font-bold uppercase text-emerald-300">
                            {active ? 'ON AIR' : 'PLAY'}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{st.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(overlay.kind === 'cinema' || overlay.kind === 'website') && (
            <div className="space-y-4">
              {overlay.kind === 'cinema' && <CinemaScreeningPanel />}
              <p className="text-sm leading-relaxed text-slate-300">
                Connected directly to <span className="font-mono text-[#ffc23a]">{overlay.url}</span>. You can launch the live destination in a new tab or continue exploring the building interior and Open City.
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {(overlay.kind === 'cinema' ? CINEMA_SHOWREELS : YOUTUBE_VIDEOS).map((v) => (
                  <a
                    key={v.id}
                    href={safeExternalHref(v.url || overlay.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-[2px] border border-white/10 bg-white/5 p-3.5 hover:border-[#ffc23a]"
                  >
                    <div className="text-xs font-semibold text-[#ffc23a]">{v.duration}</div>
                    <div className="mt-1 text-sm font-semibold text-white">{v.title}</div>
                    <div className="mt-1 text-xs text-slate-400">{v.description}</div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
