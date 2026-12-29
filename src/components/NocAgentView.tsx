import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Droplets,
  Flame,
  Loader2,
  RefreshCw,
  Trees,
} from 'lucide-react';
import { INDIA_STATES, LANGUAGE_OPTIONS } from '../data/states';
import {
  DailyDepartmentUpdate,
  GroundedSource,
  LanguageCode,
  NocDomain,
  NocUpdatesState,
  OfficialPortalRef,
  ThemeConfig,
} from '../types';
import {
  FriendlyErrorInfo,
  getSurfaceClasses,
  safeFetchJson,
  toFriendlyError,
} from '../utils/storage';

interface NocAgentViewProps {
  config: ThemeConfig;
  onGoToChecker: (domain?: NocDomain) => void;
  onOpenPortals: () => void;
  selectedState: string;
  onStateChange: (state: string) => void;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
}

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
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;
    borderClass: string;
  }
> = {
  fire: {
    label: 'Fire Safety & Fire NOC',
    icon: Flame,
    accentClass: 'text-amber-500',
    borderClass: 'border-l-amber-500/70',
  },
  environment: {
    label: 'Environment Clearance',
    icon: Trees,
    accentClass: 'text-emerald-500',
    borderClass: 'border-l-emerald-500/70',
  },
  pcb: {
    label: 'Pollution Control Board (PCB)',
    icon: Droplets,
    accentClass: 'text-sky-500',
    borderClass: 'border-l-sky-500/70',
  },
};

export const NocAgentView: React.FC<NocAgentViewProps> = ({
  config,
  onGoToChecker,
  onOpenPortals,
  selectedState,
  onStateChange,
  language,
  onLanguageChange,
}) => {
  const [updates, setUpdates] = useState<NocUpdatesState | null>(null);
  const [updatesLoading, setUpdatesLoading] = useState(false);
  const [updatesError, setUpdatesError] = useState<FriendlyErrorInfo | null>(null);

  const updatesRequestIdRef = useRef(0);
  const surface = getSurfaceClasses(config);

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
        writeDailyUpdatesCache(
          getDailyCacheKey(resolvedDateKey, selectedState, language),
          resolvedEntry
        );
      } catch (err) {
        if (requestId !== updatesRequestIdRef.current) return;
        setUpdatesError(toFriendlyError(err, 'checker'));
      } finally {
        if (requestId === updatesRequestIdRef.current) {
          setUpdatesLoading(false);
        }
      }
    },
    [selectedState, language]
  );

  // Auto-load today's daily updates on mount and when state or language changes
  useEffect(() => {
    void fetchDailyUpdates(false);
  }, [fetchDailyUpdates]);

  const renderOfficialPortals = (portals?: OfficialPortalRef[]) => {
    if (!portals || portals.length === 0) return null;
    const valid = portals
      .map((p) => ({ ...p, safeUrl: safeExternalUrl(p.url) }))
      .filter((p): p is OfficialPortalRef & { safeUrl: string } => p.safeUrl !== null);

    if (valid.length === 0) return null;

    return (
      <div className={`space-y-1.5`}>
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
      <div className="space-y-1.5">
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

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className={`text-xs font-medium ${surface.textSecondary}`}>
            Daily Fresh Updates · Fire Safety · Environment Clearance · PCB
          </p>
          <h1
            className={`font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance ${surface.textPrimary}`}
          >
            Latest Fire, Environment &amp; PCB Standards &amp; Updates
          </h1>
          <p className={`text-sm leading-relaxed ${surface.textSecondary}`}>
            Daily regulatory updates across all three departments for {selectedState}. Use the Home
            page doubts box to ask questions about Fire, Environment, PCB, or buildings and
            construction.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onGoToChecker('all')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium app-radius-sm accent-bg transition-colors whitespace-nowrap shrink-0"
        >
          <span>Check Client Data for NOC</span>
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </section>

      {/* Toolbar: State, Language, Portals, Refresh */}
      <section className={`p-4 app-radius flex flex-wrap items-center justify-between gap-3 ${surface.panel}`}>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <select
            aria-label="Select state or baseline"
            value={selectedState}
            onChange={(e) => onStateChange(e.target.value)}
            className={`px-3 py-2 text-xs app-radius-sm outline-none min-w-[200px] ${surface.input}`}
          >
            {INDIA_STATES.map((st) => (
              <option
                key={st}
                value={st}
                className="bg-slate-900 text-slate-100"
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
                className="bg-slate-900 text-slate-100"
              >
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPortals}
            className={`px-3 py-2 text-xs font-medium app-radius-sm whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
          >
            State Portals
          </button>
          <button
            type="button"
            onClick={() => void fetchDailyUpdates(true)}
            disabled={updatesLoading}
            aria-label="Refresh daily standards updates"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium app-radius-sm accent-bg disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {updatesLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>Refresh Updates</span>
          </button>
        </div>
      </section>

      {/* Daily Regulatory Updates (Full Width — All Three Departments) */}
      <section className={`p-6 app-radius space-y-5 ${surface.panel}`}>
        {updatesLoading && (
          <div className={`flex flex-col items-center gap-2.5 py-16 justify-center text-center text-sm ${surface.textMuted}`}>
            <Loader2 className="h-5 w-5 animate-spin accent-text" />
            <span>Loading today&apos;s Fire, Environment &amp; PCB updates...</span>
          </div>
        )}

        {!updatesLoading && updatesError && (
          <div className="p-4 app-radius-sm bg-amber-500/10 border border-amber-500/35 space-y-3 text-xs">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <p className={`text-sm font-semibold ${surface.textPrimary}`}>
                  {updatesError.message}
                </p>
                <p className={surface.textSecondary}>
                  <span className={`font-semibold ${surface.textPrimary}`}>Why it happened:</span>{' '}
                  {updatesError.reason}
                </p>
                <p className={surface.textSecondary}>
                  <span className={`font-semibold ${surface.textPrimary}`}>How to rectify:</span>{' '}
                  {updatesError.howToFix}
                </p>
              </div>
            </div>
            <div className="pl-6">
              <button
                type="button"
                onClick={() => void fetchDailyUpdates(true)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium app-radius-sm ${surface.panelMuted} ${surface.textPrimary}`}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Try again</span>
              </button>
            </div>
          </div>
        )}

        {!updatesLoading && !updatesError && updates && (
          <div className="space-y-5">
            <div
              className={`flex flex-wrap items-center justify-between gap-2 pb-4 border-b ${surface.border}`}
            >
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums">
                <span className={`inline-flex items-center gap-1.5 font-semibold ${surface.textPrimary}`}>
                  <Calendar className="h-3.5 w-3.5 accent-text" />
                  {updates.dateLabel || updates.dateKey || getTodayIstDateKey()}
                </span>
                <span className={surface.textMuted}>·</span>
                <span className={surface.textMuted}>Updated {updates.fetchedAt}</span>
                <span className={surface.textMuted}>·</span>
                <span
                  className={
                    updates.mode === 'live-web' ? 'text-emerald-500 font-medium' : surface.textMuted
                  }
                >
                  {updates.mode === 'live-web'
                    ? 'Live web search'
                    : 'Official standards daily update'}
                </span>
              </div>
              <span className={`text-xs ${surface.textMuted}`}>
                {selectedState} · All 3 departments
              </span>
            </div>

            {updates.summary && (
              <p className={`text-sm leading-relaxed ${surface.textSecondary}`}>
                {updates.summary}
              </p>
            )}

            {updates.departments && updates.departments.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
                {updates.departments.map((dept) => {
                  const meta = DEPT_META[dept.department];
                  const DeptIcon = meta.icon;
                  return (
                    <article
                      key={dept.department}
                      className={`p-5 app-radius border-l-2 ${meta.borderClass} ${surface.panelMuted} flex flex-col gap-4`}
                    >
                      <div className={`flex items-center gap-2 text-sm font-semibold ${surface.textPrimary}`}>
                        <DeptIcon className={`h-4 w-4 shrink-0 ${meta.accentClass}`} />
                        <span>{meta.label}</span>
                      </div>

                      <div className="space-y-4">
                        {dept.items.map((item, idx) => (
                          <div
                            key={`${dept.department}-${idx}`}
                            className={`space-y-1.5 ${
                              idx > 0 ? `pt-3.5 border-t ${surface.border}` : ''
                            }`}
                          >
                            <h3 className={`text-sm font-medium leading-snug ${surface.textPrimary}`}>
                              {item.headline}
                            </h3>
                            <p className={`text-xs leading-relaxed ${surface.textSecondary}`}>
                              {item.summary}
                            </p>
                            <p className={`text-xs leading-relaxed ${surface.textMuted}`}>
                              <span className={`font-semibold ${surface.textPrimary}`}>Action:</span>{' '}
                              {item.action}
                            </p>
                            <div className={`text-[11px] ${surface.textMuted}`}>
                              Authority: {item.authority}
                            </div>
                          </div>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className={`text-sm whitespace-pre-wrap break-words ${surface.textPrimary}`}>
                {updates.briefing}
              </div>
            )}

            {((updates.sources && updates.sources.length > 0) ||
              (updates.officialPortals && updates.officialPortals.length > 0)) && (
              <div className={`pt-4 border-t ${surface.border} space-y-4`}>
                {renderSources(updates.sources)}
                {renderOfficialPortals(updates.officialPortals)}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
