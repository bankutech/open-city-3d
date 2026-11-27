import { Award, CheckCircle2, Cpu, ExternalLink, FolderGit2, ShieldCheck, Trophy, X } from 'lucide-react';
import { DESTINATIONS_URLS } from '../config/destinations';
import {
  DREAM_HOUSE_AWARDS,
  DREAM_HOUSE_CERTIFICATIONS,
  DREAM_HOUSE_PROJECTS,
  SKILL_TROPHIES,
  TROPHY_TIERS,
  type TrophyLevel,
} from '../config/dreamHouseData';
import { audioEngine } from '../audio/AudioEngine';
import { useGameStore } from '../store/useGameStore';
import { safeExternalHref } from '../utils/safeUrl';

const LEVELS: readonly TrophyLevel[] = [1, 2, 3, 4];

export function DreamHouseInspector() {
  const activeExhibit = useGameStore((s) => s.activeExhibit);
  const setActiveExhibit = useGameStore((s) => s.setActiveExhibit);
  const skillLevelOverrides = useGameStore((s) => s.skillLevelOverrides);
  const setSkillLevelOverride = useGameStore((s) => s.setSkillLevelOverride);

  if (!activeExhibit) return null;

  const close = () => {
    audioEngine.playUiConfirm();
    setActiveExhibit(null);
  };

  if (activeExhibit.kind === 'skill') {
    const skill = SKILL_TROPHIES.find((s) => s.id === activeExhibit.id);
    if (!skill) return null;
    const effectiveLevel = skillLevelOverrides[skill.id] ?? skill.level;
    const tier = TROPHY_TIERS[effectiveLevel];

    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-5 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label={`Inspect ${skill.name} Trophy`}
      >
        <div className="hud-arch w-full max-w-lg border border-white/15 bg-[#070d18]/95 p-4 sm:p-5 shadow-2xl">
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
            <div className="min-w-0 border-l-2 pl-3" style={{ borderLeftColor: tier.glowHex }}>
              <div className="font-mono-hud flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] uppercase" style={{ color: tier.glowHex }}>
                <Trophy className="h-3.5 w-3.5 shrink-0" />
                <span>{tier.title}</span>
              </div>
              <h2 className="font-display mt-0.5 text-xl font-bold tracking-wide text-white uppercase sm:text-2xl">
                {skill.name}
              </h2>
              <div className="font-mono-hud mt-0.5 text-[10px] text-slate-400 uppercase">{skill.category}</div>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close exhibit inspector"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-slate-300 hover:border-[#ffc23a] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-200 sm:text-sm">{skill.description}</p>

          {skill.progressPct !== undefined && (
            <div className="mt-3.5 rounded-[2px] border border-white/10 bg-black/35 p-3">
              <div className="font-mono-hud flex items-center justify-between text-[10px] uppercase">
                <span className="text-slate-400">Configured Skill Progress</span>
                <span className="font-bold tabular-nums" style={{ color: tier.glowHex }}>
                  {skill.progressPct}%
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-[2px] bg-white/10">
                <div
                  className="h-full transition-all"
                  style={{ width: `${skill.progressPct}%`, backgroundColor: tier.glowHex }}
                />
              </div>
            </div>
          )}

          <div className="mt-3.5">
            <div className="font-mono-hud text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Related Projects
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {skill.relatedProjects.map((proj) => (
                <span
                  key={proj}
                  className="rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200"
                >
                  {proj}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-white/10 pt-3">
            <div className="font-mono-hud text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Configure 3D Trophy Cup Tier
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {LEVELS.map((lvl) => {
                const meta = TROPHY_TIERS[lvl];
                const active = effectiveLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      audioEngine.playUiConfirm();
                      setSkillLevelOverride(skill.id, lvl);
                    }}
                    style={{
                      borderColor: active ? meta.glowHex : 'rgba(255,255,255,0.14)',
                    }}
                    className={`font-mono-hud rounded-[2px] border px-2 py-1.5 text-[10px] font-bold uppercase transition ${
                      active ? 'bg-white/15 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span className="block text-[9px]" style={{ color: meta.glowHex }}>
                      L{lvl}
                    </span>
                    {meta.shortLabel.replace(' CUP', '')}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeExhibit.kind === 'project') {
    const project = DREAM_HOUSE_PROJECTS.find((p) => p.id === activeExhibit.id);
    if (!project) return null;

    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-5 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label={`Inspect ${project.title}`}
      >
        <div className="hud-arch w-full max-w-lg border border-white/15 bg-[#070d18]/95 p-4 sm:p-5 shadow-2xl">
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
            <div className="min-w-0 border-l-2 pl-3" style={{ borderLeftColor: project.accentColor }}>
              <div className="font-mono-hud flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] uppercase" style={{ color: project.accentColor }}>
                <FolderGit2 className="h-3.5 w-3.5 shrink-0" />
                <span>PROJECT EXHIBIT · {project.year}</span>
              </div>
              <h2 className="font-display mt-0.5 text-xl font-bold tracking-wide text-white uppercase sm:text-2xl">
                {project.title}
              </h2>
              <div className="font-mono-hud mt-0.5 text-[10px] text-slate-300 uppercase">{project.subtitle}</div>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close exhibit inspector"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-slate-300 hover:border-[#ffc23a] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="font-mono-hud mt-3 inline-flex items-center gap-1.5 rounded-[2px] border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-[#ffc23a] uppercase">
            <Cpu className="h-3.5 w-3.5" />
            {project.highlight}
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-200 sm:text-sm">{project.description}</p>

          <div className="mt-3.5">
            <div className="font-mono-hud text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Technology Stack
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {project.technologies.map((tech) => (
                <span
                  key={tech}
                  className="rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4 flex justify-end border-t border-white/10 pt-3">
            <a
              href={safeExternalHref(DESTINATIONS_URLS.github)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-hud inline-flex items-center gap-1.5 rounded-[2px] bg-[#ffc23a] px-3.5 py-2 text-xs font-bold text-[#070a10] uppercase hover:brightness-110"
            >
              View GitHub Profile <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (activeExhibit.kind === 'award') {
    const award = DREAM_HOUSE_AWARDS.find((a) => a.id === activeExhibit.id);
    if (!award) return null;

    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-5 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label={`Inspect ${award.title}`}
      >
        <div className="hud-arch w-full max-w-lg border border-white/15 bg-[#070d18]/95 p-4 sm:p-5 shadow-2xl">
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
            <div className="min-w-0 border-l-2 pl-3" style={{ borderLeftColor: award.accentColor }}>
              <div className="font-mono-hud flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] uppercase" style={{ color: award.accentColor }}>
                <Award className="h-3.5 w-3.5 shrink-0" />
                <span>{award.placement}</span>
              </div>
              <h2 className="font-display mt-0.5 text-xl font-bold tracking-wide text-white uppercase sm:text-2xl">
                {award.title}
              </h2>
              <div className="font-mono-hud mt-0.5 text-[10px] text-slate-400 uppercase">{award.subtitle}</div>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close exhibit inspector"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-slate-300 hover:border-[#ffc23a] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-200 sm:text-sm">{award.description}</p>
          <div className="mt-3 rounded-[2px] border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300">
            <span className="font-mono-hud mr-2 text-[10px] font-bold text-[#ffc23a] uppercase">Associated Work:</span>
            {award.relatedProject}
          </div>
        </div>
      </div>
    );
  }

  const cert = DREAM_HOUSE_CERTIFICATIONS.find((c) => c.id === activeExhibit.id);
  if (!cert) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect ${cert.title}`}
    >
      <div className="hud-arch w-full max-w-lg border border-white/15 bg-[#070d18]/95 p-4 sm:p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div className="min-w-0 border-l-2 pl-3" style={{ borderLeftColor: cert.accentColor }}>
            <div className="font-mono-hud flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] uppercase" style={{ color: cert.accentColor }}>
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>VERIFIED CERTIFICATION · {cert.year}</span>
            </div>
            <h2 className="font-display mt-0.5 text-lg font-bold tracking-wide text-white uppercase sm:text-xl">
              {cert.title}
            </h2>
            <div className="font-mono-hud mt-0.5 text-[10px] text-slate-400 uppercase">
              {cert.issuer} · {cert.category}
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close exhibit inspector"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-slate-300 hover:border-[#ffc23a] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-200 sm:text-sm">{cert.description}</p>

        <div className="mt-3.5">
          <div className="font-mono-hud text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            Verified Skills Covered
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {cert.relatedSkills.map((sk) => (
              <span
                key={sk}
                className="inline-flex items-center gap-1 rounded-[2px] border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200"
              >
                <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                {sk}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
