import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Droplets,
  Flame,
  Plus,
  Scale,
  Search,
  Trash2,
  Trees,
  X,
} from 'lucide-react';
import {
  GOVT_ORDER_REPOSITORIES,
  GOVT_ORDERS,
  GovtOrderEntry,
} from '../data/governmentOrders';
import { INDIA_STATES } from '../data/states';
import { NocDomain, ThemeConfig } from '../types';
import { getSurfaceClasses } from '../utils/storage';

interface GovtOrdersViewProps {
  config: ThemeConfig;
  selectedState: string;
  onStateChange: (state: string) => void;
  onAskAboutOrder: (prompt: string, domain: NocDomain, state: string) => void;
}

const CUSTOM_ORDERS_KEY = 'chaithu_custom_govt_orders_v1';

interface StoredOrderEntry extends GovtOrderEntry {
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

function readCustomOrders(): StoredOrderEntry[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (o): o is StoredOrderEntry =>
        o &&
        typeof o === 'object' &&
        typeof o.id === 'string' &&
        typeof o.title === 'string' &&
        (o.department === 'fire' || o.department === 'environment' || o.department === 'pcb') &&
        safeExternalUrl(o.url) !== null
    );
  } catch {
    return [];
  }
}

function writeCustomOrders(entries: StoredOrderEntry[]): void {
  try {
    window.localStorage.setItem(CUSTOM_ORDERS_KEY, JSON.stringify(entries));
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

const ORDER_TYPES: GovtOrderEntry['orderType'][] = [
  'Act',
  'Rules',
  'Notification',
  'Amendment',
  'Standard / Code',
  'Government Order',
];

export const GovtOrdersView: React.FC<GovtOrdersViewProps> = ({
  config,
  selectedState,
  onStateChange,
  onAskAboutOrder,
}) => {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<'all' | 'fire' | 'environment' | 'pcb'>('all');
  const [scopeFilter, setScopeFilter] = useState<string>('all'); // 'all' | 'central' | exact state name
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'detailed' | 'brief'>('brief');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [customOrders, setCustomOrders] = useState<StoredOrderEntry[]>(() => readCustomOrders());

  // Add custom GO form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [formDept, setFormDept] = useState<'fire' | 'environment' | 'pcb'>('fire');
  const [formState, setFormState] = useState<string>(selectedState);
  const [formType, setFormType] = useState<GovtOrderEntry['orderType']>('Government Order');
  const [formRef, setFormRef] = useState('');
  const [formYear, setFormYear] = useState(String(new Date().getFullYear()));
  const [formTitle, setFormTitle] = useState('');
  const [formAuthority, setFormAuthority] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formDetails, setFormDetails] = useState('');
  const [formProvisions, setFormProvisions] = useState('');
  const [formApplicability, setFormApplicability] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const surface = getSurfaceClasses(config);

  const allOrders = useMemo<StoredOrderEntry[]>(
    () => [...customOrders, ...GOVT_ORDERS],
    [customOrders]
  );

  // Strict filtering: when a specific state is selected in scopeFilter, only that state's orders show
  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allOrders.filter((order) => {
      if (deptFilter !== 'all' && order.department !== deptFilter) return false;
      if (typeFilter !== 'all' && order.orderType !== typeFilter) return false;
      if (scopeFilter === 'central' && order.scope !== 'Central') return false;
      if (
        scopeFilter !== 'all' &&
        scopeFilter !== 'central' &&
        order.state.trim().toLowerCase() !== scopeFilter.trim().toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        order.title,
        order.reference,
        order.year,
        order.authority,
        order.summary,
        order.details,
        order.applicability,
        order.state,
        order.orderType,
        ...order.keyProvisions,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allOrders, search, deptFilter, typeFilter, scopeFilter]);

  const counts = useMemo(() => {
    return {
      total: allOrders.length,
      fire: allOrders.filter((o) => o.department === 'fire').length,
      environment: allOrders.filter((o) => o.department === 'environment').length,
      pcb: allOrders.filter((o) => o.department === 'pcb').length,
    };
  }, [allOrders]);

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

  const resetForm = () => {
    setFormRef('');
    setFormYear(String(new Date().getFullYear()));
    setFormTitle('');
    setFormAuthority('');
    setFormSummary('');
    setFormDetails('');
    setFormProvisions('');
    setFormApplicability('');
    setFormUrl('');
    setFormError(null);
  };

  const handleAddOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = safeExternalUrl(formUrl);
    if (!formTitle.trim()) {
      setFormError('Please enter the Government Order / Act / Rule title.');
      return;
    }
    if (!safeUrl) {
      setFormError('Please enter a valid official PDF or portal URL starting with https:// or http://.');
      return;
    }
    const targetState = formState.trim() || 'India (National Baseline)';
    const isCentral = targetState === 'India (National Baseline)';
    const newEntry: StoredOrderEntry = {
      id: `custom-go-${Date.now()}`,
      department: formDept,
      scope: isCentral ? 'Central' : 'State',
      state: targetState,
      orderType: formType,
      reference: formRef.trim() || 'State GO',
      year: formYear.trim() || String(new Date().getFullYear()),
      title: formTitle.trim().slice(0, 200),
      authority: formAuthority.trim() || deptLabel(formDept),
      summary: formSummary.trim() || formTitle.trim(),
      details: formDetails.trim() || formSummary.trim() || formTitle.trim(),
      keyProvisions: splitLines(formProvisions),
      applicability: formApplicability.trim() || `Applicable in ${targetState}.`,
      url: safeUrl,
      isCustom: true,
    };

    const next = [newEntry, ...customOrders];
    setCustomOrders(next);
    writeCustomOrders(next);
    // Focus strictly on the added order's state
    setScopeFilter(isCentral ? 'central' : targetState);
    if (!isCentral) onStateChange(targetState);
    setDeptFilter('all');
    setTypeFilter('all');
    setSearch('');
    resetForm();
    setShowAddForm(false);
  };

  const handleRemoveCustom = (id: string) => {
    const next = customOrders.filter((o) => o.id !== id);
    setCustomOrders(next);
    writeCustomOrders(next);
  };

  const scopeLabel =
    scopeFilter === 'all'
      ? 'All India & State Orders'
      : scopeFilter === 'central'
        ? 'Central Orders Only'
        : `Only ${scopeFilter}`;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className={`text-xs font-medium ${surface.textSecondary}`}>
            Acts · Rules · Notifications · Amendments · State GOs
          </p>
          <h1
            className={`font-display text-3xl sm:text-4xl font-semibold tracking-tight ${surface.textPrimary}`}
          >
            Government Orders &amp; Notifications
          </h1>
          <p className={`text-sm ${surface.textSecondary}`}>
            Central Acts/Rules and state-specific orders for all 37 states &amp; UTs covering Fire
            Safety &amp; NOC, Environment Clearance, and Pollution Control Board (PCB) ({counts.total} orders indexed).
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormState(scopeFilter !== 'all' && scopeFilter !== 'central' ? scopeFilter : selectedState);
            setFormError(null);
            setShowAddForm(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Govt Order</span>
        </button>
      </section>

      {/* Official Gazette & Repositories Strip */}
      <section className={`p-5 app-radius space-y-3 ${surface.panel}`}>
        <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${surface.textPrimary}`}>
          <Scale className="h-3.5 w-3.5 accent-text" />
          <span>Official Government Gazette &amp; Statutory Repositories</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {GOVT_ORDER_REPOSITORIES.map((repo) => {
            const safeUrl = safeExternalUrl(repo.url);
            if (!safeUrl) return null;
            return (
              <a
                key={repo.id}
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`p-3 app-radius-sm transition-colors flex flex-col justify-between gap-1 ${surface.panelMuted}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${surface.textPrimary}`}>{repo.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 accent-text shrink-0" />
                </div>
                <p className={`text-[11px] leading-snug ${surface.textMuted}`}>
                  {repo.description}
                </p>
              </a>
            );
          })}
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
            placeholder="Search GO, Act, rule, S.O./G.S.R..."
            className={`w-full pl-9 pr-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
          />
        </div>

        <div className="lg:col-span-3">
          <select
            value={scopeFilter}
            onChange={(e) => {
              const val = e.target.value;
              setScopeFilter(val);
              if (val !== 'all' && val !== 'central') {
                onStateChange(val);
              }
            }}
            aria-label="Filter by jurisdiction or state"
            className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
          >
            <option value="all" className="bg-slate-900 text-slate-100">All India &amp; State Orders</option>
            <option value="central" className="bg-slate-900 text-slate-100">Central Orders Only</option>
            {INDIA_STATES.filter((st) => st !== 'India (National Baseline)').map((st) => (
              <option key={st} value={st} className="bg-slate-900 text-slate-100">
                {st} Only
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by order type"
            className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
          >
            <option value="all" className="bg-slate-900 text-slate-100">All Types</option>
            {ORDER_TYPES.map((t) => (
              <option key={t} value={t} className="bg-slate-900 text-slate-100">
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2 flex flex-wrap items-center gap-1">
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
              className={`px-2 py-1.5 text-xs font-medium app-radius-sm transition-colors whitespace-nowrap ${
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
            className={`px-2.5 py-1.5 text-xs font-medium app-radius-sm transition-colors ${
              viewMode === 'brief' ? 'accent-bg' : `${surface.panelMuted} ${surface.textPrimary}`
            }`}
          >
            Brief
          </button>
          <button
            type="button"
            onClick={() => setViewMode('detailed')}
            className={`px-2.5 py-1.5 text-xs font-medium app-radius-sm transition-colors ${
              viewMode === 'detailed' ? 'accent-bg' : `${surface.panelMuted} ${surface.textPrimary}`
            }`}
          >
            Detailed
          </button>
        </div>
      </section>

      {/* Add Custom Government Order Form */}
      {showAddForm && (
        <section className={`p-5 app-radius space-y-4 ${surface.panel}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                Add Government Order / Circular
              </h2>
              <p className={`text-xs mt-0.5 ${surface.textMuted}`}>
                Save state GOs, department circulars, or official PDF links locally for quick reference.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowAddForm(false);
              }}
              aria-label="Close add government order form"
              className={`p-1.5 app-radius-sm ${surface.panelMuted} ${surface.textSecondary}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleAddOrder} className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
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
              <label className={`text-xs font-medium ${surface.textSecondary}`}>State / Jurisdiction</label>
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
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Order Type</label>
              <select
                value={formType}
                onChange={(e) => setFormType(e.target.value as GovtOrderEntry['orderType'])}
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              >
                {ORDER_TYPES.map((t) => (
                  <option key={t} value={t} className="bg-slate-900 text-slate-100">
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Order / Act / Rule Title *</label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g., G.O.Ms.No. XX — Fire Safety Renewal Guidelines"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Reference / GO Number</label>
              <input
                type="text"
                value={formRef}
                onChange={(e) => setFormRef(e.target.value)}
                placeholder="e.g., G.O.Ms.No. / S.O. / G.S.R."
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Year</label>
              <input
                type="text"
                value={formYear}
                onChange={(e) => setFormYear(e.target.value)}
                placeholder="2026"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Issuing Authority</label>
              <input
                type="text"
                value={formAuthority}
                onChange={(e) => setFormAuthority(e.target.value)}
                placeholder="e.g., State Home Dept / SPCB"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Official PDF / Portal URL *</label>
              <input
                type="url"
                value={formUrl}
                onChange={(e) => setFormUrl(e.target.value)}
                placeholder="https://..."
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="md:col-span-3 space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Brief Summary</label>
              <input
                type="text"
                value={formSummary}
                onChange={(e) => setFormSummary(e.target.value)}
                placeholder="Short summary of what this Government Order directs"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Key Provisions (one per line)</label>
              <textarea
                rows={2}
                value={formProvisions}
                onChange={(e) => setFormProvisions(e.target.value)}
                placeholder="Key requirement 1&#10;Key requirement 2"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-medium ${surface.textSecondary}`}>Applicability</label>
              <textarea
                rows={2}
                value={formApplicability}
                onChange={(e) => setFormApplicability(e.target.value)}
                placeholder="Who must comply with this order"
                className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
              />
            </div>

            {formError && <p className="md:col-span-3 text-xs text-rose-500">{formError}</p>}

            <div className="md:col-span-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  resetForm();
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
                <span>Save Order</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Results Count Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={surface.textSecondary}>
          Showing <span className={`font-semibold ${surface.textPrimary}`}>{filteredOrders.length}</span> order
          {filteredOrders.length === 1 ? '' : 's'} · {scopeLabel}
        </span>
        <span className={surface.textMuted}>
          Fire: {counts.fire} · Environment: {counts.environment} · PCB: {counts.pcb}
        </span>
      </div>

      {/* Orders Grid */}
      {filteredOrders.length === 0 ? (
        <div className={`p-10 text-center app-radius space-y-3 ${surface.panel}`}>
          <p className={`text-sm ${surface.textMuted}`}>
            No separate state orders matched {scopeLabel}. Switch to &ldquo;All India &amp; State Orders&rdquo; for national Acts &amp; Rules, or click &ldquo;Add Govt Order&rdquo; to record a state-specific GO.
          </p>
          {scopeFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setScopeFilter('all')}
              className={`px-4 py-2 text-xs font-medium app-radius-sm ${surface.panelMuted} ${surface.textPrimary}`}
            >
              Show All India &amp; State Orders
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {filteredOrders.map((order) => {
            const safeUrl = safeExternalUrl(order.url);
            const showFull = viewMode === 'detailed' || expandedIds.has(order.id);

            return (
              <article
                key={order.id}
                className={`flex flex-col justify-between p-5 app-radius border-l-2 gap-3.5 ${deptBorder(order.department)} ${surface.panel}`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <span className={`inline-flex items-center gap-1.5 font-semibold ${surface.textPrimary}`}>
                      {deptIcon(order.department)}
                      <span>{deptLabel(order.department)}</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[11px] tabular-nums ${surface.textMuted}`}>
                        {order.year}
                      </span>
                      {order.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustom(order.id)}
                          aria-label={`Remove ${order.title}`}
                          className="text-rose-400 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className={`text-[11px] ${surface.textMuted}`}>
                    {order.scope} · {order.state} · {order.orderType} · {order.reference}
                  </div>

                  <div className="space-y-1">
                    <h2 className={`font-display text-base font-semibold leading-snug ${surface.textPrimary}`}>
                      {order.title}
                    </h2>
                    <p className={`text-xs leading-relaxed ${surface.textSecondary}`}>
                      {showFull ? order.details : order.summary}
                    </p>
                  </div>

                  {viewMode === 'brief' && (
                    <button
                      type="button"
                      onClick={() => toggleExpand(order.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium accent-text hover:underline"
                    >
                      {showFull ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" />
                          <span>Hide details</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" />
                          <span>Show full details</span>
                        </>
                      )}
                    </button>
                  )}

                  {showFull && (
                    <div className={`pt-3 border-t ${surface.border} space-y-2.5 text-[11px] leading-relaxed`}>
                      <div className={surface.textMuted}>
                        <span className={`font-semibold ${surface.textPrimary}`}>Issuing Authority:</span>{' '}
                        {order.authority}
                      </div>
                      {order.keyProvisions.length > 0 && (
                        <div className="space-y-1">
                          <div className={`font-semibold ${surface.textPrimary}`}>Key Provisions</div>
                          <ul className={`list-disc pl-4 space-y-0.5 ${surface.textSecondary}`}>
                            {order.keyProvisions.map((p, idx) => (
                              <li key={idx}>{p}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div className={surface.textMuted}>
                        <span className={`font-semibold ${surface.textPrimary}`}>Applies To:</span>{' '}
                        {order.applicability}
                      </div>
                    </div>
                  )}
                </div>

                <div className={`flex flex-wrap items-center justify-between gap-2 pt-3 border-t ${surface.border}`}>
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium accent-text hover:underline"
                    >
                      <span>Official Order Source</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className={`text-xs ${surface.textMuted}`}>No link available</span>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onAskAboutOrder(
                        `Explain the key requirements and practical compliance checklist under ${order.title} (${order.reference}) for ${order.state}.`,
                        order.department,
                        order.state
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
        Statutory summaries are provided for quick public reference. Always verify latest gazette
        amendments and state-level Government Orders directly on e-Gazette of India or the
        respective official board portal before final compliance filing.
      </p>
    </div>
  );
};
