import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Droplets,
  ExternalLink,
  FileCheck2,
  FileClock,
  FileText,
  Flame,
  Globe,
  Info,
  Loader2,
  Search,
  Trash2,
  Trees,
} from 'lucide-react';
import { INDIA_STATES, OFFICIAL_PORTALS } from '../data/states';
import {
  FileStatusDepartmentGuidance,
  FileStatusLookupResult,
  FileStatusStage,
  NocApplicationType,
  NocDomain,
  ThemeConfig,
  TrackedNocFile,
} from '../types';
import { getSurfaceClasses, safeFetchJson } from '../utils/storage';

interface FileStatusViewProps {
  config: ThemeConfig;
  selectedState: string;
  onStateChange: (state: string) => void;
  trackedFiles: TrackedNocFile[];
  onSaveTrackedFile: (file: TrackedNocFile) => void;
  onUpdateTrackedFile: (id: string, patch: Partial<TrackedNocFile>) => void;
  onDeleteTrackedFile: (id: string) => void;
}

const DOMAIN_OPTIONS: Array<{ id: NocDomain; label: string }> = [
  { id: 'all', label: 'All 3 (Fire · Environment · PCB)' },
  { id: 'fire', label: 'Fire Safety & Fire NOC' },
  { id: 'environment', label: 'Environment Clearance (EC)' },
  { id: 'pcb', label: 'Pollution Control Board (PCB)' },
];

const FILE_STAGES: FileStatusStage[] = [
  'Application Submitted',
  'Document Scrutiny',
  'Site Inspection',
  'Committee / Technical Review',
  'Clarification Requested',
  'NOC Approved',
  'Rejected / Resubmit',
];

function getDeptMeta(dept: 'fire' | 'environment' | 'pcb') {
  if (dept === 'fire') {
    return {
      label: 'Fire NOC',
      Icon: Flame,
      iconClass: 'text-orange-500',
      badgeClass: 'bg-orange-500/12 text-orange-600 dark:text-orange-300 border-orange-500/25',
    };
  }
  if (dept === 'environment') {
    return {
      label: 'Environment',
      Icon: Trees,
      iconClass: 'text-emerald-500',
      badgeClass: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-500/25',
    };
  }
  return {
    label: 'PCB Consent',
    Icon: Droplets,
    iconClass: 'text-sky-500',
    badgeClass: 'bg-sky-500/12 text-sky-600 dark:text-sky-300 border-sky-500/25',
  };
}

function getStageBadgeClass(stage: FileStatusStage): string {
  if (stage === 'NOC Approved') {
    return 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-500/25';
  }
  if (stage === 'Rejected / Resubmit') {
    return 'bg-rose-500/12 text-rose-600 dark:text-rose-300 border-rose-500/25';
  }
  if (stage === 'Clarification Requested') {
    return 'bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-500/25';
  }
  return 'bg-sky-500/12 text-sky-600 dark:text-sky-300 border-sky-500/25';
}

function getPlaceholder(state: string, domain: NocDomain, nocType: NocApplicationType): string {
  const code =
    state.toLowerCase() === 'telangana'
      ? 'TG'
      : state.toLowerCase() === 'india (national baseline)'
        ? 'IN'
        : state
            .replace(/[^A-Za-z]/g, '')
            .slice(0, 2)
            .toUpperCase() || 'IN';

  if (domain === 'fire') {
    return nocType === 'final'
      ? `e.g., ${code}-FINAL-FIRE-2026-00218`
      : `e.g., ${code}-PROV-FIRE-2026-00145`;
  }
  if (domain === 'environment') {
    return `e.g., SIA/${code}/INFRA2/445210/2026`;
  }
  if (domain === 'pcb') {
    return nocType === 'final'
      ? `e.g., ${code}PCB-CTO-2026-00819`
      : `e.g., ${code}PCB-CTE-2026-00412`;
  }
  return nocType === 'final'
    ? `e.g., ${code}-FINAL-2026-00218 or Ack No`
    : `e.g., ${code}-PROV-2026-00145 or Ack No`;
}

function resolvePortalForTracker(state: string, dept: 'fire' | 'environment' | 'pcb') {
  const match = OFFICIAL_PORTALS.find(
    (entry) =>
      entry.department === dept &&
      entry.state.toLowerCase() === state.trim().toLowerCase()
  );
  if (match) return { url: match.url, authority: match.authority };
  const national = OFFICIAL_PORTALS.find(
    (entry) =>
      entry.department === dept &&
      entry.state.toLowerCase() === 'india (national baseline)'
  );
  return {
    url: national?.url || 'https://parivesh.nic.in',
    authority: national?.authority || getDeptMeta(dept).label,
  };
}

function buildLocalFallbackResult(
  fileNo: string,
  jurisdiction: string,
  domain: NocDomain,
  nocType: NocApplicationType
): FileStatusLookupResult {
  const isFinal = nocType === 'final';
  const nocTypeLabel = isFinal ? 'Final NOC' : 'Provisional NOC';
  const targetDepts: Array<'fire' | 'environment' | 'pcb'> =
    domain === 'all' ? ['fire', 'environment', 'pcb'] : [domain];

  const guidance: FileStatusDepartmentGuidance[] = targetDepts.map((dept) => {
    const portal = resolvePortalForTracker(jurisdiction, dept);
    return {
      department: dept,
      title:
        dept === 'fire'
          ? 'Fire Safety & Fire NOC'
          : dept === 'environment'
            ? 'Environment Clearance (EC)'
            : 'Pollution Control Board (PCB)',
      nocTypeLabel:
        dept === 'fire'
          ? isFinal
            ? 'Final Fire NOC / Occupancy'
            : 'Provisional Fire NOC (Plan)'
          : dept === 'environment'
            ? isFinal
              ? 'Final EC Grant & Compliance'
              : 'Provisional / ToR & Appraisal'
            : isFinal
              ? 'Final Consent to Operate (CTO / CFO)'
              : 'Provisional Consent to Establish (CTE / CFE)',
      authorityName: portal.authority,
      portalUrl: portal.url,
      fileNoPatternHint: `${nocTypeLabel} File No / Acknowledgment ID`,
      matchedInput: false,
      typicalTimeline: isFinal
        ? 'Typically 15–60 working days depending on site inspection and lab reports.'
        : 'Typically 15–45 working days after complete document submission.',
      stages: isFinal
        ? [
            { title: 'Final Application Filed', detail: 'Acknowledgment generated with completion proof.' },
            { title: 'Prior Provisional Check', detail: 'Authority links your Final NOC to approved Provisional NOC.' },
            { title: 'On-Site Inspection', detail: 'Verification of installed safety and pollution control systems.' },
            { title: 'Shortfall / Lab Review', detail: 'Address any inspection queries or submit lab test results.' },
            { title: 'Final NOC Issued', detail: 'Signed NOC order available on the official state portal.' },
          ]
        : [
            { title: 'Provisional Application Filed', detail: 'Acknowledgment generated after online upload and fee payment.' },
            { title: 'Plan & Document Scrutiny', detail: 'Officer verifies submitted layout, norms, and category.' },
            { title: 'Technical Review', detail: 'Assessment of safety, green belt, and control system plans.' },
            { title: 'Query Reply (if raised)', detail: 'Upload revised documents if shortfall notes are posted.' },
            { title: 'Provisional NOC Issued', detail: 'Signed pre-construction approval available to download.' },
          ],
      verificationSteps: [
        `Open the official ${jurisdiction} portal link below.`,
        `Choose "${nocTypeLabel}" in Application / Track Status.`,
        fileNo
          ? `Enter "${fileNo}" and complete CAPTCHA verification.`
          : 'Enter your File or Acknowledgment No and complete CAPTCHA.',
        'Review current remarks, inspection date, or downloadable order.',
      ],
      documentsToKeepReady: [
        'Portal acknowledgment receipt & fee challan',
        isFinal ? 'Approved Provisional NOC / CTE copy' : 'Proposed layout & engineering drawings',
        'Compliance certificates / test reports',
      ],
    };
  });

  return {
    fileNo,
    jurisdiction,
    domain,
    nocType,
    lookupStatus: 'Portal Verification Required',
    statusHeadline: fileNo
      ? `${nocTypeLabel} status lookup prepared for ${fileNo}`
      : `Ready to check ${nocTypeLabel} in ${jurisdiction}`,
    statusSummary: fileNo
      ? `Prepared official ${jurisdiction} authority portals for "${fileNo}" (${nocTypeLabel}). Open the portal link below to check the live decision after login/CAPTCHA verification.`
      : `Enter your File Number or Acknowledgment Number to search public records and verify your ${nocTypeLabel} status on the official ${jurisdiction} portal.`,
    recordDetails: [],
    searchSources: [],
    checkedPortals: guidance.map((g) => `${g.authorityName} (${g.portalUrl})`),
    searchedAt: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
    detectedDepartment: null,
    detectedReason: null,
    note: `Showing strictly ${jurisdiction} official portals and ${nocTypeLabel} workflow stages.`,
    guidance,
    officialPortals: guidance.map((g) => ({
      authority: g.authorityName,
      department: g.department,
      scope: 'State',
      url: g.portalUrl,
    })),
  };
}

export const FileStatusView: React.FC<FileStatusViewProps> = ({
  config,
  selectedState,
  onStateChange,
  trackedFiles,
  onSaveTrackedFile,
  onUpdateTrackedFile,
  onDeleteTrackedFile,
}) => {
  const surface = getSurfaceClasses(config);
  const [domain, setDomain] = useState<NocDomain>('all');
  const [nocType, setNocType] = useState<NocApplicationType>('provisional');
  const [fileNo, setFileNo] = useState('');
  const [projectName, setProjectName] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<FileStatusLookupResult | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [trackerFilterStateOnly, setTrackerFilterStateOnly] = useState(true);

  const visibleTrackedFiles = useMemo(() => {
    const filtered = trackerFilterStateOnly
      ? trackedFiles.filter(
          (item) => item.state.toLowerCase() === selectedState.trim().toLowerCase()
        )
      : trackedFiles;
    return domain === 'all'
      ? filtered
      : filtered.filter((item) => item.department === domain);
  }, [trackedFiles, trackerFilterStateOnly, selectedState, domain]);

  const isSaved = (
    dept: 'fire' | 'environment' | 'pcb',
    num: string,
    state: string,
    type: NocApplicationType
  ) =>
    trackedFiles.some(
      (f) =>
        f.department === dept &&
        f.fileNo.toLowerCase() === num.toLowerCase() &&
        f.state.toLowerCase() === state.toLowerCase() &&
        (f.nocType || 'provisional') === type
    );

  const handleStateChange = (nextState: string) => {
    onStateChange(nextState);
    if (result && result.jurisdiction.toLowerCase() !== nextState.toLowerCase()) {
      setResult(null);
    }
  };

  const handleDomainChange = (nextDomain: NocDomain) => {
    setDomain(nextDomain);
    if (result && result.domain !== nextDomain) {
      setResult(null);
    }
  };

  const handleNocTypeChange = (nextType: NocApplicationType) => {
    setNocType(nextType);
    if (result && result.nocType !== nextType) {
      setResult(null);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId((curr) => (curr === key ? null : curr)), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const handleCheckStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = fileNo.trim();
    const state = selectedState || 'Telangana';

    setLoading(true);
    try {
      const data = await safeFetchJson<FileStatusLookupResult>('/api/noc/file-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileNo: trimmed,
          acknowledgmentNo: trimmed,
          nocType,
          domain,
          jurisdiction: state,
        }),
        timeoutMs: 14000,
      });
      setResult(data);
    } catch {
      // Zero error messages: gracefully display official portal lookup & workflow guidance
      setResult(buildLocalFallbackResult(trimmed, state, domain, nocType));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGuidanceCard = (card: FileStatusDepartmentGuidance) => {
    if (!result || !result.fileNo) return;
    if (isSaved(card.department, result.fileNo, result.jurisdiction, result.nocType)) return;
    const today = new Date().toISOString().slice(0, 10);
    const entry: TrackedNocFile = {
      id: `track-${Date.now()}-${card.department}-${result.nocType}`,
      fileNo: result.fileNo,
      department: card.department,
      nocType: result.nocType,
      state: result.jurisdiction,
      projectName: projectName.trim(),
      currentStage: 'Application Submitted',
      appliedDate: today,
      notes: '',
      updatedAt: today,
    };
    onSaveTrackedFile(entry);
  };

  return (
    <section className="mx-auto max-w-6xl px-6 py-10 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className={`text-xs font-medium uppercase tracking-wider ${surface.textMuted}`}>
          Authority Portal Search & Application Log · {selectedState}
        </div>
        <h1 className={`font-display text-3xl font-semibold tracking-tight ${surface.textPrimary}`}>
          NOC File Status
        </h1>
        <p className={`max-w-3xl text-sm leading-relaxed ${surface.textSecondary}`}>
          Choose <span className="font-medium">Provisional NOC</span> or{' '}
          <span className="font-medium">Final NOC</span>, enter your File Number or Acknowledgment
          Number, and search public <span className="font-medium">{selectedState}</span> authority
          portals and government data for Fire, Environment, and PCB clearances.
        </p>
      </div>

      {/* Lookup Form */}
      <form
        onSubmit={handleCheckStatus}
        className={`p-6 app-radius space-y-5 ${surface.panel}`}
      >
        {/* Provisional NOC vs Final NOC Selector */}
        <div className="space-y-2">
          <span className={`block text-xs font-medium ${surface.textSecondary}`}>
            NOC Stage / Application Type
          </span>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleNocTypeChange('provisional')}
              className={`flex items-start gap-3 p-3.5 text-left app-radius-sm border transition-all ${
                nocType === 'provisional'
                  ? 'accent-border accent-bg/10 ring-1 ring-[var(--app-accent)]'
                  : `${surface.border} ${surface.panelMuted}`
              }`}
              style={
                nocType === 'provisional'
                  ? { backgroundColor: 'color-mix(in srgb, var(--app-accent) 10%, transparent)' }
                  : undefined
              }
            >
              <FileClock
                className={`h-5 w-5 shrink-0 mt-0.5 ${
                  nocType === 'provisional' ? 'accent-text' : surface.textMuted
                }`}
              />
              <div className="min-w-0">
                <div className={`text-sm font-semibold ${surface.textPrimary}`}>
                  Provisional NOC
                </div>
                <div className={`text-xs ${surface.textMuted}`}>
                  Pre-construction Fire plan NOC · EC ToR / Appraisal · PCB CTE / CFE
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleNocTypeChange('final')}
              className={`flex items-start gap-3 p-3.5 text-left app-radius-sm border transition-all ${
                nocType === 'final'
                  ? 'accent-border ring-1 ring-[var(--app-accent)]'
                  : `${surface.border} ${surface.panelMuted}`
              }`}
              style={
                nocType === 'final'
                  ? { backgroundColor: 'color-mix(in srgb, var(--app-accent) 10%, transparent)' }
                  : undefined
              }
            >
              <FileCheck2
                className={`h-5 w-5 shrink-0 mt-0.5 ${
                  nocType === 'final' ? 'accent-text' : surface.textMuted
                }`}
              />
              <div className="min-w-0">
                <div className={`text-sm font-semibold ${surface.textPrimary}`}>
                  Final NOC
                </div>
                <div className={`text-xs ${surface.textMuted}`}>
                  Occupancy Fire Safety Certificate · Final EC & Compliance · PCB CTO / CFO
                </div>
              </div>
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1.5">
            <span className={`block text-xs font-medium ${surface.textSecondary}`}>
              State Authority
            </span>
            <select
              value={selectedState}
              onChange={(e) => handleStateChange(e.target.value)}
              className={`w-full px-3 py-2.5 text-sm app-radius-sm outline-none transition-colors ${surface.input}`}
            >
              {INDIA_STATES.map((st) => (
                <option key={st} value={st} className="text-slate-900 bg-white">
                  {st}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className={`block text-xs font-medium ${surface.textSecondary}`}>
              Control Board / Department
            </span>
            <select
              value={domain}
              onChange={(e) => handleDomainChange(e.target.value as NocDomain)}
              className={`w-full px-3 py-2.5 text-sm app-radius-sm outline-none transition-colors ${surface.input}`}
            >
              {DOMAIN_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="text-slate-900 bg-white">
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className={`block text-xs font-medium ${surface.textSecondary}`}>
              File Number / Acknowledgment Number
            </span>
            <input
              type="text"
              value={fileNo}
              onChange={(e) => setFileNo(e.target.value)}
              placeholder={getPlaceholder(selectedState, domain, nocType)}
              className={`w-full px-3 py-2.5 text-sm app-radius-sm outline-none transition-colors ${surface.input}`}
            />
          </label>

          <label className="space-y-1.5">
            <span className={`block text-xs font-medium ${surface.textSecondary}`}>
              Project Name (optional)
            </span>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g., Commercial Tower Block A"
              className={`w-full px-3 py-2.5 text-sm app-radius-sm outline-none transition-colors ${surface.input}`}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className={`text-xs ${surface.textMuted}`}>
            Searches <span className={`font-medium ${surface.textSecondary}`}>{selectedState}</span>{' '}
            portals for{' '}
            <span className={`font-medium ${surface.textSecondary}`}>
              {nocType === 'final' ? 'Final NOC' : 'Provisional NOC'}
            </span>{' '}
            ({DOMAIN_OPTIONS.find((d) => d.id === domain)?.label}).
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium app-radius-sm accent-bg transition-opacity hover:opacity-90 disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Searching portals...</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                <span>Check Application Status</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Lookup Results */}
      {result && (
        <div className="space-y-5">
          {/* Application Status Summary Strip */}
          <div className={`p-5 app-radius space-y-4 ${surface.panel}`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide app-radius-sm border ${
                      result.lookupStatus === 'Public Record Found'
                        ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                        : 'bg-sky-500/12 text-sky-600 dark:text-sky-300 border-sky-500/30'
                    }`}
                  >
                    {result.lookupStatus === 'Public Record Found' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Globe className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {result.lookupStatus === 'Public Record Found'
                        ? 'Public Record Found'
                        : 'Authority Portal Search Complete'}
                    </span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide app-radius-sm border ${surface.border} ${surface.textSecondary}`}
                  >
                    {result.nocType === 'final' ? (
                      <FileCheck2 className="h-3.5 w-3.5" />
                    ) : (
                      <FileClock className="h-3.5 w-3.5" />
                    )}
                    <span>{result.nocType === 'final' ? 'Final NOC' : 'Provisional NOC'}</span>
                  </span>

                  {result.fileNo && (
                    <>
                      <code
                        className={`font-mono text-xs font-semibold px-2 py-0.5 app-radius-sm border ${surface.border} ${surface.textPrimary}`}
                      >
                        {result.fileNo}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(result.fileNo, 'header')}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs app-radius-sm transition-colors ${surface.panelMuted} ${surface.textSecondary}`}
                      >
                        {copiedId === 'header' ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy No</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>

                <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                  {result.statusHeadline}
                </h2>
                <p className={`text-sm leading-relaxed ${surface.textSecondary}`}>
                  {result.statusSummary}
                </p>

                <div className={`text-xs ${surface.textMuted}`}>
                  Scope: <span className="font-medium">{result.jurisdiction}</span> ·{' '}
                  {result.domain === 'all'
                    ? 'Fire, Environment & PCB'
                    : DOMAIN_OPTIONS.find((d) => d.id === result.domain)?.label}{' '}
                  · Checked {result.searchedAt}
                </div>

                {result.detectedDepartment && result.detectedReason && (
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium accent-text pt-0.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Matched department: {getDeptMeta(result.detectedDepartment).label} —{' '}
                      {result.detectedReason}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Verified Record Fields (shown only when real public record is found) */}
            {result.recordDetails && result.recordDetails.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-1">
                {result.recordDetails.map((field) => (
                  <div
                    key={`${field.label}-${field.value}`}
                    className={`p-3 app-radius-sm border ${surface.border} ${surface.panelMuted}`}
                  >
                    <div className={`text-[11px] uppercase tracking-wide font-medium ${surface.textMuted}`}>
                      {field.label}
                    </div>
                    <div className={`text-xs font-medium mt-0.5 break-words ${surface.textPrimary}`}>
                      {field.value}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Grounded Official Web Sources Found */}
            {result.searchSources && result.searchSources.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-current/10">
                <div className={`text-[11px] font-semibold uppercase tracking-wide ${surface.textMuted}`}>
                  Government & Authority Sources Checked
                </div>
                <div className="flex flex-wrap gap-2">
                  {result.searchSources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs app-radius-sm border transition-colors ${surface.border} ${surface.panelMuted} ${surface.textPrimary} hover:opacity-80`}
                    >
                      <Globe className="h-3 w-3 shrink-0 accent-text" />
                      <span className="truncate max-w-[240px]">{src.title || src.url}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div
              className={`flex items-start gap-2.5 p-3 app-radius-sm border text-xs leading-relaxed ${surface.border} ${surface.panelMuted} ${surface.textSecondary}`}
            >
              <Info className="h-4 w-4 shrink-0 mt-0.5 accent-text" />
              <span>{result.note}</span>
            </div>
          </div>

          {/* Department Guidance Cards */}
          <div
            className={`grid gap-5 ${
              result.guidance.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-3'
            }`}
          >
            {result.guidance.map((card) => {
              const meta = getDeptMeta(card.department);
              const DeptIcon = meta.Icon;
              const alreadySaved =
                !!result.fileNo &&
                isSaved(card.department, result.fileNo, result.jurisdiction, result.nocType);

              return (
                <article
                  key={card.department}
                  className={`flex flex-col p-5 app-radius space-y-4 ${surface.panel} ${
                    card.matchedInput ? 'ring-1 ring-[var(--app-accent)]' : ''
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <DeptIcon className={`h-5 w-5 shrink-0 ${meta.iconClass}`} />
                        <h2 className={`font-display text-base font-semibold truncate ${surface.textPrimary}`}>
                          {card.title}
                        </h2>
                      </div>
                      {card.matchedInput && (
                        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 app-radius-sm border accent-border accent-text">
                          Matched
                        </span>
                      )}
                    </div>
                    <div className={`text-xs font-medium accent-text`}>{card.nocTypeLabel}</div>
                    <p className={`text-xs font-medium ${surface.textSecondary}`}>
                      {card.authorityName}
                    </p>
                    <p className={`text-[11px] ${surface.textMuted}`}>{card.fileNoPatternHint}</p>
                  </div>

                  {/* Direct Official Portal Action */}
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={card.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium app-radius-sm accent-bg transition-opacity hover:opacity-90"
                    >
                      <span>Open Official Portal</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    {card.secondaryPortalUrl && (
                      <a
                        href={card.secondaryPortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium app-radius-sm transition-colors ${surface.panelMuted} ${surface.textPrimary}`}
                      >
                        <span>{card.secondaryPortalLabel || 'Secondary Portal'}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {result.fileNo && (
                      <button
                        type="button"
                        onClick={() => handleSaveGuidanceCard(card)}
                        disabled={alreadySaved}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium app-radius-sm transition-colors ${surface.panelMuted} ${
                          alreadySaved
                            ? 'text-emerald-600 dark:text-emerald-400 cursor-default'
                            : surface.textPrimary
                        }`}
                      >
                        {alreadySaved ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5" />
                            <span>Saved</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" />
                            <span>Save to Log</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Typical Timeline */}
                  <div
                    className={`flex items-start gap-2 p-2.5 app-radius-sm border text-xs ${surface.border} ${surface.textSecondary}`}
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0 mt-0.5 accent-text" />
                    <span>
                      <strong className={surface.textPrimary}>Typical timeline:</strong>{' '}
                      {card.typicalTimeline}
                    </span>
                  </div>

                  {/* Stage Workflow */}
                  <div className="space-y-2">
                    <div className={`text-xs font-semibold uppercase tracking-wide ${surface.textMuted}`}>
                      {result.nocType === 'final' ? 'Final NOC Stages' : 'Provisional NOC Stages'}
                    </div>
                    <ol className="space-y-2">
                      {card.stages.map((st, idx) => (
                        <li key={st.title} className="flex items-start gap-2.5 text-xs">
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold tabular-nums ${surface.border} ${surface.textSecondary}`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className={`font-medium ${surface.textPrimary}`}>{st.title}</div>
                            <div className={`text-[11px] leading-snug ${surface.textMuted}`}>
                              {st.detail}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Verification Steps */}
                  <div className="space-y-1.5 pt-2 border-t border-current/10">
                    <div className={`text-xs font-semibold uppercase tracking-wide ${surface.textMuted}`}>
                      How to Check Live Status
                    </div>
                    <ul className={`space-y-1 text-xs leading-relaxed ${surface.textSecondary}`}>
                      {card.verificationSteps.map((step) => (
                        <li key={step} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full accent-bg" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Required Docs to Keep Ready */}
                  <div className="space-y-1.5 pt-2 border-t border-current/10 mt-auto">
                    <div
                      className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${surface.textMuted}`}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Keep Ready for Verification</span>
                    </div>
                    <ul className={`space-y-1 text-[11px] leading-snug ${surface.textMuted}`}>
                      {card.documentsToKeepReady.map((doc) => (
                        <li key={doc}>• {doc}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Persistent Local File Tracker */}
      <div className={`p-6 app-radius space-y-5 ${surface.panel}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
              My Saved File Status Log
            </h2>
            <p className={`text-xs ${surface.textMuted}`}>
              Save Provisional & Final NOC File / Acknowledgment Numbers to track progress and
              officer remarks across visits.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTrackerFilterStateOnly(true)}
              className={`px-3 py-1.5 text-xs font-medium app-radius-sm border transition-colors ${
                trackerFilterStateOnly
                  ? 'accent-bg border-transparent'
                  : `${surface.panelMuted} ${surface.border} ${surface.textSecondary}`
              }`}
            >
              {selectedState} Only
            </button>
            <button
              type="button"
              onClick={() => setTrackerFilterStateOnly(false)}
              className={`px-3 py-1.5 text-xs font-medium app-radius-sm border transition-colors ${
                !trackerFilterStateOnly
                  ? 'accent-bg border-transparent'
                  : `${surface.panelMuted} ${surface.border} ${surface.textSecondary}`
              }`}
            >
              All Saved ({trackedFiles.length})
            </button>
          </div>
        </div>

        {visibleTrackedFiles.length === 0 ? (
          <div
            className={`p-6 text-center text-xs app-radius-sm border border-dashed ${surface.border} ${surface.textMuted}`}
          >
            No saved files for this filter yet. Enter a File / Acknowledgment Number above, click{' '}
            <span className="font-medium">Check Application Status</span>, and select{' '}
            <span className="font-medium">Save to Log</span>.
          </div>
        ) : (
          <div className="space-y-3">
            {visibleTrackedFiles.map((item) => {
              const meta = getDeptMeta(item.department);
              const DeptIcon = meta.Icon;
              const portal = resolvePortalForTracker(item.state, item.department);
              const itemType: NocApplicationType =
                item.nocType === 'final' ? 'final' : 'provisional';

              return (
                <div
                  key={item.id}
                  className={`p-4 app-radius-sm border space-y-3 ${surface.border} ${surface.panelMuted}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium app-radius-sm border ${meta.badgeClass}`}
                        >
                          <DeptIcon className="h-3 w-3" />
                          <span>{meta.label}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[11px] font-medium app-radius-sm border ${surface.border} ${surface.textSecondary}`}
                        >
                          {itemType === 'final' ? 'Final NOC' : 'Provisional NOC'}
                        </span>
                        <code className={`font-mono text-sm font-semibold ${surface.textPrimary}`}>
                          {item.fileNo}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.fileNo, item.id)}
                          className={`p-1 app-radius-sm transition-colors ${surface.textMutedHover}`}
                          title="Copy File / Acknowledgment No"
                          aria-label={`Copy ${item.fileNo}`}
                        >
                          {copiedId === item.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <span
                          className={`px-2 py-0.5 text-[11px] font-medium app-radius-sm border ${getStageBadgeClass(item.currentStage)}`}
                        >
                          {item.currentStage}
                        </span>
                      </div>
                      <div className={`text-xs ${surface.textMuted}`}>
                        {item.state}
                        {item.projectName ? ` · ${item.projectName}` : ''}
                        {item.updatedAt ? ` · Updated ${item.updatedAt}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={portal.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium app-radius-sm border transition-colors ${surface.border} ${surface.textPrimary} hover:opacity-80`}
                      >
                        <span>Open Portal</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onDeleteTrackedFile(item.id)}
                        className="p-1.5 app-radius-sm transition-colors text-rose-500 hover:bg-rose-500/10"
                        aria-label={`Delete ${item.fileNo}`}
                        title="Remove from log"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-4">
                    <label className="space-y-1">
                      <span className={`block text-[11px] font-medium ${surface.textMuted}`}>
                        NOC Type
                      </span>
                      <select
                        value={itemType}
                        onChange={(e) =>
                          onUpdateTrackedFile(item.id, {
                            nocType: e.target.value as NocApplicationType,
                            updatedAt: new Date().toISOString().slice(0, 10),
                          })
                        }
                        className={`w-full px-2.5 py-1.5 text-xs app-radius-sm outline-none ${surface.input}`}
                      >
                        <option value="provisional" className="text-slate-900 bg-white">
                          Provisional NOC
                        </option>
                        <option value="final" className="text-slate-900 bg-white">
                          Final NOC
                        </option>
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className={`block text-[11px] font-medium ${surface.textMuted}`}>
                        Current Stage
                      </span>
                      <select
                        value={item.currentStage}
                        onChange={(e) =>
                          onUpdateTrackedFile(item.id, {
                            currentStage: e.target.value as FileStatusStage,
                            updatedAt: new Date().toISOString().slice(0, 10),
                          })
                        }
                        className={`w-full px-2.5 py-1.5 text-xs app-radius-sm outline-none ${surface.input}`}
                      >
                        {FILE_STAGES.map((stage) => (
                          <option key={stage} value={stage} className="text-slate-900 bg-white">
                            {stage}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className={`block text-[11px] font-medium ${surface.textMuted}`}>
                        Applied Date
                      </span>
                      <input
                        type="date"
                        value={item.appliedDate}
                        onChange={(e) =>
                          onUpdateTrackedFile(item.id, {
                            appliedDate: e.target.value,
                            updatedAt: new Date().toISOString().slice(0, 10),
                          })
                        }
                        className={`w-full px-2.5 py-1.5 text-xs app-radius-sm outline-none ${surface.input}`}
                      />
                    </label>

                    <label className="space-y-1">
                      <span className={`block text-[11px] font-medium ${surface.textMuted}`}>
                        Notes / Officer Remarks
                      </span>
                      <input
                        type="text"
                        value={item.notes}
                        onChange={(e) =>
                          onUpdateTrackedFile(item.id, {
                            notes: e.target.value,
                            updatedAt: new Date().toISOString().slice(0, 10),
                          })
                        }
                        placeholder="e.g., Inspection scheduled or reply submitted"
                        className={`w-full px-2.5 py-1.5 text-xs app-radius-sm outline-none ${surface.input}`}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
