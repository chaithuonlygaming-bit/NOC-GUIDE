import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  Droplets,
  Flame,
  Globe,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
  Square,
  Trash2,
  Trees,
  Zap,
} from 'lucide-react';
import { INDIA_STATES, LANGUAGE_OPTIONS } from '../data/states';
import {
  DailyDepartmentUpdate,
  GroundedSource,
  LanguageCode,
  NocChatMessage,
  NocDomain,
  NocUpdatesState,
  OfficialPortalRef,
  ThemeConfig,
} from '../types';
import { getSurfaceClasses, safeFetchJson, streamNocAsk } from '../utils/storage';

interface NocAgentViewProps {
  config: ThemeConfig;
  messages: NocChatMessage[];
  onMessagesChange: (messages: NocChatMessage[]) => void;
  onGoToChecker: (domain?: NocDomain) => void;
  onOpenPortals: () => void;
  selectedState: string;
  onStateChange: (state: string) => void;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  pendingQuery?: { prompt: string; domain: NocDomain; id: number } | null;
  onPendingQueryHandled?: () => void;
}

const DOMAIN_OPTIONS: { id: NocDomain; label: string; desc: string }[] = [
  { id: 'all', label: 'All Three', desc: 'Fire, Environment & PCB' },
  { id: 'fire', label: 'Fire NOC', desc: 'NBC Part 4 & Fire Services' },
  { id: 'environment', label: 'Environment', desc: 'MoEFCC & EIA Clearance' },
  { id: 'pcb', label: 'Pollution Board', desc: 'CPCB / SPCB CTE & CTO' },
];

const STARTER_QUESTIONS: { domain: NocDomain; label: string; prompt: string }[] = [
  {
    domain: 'fire',
    label: 'Fire NOC checklist',
    prompt: 'What documents, exits, hydrant, and sprinkler standards are required for a commercial building Fire NOC?',
  },
  {
    domain: 'environment',
    label: 'EIA clearance thresholds',
    prompt: 'Which project sizes trigger Category A or B Environmental Clearance, and what green belt ratio is expected?',
  },
  {
    domain: 'pcb',
    label: 'PCB CTE & CTO rules',
    prompt: 'How are Red, Orange, Green, and White industries classified for Pollution Control Board CTE and CTO consent?',
  },
  {
    domain: 'pcb',
    label: 'Effluent & stack limits',
    prompt: 'What are the standard CPCB effluent discharge limits (pH, BOD, COD, TSS) and stack emission norms to check before applying?',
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

const DAILY_UPDATES_STORAGE_KEY = 'chaithu_daily_updates_v1';

function getTodayIstDateKey(): string {
  try {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function getDailyCacheKey(dateKey: string, state: string, lang: LanguageCode): string {
  return `${dateKey}|${state.trim().toLowerCase()}|${lang}`;
}

function readDailyUpdatesCache(cacheKey: string): NocUpdatesState | null {
  try {
    const raw = window.localStorage.getItem(DAILY_UPDATES_STORAGE_KEY);
    if (!raw) return null;
    const store = JSON.parse(raw) as Record<string, NocUpdatesState>;
    const entry = store?.[cacheKey];
    if (!entry || !Array.isArray(entry.departments) || entry.departments.length < 3) {
      return null;
    }
    return { ...entry, cached: true };
  } catch {
    return null;
  }
}

function writeDailyUpdatesCache(cacheKey: string, entry: NocUpdatesState): void {
  try {
    const raw = window.localStorage.getItem(DAILY_UPDATES_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, NocUpdatesState>) : {};
    const todayPrefix = `${getTodayIstDateKey()}|`;
    const nextStore: Record<string, NocUpdatesState> = {};
    // Keep only today's cached entries so localStorage stays fresh and tiny
    for (const [k, v] of Object.entries(parsed)) {
      if (k.startsWith(todayPrefix)) {
        nextStore[k] = v;
      }
    }
    nextStore[cacheKey] = entry;
    window.localStorage.setItem(DAILY_UPDATES_STORAGE_KEY, JSON.stringify(nextStore));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

const DEPT_META: Record<
  DailyDepartmentUpdate['department'],
  { label: string; icon: React.ComponentType<{ className?: string }>; accentClass: string; borderClass: string }
> = {
  fire: {
    label: 'Fire Safety & Fire NOC',
    icon: Flame,
    accentClass: 'text-amber-500',
    borderClass: 'border-amber-500/45',
  },
  environment: {
    label: 'Environment Clearance',
    icon: Trees,
    accentClass: 'text-emerald-500',
    borderClass: 'border-emerald-500/45',
  },
  pcb: {
    label: 'Pollution Control Board (PCB)',
    icon: Droplets,
    accentClass: 'text-sky-500',
    borderClass: 'border-sky-500/45',
  },
};

export const NocAgentView: React.FC<NocAgentViewProps> = ({
  config,
  messages,
  onMessagesChange,
  onGoToChecker,
  onOpenPortals,
  selectedState,
  onStateChange,
  language,
  onLanguageChange,
  pendingQuery,
  onPendingQueryHandled,
}) => {
  const [domain, setDomain] = useState<NocDomain>('all');
  const [question, setQuestion] = useState('');
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [updates, setUpdates] = useState<NocUpdatesState | null>(null);
  const [updatesLoading, setUpdatesLoading] = useState(false);
  const [updatesError, setUpdatesError] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const updatesRequestIdRef = useRef(0);
  const handledQueryIdRef = useRef<number | null>(null);
  const surface = getSurfaceClasses(config);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, loading]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (pendingQuery && pendingQuery.id !== handledQueryIdRef.current) {
      handledQueryIdRef.current = pendingQuery.id;
      setDomain(pendingQuery.domain);
      void sendQuestion(pendingQuery.prompt, pendingQuery.domain);
      onPendingQueryHandled?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuery]);

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
  };

  const sendQuestion = async (overridePrompt?: string, overrideDomain?: NocDomain) => {
    const text = (overridePrompt ?? question).trim();
    const targetDomain = overrideDomain ?? domain;
    if (!text) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setQuestion('');

    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: NocChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      text,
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
      timestamp: ts,
      mode: useWebSearch ? 'web' : 'quick',
    };

    const baseMessages = [...messages, userMsg];
    onMessagesChange([...baseMessages, placeholderBot]);
    setLoading(true);

    const history = messages
      .filter((m) => !m.isError && m.text.trim())
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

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
          question: text,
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
      const message =
        err instanceof Error ? err.message : 'Unable to complete your request right now.';
      setError(message);
      syncBot({
        text: message,
        isError: true,
        sources: [],
      });
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setLoading(false);
      }
    }
  };

  const fetchDailyUpdates = useCallback(
    async (forceRefresh = false) => {
      const requestId = ++updatesRequestIdRef.current;
      const todayKey = getTodayIstDateKey();
      const cacheKey = getDailyCacheKey(todayKey, selectedState, language);

      if (!forceRefresh) {
        const cached = readDailyUpdatesCache(cacheKey);
        if (cached) {
          setUpdates(cached);
          setUpdatesError(null);
          setUpdatesLoading(false);
          return;
        }
      }

      setUpdatesLoading(true);
      setUpdatesError(null);
      try {
        const payload = await safeFetchJson<{
          briefing?: string;
          summary?: string;
          departments?: DailyDepartmentUpdate[];
          sources?: GroundedSource[];
          officialPortals?: OfficialPortalRef[];
          dateKey?: string;
          dateLabel?: string;
          mode?: 'live-web' | 'advisory';
          cached?: boolean;
          fetchedAt?: string;
        }>('/api/noc/updates', {
          jurisdiction: selectedState,
          language,
          forceRefresh,
        });

        if (requestId !== updatesRequestIdRef.current) return;

        const fetchedIso = typeof payload.fetchedAt === 'string' ? payload.fetchedAt : '';
        const formattedTime = (() => {
          if (fetchedIso) {
            const dt = new Date(fetchedIso);
            if (!Number.isNaN(dt.getTime())) {
              return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            }
          }
          return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        })();

        const resolvedDateKey =
          typeof payload.dateKey === 'string' && payload.dateKey ? payload.dateKey : todayKey;
        const resolvedEntry: NocUpdatesState = {
          briefing: typeof payload.briefing === 'string' ? payload.briefing : '',
          summary: typeof payload.summary === 'string' ? payload.summary : undefined,
          departments: Array.isArray(payload.departments) ? payload.departments : undefined,
          sources: Array.isArray(payload.sources) ? payload.sources : [],
          officialPortals: Array.isArray(payload.officialPortals) ? payload.officialPortals : [],
          domain: 'all',
          jurisdiction: selectedState,
          dateKey: resolvedDateKey,
          dateLabel:
            typeof payload.dateLabel === 'string' && payload.dateLabel
              ? payload.dateLabel
              : resolvedDateKey,
          mode: payload.mode === 'live-web' ? 'live-web' : 'advisory',
          cached: Boolean(payload.cached),
          fetchedAt: formattedTime,
        };

        setUpdates(resolvedEntry);
        writeDailyUpdatesCache(getDailyCacheKey(resolvedDateKey, selectedState, language), resolvedEntry);
      } catch (err) {
        if (requestId !== updatesRequestIdRef.current) return;
        setUpdatesError(
          err instanceof Error ? err.message : 'Failed to load daily standards updates.'
        );
      } finally {
        if (requestId === updatesRequestIdRef.current) {
          setUpdatesLoading(false);
        }
      }
    },
    [selectedState, language]
  );

  // Auto-load today's daily briefing on mount and when state or language changes
  useEffect(() => {
    void fetchDailyUpdates(false);
  }, [fetchDailyUpdates]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion();
  };

  const renderOfficialPortals = (portals?: OfficialPortalRef[]) => {
    if (!portals || portals.length === 0) return null;
    const valid = portals
      .map((p) => ({ ...p, safeUrl: safeExternalUrl(p.url) }))
      .filter((p): p is OfficialPortalRef & { safeUrl: string } => p.safeUrl !== null);

    if (valid.length === 0) return null;

    return (
      <div className={`mt-3 pt-3 border-t ${surface.border} space-y-1.5`}>
        <div className={`text-[11px] font-medium ${surface.textMuted}`}>
          Official Central &amp; State Board Portals
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {valid.map((portal) => (
            <a
              key={`${portal.authority}-${portal.url}`}
              href={portal.safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline max-w-[280px] truncate ${surface.textSecondary}`}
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

  const renderSources = (sources?: GroundedSource[]) => {
    if (!sources || sources.length === 0) return null;
    const validSources = sources
      .map((s) => ({ title: s.title, url: safeExternalUrl(s.url) }))
      .filter((s): s is { title: string; url: string } => s.url !== null);

    if (validSources.length === 0) return null;

    return (
      <div className={`mt-3 pt-3 border-t ${surface.border} space-y-1.5`}>
        <div className={`text-[11px] font-medium ${surface.textMuted}`}>Sources</div>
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

  const domainIcon = (d: NocDomain) => {
    if (d === 'fire') return <Flame className="h-4 w-4 text-amber-500 shrink-0" />;
    if (d === 'environment') return <Trees className="h-4 w-4 text-emerald-500 shrink-0" />;
    if (d === 'pcb') return <Droplets className="h-4 w-4 text-sky-500 shrink-0" />;
    return <ShieldCheck className="h-4 w-4 accent-text shrink-0" />;
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className={`text-xs font-medium ${surface.textSecondary}`}>
            Free · Unlimited public chat · Fast streaming answers
          </p>
          <h1
            className={`font-display text-3xl sm:text-5xl font-semibold tracking-tight text-balance ${surface.textPrimary}`}
          >
            NOC Compliance & Updates Agent
          </h1>
          <p className={`text-sm leading-relaxed ${surface.textSecondary}`}>
            Type any question or doubt on Fire NOC, Environment Clearance, or PCB standards and get
            a fast tailored answer right away.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onGoToChecker(domain)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium app-radius-sm accent-bg transition-colors whitespace-nowrap shrink-0"
        >
          <span>Check Client Data for NOC</span>
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </section>

      {/* Scope Bar */}
      <section className={`p-4 app-radius flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${surface.panel}`}>
        <div className="flex flex-wrap items-center gap-1.5">
          {DOMAIN_OPTIONS.map((opt) => {
            const active = domain === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDomain(opt.id)}
                className={`px-3.5 py-2 text-xs font-medium app-radius-sm transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'accent-bg' : `${surface.panelMuted} ${surface.textPrimary}`
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <select
            aria-label="Select state or baseline"
            value={selectedState}
            onChange={(e) => onStateChange(e.target.value)}
            className={`px-3 py-2 text-xs app-radius-sm outline-none min-w-[180px] ${surface.input}`}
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
            aria-label="Select response language"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
            className={`px-3 py-2 text-xs app-radius-sm outline-none ${surface.input}`}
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

          <button
            type="button"
            onClick={onOpenPortals}
            className={`px-3 py-2 text-xs font-medium app-radius-sm whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
          >
            Portals
          </button>
        </div>
      </section>

      {/* Main Split: Agent Chat + Live Regulatory Updates */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Conversation Panel */}
        <section className={`lg:col-span-8 flex flex-col app-radius overflow-hidden min-h-[540px] ${surface.panel}`}>
          <div className={`flex items-center justify-between px-5 py-3.5 border-b ${surface.border}`}>
            <div className="flex items-center gap-2 min-w-0">
              {domainIcon(domain)}
              <span className={`text-sm font-medium truncate ${surface.textPrimary}`}>
                {DOMAIN_OPTIONS.find((d) => d.id === domain)?.desc}
              </span>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  handleStop();
                  onMessagesChange([]);
                }}
                className={`inline-flex items-center gap-1.5 text-xs transition-colors ${surface.textMutedHover}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear chat</span>
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[460px]">
            {messages.length === 0 ? (
              <div className="space-y-6 py-4">
                <div className="space-y-1">
                  <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                    Ready for any Fire, Environment, or PCB question
                  </h2>
                  <p className={`text-xs ${surface.textMuted}`}>
                    Draws from official boards and reputable topic-related sites. Questions on other topics reply &ldquo;Coming soon&rdquo;.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STARTER_QUESTIONS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setDomain(item.domain);
                        void sendQuestion(item.prompt, item.domain);
                      }}
                      className={`p-4 text-left app-radius-sm transition-colors ${surface.panelMuted}`}
                    >
                      <div className={`text-xs font-semibold flex items-center gap-1.5 ${surface.textPrimary}`}>
                        {domainIcon(item.domain)}
                        <span>{item.label}</span>
                      </div>
                      <p className={`mt-1.5 text-xs leading-relaxed ${surface.textSecondary}`}>
                        {item.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isStreamingThis =
                  loading && idx === messages.length - 1 && msg.role === 'assistant' && !msg.isError;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[90%] sm:max-w-[82%] p-4 app-radius-sm text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'accent-bg'
                          : msg.isError
                            ? 'bg-rose-500/15 border border-rose-500/40 text-rose-700 dark:text-rose-200'
                            : `${surface.panelMuted} ${surface.textPrimary}`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 mb-1.5 text-[11px] opacity-80">
                        <span className="font-medium">
                          {msg.role === 'user'
                            ? 'Your Question'
                            : msg.isError
                              ? 'Service Notice'
                              : msg.outOfScope
                                ? 'Upcoming Topic'
                                : msg.mode === 'web'
                                  ? 'Web-verified Answer'
                                  : msg.cached
                                    ? 'Instant Answer'
                                    : 'Quick Answer'}
                        </span>
                        <span className="tabular-nums">{msg.timestamp}</span>
                      </div>
                      <div className="whitespace-pre-wrap break-words">
                        {msg.text || (
                          isStreamingThis ? (
                            <span className={`inline-flex items-center gap-2 text-xs ${surface.textMuted}`}>
                              <Loader2 className="h-3.5 w-3.5 animate-spin accent-text" />
                              <span>
                                {useWebSearch
                                  ? 'Checking latest government updates...'
                                  : 'Thinking (2–3s)...'}
                              </span>
                            </span>
                          ) : null
                        )}
                        {isStreamingThis && msg.text && (
                          <span className="inline-block ml-1 h-4 w-1.5 align-middle bg-current opacity-60 animate-pulse" />
                        )}
                      </div>
                      {msg.role === 'assistant' && !msg.isError && !msg.outOfScope && renderSources(msg.sources)}
                      {msg.role === 'assistant' &&
                        !msg.isError &&
                        !msg.outOfScope &&
                        renderOfficialPortals(msg.officialPortals)}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={handleSubmit} className={`p-4 border-t ${surface.border} space-y-2.5`}>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={20000}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Type your Fire NOC, Environment, or PCB question or doubt..."
                className={`flex-1 px-4 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
              />
              {loading ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium app-radius-sm whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!question.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium app-radius-sm accent-bg disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Send className="h-4 w-4" />
                  <span>Ask</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setUseWebSearch((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium app-radius-sm transition-colors ${
                  useWebSearch ? 'accent-bg' : `${surface.panelMuted} ${surface.textMuted}`
                }`}
              >
                {useWebSearch ? (
                  <>
                    <Globe className="h-3 w-3" />
                    <span>Official Portal Search ON</span>
                  </>
                ) : (
                  <>
                    <Zap className="h-3 w-3" />
                    <span>Quick Mode (Fastest)</span>
                  </>
                )}
              </button>
              {error && <p className="text-xs text-rose-500">{error}</p>}
            </div>
          </form>
        </section>

        {/* Daily Regulatory Standards & Updates (All Three Departments) */}
        <aside className={`lg:col-span-4 flex flex-col p-5 app-radius gap-4 ${surface.panel}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                Latest Standards &amp; Updates
              </h2>
              <p className={`text-xs mt-0.5 ${surface.textMuted}`}>
                Daily brief for {selectedState} · All 3 departments
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchDailyUpdates(true)}
              disabled={updatesLoading}
              aria-label="Refresh daily standards updates"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium app-radius-sm accent-bg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {updatesLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>Refresh</span>
            </button>
          </div>

          <div className={`flex-1 overflow-y-auto pr-1 text-xs leading-relaxed ${surface.textSecondary}`}>
            {updatesLoading && (
              <div className={`flex flex-col items-center gap-2 py-10 justify-center text-center ${surface.textMuted}`}>
                <Loader2 className="h-4 w-4 animate-spin accent-text" />
                <span>Loading today&apos;s Fire, Environment &amp; PCB updates...</span>
              </div>
            )}

            {!updatesLoading && updatesError && (
              <div className="space-y-3 py-3">
                <p className="text-xs text-rose-500">{updatesError}</p>
                <button
                  type="button"
                  onClick={() => void fetchDailyUpdates(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium app-radius-sm ${surface.panelMuted} ${surface.textPrimary}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Try again</span>
                </button>
              </div>
            )}

            {!updatesLoading && !updatesError && updates && (
              <div className="space-y-4">
                <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] tabular-nums pb-3 border-b ${surface.border} ${surface.textMuted}`}>
                  <span className={`inline-flex items-center gap-1 font-medium ${surface.textPrimary}`}>
                    <Calendar className="h-3 w-3 accent-text" />
                    {updates.dateLabel || updates.dateKey || getTodayIstDateKey()}
                  </span>
                  <span>·</span>
                  <span>Updated {updates.fetchedAt}</span>
                  <span>·</span>
                  <span className={updates.mode === 'live-web' ? 'text-emerald-500 font-medium' : surface.textMuted}>
                    {updates.mode === 'live-web'
                      ? 'Live web search'
                      : 'Official standards daily brief'}
                  </span>
                </div>

                {updates.summary && (
                  <p className={`text-xs leading-relaxed ${surface.textSecondary}`}>
                    {updates.summary}
                  </p>
                )}

                {updates.departments && updates.departments.length > 0 ? (
                  <div className="space-y-4">
                    {updates.departments.map((dept) => {
                      const meta = DEPT_META[dept.department];
                      const DeptIcon = meta.icon;
                      return (
                        <div
                          key={dept.department}
                          className={`pl-3 border-l-2 ${meta.borderClass} space-y-2.5`}
                        >
                          <div className={`flex items-center gap-1.5 text-xs font-semibold ${surface.textPrimary}`}>
                            <DeptIcon className={`h-3.5 w-3.5 shrink-0 ${meta.accentClass}`} />
                            <span>{meta.label}</span>
                          </div>
                          <div className="space-y-2.5">
                            {dept.items.map((item, idx) => (
                              <div key={`${dept.department}-${idx}`} className="space-y-0.5">
                                <div className={`text-xs font-medium ${surface.textPrimary}`}>
                                  {item.headline}
                                </div>
                                <p className={`text-[11px] leading-relaxed ${surface.textSecondary}`}>
                                  {item.summary}
                                </p>
                                <p className={`text-[11px] leading-relaxed ${surface.textMuted}`}>
                                  <span className={`font-medium ${surface.textPrimary}`}>Action:</span>{' '}
                                  {item.action}
                                </p>
                                <div className={`text-[10px] ${surface.textMuted}`}>
                                  Authority: {item.authority}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className={`whitespace-pre-wrap break-words ${surface.textPrimary}`}>
                    {updates.briefing}
                  </div>
                )}

                {renderSources(updates.sources)}
                {renderOfficialPortals(updates.officialPortals)}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
