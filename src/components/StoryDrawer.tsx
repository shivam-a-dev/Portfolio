import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Send,
  X,
} from 'lucide-react';
import {
  ARCHIVE_CONTENT,
  FOUNDRY_CONTENT,
  ISLANDS,
  IslandId,
  ORIGIN_CONTENT,
  PROFILE,
  SKILL_DOMAINS,
} from '../data/resumeData';

interface StoryDrawerProps {
  open: boolean;
  islandId: IslandId | null;
  onClose: () => void;
  onSailNext: (nextId: IslandId) => void;
  onSignalSubmit: () => void;
}

export const StoryDrawer: React.FC<StoryDrawerProps> = ({
  open,
  islandId,
  onClose,
  onSailNext,
  onSignalSubmit,
}) => {
  const [activeSkillTab, setActiveSkillTab] = useState<string>(SKILL_DOMAINS[0].id);
  const [expandedEval, setExpandedEval] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    subject: 'Full Stack Engineer Role',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [sentConfirmation, setSentConfirmation] = useState<{
    mailtoHref: string;
    viaEndpoint: boolean;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const islandMeta = ISLANDS.find((i) => i.id === islandId) ?? null;
  const currentIdx = ISLANDS.findIndex((i) => i.id === islandId);
  const nextIsland = currentIdx >= 0 ? ISLANDS[(currentIdx + 1) % ISLANDS.length] : ISLANDS[0];

  const selectedSkillDomain =
    SKILL_DOMAINS.find((d) => d.id === activeSkillTab) ?? SKILL_DOMAINS[0];

  const buildMailtoHref = () => {
    const subject = encodeURIComponent(`[Portfolio Signal] ${formState.subject} — ${formState.name}`);
    const body = encodeURIComponent(
      `Name: ${formState.name}\nEmail: ${formState.email}\nTopic: ${formState.subject}\n\n${formState.message}`
    );
    return `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formState.name.trim() || !formState.email.trim() || !formState.message.trim()) {
      setFormError('Please fill in your name, email address, and message.');
      return;
    }

    setSending(true);
    const mailtoHref = buildMailtoHref();
    const web3FormsKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined;
    const formspreeEndpoint = import.meta.env.VITE_FORMSPREE_ENDPOINT as string | undefined;

    let viaEndpoint = false;
    if (web3FormsKey) {
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: web3FormsKey,
            name: formState.name,
            email: formState.email,
            subject: `[Portfolio Signal] ${formState.subject}`,
            message: formState.message,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { success?: boolean };
          viaEndpoint = Boolean(data.success);
        }
      } catch {
        viaEndpoint = false;
      }
    } else if (formspreeEndpoint) {
      try {
        const res = await fetch(formspreeEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(formState),
        });
        if (res.ok) {
          viaEndpoint = true;
        }
      } catch {
        viaEndpoint = false;
      }
    }

    setSending(false);
    setSentConfirmation({ mailtoHref, viaEndpoint });
    onSignalSubmit();
  };

  return (
    <AnimatePresence>
      {open && islandMeta && (
        <motion.aside
          key={islandMeta.id}
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          aria-label={`${islandMeta.name} details`}
          className="fixed bottom-4 right-4 top-20 z-30 flex w-[92vw] max-w-[460px] flex-col overflow-hidden rounded-2xl border border-slate-700/55 bg-[#071126]/[0.94] shadow-2xl"
        >
          {/* Drawer Header */}
          <div className="flex items-start justify-between gap-4 border-b border-slate-800/90 px-6 py-5">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-amber-300/90">
                <span>{islandMeta.chapterLabel}</span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="font-mono tabular-nums text-slate-400">
                  {islandMeta.coordinates}
                </span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-slate-50">
                {islandMeta.name}
              </h2>
              <p className="mt-0.5 text-sm text-slate-300">{islandMeta.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close island story drawer"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/60 text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Chapter Content */}
          <div className="drawer-scroll flex-1 space-y-6 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-slate-200">
            {islandMeta.id === 'origin' && (
              <>
                <section>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1 text-slate-200">
                      <MapPin className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                      {PROFILE.location}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{PROFILE.shortRole}</span>
                  </div>
                  <p className="mt-2 text-xs font-medium text-amber-300/95">{PROFILE.targetRoles}</p>
                  <p className="mt-3 text-[15px] leading-7 text-slate-200">{PROFILE.summary}</p>
                </section>

                <div className="h-px bg-slate-800/90" />

                <section>
                  <h3 className="text-xs font-semibold tracking-wide text-amber-300">
                    Core Engineering Philosophy
                  </h3>
                  <ul className="mt-3 space-y-2.5 text-slate-300">
                    {ORIGIN_CONTENT.philosophy.map((item, idx) => (
                      <li key={idx} className="flex gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <div className="h-px bg-slate-800/90" />

                <section className="space-y-4">
                  <h3 className="text-xs font-semibold tracking-wide text-amber-300">
                    Education, Certification &amp; Languages
                  </h3>
                  <div className="rounded-xl border border-slate-800 bg-[#0b1834]/70 p-4 space-y-3">
                    <div>
                      <p className="font-semibold text-slate-100">{ORIGIN_CONTENT.education.degree}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {ORIGIN_CONTENT.education.institution} · {ORIGIN_CONTENT.education.period}
                      </p>
                    </div>
                    <div className="h-px bg-slate-800" />
                    <div>
                      <p className="font-semibold text-slate-100">{ORIGIN_CONTENT.certification.title}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Certification · {ORIGIN_CONTENT.certification.issuer}
                      </p>
                    </div>
                    <div className="h-px bg-slate-800" />
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span className="text-slate-400">Languages</span>
                      <span>
                        {ORIGIN_CONTENT.languages.map((l) => `${l.name} (${l.level})`).join(' · ')}
                      </span>
                    </div>
                  </div>
                </section>
              </>
            )}

            {islandMeta.id === 'foundry' && (
              <>
                <section className="rounded-xl border border-amber-400/25 bg-[#0c1a38]/80 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-slate-50">
                      {FOUNDRY_CONTENT.experience.role}
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-amber-300">
                      {FOUNDRY_CONTENT.experience.period}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {FOUNDRY_CONTENT.experience.company} · {FOUNDRY_CONTENT.experience.location}
                  </p>
                  <ul className="mt-3 space-y-2 text-[13px] text-slate-300">
                    {FOUNDRY_CONTENT.experience.highlights.map((h, idx) => (
                      <li key={idx} className="flex gap-2.5">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-amber-300" aria-hidden="true" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <div className="space-y-4">
                  <h3 className="text-xs font-semibold tracking-wide text-amber-300">
                    Flagship AI &amp; Full-Stack Systems
                  </h3>
                  {FOUNDRY_CONTENT.projects.map((proj) => (
                    <article
                      key={proj.title}
                      className="rounded-xl border border-slate-800 bg-[#0b1834]/75 p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-semibold text-slate-50 leading-snug">{proj.title}</h4>
                        {(proj.liveUrl || proj.repoUrl) && (
                          <div className="flex shrink-0 items-center gap-2.5">
                            {proj.liveUrl && (
                              <a
                                href={proj.liveUrl}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Open ${proj.title} live link`}
                                className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 hover:text-amber-200 whitespace-nowrap"
                              >
                                <span>{proj.liveLabel ?? 'Live Demo'}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {proj.repoUrl && (
                              <a
                                href={proj.repoUrl}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Open ${proj.title} repository`}
                                className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200 whitespace-nowrap"
                              >
                                <span>GitHub</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        {proj.role} · {proj.statusOrPeriod}
                      </p>
                      <p className="text-[13px] text-slate-300">{proj.summary}</p>
                      <ul className="space-y-1.5 text-[13px] text-slate-300">
                        {proj.highlights.map((item, idx) => (
                          <li key={idx} className="flex gap-2">
                            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-sky-400" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                      {proj.evalTiers && proj.evalTiers.length > 0 && (
                        <div className="pt-2 border-t border-slate-800/90">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedEval((prev) => (prev === proj.title ? null : proj.title))
                            }
                            aria-expanded={expandedEval === proj.title}
                            className="flex w-full items-center justify-between py-1 text-left text-xs font-semibold text-amber-300 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
                          >
                            <span>4-Tier Evaluation Suite</span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                                expandedEval === proj.title ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                          {expandedEval === proj.title && (
                            <div className="mt-2.5 space-y-2.5 border-t border-slate-800/70 pt-2.5">
                              {proj.evalTiers.map((et) => (
                                <div key={et.tier} className="space-y-0.5 text-xs">
                                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                                    <span className="font-semibold text-slate-100">
                                      {et.tier} — {et.title}
                                    </span>
                                    {et.costNote && (
                                      <span className="font-mono text-[11px] tabular-nums text-sky-300">
                                        {et.costNote}
                                      </span>
                                    )}
                                  </div>
                                  <p className="leading-relaxed text-slate-300">{et.detail}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                      <p className="pt-1 text-xs font-medium text-sky-300/90">
                        {proj.stack.join(' · ')}
                      </p>
                    </article>
                  ))}
                </div>
              </>
            )}

            {islandMeta.id === 'archive' && (
              <div className="space-y-5">
                <p className="text-slate-300">
                  Enterprise platforms built with modular component systems, real-time server synchronization, and custom Microsoft Office integrations.
                </p>
                {ARCHIVE_CONTENT.map((proj) => (
                  <article
                    key={proj.title}
                    className="rounded-xl border border-slate-800 bg-[#0b1834]/75 p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-slate-50 leading-snug">
                        {proj.title}
                      </h3>
                      {proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open ${proj.title} product site`}
                          className="mt-1 inline-flex shrink-0 items-center gap-1 text-xs font-medium text-amber-300 hover:text-amber-200 whitespace-nowrap"
                        >
                          <span>{proj.liveLabel ?? 'Product Site'}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-sky-300/90">
                      {proj.role} · {proj.statusOrPeriod}
                    </p>
                    <p className="text-[13px] text-slate-300">{proj.summary}</p>
                    <ul className="space-y-1.5 text-[13px] text-slate-300">
                      {proj.highlights.map((item, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-cyan-400" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="pt-1 text-xs font-medium text-amber-300/90">
                      {proj.stack.join(' · ')}
                    </p>
                  </article>
                ))}
              </div>
            )}

            {islandMeta.id === 'signal' && (
              <div className="space-y-6">
                {/* Interactive Technical Stack Signal Nodes */}
                <section>
                  <h3 className="text-xs font-semibold tracking-wide text-amber-300">
                    Technical Signal Matrix
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-[#0a152e] p-1">
                    {SKILL_DOMAINS.map((domain) => {
                      const active = domain.id === selectedSkillDomain.id;
                      return (
                        <button
                          key={domain.id}
                          type="button"
                          onClick={() => setActiveSkillTab(domain.id)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                            active
                              ? 'bg-amber-400 text-slate-950 font-semibold'
                              : 'text-slate-300 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          {domain.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 rounded-xl border border-slate-800 bg-[#0b1834]/75 p-4">
                    <p className="text-xs font-semibold text-sky-300">{selectedSkillDomain.domain}</p>
                    <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-slate-200">
                      {selectedSkillDomain.items.map((skill) => (
                        <div key={skill} className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" aria-hidden="true" />
                          <span className="truncate">{skill}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                <div className="h-px bg-slate-800/90" />

                {/* Direct Contact Links & Resume */}
                <section className="space-y-3">
                  <h3 className="text-xs font-semibold tracking-wide text-amber-300">
                    Direct Channels
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={`mailto:${PROFILE.email}`}
                      className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0b1834]/75 px-3 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/50 hover:text-white"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                      <span className="truncate">Email</span>
                    </a>
                    <a
                      href={PROFILE.github}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0b1834]/75 px-3 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/50 hover:text-white"
                    >
                      <Github className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                      <span className="truncate">GitHub</span>
                    </a>
                    <a
                      href={PROFILE.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0b1834]/75 px-3 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/50 hover:text-white"
                    >
                      <Linkedin className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                      <span className="truncate">LinkedIn</span>
                    </a>
                    <a
                      href={PROFILE.phoneHref}
                      className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0b1834]/75 px-3 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/50 hover:text-white"
                    >
                      <Phone className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                      <span className="font-mono tabular-nums truncate">{PROFILE.phone}</span>
                    </a>
                  </div>

                  <a
                    href={PROFILE.resumeUrl}
                    download="Shivam_Singh_Resume.pdf"
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/75 px-4 py-2.5 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-700/80"
                  >
                    <Download className="h-3.5 w-3.5 text-sky-300" />
                    <span>Download Full Resume (PDF)</span>
                  </a>
                </section>

                <div className="h-px bg-slate-800/90" />

                {/* Interactive "Send a Signal" Form */}
                <section>
                  <h3 className="text-xs font-semibold tracking-wide text-amber-300">
                    Send a Signal
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {PROFILE.targetRoles} · Transmit a message directly to the lighthouse beacon.
                  </p>

                  {sentConfirmation ? (
                    <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-400/10 p-4 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                        <div>
                          <p className="font-semibold text-amber-200">Signal Transmitted</p>
                          <p className="mt-1 text-xs text-slate-200">
                            {sentConfirmation.viaEndpoint
                              ? 'Your message has been delivered and the lighthouse beacon pulsed across the sea.'
                              : 'The lighthouse beacon pulsed! Click below to dispatch your pre-filled email directly via your mail client.'}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {!sentConfirmation.viaEndpoint && (
                          <a
                            href={sentConfirmation.mailtoHref}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            <span>Open Email Client</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSentConfirmation(null);
                            setFormState((s) => ({ ...s, message: '' }));
                          }}
                          className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/5"
                        >
                          Send Another
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="mt-3 space-y-3">
                      <div>
                        <label htmlFor="sig-name" className="block text-xs font-medium text-slate-300">
                          Name
                        </label>
                        <input
                          id="sig-name"
                          type="text"
                          required
                          value={formState.name}
                          onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                          placeholder="Your name"
                          className="mt-1 w-full rounded-lg border border-slate-700/80 bg-[#0b1834] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label htmlFor="sig-email" className="block text-xs font-medium text-slate-300">
                          Email
                        </label>
                        <input
                          id="sig-email"
                          type="email"
                          required
                          value={formState.email}
                          onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                          placeholder="you@company.com"
                          className="mt-1 w-full rounded-lg border border-slate-700/80 bg-[#0b1834] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label htmlFor="sig-subject" className="block text-xs font-medium text-slate-300">
                          Subject / Role Type
                        </label>
                        <select
                          id="sig-subject"
                          value={formState.subject}
                          onChange={(e) => setFormState((s) => ({ ...s, subject: e.target.value }))}
                          className="mt-1 w-full rounded-lg border border-slate-700/80 bg-[#0b1834] px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                        >
                          <option value="Full Stack Engineer Role">Full Stack Engineer Role</option>
                          <option value="Applied Engineer Role">Applied Engineer Role</option>
                          <option value="Generative AI / LLM Architecture">Generative AI / LLM Architecture</option>
                          <option value="General Inquiry">General Inquiry</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="sig-message" className="block text-xs font-medium text-slate-300">
                          Message
                        </label>
                        <textarea
                          id="sig-message"
                          rows={3}
                          required
                          value={formState.message}
                          onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                          placeholder="Share role details, project scope, or a quick note..."
                          className="mt-1 w-full resize-none rounded-lg border border-slate-700/80 bg-[#0b1834] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                        />
                      </div>

                      {formError && (
                        <p className="text-xs text-rose-300" role="alert">
                          {formError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={sending}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                      >
                        <Send className="h-4 w-4" />
                        <span>{sending ? 'Sending Signal...' : 'Send a Signal'}</span>
                      </button>
                    </form>
                  )}
                </section>
              </div>
            )}
          </div>

          {/* Drawer Footer Navigation */}
          <div className="flex items-center justify-between border-t border-slate-800/90 px-6 py-3.5">
            <span className="text-xs text-slate-400">Next destination</span>
            <button
              type="button"
              onClick={() => onSailNext(nextIsland.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-800/60 px-3 py-1.5 text-xs font-semibold text-amber-300 transition-colors hover:border-amber-400/50 hover:bg-amber-400/10 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <span>Sail to {nextIsland.name}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
