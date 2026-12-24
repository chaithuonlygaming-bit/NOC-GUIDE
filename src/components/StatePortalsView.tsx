import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Droplets,
  Flame,
  Search,
  Trees,
} from 'lucide-react';
import { INDIA_STATES, OFFICIAL_PORTALS } from '../data/states';
import { NocDomain, ThemeConfig } from '../types';
import { getSurfaceClasses } from '../utils/storage';

interface StatePortalsViewProps {
  config: ThemeConfig;
  selectedState: string;
  onStateChange: (state: string) => void;
  onAskAboutState: (prompt: string, domain: NocDomain, state: string) => void;
  onCheckForState: (domain: NocDomain, state: string) => void;
}

export const StatePortalsView: React.FC<StatePortalsViewProps> = ({
  config,
  selectedState,
  onStateChange,
  onAskAboutState,
  onCheckForState,
}) => {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<'all' | 'fire' | 'environment' | 'pcb'>('all');

  const surface = getSurfaceClasses(config);

  const filteredPortals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return OFFICIAL_PORTALS.filter((p) => {
      if (deptFilter !== 'all' && p.department !== deptFilter) return false;
      if (
        selectedState !== 'India (National Baseline)' &&
        p.state !== selectedState &&
        p.state !== 'India (National Baseline)'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.state.toLowerCase().includes(q) ||
        p.authority.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categoryHint.toLowerCase().includes(q)
      );
    });
  }, [search, deptFilter, selectedState]);

  const deptIcon = (d: 'fire' | 'environment' | 'pcb') => {
    if (d === 'fire') return <Flame className="h-4 w-4 text-amber-500 shrink-0" />;
    if (d === 'environment') return <Trees className="h-4 w-4 text-emerald-500 shrink-0" />;
    return <Droplets className="h-4 w-4 text-sky-500 shrink-0" />;
  };

  const deptLabel = (d: 'fire' | 'environment' | 'pcb') => {
    if (d === 'fire') return 'Fire Safety & NOC';
    if (d === 'environment') return 'Environment Clearance';
    return 'Pollution Control Board';
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className={`text-xs font-medium ${surface.textSecondary}`}>
            Official Government Portals · Fire · Environment · PCB
          </p>
          <h1
            className={`font-display text-3xl sm:text-4xl font-semibold tracking-tight ${surface.textPrimary}`}
          >
            State Portals &amp; Standards Directory
          </h1>
          <p className={`text-sm ${surface.textSecondary}`}>
            Find verified official portals for NOC applications, check national baselines, or
            jump straight into the AI agent for your selected state.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onCheckForState(deptFilter, selectedState)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
        >
          <span>Check Data for State</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      {/* Filters Toolbar */}
      <section className={`p-4 app-radius grid grid-cols-1 md:grid-cols-12 gap-3 items-center ${surface.panel}`}>
        <div className="md:col-span-4 relative">
          <Search className={`pointer-events-none absolute left-3 top-2.5 h-4 w-4 ${surface.textMuted}`} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search portal, state, or rule..."
            className={`w-full pl-9 pr-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
          />
        </div>

        <div className="md:col-span-4">
          <select
            value={selectedState}
            onChange={(e) => onStateChange(e.target.value)}
            aria-label="Select state or region"
            className={`w-full px-3.5 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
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
        </div>

        <div className="md:col-span-4 flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'fire', label: 'Fire' },
              { id: 'environment', label: 'Env' },
              { id: 'pcb', label: 'PCB' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setDeptFilter(item.id)}
              className={`px-3 py-1.5 text-xs font-medium app-radius-sm transition-colors whitespace-nowrap shrink-0 ${
                deptFilter === item.id ? 'accent-bg' : `${surface.panelMuted} ${surface.textPrimary}`
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* Ask Agent helper banner if user picks a state with fewer listed direct links */}
      {selectedState !== 'India (National Baseline)' && (
        <section className={`p-5 app-radius flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${surface.panel}`}>
          <div className="space-y-0.5">
            <h2 className={`font-display text-base font-semibold ${surface.textPrimary}`}>
              Need exact NOC fees, portals &amp; checklists for {selectedState}?
            </h2>
            <p className={`text-xs ${surface.textMuted}`}>
              National baseline portals are shown alongside matching state portals below. Ask
              the live agent for the latest {selectedState} state-specific updates.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onAskAboutState(
                `What are the latest official Fire NOC, Environment Clearance, and State Pollution Control Board portals, NOC fee steps, and key compliance rules for ${selectedState}?`,
                deptFilter,
                selectedState
              )
            }
            className={`px-4 py-2 text-xs font-medium app-radius-sm whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
          >
            Ask Agent for {selectedState}
          </button>
        </section>
      )}

      {/* Portals Grid */}
      {filteredPortals.length === 0 ? (
        <div className={`p-10 text-center app-radius text-sm ${surface.panel} ${surface.textMuted}`}>
          No portals matched your filter. Try clearing the search or choosing India (National Baseline).
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {filteredPortals.map((portal) => (
            <article
              key={portal.id}
              className={`flex flex-col justify-between p-5 app-radius gap-4 ${surface.panel}`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`inline-flex items-center gap-1.5 font-medium ${surface.textSecondary}`}>
                    {deptIcon(portal.department)}
                    <span>{deptLabel(portal.department)}</span>
                  </span>
                </div>
                <div className={`text-xs ${surface.textMuted}`}>
                  {portal.state} · {portal.categoryHint}
                </div>
                <h3 className={`font-display text-lg font-semibold leading-snug ${surface.textPrimary}`}>
                  {portal.authority}
                </h3>
                <p className={`text-xs leading-relaxed ${surface.textSecondary}`}>
                  {portal.description}
                </p>
              </div>

              <div className={`flex items-center justify-between gap-2 pt-3 border-t ${surface.border}`}>
                <a
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium accent-text hover:underline"
                >
                  <span>Official Portal</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>

                <button
                  type="button"
                  onClick={() =>
                    onAskAboutState(
                      `Summarize the latest ${deptLabel(portal.department)} NOC steps, fee structure, and required documents for ${portal.state}.`,
                      portal.department,
                      portal.state
                    )
                  }
                  className={`text-xs font-medium transition-colors ${surface.textMutedHover}`}
                >
                  Ask Guide
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className={`text-xs ${surface.textMuted}`}>
        Portal URLs link directly to public government domains. Always verify active fee
        schedules and notifications on the official portal before final filing.
      </p>
    </div>
  );
};
