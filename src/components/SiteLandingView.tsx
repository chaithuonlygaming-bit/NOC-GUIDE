import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Droplets,
  Flame,
  Globe,
  Loader2,
  Phone,
  Send,
  SlidersHorizontal,
  Square,
  Trees,
  Zap,
} from 'lucide-react';
import { WALLPAPERS } from '../data/presets';
import { INDIA_STATES, LANGUAGE_OPTIONS } from '../data/states';
import {
  ActiveTab,
  GroundedSource,
  LanguageCode,
  NocChatMessage,
  NocDomain,
  OfficialPortalRef,
  ThemeConfig,
} from '../types';
import { getSurfaceClasses, streamNocAsk } from '../utils/storage';

interface SiteLandingViewProps {
  config: ThemeConfig;
  selectedState: string;
  onStateChange: (state: string) => void;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onNavigate: (tab: ActiveTab) => void;
  onAskFromLanding: (prompt: string, domain?: NocDomain) => void;
  onOpenChecker: (domain?: NocDomain) => void;
  onOpenCustomizer: () => void;
  onSaveExchange: (userMsg: NocChatMessage, assistantMsg: NocChatMessage) => void;
}

const QUICK_DOUBTS: { domain: NocDomain; label: string; prompt: string }[] = [
  {
    domain: 'fire',
    label: 'Fire NOC staircase & water tank',
    prompt: 'What staircase width and fire water tank size are required for an 18m commercial building Fire NOC?',
  },
  {
    domain: 'environment',
    label: 'When is Environment Clearance needed?',
    prompt: 'What built-up area requires Environment Clearance and what green belt ratio is expected?',
  },
  {
    domain: 'pcb',
    label: 'Red / Orange / Green PCB category',
    prompt: 'How do I know if my business is Red, Orange, Green, or White category for Pollution Control Board CTE/CTO?',
  },
];

function safeExternalUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
    return null;
  } catch {
    return null;
  }
}

export const SiteLandingView: React.FC<SiteLandingViewProps> = ({
  config,
  selectedState,
  onStateChange,
  language,
  onLanguageChange,
  onNavigate,
  onAskFromLanding,
  onOpenChecker,
  onOpenCustomizer,
  onSaveExchange,
}) => {
  const [question, setQuestion] = useState('');
  const [domain, setDomain] = useState<NocDomain>('all');
  const [useWebSearch, setUseWebSearch] = useState(false);

  const [streaming, setStreaming] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState('');
  const [activeDomain, setActiveDomain] = useState<NocDomain>('all');
  const [answerText, setAnswerText] = useState('');
  const [answerSources, setAnswerSources] = useState<GroundedSource[]>([]);
  const [answerPortals, setAnswerPortals] = useState<OfficialPortalRef[]>([]);
  const [answerMeta, setAnswerMeta] = useState<{ mode: 'quick' | 'web'; cached: boolean } | null>(
    null
  );
  const [answerOutOfScope, setAnswerOutOfScope] = useState(false);
  const [answerError, setAnswerError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const surface = getSurfaceClasses(config);
  const brandName = config.displayName.trim() || 'Chaithu';
  const isDark = config.colorMode === 'dark';

  const heroImage =
    isDark
      ? WALLPAPERS.find((w) => w.id === 'obsidian-desk') ?? WALLPAPERS[0]
      : WALLPAPERS.find((w) => w.id === 'minimal-studio') ?? WALLPAPERS[2];

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  };

  const askInline = async (promptOverride?: string, domainOverride?: NocDomain) => {
    const cleaned = (promptOverride ?? question).trim();
    const targetDomain = domainOverride ?? domain;
    if (!cleaned) return;

    // Cancel any previous in-flight request cleanly
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setDomain(targetDomain);
    setActiveQuestion(cleaned);
    setActiveDomain(targetDomain);
    setAnswerText('');
    setAnswerSources([]);
    setAnswerPortals([]);
    setAnswerMeta(null);
    setAnswerOutOfScope(false);
    setAnswerError(null);
    setStreaming(true);
    setQuestion('');

    let accumulated = '';
    let collectedSources: GroundedSource[] = [];
    let collectedPortals: OfficialPortalRef[] = [];
    let isOutOfScope = false;
    let resolvedMeta: { mode: 'quick' | 'web'; cached: boolean } = {
      mode: useWebSearch ? 'web' : 'quick',
      cached: false,
    };

    try {
      await streamNocAsk(
        {
          question: cleaned,
          domain: targetDomain,
          jurisdiction: selectedState,
          language,
          useWebSearch,
          history: [],
        },
        {
          onMeta: (meta) => {
            resolvedMeta = { mode: meta.mode, cached: meta.cached };
            setAnswerMeta(resolvedMeta);
            if (Array.isArray(meta.officialPortals) && meta.officialPortals.length > 0) {
              collectedPortals = meta.officialPortals;
              setAnswerPortals(meta.officialPortals);
            }
          },
          onDelta: (chunk) => {
            accumulated += chunk;
            setAnswerText(accumulated);
          },
          onSources: (sources) => {
            collectedSources = sources;
            setAnswerSources(sources);
          },
          onDone: (info) => {
            isOutOfScope = info.outOfScope;
            setAnswerOutOfScope(info.outOfScope);
            if (info.outOfScope) {
              accumulated = 'Coming soon';
              collectedSources = [];
              collectedPortals = [];
              setAnswerText('Coming soon');
              setAnswerSources([]);
              setAnswerPortals([]);
            } else if (Array.isArray(info.officialPortals)) {
              collectedPortals = info.officialPortals;
              setAnswerPortals(info.officialPortals);
            }
          },
        },
        controller.signal
      );

      if (accumulated.trim() && !isOutOfScope) {
        const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        onSaveExchange(
          {
            id: `msg-u-${Date.now()}`,
            role: 'user',
            text: cleaned,
            domain: targetDomain,
            timestamp: ts,
          },
          {
            id: `msg-a-${Date.now() + 1}`,
            role: 'assistant',
            text: accumulated.trim(),
            domain: targetDomain,
            sources: collectedSources,
            officialPortals: collectedPortals,
            timestamp: ts,
            outOfScope: false,
            mode: resolvedMeta.mode,
            cached: resolvedMeta.cached,
          }
        );
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Unable to get an answer right now.';
      setAnswerError(message);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setStreaming(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void askInline();
  };

  const validSources = answerSources
    .map((s) => ({ title: s.title, url: safeExternalUrl(s.url) }))
    .filter((s): s is { title: string; url: string } => s.url !== null);

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 sm:py-12 space-y-14">
      {/* 1. Question-First Hero: Type Any Doubt & Get a Quick Tailored Answer Right Here */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="space-y-3">
            <p className={`text-xs font-medium tracking-wide ${surface.textSecondary}`}>
              Free · Unlimited · Fire Safety, Environment &amp; Pollution Control Boards
            </p>
            <h1
              className={`font-display font-semibold tracking-tight leading-[1.08] text-balance ${surface.textPrimary}`}
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.35rem)' }}
            >
              Type your NOC question or doubt. Get a quick, tailored answer.
            </h1>
            <p className={`text-sm sm:text-base leading-relaxed max-w-2xl ${surface.textSecondary}`}>
              Ask directly about Fire NOC rules, Environment Clearance, or Pollution Control
              Board CTE/CTO norms—and get clear standards, flaws to watch, and how to modify your
              data.
            </p>
          </div>

          {/* Primary Instant Question Box */}
          <form
            onSubmit={handleSubmit}
            className={`p-5 app-radius space-y-4 ${surface.panel}`}
          >
            {/* Topic selector row + State & Language */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All Three' },
                    { id: 'fire', label: 'Fire NOC' },
                    { id: 'environment', label: 'Environment' },
                    { id: 'pcb', label: 'PCB' },
                  ] as { id: NocDomain; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDomain(opt.id)}
                    className={`px-3 py-1.5 text-xs font-medium app-radius-sm transition-colors whitespace-nowrap shrink-0 ${
                      domain === opt.id ? 'accent-bg' : `${surface.panelMuted} ${surface.textPrimary}`
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Select state or baseline"
                  value={selectedState}
                  onChange={(e) => onStateChange(e.target.value)}
                  className={`px-2.5 py-1.5 text-xs app-radius-sm outline-none max-w-[160px] ${surface.input}`}
                >
                  {INDIA_STATES.map((st) => (
                    <option
                      key={st}
                      value={st}
                      className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100"
                    >
                      {st}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Select language"
                  value={language}
                  onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                  className={`px-2.5 py-1.5 text-xs app-radius-sm outline-none ${surface.input}`}
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option
                      key={opt.code}
                      value={opt.code}
                      className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Question Input */}
            <div className="space-y-2.5">
              <label htmlFor="hero-noc-question" className="sr-only">
                Type your Fire, Environment, or Pollution Control Board question or doubt
              </label>
              <textarea
                id="hero-noc-question"
                rows={2}
                maxLength={20000}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void askInline();
                  }
                }}
                placeholder="Type your question or doubt here... (e.g., How wide should a staircase be for a 18m building Fire NOC?)"
                className={`w-full px-4 py-3 text-sm sm:text-base leading-relaxed app-radius-sm outline-none resize-none ${surface.input}`}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setUseWebSearch((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium app-radius-sm transition-colors whitespace-nowrap shrink-0 ${
                    useWebSearch ? 'accent-bg' : `${surface.panelMuted} ${surface.textSecondary}`
                  }`}
                >
                  {useWebSearch ? (
                    <>
                      <Globe className="h-3.5 w-3.5" />
                      <span>Official Portal Search ON</span>
                    </>
                  ) : (
                    <>
                      <Zap className="h-3.5 w-3.5" />
                      <span>Quick Mode (Fastest)</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  {streaming && (
                    <button
                      type="button"
                      onClick={handleStop}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium app-radius-sm whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
                    >
                      <Square className="h-3 w-3 fill-current" />
                      <span>Stop</span>
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={!question.trim()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium app-radius-sm accent-bg disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {streaming ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span>Get Answer</span>
                  </button>
                </div>
              </div>
            </div>

            {/* One-tap example doubts */}
            {!activeQuestion && (
              <div className={`pt-3 border-t ${surface.border} flex flex-wrap items-center gap-2`}>
                <span className={`text-[11px] font-medium ${surface.textMuted}`}>Try asking:</span>
                {QUICK_DOUBTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => void askInline(item.prompt, item.domain)}
                    className={`px-2.5 py-1 text-xs app-radius-sm transition-colors ${surface.panelMuted} ${surface.textSecondary}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* Live Inline Tailored Answer Panel */}
          {(activeQuestion || answerText || answerError) && (
            <div className={`p-6 app-radius space-y-4 ${surface.panel}`}>
              <div className={`flex flex-wrap items-start justify-between gap-3 pb-3 border-b ${surface.border}`}>
                <div className="space-y-1 min-w-0">
                  <div className={`text-xs font-medium ${surface.textMuted}`}>
                    Your question
                    {answerMeta && !answerOutOfScope
                      ? ` · ${answerMeta.mode === 'web' ? 'Web-verified' : 'Quick answer'}${
                          answerMeta.cached ? ' · Instant' : ''
                        }`
                      : answerOutOfScope
                        ? ' · Upcoming topic'
                        : ''}
                  </div>
                  <p className={`text-sm font-medium ${surface.textPrimary}`}>{activeQuestion}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleStop();
                    setActiveQuestion('');
                    setAnswerText('');
                    setAnswerSources([]);
                    setAnswerPortals([]);
                    setAnswerOutOfScope(false);
                    setAnswerError(null);
                    setAnswerMeta(null);
                  }}
                  className={`text-xs whitespace-nowrap shrink-0 transition-colors ${surface.textMutedHover}`}
                >
                  Clear
                </button>
              </div>

              {answerError ? (
                <div className="p-3.5 app-radius-sm bg-rose-500/15 border border-rose-500/40 text-sm text-rose-700 dark:text-rose-200">
                  {answerError}
                </div>
              ) : answerOutOfScope ? (
                <div className="space-y-1.5 py-1">
                  <p className={`font-display text-xl font-semibold ${surface.textPrimary}`}>
                    Coming soon
                  </p>
                  <p className={`text-xs leading-relaxed ${surface.textMuted}`}>
                    This portal currently answers questions on Fire Safety &amp; Fire NOC,
                    Environment Clearance, and Pollution Control Board (PCB) standards.
                  </p>
                </div>
              ) : (
                <div className={`text-sm leading-relaxed whitespace-pre-wrap break-words ${surface.textPrimary}`}>
                  {answerText || (
                    <span className={`inline-flex items-center gap-2 text-xs ${surface.textMuted}`}>
                      <Loader2 className="h-3.5 w-3.5 animate-spin accent-text" />
                      <span>
                        {useWebSearch
                          ? 'Checking official portals & related sites...'
                          : 'Thinking (2–3s)...'}
                      </span>
                    </span>
                  )}
                  {streaming && answerText && (
                    <span className="inline-block ml-1 h-4 w-1.5 align-middle bg-current opacity-60 animate-pulse" />
                  )}
                </div>
              )}

              {!answerOutOfScope && validSources.length > 0 && (
                <div className={`pt-3 border-t ${surface.border} space-y-1.5`}>
                  <div className={`text-[11px] font-medium ${surface.textMuted}`}>
                    Verified web citations
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {validSources.map((src, idx) => (
                      <a
                        key={`${src.url}-${idx}`}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline max-w-[260px] truncate ${surface.textSecondary}`}
                      >
                        <span className="truncate">{src.title || src.url}</span>
                        <ArrowUpRight className="h-3 w-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {!answerOutOfScope && answerPortals.length > 0 && (
                <div className={`pt-3 border-t ${surface.border} space-y-1.5`}>
                  <div className={`text-[11px] font-medium ${surface.textMuted}`}>
                    Official central &amp; state board portals referenced
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {answerPortals.map((portal) => {
                      const safeUrl = safeExternalUrl(portal.url);
                      if (!safeUrl) return null;
                      return (
                        <a
                          key={`${portal.authority}-${portal.url}`}
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline max-w-[300px] truncate ${surface.textSecondary}`}
                        >
                          <span className="truncate">
                            {portal.scope} · {portal.authority}
                          </span>
                          <ArrowUpRight className="h-3 w-3 shrink-0" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {!answerOutOfScope && !answerError && (
                <div className={`pt-3 border-t ${surface.border} flex flex-wrap items-center gap-3`}>
                  <button
                    type="button"
                    onClick={() => onNavigate('agent')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
                  >
                    <span>Ask Follow-up in Full Chat</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenChecker(activeDomain)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium app-radius-sm whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
                  >
                    <span>Audit My Data Against Standards</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right visual department quick-picker */}
        <div
          className={`lg:col-span-4 relative overflow-hidden app-radius border min-h-[340px] flex flex-col justify-end ${surface.border}`}
          style={{ backgroundImage: heroImage.fallbackGradient }}
        >
          <img
            src={heroImage.src}
            alt="Minimal studio workspace for compliance reviews"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/25" />

          <div className="relative z-10 p-6 space-y-4">
            <div className="text-xs font-medium text-white/75">
              Strictly focused on three departments
            </div>
            <div className="divide-y divide-white/15 border-t border-white/15">
              <button
                type="button"
                onClick={() => onOpenChecker('fire')}
                className="flex w-full items-center justify-between py-3 text-left text-white transition-opacity hover:opacity-85"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  <Flame className="h-4 w-4 text-amber-400 shrink-0" />
                  <span>01. Fire Safety &amp; Fire NOC</span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-white/70 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onOpenChecker('environment')}
                className="flex w-full items-center justify-between py-3 text-left text-white transition-opacity hover:opacity-85"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  <Trees className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>02. Environment Clearance</span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-white/70 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onOpenChecker('pcb')}
                className="flex w-full items-center justify-between py-3 text-left text-white transition-opacity hover:opacity-85"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  <Droplets className="h-4 w-4 text-sky-400 shrink-0" />
                  <span>03. Pollution Control Board (PCB)</span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-white/70 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Clear 4-Column Highlights Strip */}
      <section className={`grid grid-cols-2 lg:grid-cols-4 gap-6 p-6 app-radius ${surface.panel}`}>
        <div className="space-y-1">
          <div className={`font-display text-2xl font-semibold tabular-nums ${surface.textPrimary}`}>
            Instant
          </div>
          <p className={`text-xs leading-relaxed ${surface.textMuted}`}>
            Streaming quick answers right on home
          </p>
        </div>
        <div className="space-y-1">
          <div className={`font-display text-2xl font-semibold ${surface.textPrimary}`}>
            Unlimited
          </div>
          <p className={`text-xs leading-relaxed ${surface.textMuted}`}>
            Free public chat with no message cap
          </p>
        </div>
        <div className="space-y-1">
          <div className={`font-display text-2xl font-semibold ${surface.textPrimary}`}>
            Data Audit
          </div>
          <p className={`text-xs leading-relaxed ${surface.textMuted}`}>
            Flags flaws &amp; suggests exact fixes
          </p>
        </div>
        <div className="space-y-1">
          <div className={`font-display text-2xl font-semibold ${surface.textPrimary}`}>
            All India
          </div>
          <p className={`text-xs leading-relaxed ${surface.textMuted}`}>
            State portals &amp; national baseline norms
          </p>
        </div>
      </section>

      {/* 3. Three Regulatory Areas Covered */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className={`font-display text-2xl sm:text-3xl font-semibold tracking-tight ${surface.textPrimary}`}>
              Three Regulatory Areas Covered
            </h2>
            <p className={`text-sm ${surface.textSecondary}`}>
              Answers draw from official boards and trusted topic-related sites. Other topics show &ldquo;Coming soon&rdquo;.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('portals')}
            className={`text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${surface.textMutedHover}`}
          >
            <span>Browse state portals</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          <article className={`lg:col-span-2 p-7 app-radius flex flex-col justify-between gap-6 ${surface.panel}`}>
            <div className="space-y-3">
              <div className={`text-xs font-medium ${surface.textMuted}`}>
                01. Fire Safety &amp; Fire Department NOC
              </div>
              <h3 className={`font-display text-2xl font-semibold tracking-tight ${surface.textPrimary}`}>
                Verify building fire safety specs before submission
              </h3>
              <p className={`text-sm leading-relaxed max-w-xl ${surface.textSecondary}`}>
                Compare building height, setbacks, staircase widths, exit travel distances,
                underground and terrace fire water tanks, hydrants, pumps, and automatic
                sprinklers against National Building Code Part 4 and state fire service rules.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onOpenChecker('fire')}
                className="px-4 py-2 text-xs font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
              >
                Check Fire Data
              </button>
              <button
                type="button"
                onClick={() =>
                  onAskFromLanding(
                    'What are the key NBC Part 4 requirements and documents needed for a Fire NOC?',
                    'fire'
                  )
                }
                className={`px-4 py-2 text-xs font-medium app-radius-sm whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
              >
                Ask Fire NOC Rules
              </button>
            </div>
          </article>

          <article className={`lg:col-span-1 p-7 app-radius flex flex-col justify-between gap-6 ${surface.panel}`}>
            <div className="space-y-3">
              <div className={`text-xs font-medium ${surface.textMuted}`}>
                02. Environment Clearance
              </div>
              <h3 className={`font-display text-xl font-semibold tracking-tight ${surface.textPrimary}`}>
                Screen EIA norms &amp; green compliance
              </h3>
              <p className={`text-sm leading-relaxed ${surface.textSecondary}`}>
                Review Category A/B screening thresholds, green belt percentage, STP sizing,
                rainwater harvesting pits, and solid waste plans for MoEFCC / SEIAA filing.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onOpenChecker('environment')}
                className={`px-4 py-2 text-xs font-medium app-radius-sm whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
              >
                Check Environment Data
              </button>
            </div>
          </article>

          <article className={`lg:col-span-3 p-7 app-radius grid grid-cols-1 lg:grid-cols-12 gap-6 items-center ${surface.panel}`}>
            <div className="lg:col-span-7 space-y-3">
              <div className={`text-xs font-medium ${surface.textMuted}`}>
                03. Pollution Control Board (PCB) NOC
              </div>
              <h3 className={`font-display text-2xl font-semibold tracking-tight ${surface.textPrimary}`}>
                Check CTE / CTO category, effluent &amp; emission limits
              </h3>
              <p className={`text-sm leading-relaxed ${surface.textSecondary}`}>
                Validate Red, Orange, Green, or White industry classification, wastewater
                parameters (pH, BOD, COD, TSS, oil &amp; grease), ETP / ZLD readiness, stack
                height, DG acoustic enclosures, and hazardous waste handling norms before filing
                with CPCB or your State Pollution Control Board.
              </p>
            </div>
            <div className={`lg:col-span-5 flex flex-col gap-3 lg:pl-6 lg:border-l ${surface.border}`}>
              <div className={`text-xs leading-relaxed ${surface.textMuted}`}>
                pH, BOD, COD &amp; TSS discharge checks · Stack height &amp; PM/SO2/NOx norms ·
                Hazardous &amp; e-waste records
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenChecker('pcb')}
                  className="px-4 py-2 text-xs font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
                >
                  Check PCB Data
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAskFromLanding(
                      'How do I check whether my unit falls under Red, Orange, Green, or White category for PCB CTE/CTO?',
                      'pcb'
                    )
                  }
                  className={`px-4 py-2 text-xs font-medium app-radius-sm whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
                >
                  Ask PCB Categories
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 4. Compact Tools Row */}
      <section className={`p-7 app-radius flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${surface.panel}`}>
        <div className="space-y-1">
          <h2 className={`font-display text-xl font-semibold tracking-tight ${surface.textPrimary}`}>
            Have full client or building specs to check?
          </h2>
          <p className={`text-sm ${surface.textSecondary}`}>
            Upload a PDF/image or paste measurements in Data Checker for a full compliance audit and fix list.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenChecker('all')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
          >
            <span>Open Data Checker</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenCustomizer}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium app-radius-sm whitespace-nowrap shrink-0 transition-colors ${surface.panelMuted} ${surface.textPrimary}`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Customize Look</span>
          </button>
        </div>
      </section>

      {/* Quiet Website Footer Mirror */}
      <div className={`pt-8 border-t ${surface.border} flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs ${surface.textMuted}`}>
        <div className="space-y-1.5">
          <div>
            <span className={`font-display font-semibold text-sm ${surface.textPrimary}`}>
              {brandName}
            </span>
            <span className="mx-2">·</span>
            <span>Public Fire, Environment &amp; PCB NOC Advisory</span>
          </div>
          <a
            href="tel:9160870203"
            className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors tabular-nums ${surface.textMutedHover}`}
          >
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span>Contact: 9160870203</span>
          </a>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <button type="button" onClick={() => onNavigate('agent')} className={surface.textMutedHover}>
            NOC Agent
          </button>
          <button type="button" onClick={() => onNavigate('checker')} className={surface.textMutedHover}>
            Data Checker
          </button>
          <button type="button" onClick={() => onNavigate('portals')} className={surface.textMutedHover}>
            State Portals
          </button>
          <button type="button" onClick={() => onNavigate('background')} className={surface.textMutedHover}>
            Background
          </button>
          <button type="button" onClick={() => onNavigate('interface')} className={surface.textMutedHover}>
            Interface
          </button>
          <button type="button" onClick={() => onNavigate('notes')} className={surface.textMutedHover}>
            Personal Hub
          </button>
        </div>
      </div>
    </div>
  );
};
