import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Droplets,
  Flame,
  Globe,
  Loader2,
  Phone,
  RefreshCw,
  Send,
  Square,
  Trash2,
  Trees,
  X,
  Zap,
} from 'lucide-react';
import { INDIA_STATES, LANGUAGE_OPTIONS } from '../data/states';
import {
  GroundedSource,
  LanguageCode,
  NocChatMessage,
  NocDomain,
  OfficialPortalRef,
  ThemeConfig,
} from '../types';
import {
  FriendlyErrorInfo,
  getSurfaceClasses,
  streamNocAsk,
  toFriendlyError,
} from '../utils/storage';

interface SiteLandingViewProps {
  config: ThemeConfig;
  selectedState: string;
  onStateChange: (state: string) => void;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  messages: NocChatMessage[];
  onMessagesChange: (messages: NocChatMessage[]) => void;
  onOpenChecker: (domain?: NocDomain) => void;
  pendingQuery?: { prompt: string; domain: NocDomain; id: number } | null;
  onPendingQueryHandled?: () => void;
}

const TAB_CONFIG: Record<
  NocDomain,
  {
    label: string;
    scopeNote: string;
    placeholder: string;
    examples: { label: string; prompt: string }[];
  }
> = {
  all: {
    label: 'All & Construction',
    scopeNote:
      'Answers all doubts across Fire NOC, Environment Clearance, PCB, buildings, and general construction.',
    placeholder:
      'Ask any doubt here... (Fire NOC, Environment Clearance, PCB, building permissions, setbacks, FSI, or construction)',
    examples: [
      {
        label: 'Building setbacks, FSI & OC',
        prompt:
          'What are the general setback, FSI/FAR, parking, and Occupancy Certificate rules before constructing a commercial or residential building?',
      },
      {
        label: 'Construction dust & C&D waste',
        prompt:
          'What pollution, dust control, noise, and C&D waste precautions are mandatory during building construction?',
      },
      {
        label: 'Concrete curing & site safety',
        prompt:
          'What concrete curing period and basic worker safety measures should be followed on a house construction site?',
      },
    ],
  },
  fire: {
    label: 'Fire NOC',
    scopeNote: 'Strictly answers Fire Safety & Fire NOC doubts only.',
    placeholder:
      'Ask only Fire Safety & Fire NOC doubts... (e.g., staircase width, hydrants, sprinklers, water tank, NOC renewal)',
    examples: [
      {
        label: 'Staircase & water tank size',
        prompt:
          'What staircase width and fire water tank size are required for an 18m commercial building Fire NOC?',
      },
      {
        label: 'Sprinkler & alarm norms',
        prompt:
          'When are automatic sprinklers, smoke detectors, and wet risers mandatory under NBC Part 4?',
      },
      {
        label: 'Provisional vs Final Fire NOC',
        prompt:
          'What is the difference between Provisional Fire NOC and Final Fire NOC, and how long is it valid?',
      },
    ],
  },
  environment: {
    label: 'Environment',
    scopeNote: 'Strictly answers Environment Clearance doubts only.',
    placeholder:
      'Ask only Environment Clearance doubts... (e.g., EIA Category A/B, built-up area threshold, green belt, PARIVESH)',
    examples: [
      {
        label: 'Built-up area threshold',
        prompt:
          'What built-up area requires Environment Clearance under EIA Notification 2006 and what green belt ratio is expected?',
      },
      {
        label: 'Category A vs B1 vs B2',
        prompt:
          'How are projects classified into Category A, B1, and B2 for SEIAA or MoEFCC Environment Clearance?',
      },
      {
        label: 'PARIVESH filing documents',
        prompt:
          'What key forms and studies (Form 1, Form 1A, EMP) are required for PARIVESH Environment Clearance?',
      },
    ],
  },
  pcb: {
    label: 'PCB',
    scopeNote: 'Strictly answers Pollution Control Board (PCB) doubts only.',
    placeholder:
      'Ask only PCB doubts... (e.g., Red/Orange/Green category, CTE/CTO, BOD/COD limits, ETP/ZLD, stack height)',
    examples: [
      {
        label: 'Red / Orange / Green category',
        prompt:
          'How do I know if my business is Red, Orange, Green, or White category for Pollution Control Board CTE/CTO?',
      },
      {
        label: 'Effluent & ETP limits',
        prompt:
          'What are the standard CPCB effluent discharge limits for pH, BOD, COD, TSS, and Oil & Grease?',
      },
      {
        label: 'DG set stack & noise rules',
        prompt:
          'What stack height and acoustic enclosure standards apply to diesel generator (DG) sets under PCB norms?',
      },
    ],
  },
};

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
  messages,
  onMessagesChange,
  onOpenChecker,
  pendingQuery,
  onPendingQueryHandled,
}) => {
  const [question, setQuestion] = useState('');
  const [domain, setDomain] = useState<NocDomain>('all');
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<FriendlyErrorInfo | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const lastRequestRef = useRef<{ prompt: string; domain: NocDomain } | null>(null);
  const handledQueryIdRef = useRef<number | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const doubtsSectionRef = useRef<HTMLElement | null>(null);

  const surface = getSurfaceClasses(config);
  const brandName = config.displayName.trim() || 'Chaithu';
  const activeTabInfo = TAB_CONFIG[domain];

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (messages.length > 0 && streaming) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, streaming]);

  useEffect(() => {
    if (pendingQuery && pendingQuery.id !== handledQueryIdRef.current) {
      handledQueryIdRef.current = pendingQuery.id;
      setDomain(pendingQuery.domain);
      doubtsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      void askInline(pendingQuery.prompt, pendingQuery.domain);
      onPendingQueryHandled?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuery]);

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  };

  const askInline = async (promptOverride?: string, domainOverride?: NocDomain) => {
    const cleaned = (promptOverride ?? question).trim();
    const targetDomain = domainOverride ?? domain;
    if (!cleaned) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    lastRequestRef.current = { prompt: cleaned, domain: targetDomain };
    setDomain(targetDomain);
    setError(null);
    setQuestion('');

    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: NocChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      text: cleaned,
      domain: targetDomain,
      timestamp: ts,
    };
    const botId = `msg-a-${Date.now() + 1}`;
    const placeholderBot: NocChatMessage = {
      id: botId,
      role: 'assistant',
      text: '',
      domain: targetDomain,
      sources: [],
      officialPortals: [],
      timestamp: ts,
      mode: useWebSearch ? 'web' : 'quick',
    };

    const history = messages
      .filter((m) => !m.isError && !m.outOfScope && m.domain === targetDomain && m.text.trim())
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    const baseMessages = [...messages, userMsg];
    onMessagesChange([...baseMessages, placeholderBot]);
    setStreaming(true);

    let accumulated = '';
    let collectedSources: GroundedSource[] = [];
    let collectedPortals: OfficialPortalRef[] = [];
    let isOutOfScope = false;
    let resolvedMeta: { mode: 'quick' | 'web'; cached: boolean } = {
      mode: useWebSearch ? 'web' : 'quick',
      cached: false,
    };

    const syncBot = (overrides?: Partial<NocChatMessage>) => {
      onMessagesChange([
        ...baseMessages,
        {
          ...placeholderBot,
          text: accumulated,
          sources: collectedSources,
          officialPortals: collectedPortals,
          outOfScope: isOutOfScope,
          mode: resolvedMeta.mode,
          cached: resolvedMeta.cached,
          ...overrides,
        },
      ]);
    };

    try {
      await streamNocAsk(
        {
          question: cleaned,
          domain: targetDomain,
          jurisdiction: selectedState,
          language,
          useWebSearch,
          history,
        },
        {
          onMeta: (meta) => {
            resolvedMeta = { mode: meta.mode, cached: meta.cached };
            if (Array.isArray(meta.officialPortals) && meta.officialPortals.length > 0) {
              collectedPortals = meta.officialPortals;
            }
            syncBot();
          },
          onDelta: (chunk) => {
            accumulated += chunk;
            syncBot();
          },
          onSources: (sources) => {
            collectedSources = sources;
            syncBot();
          },
          onDone: (info) => {
            isOutOfScope = info.outOfScope;
            if (info.outOfScope) {
              accumulated = 'Coming soon';
              collectedSources = [];
              collectedPortals = [];
            } else if (Array.isArray(info.officialPortals)) {
              collectedPortals = info.officialPortals;
            }
            syncBot();
          },
        },
        controller.signal
      );

      syncBot({
        text: isOutOfScope ? 'Coming soon' : accumulated.trim() || 'No response received.',
        outOfScope: isOutOfScope,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (!accumulated.trim()) {
          onMessagesChange(baseMessages);
        }
        return;
      }
      const friendly = toFriendlyError(err, 'checker');
      setError(friendly);
      syncBot({
        text: `${friendly.message}\n\nWhy it happened: ${friendly.reason}\nHow to rectify: ${friendly.howToFix}`,
        isError: true,
        sources: [],
      });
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

  const renderSources = (sources?: GroundedSource[]) => {
    if (!sources || sources.length === 0) return null;
    const validSources = sources
      .map((s) => ({ title: s.title, url: safeExternalUrl(s.url) }))
      .filter((s): s is { title: string; url: string } => s.url !== null);
    if (validSources.length === 0) return null;

    return (
      <div className={`mt-3 pt-3 border-t ${surface.border} space-y-1.5`}>
        <div className={`text-[11px] font-medium ${surface.textMuted}`}>Verified web citations</div>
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
    );
  };

  const renderPortals = (portals?: OfficialPortalRef[]) => {
    if (!portals || portals.length === 0) return null;
    const valid = portals
      .map((p) => ({ ...p, safeUrl: safeExternalUrl(p.url) }))
      .filter((p): p is OfficialPortalRef & { safeUrl: string } => p.safeUrl !== null);
    if (valid.length === 0) return null;

    return (
      <div className={`mt-3 pt-3 border-t ${surface.border} space-y-1.5`}>
        <div className={`text-[11px] font-medium ${surface.textMuted}`}>
          Official central &amp; state board portals referenced
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {valid.map((portal) => (
            <a
              key={`${portal.authority}-${portal.url}`}
              href={portal.safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline max-w-[300px] truncate ${surface.textSecondary}`}
            >
              <span className="truncate">
                {portal.scope} · {portal.authority}
              </span>
              <ArrowUpRight className="h-3 w-3 shrink-0" />
            </a>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 sm:py-12 space-y-14">
      {/* 1. Doubts Section: Fire, Environment, PCB, Building & General Construction */}
      <section ref={doubtsSectionRef} className="space-y-6">
        <div className="space-y-6">
          <div className="space-y-3">
            <p className={`text-xs font-medium tracking-wide ${surface.textSecondary}`}>
              Fire Safety · Environment · Pollution Control Board · Buildings &amp; Construction
            </p>
            <h1
              className={`font-display font-semibold tracking-tight leading-[1.08] text-balance ${surface.textPrimary}`}
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.35rem)' }}
            >
              Ask any Fire, Environment, PCB NOC, or building doubt.
            </h1>
            <p className={`text-sm sm:text-base leading-relaxed max-w-2xl ${surface.textSecondary}`}>
              Get quick answers on Fire Safety &amp; Fire NOC, Environment Clearance, Pollution
              Control Board (PCB), and general questions about buildings, permissions, setbacks,
              FSI, occupancy certificates, or any construction work.
            </p>
          </div>

          {/* Primary Doubts Box */}
          <form onSubmit={handleSubmit} className={`p-5 app-radius space-y-4 ${surface.panel}`}>
            {/* Topic selector row + State & Language */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All & Construction' },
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
                  className={`px-2.5 py-1.5 text-xs app-radius-sm outline-none max-w-[175px] ${surface.input}`}
                >
                  {INDIA_STATES.map((st) => (
                    <option key={st} value={st} className="bg-slate-900 text-slate-100">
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
                    <option key={opt.code} value={opt.code} className="bg-slate-900 text-slate-100">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Active Box Scope Note */}
            <p className={`text-xs ${surface.textMuted}`}>
              <span className={`font-semibold ${surface.textPrimary}`}>{activeTabInfo.label}:</span>{' '}
              {activeTabInfo.scopeNote}
            </p>

            {/* Question Input */}
            <div className="space-y-2.5">
              <label htmlFor="hero-noc-question" className="sr-only">
                Type your doubt for {activeTabInfo.label}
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
                placeholder={activeTabInfo.placeholder}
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

            {error && (
              <div className="p-4 app-radius-sm bg-amber-500/10 border border-amber-500/35 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    <div className="space-y-1.5">
                      <p className={`font-semibold text-sm ${surface.textPrimary}`}>
                        {error.message}
                      </p>
                      <p className={surface.textSecondary}>
                        <span className={`font-semibold ${surface.textPrimary}`}>
                          Why it happened:
                        </span>{' '}
                        {error.reason}
                      </p>
                      <p className={surface.textSecondary}>
                        <span className={`font-semibold ${surface.textPrimary}`}>
                          How to rectify:
                        </span>{' '}
                        {error.howToFix}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setError(null)}
                    aria-label="Dismiss notice"
                    className={`p-1 app-radius-sm transition-colors ${surface.textMutedHover}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {lastRequestRef.current && (
                  <div className="pl-6">
                    <button
                      type="button"
                      onClick={() => {
                        const last = lastRequestRef.current;
                        if (last) void askInline(last.prompt, last.domain);
                      }}
                      disabled={streaming}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium app-radius-sm transition-colors ${surface.panelMuted} ${surface.textPrimary}`}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Retry Question</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* One-tap example doubts tailored to the active tab */}
            <div className={`pt-3 border-t ${surface.border} flex flex-wrap items-center gap-2`}>
              <span className={`text-[11px] font-medium inline-flex items-center gap-1 ${surface.textMuted}`}>
                <Building2 className="h-3 w-3" />
                <span>Try asking ({activeTabInfo.label}):</span>
              </span>
              {activeTabInfo.examples.map((item) => (
                <button
                  key={`${domain}-${item.label}`}
                  type="button"
                  onClick={() => void askInline(item.prompt, domain)}
                  className={`px-2.5 py-1 text-xs app-radius-sm transition-colors ${surface.panelMuted} ${surface.textSecondary}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </form>

          {/* Inline Doubts & Follow-up Conversation Panel */}
          {messages.length > 0 && (
            <div className={`p-6 app-radius space-y-4 ${surface.panel}`}>
              <div className={`flex items-center justify-between gap-3 pb-3 border-b ${surface.border}`}>
                <span className={`text-xs font-semibold ${surface.textPrimary}`}>
                  Answers &amp; Follow-up Doubts ({Math.ceil(messages.length / 2)})
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenChecker(domain)}
                    className="inline-flex items-center gap-1 text-xs font-medium accent-text hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>Check Project Data</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleStop();
                      onMessagesChange([]);
                      setError(null);
                    }}
                    className={`inline-flex items-center gap-1 text-xs whitespace-nowrap shrink-0 transition-colors ${surface.textMutedHover}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4 max-h-[520px] overflow-y-auto pr-1">
                {messages.map((msg, idx) => {
                  const isStreamingThis =
                    streaming &&
                    idx === messages.length - 1 &&
                    msg.role === 'assistant' &&
                    !msg.isError;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[92%] sm:max-w-[85%] p-4 app-radius-sm text-sm leading-relaxed ${
                          msg.role === 'user'
                            ? 'accent-bg'
                            : msg.isError
                              ? `bg-amber-500/10 border border-amber-500/35 ${surface.textPrimary}`
                              : `${surface.panelMuted} ${surface.textPrimary}`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 mb-1.5 text-[11px] opacity-80">
                          <span className="font-medium">
                            {TAB_CONFIG[msg.domain]?.label || 'All & Construction'} ·{' '}
                            {msg.role === 'user'
                              ? 'Your Doubt'
                              : msg.isError
                                ? 'Service Notice'
                                : msg.outOfScope
                                  ? 'Upcoming Topic'
                                  : msg.mode === 'web'
                                    ? 'Web-verified Answer'
                                    : msg.cached
                                      ? 'Instant Answer'
                                      : 'Answer'}
                          </span>
                          <span className="tabular-nums">{msg.timestamp}</span>
                        </div>
                        <div className="whitespace-pre-wrap break-words">
                          {msg.text ||
                            (isStreamingThis ? (
                              <span
                                className={`inline-flex items-center gap-2 text-xs ${surface.textMuted}`}
                              >
                                <Loader2 className="h-3.5 w-3.5 animate-spin accent-text" />
                                <span>
                                  {useWebSearch
                                    ? 'Checking official portals & building references...'
                                    : 'Thinking (2–3s)...'}
                                </span>
                              </span>
                            ) : null)}
                          {isStreamingThis && msg.text && (
                            <span className="inline-block ml-1 h-4 w-1.5 align-middle bg-current opacity-60 animate-pulse" />
                          )}
                        </div>
                        {msg.role === 'assistant' &&
                          !msg.isError &&
                          !msg.outOfScope &&
                          !msg.text.trim().startsWith('This box only answers') && (
                            <>
                              {renderSources(msg.sources)}
                              {renderPortals(msg.officialPortals)}
                            </>
                          )}
                      </div>
                    </div>
                  );
                })}
                <div ref={threadEndRef} />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. Brief Introductions to the Three Departments */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        <article className={`p-6 app-radius border-l-2 border-l-amber-500/70 space-y-2.5 ${surface.panel}`}>
          <div className={`flex items-center gap-2 text-xs font-semibold ${surface.textPrimary}`}>
            <Flame className="h-4 w-4 text-amber-500 shrink-0" />
            <span>Fire Safety &amp; Fire NOC</span>
          </div>
          <p className={`text-sm leading-relaxed ${surface.textSecondary}`}>
            Covers building fire prevention and life safety clearances under NBC Part 4 and state
            fire acts—including Provisional and Final Fire NOCs, exits, staircases, setbacks,
            hydrants, sprinklers, alarms, and fire water reserves.
          </p>
        </article>

        <article className={`p-6 app-radius border-l-2 border-l-emerald-500/70 space-y-2.5 ${surface.panel}`}>
          <div className={`flex items-center gap-2 text-xs font-semibold ${surface.textPrimary}`}>
            <Trees className="h-4 w-4 text-emerald-500 shrink-0" />
            <span>Environment Clearance</span>
          </div>
          <p className={`text-sm leading-relaxed ${surface.textSecondary}`}>
            Covers MoEFCC, SEIAA, and PARIVESH Environmental Clearance norms under EPA 1986 and
            EIA Notification 2006—including Category A/B screening, green belt ratios, rainwater
            harvesting, STP planning, and solid waste management.
          </p>
        </article>

        <article className={`p-6 app-radius border-l-2 border-l-sky-500/70 space-y-2.5 ${surface.panel}`}>
          <div className={`flex items-center gap-2 text-xs font-semibold ${surface.textPrimary}`}>
            <Droplets className="h-4 w-4 text-sky-500 shrink-0" />
            <span>Pollution Control Board (PCB)</span>
          </div>
          <p className={`text-sm leading-relaxed ${surface.textSecondary}`}>
            Covers CPCB and State PCB / PCC regulations under the Water and Air Acts—including
            Red, Orange, Green, and White categorization, Consent to Establish/Operate (CTE/CTO),
            effluent and stack emission limits, noise, and waste rules.
          </p>
        </article>
      </section>

      {/* Quiet Website Footer Mirror */}
      <div className={`pt-8 border-t ${surface.border} flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs ${surface.textMuted}`}>
        <div className="space-y-1.5">
          <div>
            <span className={`font-display font-semibold text-sm ${surface.textPrimary}`}>
              {brandName}
            </span>
            <span className="mx-2">·</span>
            <span>Public Fire, Environment, PCB &amp; Building Construction Guide</span>
          </div>
          <a
            href="tel:9160870203"
            className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors tabular-nums ${surface.textMutedHover}`}
          >
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span>Contact: 9160870203</span>
          </a>
        </div>
      </div>
    </div>
  );
};
