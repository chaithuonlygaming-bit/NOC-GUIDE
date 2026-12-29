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
  UserCheck,
} from 'lucide-react';
import { INDIA_STATES, OFFICIAL_PORTALS } from '../data/states';
import {
  FileDeskStep,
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

function buildLocalOfficerChain(
  dept: 'fire' | 'environment' | 'pcb',
  jurisdiction: string,
  isFinal: boolean
): FileDeskStep[] {
  if (dept === 'fire') {
    return isFinal
      ? [
          { desk: 'Desk 1', roleTitle: 'Online Intake / Assistant Fire Officer (AFO)', typicalDays: '1–2 days', action: 'Verifies fee payment, Provisional NOC copy, and completion documents.' },
          { desk: 'Desk 2', roleTitle: 'Station Fire Officer (SFO) / Inspecting Officer', typicalDays: '5–10 days', action: 'Conducts on-site inspection of hydrants, sprinklers, pumps, and alarms.' },
          { desk: 'Desk 3', roleTitle: 'District Fire Officer (DFO)', typicalDays: '3–5 days', action: 'Reviews inspection report and shortfall compliance.' },
          { desk: 'Desk 4', roleTitle: 'Regional Fire Officer (RFO)', typicalDays: '3–5 days', action: 'Endorses compliance for high-rise / special buildings.' },
          { desk: 'Desk 5', roleTitle: `Director General (DG) — ${jurisdiction} Fire Services`, typicalDays: '3–7 days', action: 'Approves and signs Final Fire Safety Certificate / NOC.' },
        ]
      : [
          { desk: 'Desk 1', roleTitle: 'Online Intake / Scrutiny Clerk', typicalDays: '1–2 days', action: 'Checks fee receipt, ownership proof, and plan upload.' },
          { desk: 'Desk 2', roleTitle: 'Station / Assistant Fire Officer (SFO / AFO)', typicalDays: '3–5 days', action: 'Initial NBC Part 4 drawing check (setbacks, road width, exits).' },
          { desk: 'Desk 3', roleTitle: 'District Fire Officer (DFO)', typicalDays: '4–6 days', action: 'Checks tank capacity, pump rating, hydrant/sprinkler layout.' },
          { desk: 'Desk 4', roleTitle: 'Regional Fire Officer (RFO)', typicalDays: '3–4 days', action: 'Scrutinizes high-rise / commercial building proposals.' },
          { desk: 'Desk 5', roleTitle: `Director General (DG) — ${jurisdiction} Fire Services`, typicalDays: '3–5 days', action: 'Signs Provisional Fire NOC for building permission.' },
        ];
  }
  if (dept === 'environment') {
    return isFinal
      ? [
          { desk: 'Desk 1', roleTitle: 'PARIVESH Secretariat / Nodal Officer', typicalDays: '2–5 days', action: 'Checks final SEAC recommendation file and compliance replies.' },
          { desk: 'Desk 2', roleTitle: `Member Secretary — SEIAA ${jurisdiction}`, typicalDays: '7–14 days', action: 'Verifies EMP budget, green belt, and STP conditions.' },
          { desk: 'Desk 3', roleTitle: 'SEIAA / MoEFCC Authority Committee', typicalDays: '15–30 days', action: 'Records final EC grant or clarification decision.' },
          { desk: 'Desk 4', roleTitle: 'Regional Office (IRO / MoEFCC) Compliance Desk', typicalDays: 'Every 6 months', action: 'Tracks post-EC six-monthly compliance reports.' },
        ]
      : [
          { desk: 'Desk 1', roleTitle: 'PARIVESH Portal / Scrutiny Desk', typicalDays: '2–5 days', action: 'Assigns Proposal No and routes file to SEIAA or MoEFCC.' },
          { desk: 'Desk 2', roleTitle: `Member Secretary — SEAC ${jurisdiction}`, typicalDays: '7–15 days', action: 'Screens Form 1/1A completeness and raises EDS if needed.' },
          { desk: 'Desk 3', roleTitle: 'SEAC / EAC Technical Appraisal Committee', typicalDays: '30–60 days', action: 'Reviews EIA/EMP, green belt, STP, and water balance.' },
          { desk: 'Desk 4', roleTitle: `Member Secretary — SEIAA ${jurisdiction}`, typicalDays: '7–15 days', action: 'Forwards SEAC minutes and conditions to SEIAA.' },
        ];
  }
  return isFinal
    ? [
        { desk: 'Desk 1', roleTitle: 'Regional Office (RO) Intake / Assistant EE', typicalDays: '2–4 days', action: 'Verifies CTO/CFO fee, approved CTE copy, and commissioning docs.' },
        { desk: 'Desk 2', roleTitle: 'Environmental Engineer (EE) — Regional Office', typicalDays: '7–14 days', action: 'Inspects ETP/STP/APCD and arranges effluent/stack sampling.' },
        { desk: 'Desk 3', roleTitle: 'Board Lab / Monitoring Analyst', typicalDays: '5–10 days', action: 'Tests BOD/COD/TSS/pH, stack emissions, and noise.' },
        { desk: 'Desk 4', roleTitle: 'Zonal Officer (ZO) / JCEE', typicalDays: '5–10 days', action: 'Evaluates inspection + lab report for Orange/Red files.' },
        { desk: 'Desk 5', roleTitle: `Member Secretary / Consent Committee — ${jurisdiction} PCB`, typicalDays: '7–14 days', action: 'Signs and issues Final CTO / CFO consent order.' },
      ]
    : [
        { desk: 'Desk 1', roleTitle: 'OCMMS Intake / Assistant EE', typicalDays: '2–4 days', action: 'Checks capital investment certificate, category fee, and water balance.' },
        { desk: 'Desk 2', roleTitle: 'Environmental Engineer (EE) — Regional Office', typicalDays: '5–10 days', action: 'Checks siting distance norms and proposed plot layout.' },
        { desk: 'Desk 3', roleTitle: 'Zonal Officer (ZO) / Senior EE', typicalDays: '5–10 days', action: 'Reviews proposed ETP/STP, air controls, and waste plan.' },
        { desk: 'Desk 4', roleTitle: `Member Secretary / Technical Committee — ${jurisdiction} PCB`, typicalDays: '7–14 days', action: 'Signs Provisional CTE / CFE consent order.' },
      ];
}

function mapDeskIndexToStage(idx: number, total: number): FileStatusStage {
  if (idx === 0) return 'Application Submitted';
  if (idx === total - 1) return 'NOC Approved';
  if (idx === 1) return 'Document Scrutiny';
  if (idx === 2) return 'Site Inspection';
  return 'Committee / Technical Review';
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
      officerChain: buildLocalOfficerChain(dept, jurisdiction, isFinal),
      stages: [],
      verificationSteps: [
        `Confirm your ${jurisdiction} reference number and match it to the officer desk chain above.`,
        'Tap any desk to mark and save where your file currently sits inside My Saved File Status Log.',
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
      ? `${nocTypeLabel} file lookup for ${fileNo}`
      : `Ready to trace ${nocTypeLabel} desk status in ${jurisdiction}`,
    statusSummary: fileNo
      ? `Public ${jurisdiction} government portals restrict live individual officer/desk tracking behind login and CAPTCHA, so the exact person holding "${fileNo}" is not publicly exposed. Use the inline ${nocTypeLabel} Officer & Desk Chain below to track which desk handles each stage.`
      : `Enter your File Number or Acknowledgment Number to search public records and view the exact ${nocTypeLabel} officer & desk chain for ${jurisdiction}.`,
    verifiedHolder: null,
    verifiedStatus: null,
    verifiedActionPending: null,
    verifiedLastUpdated: null,
    portalAccessNote: `Government portals (${jurisdiction}) protect applicant-specific officer assignment behind login/CAPTCHA and block automated lookups, so unverified officer names are never guessed.`,
    recordDetails: [],
    searchSources: [],
    checkedPortals: guidance.map((g) => `${g.authorityName} (${g.portalUrl})`),
    searchedAt: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
    detectedDepartment: null,
    detectedReason: null,
    note: `Tap any desk in the Officer & Desk Chain below to mark where "${fileNo || 'your file'}" currently sits.`,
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

  const findSavedEntry = (
    dept: 'fire' | 'environment' | 'pcb',
    num: string,
    state: string,
    type: NocApplicationType
  ) =>
    trackedFiles.find(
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
      setResult(buildLocalFallbackResult(trimmed, state, domain, nocType));
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDeskHolder = (
    card: FileStatusDepartmentGuidance,
    step: FileDeskStep,
    idx: number
  ) => {
    if (!result || !result.fileNo) return;
    const today = new Date().toISOString().slice(0, 10);
    const holderLabel = `${step.desk}: ${step.roleTitle}`;
    const mappedStage = mapDeskIndexToStage(idx, card.officerChain.length);
    const existing = findSavedEntry(
      card.department,
      result.fileNo,
      result.jurisdiction,
      result.nocType
    );

    if (existing) {
      onUpdateTrackedFile(existing.id, {
        currentHolder: holderLabel,
        currentStage: mappedStage,
        updatedAt: today,
      });
    } else {
      onSaveTrackedFile({
        id: `track-${Date.now()}-${card.department}-${result.nocType}`,
        fileNo: result.fileNo,
        department: card.department,
        nocType: result.nocType,
        state: result.jurisdiction,
        projectName: projectName.trim(),
        currentStage: mappedStage,
        currentHolder: holderLabel,
        appliedDate: today,
        notes: '',
        updatedAt: today,
      });
    }
  };

  const handleSaveGuidanceCard = (card: FileStatusDepartmentGuidance) => {
    if (!result || !result.fileNo) return;
    if (findSavedEntry(card.department, result.fileNo, result.jurisdiction, result.nocType)) return;
    const today = new Date().toISOString().slice(0, 10);
    const defaultHolder =
      result.verifiedHolder ||
      (card.officerChain[0] ? `${card.officerChain[0].desk}: ${card.officerChain[0].roleTitle}` : '');
    onSaveTrackedFile({
      id: `track-${Date.now()}-${card.department}-${result.nocType}`,
      fileNo: result.fileNo,
      department: card.department,
      nocType: result.nocType,
      state: result.jurisdiction,
      projectName: projectName.trim(),
      currentStage: 'Application Submitted',
      currentHolder: defaultHolder,
      appliedDate: today,
      notes: '',
      updatedAt: today,
    });
  };

  return (
    <section className="mx-auto max-w-6xl px-6 py-10 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className={`text-xs font-medium uppercase tracking-wider ${surface.textMuted}`}>
          Authority Search & Officer Desk Status · {selectedState}
        </div>
        <h1 className={`font-display text-3xl font-semibold tracking-tight ${surface.textPrimary}`}>
          NOC File Status
        </h1>
        <p className={`max-w-3xl text-sm leading-relaxed ${surface.textSecondary}`}>
          Select <span className="font-medium">Provisional NOC</span> or{' '}
          <span className="font-medium">Final NOC</span>, enter your File Number or Acknowledgment
          Number, and see the status and exact officer desk chain right here for Fire, Environment,
          and PCB clearances in <span className="font-medium">{selectedState}</span>.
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
                  ? 'accent-border ring-1 ring-[var(--app-accent)]'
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
            Checks public <span className={`font-medium ${surface.textSecondary}`}>{selectedState}</span>{' '}
            authority records and shows the exact{' '}
            <span className={`font-medium ${surface.textSecondary}`}>
              {nocType === 'final' ? 'Final NOC' : 'Provisional NOC'}
            </span>{' '}
            officer / desk chain inline.
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium app-radius-sm accent-bg transition-opacity hover:opacity-90 disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Searching authority records...</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                <span>Check File Status Here</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Lookup Results */}
      {result && (
        <div className="space-y-5">
          {/* Application Status & Verified Holder Summary */}
          <div className={`p-5 app-radius space-y-4 ${surface.panel}`}>
            <div className="space-y-2">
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
                    <UserCheck className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {result.lookupStatus === 'Public Record Found'
                      ? 'Verified Public Record Found'
                      : 'Officer & Desk Lookup Ready'}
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

            {/* Verified Public Holder / Status Grid (ONLY shown when found in real public data) */}
            {(result.verifiedHolder ||
              result.verifiedStatus ||
              result.verifiedActionPending ||
              result.verifiedLastUpdated) && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-1">
                {result.verifiedHolder && (
                  <div className="p-3 app-radius-sm border border-emerald-500/30 bg-emerald-500/8">
                    <div className="text-[11px] uppercase tracking-wide font-semibold text-emerald-600 dark:text-emerald-300">
                      Currently With (Verified)
                    </div>
                    <div className={`text-xs font-semibold mt-0.5 ${surface.textPrimary}`}>
                      {result.verifiedHolder}
                    </div>
                  </div>
                )}
                {result.verifiedStatus && (
                  <div className={`p-3 app-radius-sm border ${surface.border} ${surface.panelMuted}`}>
                    <div className={`text-[11px] uppercase tracking-wide font-medium ${surface.textMuted}`}>
                      Published Status
                    </div>
                    <div className={`text-xs font-semibold mt-0.5 ${surface.textPrimary}`}>
                      {result.verifiedStatus}
                    </div>
                  </div>
                )}
                {result.verifiedActionPending && (
                  <div className={`p-3 app-radius-sm border ${surface.border} ${surface.panelMuted}`}>
                    <div className={`text-[11px] uppercase tracking-wide font-medium ${surface.textMuted}`}>
                      Pending Action
                    </div>
                    <div className={`text-xs font-medium mt-0.5 ${surface.textPrimary}`}>
                      {result.verifiedActionPending}
                    </div>
                  </div>
                )}
                {result.verifiedLastUpdated && (
                  <div className={`p-3 app-radius-sm border ${surface.border} ${surface.panelMuted}`}>
                    <div className={`text-[11px] uppercase tracking-wide font-medium ${surface.textMuted}`}>
                      Last Published Date
                    </div>
                    <div className={`text-xs font-medium mt-0.5 ${surface.textPrimary}`}>
                      {result.verifiedLastUpdated}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Verified Record Fields */}
            {result.recordDetails && result.recordDetails.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                  Public Government Sources Checked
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

            {result.portalAccessNote && (
              <div
                className={`flex items-start gap-2.5 p-3 app-radius-sm border text-xs leading-relaxed ${surface.border} ${surface.panelMuted} ${surface.textSecondary}`}
              >
                <Info className="h-4 w-4 shrink-0 mt-0.5 accent-text" />
                <span>{result.portalAccessNote}</span>
              </div>
            )}
          </div>

          {/* Department Officer & Desk Chain Cards */}
          <div
            className={`grid gap-5 ${
              result.guidance.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-3'
            }`}
          >
            {result.guidance.map((card) => {
              const meta = getDeptMeta(card.department);
              const DeptIcon = meta.Icon;
              const savedEntry = result.fileNo
                ? findSavedEntry(card.department, result.fileNo, result.jurisdiction, result.nocType)
                : undefined;
              const chain =
                card.officerChain && card.officerChain.length > 0
                  ? card.officerChain
                  : buildLocalOfficerChain(
                      card.department,
                      result.jurisdiction,
                      result.nocType === 'final'
                    );

              return (
                <article
                  key={card.department}
                  className={`flex flex-col p-5 app-radius space-y-4 ${surface.panel} ${
                    card.matchedInput ? 'ring-1 ring-[var(--app-accent)]' : ''
                  }`}
                >
                  <div className="space-y-1.5">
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
                    <div className="text-xs font-medium accent-text">{card.nocTypeLabel}</div>
                    <p className={`text-xs font-medium ${surface.textSecondary}`}>
                      {card.authorityName}
                    </p>
                  </div>

                  {/* Currently Saved Holder Strip */}
                  {savedEntry?.currentHolder && (
                    <div className="flex items-start gap-2 p-2.5 app-radius-sm border border-emerald-500/30 bg-emerald-500/10 text-xs">
                      <UserCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-500" />
                      <div className="min-w-0">
                        <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                          Tracked Holder: {savedEntry.currentHolder}
                        </div>
                        <div className={`text-[11px] ${surface.textMuted}`}>
                          Stage: {savedEntry.currentStage}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Interactive Officer / Desk Chain */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className={`text-xs font-semibold uppercase tracking-wide ${surface.textMuted}`}>
                        Officer & Desk Chain
                      </div>
                      {result.fileNo && (
                        <span className={`text-[10px] ${surface.textMuted}`}>
                          Tap desk to save
                        </span>
                      )}
                    </div>
                    <ol className="space-y-2">
                      {chain.map((step, idx) => {
                        const holderVal = `${step.desk}: ${step.roleTitle}`;
                        const isActiveDesk = savedEntry?.currentHolder === holderVal;
                        return (
                          <li key={`${step.desk}-${step.roleTitle}`}>
                            <button
                              type="button"
                              onClick={() => handleSelectDeskHolder(card, step, idx)}
                              disabled={!result.fileNo}
                              className={`w-full text-left p-2.5 app-radius-sm border transition-colors ${
                                isActiveDesk
                                  ? 'border-emerald-500/45 bg-emerald-500/10'
                                  : `${surface.border} ${surface.panelMuted}`
                              } ${result.fileNo ? 'cursor-pointer hover:opacity-95' : 'cursor-default'}`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    className={`shrink-0 text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded border ${
                                      isActiveDesk
                                        ? 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                                        : `${surface.border} ${surface.textMuted}`
                                    }`}
                                  >
                                    {step.desk}
                                  </span>
                                  <span className={`text-xs font-semibold leading-snug ${surface.textPrimary}`}>
                                    {step.roleTitle}
                                  </span>
                                </div>
                                {isActiveDesk ? (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                                ) : (
                                  <span className={`shrink-0 text-[10px] tabular-nums ${surface.textMuted}`}>
                                    {step.typicalDays}
                                  </span>
                                )}
                              </div>
                              <div className={`text-[11px] leading-snug mt-1 ${surface.textMuted}`}>
                                {step.action}
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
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

                  {/* Required Docs */}
                  <div className="space-y-1.5 pt-2 border-t border-current/10">
                    <div
                      className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${surface.textMuted}`}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Keep Ready for Officer Review</span>
                    </div>
                    <ul className={`space-y-1 text-[11px] leading-snug ${surface.textMuted}`}>
                      {card.documentsToKeepReady.map((doc) => (
                        <li key={doc}>• {doc}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Footer Actions (Save primary, official portal secondary) */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-current/10 mt-auto">
                    {result.fileNo && (
                      <button
                        type="button"
                        onClick={() => handleSaveGuidanceCard(card)}
                        disabled={Boolean(savedEntry)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium app-radius-sm transition-opacity ${
                          savedEntry
                            ? `${surface.panelMuted} text-emerald-600 dark:text-emerald-400 cursor-default`
                            : 'accent-bg hover:opacity-90'
                        }`}
                      >
                        {savedEntry ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5" />
                            <span>Saved in Log</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" />
                            <span>Save to Log</span>
                          </>
                        )}
                      </button>
                    )}
                    <a
                      href={card.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium app-radius-sm transition-colors ${surface.panelMuted} ${surface.textSecondary} hover:opacity-80`}
                    >
                      <span>Official PDF / Login</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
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
              View which officer / desk currently holds each Provisional or Final NOC file across
              Fire, Environment, and PCB.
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
            <span className="font-medium">Check File Status Here</span>, and tap the desk where
            your file currently sits.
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
                        {item.currentHolder ? ` · With: ${item.currentHolder}` : ''}
                        {item.updatedAt ? ` · Updated ${item.updatedAt}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={portal.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium app-radius-sm border transition-colors ${surface.border} ${surface.textSecondary} hover:opacity-80`}
                      >
                        <span>Portal</span>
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

                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                    <label className="space-y-1">
                      <span className={`block text-[11px] font-medium ${surface.textMuted}`}>
                        Currently With (Officer / Desk)
                      </span>
                      <input
                        type="text"
                        value={item.currentHolder || ''}
                        onChange={(e) =>
                          onUpdateTrackedFile(item.id, {
                            currentHolder: e.target.value,
                            updatedAt: new Date().toISOString().slice(0, 10),
                          })
                        }
                        placeholder="e.g., Desk 3: DFO / ZO / SEAC"
                        className={`w-full px-2.5 py-1.5 text-xs app-radius-sm outline-none ${surface.input}`}
                      />
                    </label>

                    <label className="space-y-1">
                      <span className={`block text-[11px] font-medium ${surface.textMuted}`}>
                        NOC Type & Stage
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={itemType}
                          onChange={(e) =>
                            onUpdateTrackedFile(item.id, {
                              nocType: e.target.value as NocApplicationType,
                              updatedAt: new Date().toISOString().slice(0, 10),
                            })
                          }
                          className={`w-full px-2 py-1.5 text-xs app-radius-sm outline-none ${surface.input}`}
                        >
                          <option value="provisional" className="text-slate-900 bg-white">
                            Provisional
                          </option>
                          <option value="final" className="text-slate-900 bg-white">
                            Final
                          </option>
                        </select>
                        <select
                          value={item.currentStage}
                          onChange={(e) =>
                            onUpdateTrackedFile(item.id, {
                              currentStage: e.target.value as FileStatusStage,
                              updatedAt: new Date().toISOString().slice(0, 10),
                            })
                          }
                          className={`w-full px-2 py-1.5 text-xs app-radius-sm outline-none ${surface.input}`}
                        >
                          {FILE_STAGES.map((stage) => (
                            <option key={stage} value={stage} className="text-slate-900 bg-white">
                              {stage}
                            </option>
                          ))}
                        </select>
                      </div>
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
                        Remarks / Pending Action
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
                        placeholder="e.g., Inspection done, awaiting DG sign"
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
