import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Droplets,
  FileCheck2,
  Flame,
  ListChecks,
  Plus,
  Search,
  Trash2,
  Trees,
  X,
} from 'lucide-react';
import { INDIA_STATES, OFFICIAL_PORTALS, StatePortalEntry } from '../data/states';
import { NocDomain, ThemeConfig } from '../types';
import { getSurfaceClasses } from '../utils/storage';

interface StatePortalsViewProps {
  config: ThemeConfig;
  selectedState: string;
  onStateChange: (state: string) => void;
  onAskAboutState: (prompt: string, domain: NocDomain, state: string) => void;
  onCheckForState: (domain: NocDomain, state: string) => void;
}

const CUSTOM_PORTALS_KEY = 'chaithu_custom_state_portals_v1';

interface StoredPortalEntry extends StatePortalEntry {
  isCustom?: boolean;
}

function safeExternalUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
    return null;
  } catch {
    return null;
  }
}

function readCustomPortals(): StoredPortalEntry[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_PORTALS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is StoredPortalEntry =>
        p &&
        typeof p === 'object' &&
        typeof p.id === 'string' &&
        typeof p.state === 'string' &&
        typeof p.authority === 'string' &&
        (p.department === 'fire' || p.department === 'environment' || p.department === 'pcb') &&
        safeExternalUrl(p.url) !== null
    );
  } catch {
    return [];
  }
}

function writeCustomPortals(entries: StoredPortalEntry[]): void {
  try {
    window.localStorage.setItem(CUSTOM_PORTALS_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

function splitLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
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
  const [viewMode, setViewMode] = useState<'detailed' | 'brief'>('detailed');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [customPortals, setCustomPortals] = useState<StoredPortalEntry[]>(() => readCustomPortals());

  // Add separate state portal form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [formState, setFormState] = useState(selectedState);
  const [formDept, setFormDept] = useState<'fire' | 'environment' | 'pcb'>('fire');
  const [formAuthority, setFormAuthority] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formMode, setFormMode] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formServices, setFormServices] = useState('');
  const [formNorms, setFormNorms] = useState('');
  const [formProcess, setFormProcess] = useState('');
  const [formDocs, setFormDocs] = useState('');
  const [formRenewal, setFormRenewal] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const surface = getSurfaceClasses(config);

  const allPortals = useMemo<StoredPortalEntry[]>(
    () => [...OFFICIAL_PORTALS, ...customPortals],
    [customPortals]
  );

  // STRICT state-only filter: only portals matching the exact selectedState are shown.
  // Never mix India (National Baseline) or other states into a selected state view.
  const filteredPortals = useMemo(() => {
    const q = search.trim().toLowerCase();
    const targetState = selectedState.trim().toLowerCase();
    return allPortals.filter((p) => {
      if (p.state.trim().toLowerCase() !== targetState) return false;
      if (deptFilter !== 'all' && p.department !== deptFilter) return false;
      if (!q) return true;
      const haystack = [
        p.authority,
        p.categoryHint,
        p.portalMode,
        p.summary,
        p.description,
        p.renewalCycle,
        ...p.keyServices,
        ...p.applicableNorms,
        ...p.filingProcess,
        ...p.requiredDocuments,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allPortals, search, deptFilter, selectedState]);

  const deptIcon = (d: 'fire' | 'environment' | 'pcb') => {
    if (d === 'fire') return <Flame className="h-4 w-4 text-amber-500 shrink-0" />;
    if (d === 'environment') return <Trees className="h-4 w-4 text-emerald-500 shrink-0" />;
    return <Droplets className="h-4 w-4 text-sky-500 shrink-0" />;
  };

  const deptLabel = (d: 'fire' | 'environment' | 'pcb') => {
    if (d === 'fire') return 'Fire Safety & Fire NOC';
    if (d === 'environment') return 'Environment Clearance';
    return 'Pollution Control Board (PCB)';
  };

  const deptBorder = (d: 'fire' | 'environment' | 'pcb') => {
    if (d === 'fire') return 'border-l-amber-500/70';
    if (d === 'environment') return 'border-l-emerald-500/70';
    return 'border-l-sky-500/70';
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openAddForm = () => {
    setFormState(selectedState);
    setFormError(null);
    setShowAddForm(true);
  };

  const resetAddForm = () => {
    setFormAuthority('');
    setFormUrl('');
    setFormMode('');
    setFormSummary('');
    setFormDescription('');
    setFormServices('');
    setFormNorms('');
    setFormProcess('');
    setFormDocs('');
    setFormRenewal('');
    setFormError(null);
  };

  const handleAddPortal = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = safeExternalUrl(formUrl);
    if (!formAuthority.trim()) {
      setFormError('Please enter the department or board name.');
      return;
    }
    if (!safeUrl) {
      setFormError('Please enter a valid portal URL starting with https:// or http://.');
      return;
    }
    const targetState = formState.trim() || selectedState;
    const newEntry: StoredPortalEntry = {
      id: `custom-${Date.now()}`,
      state: targetState,
      authority: formAuthority.trim().slice(0, 140),
      department: formDept,
      categoryHint:
        formDept === 'fire'
          ? 'Custom Fire NOC Portal'
          : formDept === 'environment'
            ? 'Custom Environment Portal'
            : 'Custom PCB Portal',
      portalMode: formMode.trim() || 'State Official Portal',
      summary:
        formSummary.trim() ||
        `Added ${deptLabel(formDept)} portal entry for ${targetState}.`,
      description:
        formDescription.trim() ||
        formSummary.trim() ||
        `Custom ${deptLabel(formDept)} portal entry added specifically for ${targetState}.`,
      keyServices: splitLines(formServices),
      applicableNorms: splitLines(formNorms),
      filingProcess: splitLines(formProcess),
      requiredDocuments: splitLines(formDocs),
      renewalCycle:
        formRenewal.trim() || 'Confirm exact validity and renewal dates on the official portal.',
      url: safeUrl,
      isCustom: true,
    };

    const next = [...customPortals, newEntry];
    setCustomPortals(next);
    writeCustomPortals(next);
    // Switch strictly to the added portal's state so ONLY that state's data shows
    onStateChange(targetState);
    setDeptFilter('all');
    setSearch('');
    resetAddForm();
    setShowAddForm(false);
  };

  const handleRemoveCustom = (id: string) => {
    const next = customPortals.filter((p) => p.id !== id);
    setCustomPortals(next);
    writeCustomPortals(next);
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className={`text-xs font-medium ${surface.textSecondary}`}>
            All 37 States &amp; UTs · Fire · Environment · PCB
          </p>
          <h1
            className={`font-display text-3xl sm:text-4xl font-semibold tracking-tight ${surface.textPrimary}`}
          >
            State Portals &amp; Standards Directory
          </h1>
          <p className={`text-sm ${surface.textSecondary}`}>
            Complete brief and detailed portal information for every state and union territory.
            Selecting a state shows strictly that state&apos;s data only.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openAddForm}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium app-radius-sm whitespace-nowrap ${surface.panelMuted} ${surface.textPrimary}`}
          >
            <Plus className="h-4 w-4" />
            <span>Add State Portal</span>
          </button>
          <button
            type="button"
            onClick={() => onCheckForState(deptFilter, selectedState)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium app-radius-sm accent-bg whitespace-nowrap"
          >
            <span>Check Data for State</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Filters Toolbar */}
      <section className={`p-4 app-radius grid grid-cols-1 lg:grid-cols-12 gap-3 items-center ${surface.panel}`}>
        <div className="lg:col-span-3 relative">
          <Search className={`pointer-events-none absolute left-3 top-2.5 h-4 w-4 ${surface.textMuted}`} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter inside selected state..."
            className={`w-full pl-9 pr-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
          />
        </div>

        <div className="lg:col-span-4">
          <select
            value={selectedState}
            onChange={(e) => {
              onStateChange(e.target.value);
              setSearch('');
              setExpandedIds(new Set());
            }}
            aria-label="Select state or region"
            className={`w-full px-3.5 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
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
        </div>

        <div className="lg:col-span-3 flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All 3' },
              { id: 'fire', label: 'Fire' },
              { id: 'environment', label: 'Env' },
              { id: 'pcb', label: 'PCB' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setDeptFilter(item.id)}
              className={`px-2.5 py-1.5 text-xs font-medium app-radius-sm transition-colors whitespace-nowrap shrink-0 ${
                deptFilter === item.id ? 'accent-bg' : `${surface.panelMuted} ${surface.textPrimary}`
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="lg:col-span-2 flex items-center lg:justify-end gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('brief')}
            className={`px-2.5 py-1.5 text-xs font-medium app-radius-sm transition-colors whitespace-nowrap ${
              viewMode === 'brief' ? 'accent-bg' : `${surface.panelMuted} ${surface.textPrimary}`
            }`}
          >
            Brief
          </button>
          <button
            type="button"
            onClick={() => setViewMode('detailed')}
            className={`px-2.5 py-1.5 text-xs font-medium app-radius-sm transition-colors whitespace-nowrap ${
              viewMode === 'detailed' ? 'accent-bg' : `${surface.panelMuted} ${surface.textPrimary}`
            }`}
          >
            Detailed
          </button>
        </div>
      </section>

      {/* Add Separate State Portal Data Form */}
      {showAddForm && (
        <section className={`p-5 app-radius space-y-4 ${surface.panel}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                Add Separate State Portal Data
              </h2>
              <p className={`text-xs mt-0.5 ${surface.textMuted}`}>
                Saved locally for the chosen state only. After saving, only that state&apos;s portals are shown.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetAddForm();
                setShowAddForm(false);
              }}
              aria-label="Close add state portal form"
              className={`p-1.5 app-radius-sm ${surface.panelMuted} ${surface.textSecondary}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleAddPortal} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>State / UT</label>
              <select
                value={formState}
                onChange={(e) => setFormState(e.target.value)}
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              >
                {INDIA_STATES.map((st) => (
                  <option key={st} value={st} className="bg-slate-900 text-slate-100">
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Department</label>
              <select
                value={formDept}
                onChange={(e) => setFormDept(e.target.value as 'fire' | 'environment' | 'pcb')}
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              >
                <option value="fire" className="bg-slate-900 text-slate-100">Fire Safety &amp; Fire NOC</option>
                <option value="environment" className="bg-slate-900 text-slate-100">Environment Clearance</option>
                <option value="pcb" className="bg-slate-900 text-slate-100">Pollution Control Board (PCB)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Authority / Portal Name *</label>
              <input
                type="text"
                value={formAuthority}
                onChange={(e) => setFormAuthority(e.target.value)}
                placeholder="e.g., State Fire NOC Single Window"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Official Portal URL *</label>
              <input
                type="url"
                value={formUrl}
                onChange={(e) => setFormUrl(e.target.value)}
                placeholder="https://..."
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Portal Mode / System</label>
              <input
                type="text"
                value={formMode}
                onChange={(e) => setFormMode(e.target.value)}
                placeholder="e.g., Online Single Window / OCMMS"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Validity / Renewal Cycle</label>
              <input
                type="text"
                value={formRenewal}
                onChange={(e) => setFormRenewal(e.target.value)}
                placeholder="e.g., Valid 5 years, renew 60 days prior"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Brief Summary</label>
              <input
                type="text"
                value={formSummary}
                onChange={(e) => setFormSummary(e.target.value)}
                placeholder="Short 1-line overview for Brief view"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Full Description</label>
              <textarea
                rows={2}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Detailed description of approvals and portal scope"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Key Services (one per line)</label>
              <textarea
                rows={2}
                value={formServices}
                onChange={(e) => setFormServices(e.target.value)}
                placeholder="Provisional NOC&#10;Final NOC renewal"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Applicable Acts / Norms (one per line)</label>
              <textarea
                rows={2}
                value={formNorms}
                onChange={(e) => setFormNorms(e.target.value)}
                placeholder="State Fire Act&#10;NBC Part 4"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Filing Steps (one per line)</label>
              <textarea
                rows={2}
                value={formProcess}
                onChange={(e) => setFormProcess(e.target.value)}
                placeholder="Register online&#10;Upload drawings & pay fee"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Required Documents (one per line)</label>
              <textarea
                rows={2}
                value={formDocs}
                onChange={(e) => setFormDocs(e.target.value)}
                placeholder="Approved building plan&#10;Ownership proof"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            {formError && (
              <p className="md:col-span-2 text-xs text-rose-500">{formError}</p>
            )}

            <div className="md:col-span-2 flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  resetAddForm();
                  setShowAddForm(false);
                }}
                className={`px-3.5 py-2 text-xs font-medium app-radius-sm ${surface.panelMuted} ${surface.textPrimary}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium app-radius-sm accent-bg"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Save for {formState}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Selected State Summary Bar */}
      <section className={`px-5 py-3.5 app-radius flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${surface.panel}`}>
        <div className="space-y-0.5">
          <div className={`text-sm font-semibold ${surface.textPrimary}`}>
            Showing only: {selectedState}
          </div>
          <p className={`text-xs ${surface.textMuted}`}>
            {filteredPortals.length} portal{filteredPortals.length === 1 ? '' : 's'} matched ·{' '}
            {viewMode === 'detailed' ? 'Full detailed view' : 'Brief summary view'} · Other states excluded
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onAskAboutState(
              `Give me a concise updated guide for ${selectedState} covering Fire NOC, Environment Clearance, and State Pollution Control Board consent fees, timelines, and required documents.`,
              deptFilter,
              selectedState
            )
          }
          className={`px-4 py-2 text-xs font-medium app-radius-sm whitespace-nowrap shrink-0 ${surface.panelMuted} ${surface.textPrimary}`}
        >
          Ask Agent for {selectedState}
        </button>
      </section>

      {/* Portals Grid */}
      {filteredPortals.length === 0 ? (
        <div className={`p-10 text-center app-radius text-sm ${surface.panel} ${surface.textMuted}`}>
          No portals matched your search inside {selectedState}. Clear the search box or switch the department filter.
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-4 items-stretch ${
            viewMode === 'brief' ? 'md:grid-cols-2 lg:grid-cols-3' : 'lg:grid-cols-3'
          }`}
        >
          {filteredPortals.map((portal) => {
            const safePrimary = safeExternalUrl(portal.url);
            const safeSecondary = portal.secondaryUrl ? safeExternalUrl(portal.secondaryUrl) : null;
            const showFull = viewMode === 'detailed' || expandedIds.has(portal.id);

            return (
              <article
                key={portal.id}
                className={`flex flex-col justify-between p-5 app-radius border-l-2 gap-4 ${deptBorder(portal.department)} ${surface.panel}`}
              >
                <div className="space-y-3">
                  {/* Department + Mode */}
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <span className={`inline-flex items-center gap-1.5 font-semibold ${surface.textPrimary}`}>
                      {deptIcon(portal.department)}
                      <span>{deptLabel(portal.department)}</span>
                    </span>
                    {portal.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCustom(portal.id)}
                        aria-label={`Remove ${portal.authority}`}
                        className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  {/* State / Category / Mode */}
                  <div className={`text-[11px] ${surface.textMuted}`}>
                    {portal.state} · {portal.portalMode}
                  </div>

                  {/* Authority Title */}
                  <div className="space-y-1">
                    <h3 className={`font-display text-lg font-semibold leading-snug ${surface.textPrimary}`}>
                      {portal.authority}
                    </h3>
                    <p className={`text-xs leading-relaxed ${surface.textSecondary}`}>
                      {showFull ? portal.description : portal.summary}
                    </p>
                  </div>

                  {/* Brief toggle button when in Brief mode */}
                  {viewMode === 'brief' && (
                    <button
                      type="button"
                      onClick={() => toggleExpand(portal.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium accent-text hover:underline"
                    >
                      {showFull ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" />
                          <span>Hide full details</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" />
                          <span>Show full details</span>
                        </>
                      )}
                    </button>
                  )}

                  {/* Full Detailed Breakdown */}
                  {showFull && (
                    <div className={`pt-3 border-t ${surface.border} space-y-3 text-[11px] leading-relaxed`}>
                      {portal.keyServices.length > 0 && (
                        <div className="space-y-1">
                          <div className={`inline-flex items-center gap-1.5 font-semibold ${surface.textPrimary}`}>
                            <ListChecks className="h-3.5 w-3.5 accent-text shrink-0" />
                            <span>Key Clearances &amp; Services</span>
                          </div>
                          <ul className={`list-disc pl-4 space-y-0.5 ${surface.textSecondary}`}>
                            {portal.keyServices.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {portal.applicableNorms.length > 0 && (
                        <div className="space-y-1">
                          <div className={`font-semibold ${surface.textPrimary}`}>
                            Applicable Acts &amp; Standards
                          </div>
                          <ul className={`list-disc pl-4 space-y-0.5 ${surface.textSecondary}`}>
                            {portal.applicableNorms.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {portal.filingProcess.length > 0 && (
                        <div className="space-y-1">
                          <div className={`font-semibold ${surface.textPrimary}`}>
                            Filing Steps
                          </div>
                          <ol className={`list-decimal pl-4 space-y-0.5 ${surface.textSecondary}`}>
                            {portal.filingProcess.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {portal.requiredDocuments.length > 0 && (
                        <div className="space-y-1">
                          <div className={`inline-flex items-center gap-1.5 font-semibold ${surface.textPrimary}`}>
                            <FileCheck2 className="h-3.5 w-3.5 accent-text shrink-0" />
                            <span>Required Documents</span>
                          </div>
                          <ul className={`list-disc pl-4 space-y-0.5 ${surface.textSecondary}`}>
                            {portal.requiredDocuments.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className={`pt-2 border-t ${surface.border} ${surface.textMuted}`}>
                        <span className={`font-semibold ${surface.textPrimary}`}>Validity &amp; Renewal:</span>{' '}
                        {portal.renewalCycle}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Links */}
                <div className={`flex flex-wrap items-center justify-between gap-2 pt-3 border-t ${surface.border}`}>
                  <div className="flex flex-wrap items-center gap-3">
                    {safePrimary && (
                      <a
                        href={safePrimary}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium accent-text hover:underline"
                      >
                        <span>Official Portal</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {safeSecondary && (
                      <a
                        href={safeSecondary}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1 text-xs hover:underline ${surface.textSecondary}`}
                      >
                        <span>{portal.secondaryLabel || 'Related Portal'}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    )}
                  </div>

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
            );
          })}
        </div>
      )}

      <p className={`text-xs ${surface.textMuted}`}>
        Official links route directly to government and board portals. Always confirm live fee
        schedules and active notifications on the selected state&apos;s portal before final submission.
      </p>
    </div>
  );
};
