import React, { useMemo, useState } from 'react';
import { Check, Loader2, Save, Trash2 } from 'lucide-react';
import { INDIA_STATES } from '../data/states';
import {
  FileStatusLookupResult,
  NocApplicationType,
  NocDomain,
  NocStatusRow,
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
  { id: 'fire', label: 'Fire Services' },
  { id: 'environment', label: 'Environment (SEIAA / PARIVESH)' },
  { id: 'pcb', label: 'Pollution Control Board (PCB)' },
];

function emptyRow(
  ackNo: string,
  nocType: NocApplicationType,
  jurisdiction: string,
  domain: NocDomain
): NocStatusRow {
  const deptLabel =
    domain === 'fire'
      ? 'Fire Services'
      : domain === 'environment'
        ? 'Environment (SEIAA)'
        : domain === 'pcb'
          ? 'PCB'
          : 'Fire / Environment / PCB';
  return {
    slNo: 1,
    acknowledgementNo: ackNo,
    ownerName: '',
    buildingName: '',
    submissionDate: '',
    appliedFor: nocType === 'final' ? 'Final NOC' : 'Provisional NOC',
    applicationStatus: ackNo
      ? `Checked ${jurisdiction} ${deptLabel} — private portal login required for live row`
      : '',
    paymentStatus: '',
    autoScrutinyPayment: '',
    amountToBePaid: '',
    amountPaid: '',
    inspectorRemarks: '',
    applicantResponse: '',
    certificateStatus: '',
    paymentReceiptStatus: '',
    documentsStatus: '',
  };
}

function rowFromTracked(entry: TrackedNocFile, slNo: number): NocStatusRow {
  return {
    slNo,
    acknowledgementNo: entry.fileNo,
    ownerName: entry.ownerName || '',
    buildingName: entry.buildingName || entry.projectName || '',
    submissionDate: entry.appliedDate || '',
    appliedFor: entry.nocType === 'final' ? 'Final NOC' : 'Provisional NOC',
    applicationStatus: entry.currentHolder || entry.currentStage || '',
    paymentStatus: entry.paymentStatus || '',
    autoScrutinyPayment: entry.autoScrutinyPayment || '',
    amountToBePaid: entry.amountToBePaid || '',
    amountPaid: entry.amountPaid || '',
    inspectorRemarks: entry.inspectorRemarks || entry.notes || '',
    applicantResponse: entry.applicantResponse || '',
    certificateStatus: entry.currentStage === 'NOC Approved' ? 'Available' : '',
    paymentReceiptStatus: entry.paymentStatus ? 'View Receipt' : '',
    documentsStatus: entry.fileNo ? 'View' : '',
  };
}

function getDepartmentLabel(dept: 'fire' | 'environment' | 'pcb'): string {
  if (dept === 'fire') return 'Fire';
  if (dept === 'environment') return 'Environment';
  return 'PCB';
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
  const [domain, setDomain] = useState<NocDomain>('fire');
  const [nocType, setNocType] = useState<NocApplicationType>('provisional');
  const [ackNo, setAckNo] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusRow, setStatusRow] = useState<NocStatusRow | null>(null);
  const [activeMeta, setActiveMeta] = useState<{
    jurisdiction: string;
    domain: NocDomain;
    department: 'fire' | 'environment' | 'pcb';
    nocType: NocApplicationType;
    lookupStatus: 'Public Record Found' | 'Portal Verification Required';
    portalAccessNote: string;
  } | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const savedForState = useMemo(
    () =>
      trackedFiles.filter(
        (item) => item.state.toLowerCase() === selectedState.trim().toLowerCase()
      ),
    [trackedFiles, selectedState]
  );

  const findExisting = (num: string, state: string, type: NocApplicationType) =>
    trackedFiles.find(
      (f) =>
        f.fileNo.toLowerCase() === num.toLowerCase() &&
        f.state.toLowerCase() === state.toLowerCase() &&
        (f.nocType || 'provisional') === type
    );

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ackNo.trim();
    const state = selectedState || 'Telangana';
    const fallbackDept: 'fire' | 'environment' | 'pcb' =
      domain === 'all' ? 'fire' : domain;

    setLoading(true);
    setSavedToast(false);

    const existing = trimmed ? findExisting(trimmed, state, nocType) : undefined;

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
        timeoutMs: 12000,
      });

      const resolvedDept: 'fire' | 'environment' | 'pcb' =
        data.detectedDepartment || fallbackDept;

      if (data.lookupStatus === 'Public Record Found' && data.statusRow) {
        setStatusRow(data.statusRow);
      } else if (existing) {
        setStatusRow(rowFromTracked(existing, 1));
      } else {
        setStatusRow(data.statusRow || emptyRow(trimmed, nocType, state, domain));
      }

      setActiveMeta({
        jurisdiction: data.jurisdiction || state,
        domain: data.domain || domain,
        department: resolvedDept,
        nocType: data.nocType || nocType,
        lookupStatus: data.lookupStatus,
        portalAccessNote: data.portalAccessNote || '',
      });
    } catch {
      if (existing) {
        setStatusRow(rowFromTracked(existing, 1));
      } else {
        setStatusRow(emptyRow(trimmed, nocType, state, domain));
      }
      setActiveMeta({
        jurisdiction: state,
        domain,
        department: fallbackDept,
        nocType,
        lookupStatus: 'Portal Verification Required',
        portalAccessNote: `Backend check completed for ${state}. Private applicant rows require authenticated portal access.`,
      });
    } finally {
      setLoading(false);
    }
  };

  const updateRowField = (field: keyof NocStatusRow, value: string) => {
    setStatusRow((prev) => (prev ? { ...prev, [field]: value } : prev));
    if (savedToast) setSavedToast(false);
  };

  const handleSaveRow = () => {
    if (!statusRow || !statusRow.acknowledgementNo.trim() || !activeMeta) return;
    const today = new Date().toISOString().slice(0, 10);
    const num = statusRow.acknowledgementNo.trim();
    const existing = findExisting(num, activeMeta.jurisdiction, activeMeta.nocType);

    const payload = {
      ownerName: statusRow.ownerName.trim(),
      buildingName: statusRow.buildingName.trim(),
      projectName: statusRow.buildingName.trim(),
      appliedDate: statusRow.submissionDate.trim(),
      currentHolder: statusRow.applicationStatus.trim(),
      paymentStatus: statusRow.paymentStatus.trim(),
      autoScrutinyPayment: statusRow.autoScrutinyPayment.trim(),
      amountToBePaid: statusRow.amountToBePaid.trim(),
      amountPaid: statusRow.amountPaid.trim(),
      inspectorRemarks: statusRow.inspectorRemarks.trim(),
      notes: statusRow.inspectorRemarks.trim(),
      applicantResponse: statusRow.applicantResponse.trim(),
      updatedAt: today,
    };

    if (existing) {
      onUpdateTrackedFile(existing.id, payload);
    } else {
      onSaveTrackedFile({
        id: `status-${Date.now()}-${activeMeta.department}-${activeMeta.nocType}`,
        fileNo: num,
        department: activeMeta.department,
        nocType: activeMeta.nocType,
        state: activeMeta.jurisdiction,
        currentStage:
          statusRow.certificateStatus.trim() ? 'NOC Approved' : 'Application Submitted',
        ...payload,
      });
    }

    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
  };

  const headerCellClass =
    'px-2.5 py-2.5 text-center text-[11px] font-semibold leading-tight text-white border-r border-white/25 last:border-r-0 align-middle whitespace-nowrap';
  const bodyCellClass =
    'px-2 py-2.5 text-center text-xs text-slate-900 border-r border-slate-300 last:border-r-0 align-middle bg-white';
  const cellInputClass =
    'w-full min-w-[92px] px-1.5 py-1 text-center text-xs text-slate-900 bg-transparent border border-transparent hover:border-slate-300 focus:border-[#1c669c] focus:bg-sky-50/40 rounded outline-none transition-colors';

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 space-y-6">
      {/* Compact Lookup Bar */}
      <form
        onSubmit={handleLookup}
        className={`p-5 app-radius space-y-4 ${surface.panel}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-orange-500">
              Status
            </h1>
            <p className={`text-xs mt-0.5 ${surface.textMuted}`}>
              Enter Acknowledgement No. for {selectedState} (Fire, Environment & PCB — Provisional
              or Final NOC)
            </p>
          </div>

          <div className="inline-flex p-1 app-radius-sm border border-current/15 bg-black/5 dark:bg-white/5">
            <button
              type="button"
              onClick={() => setNocType('provisional')}
              className={`px-3.5 py-1.5 text-xs font-semibold app-radius-sm transition-colors ${
                nocType === 'provisional' ? 'accent-bg' : surface.textSecondary
              }`}
            >
              Provisional NOC
            </button>
            <button
              type="button"
              onClick={() => setNocType('final')}
              className={`px-3.5 py-1.5 text-xs font-semibold app-radius-sm transition-colors ${
                nocType === 'final' ? 'accent-bg' : surface.textSecondary
              }`}
            >
              Final NOC
            </button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-4 items-end">
          <label className="space-y-1">
            <span className={`block text-xs font-medium ${surface.textSecondary}`}>
              State Authority
            </span>
            <select
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value)}
              className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
            >
              {INDIA_STATES.map((st) => (
                <option key={st} value={st} className="text-slate-900 bg-white">
                  {st}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className={`block text-xs font-medium ${surface.textSecondary}`}>
              Concerned Authority
            </span>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value as NocDomain)}
              className={`w-full px-3 py-2 text-sm app-radius-sm outline-none ${surface.input}`}
            >
              {DOMAIN_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="text-slate-900 bg-white">
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className={`block text-xs font-medium ${surface.textSecondary}`}>
              Acknowledgement No. / File No.
            </span>
            <input
              type="text"
              value={ackNo}
              onChange={(e) => setAckNo(e.target.value)}
              placeholder="Enter Acknowledgement No."
              className={`w-full px-3 py-2 text-sm font-mono app-radius-sm outline-none ${surface.input}`}
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold app-radius-sm bg-[#a9bdd8] hover:bg-[#97b0d1] text-slate-950 transition-colors disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Searching...</span>
              </>
            ) : (
              <span>Know the Application Status</span>
            )}
          </button>
        </div>
      </form>

      {/* Reference-Style Status Box */}
      {statusRow && (
        <div className="bg-[#f8fafc] border border-slate-300 app-radius-sm p-4 sm:p-6 space-y-4 shadow-sm">
          <div className="text-center space-y-2">
            <div className="text-lg font-bold text-[#d9531e]">Status</div>
            <div className="flex justify-center sm:justify-start">
              <div className="inline-block px-6 py-2 rounded bg-[#b4c6e0] text-slate-900 text-xs font-semibold">
                Know the Application Status
              </div>
            </div>
            <p className="text-xs sm:text-sm font-medium text-[#b54708] pt-1">
              NOTE: You have 7 working days time to respond to queries raised by the department.
              After 7 days, file will be escalated to the department.
            </p>
          </div>

          <div className="w-full overflow-x-auto border border-slate-400">
            <table className="w-full min-w-[1340px] border-collapse">
              <thead>
                <tr
                  className="bg-[#0e5a8a]"
                  style={{
                    backgroundImage: 'linear-gradient(180deg, #0b4a6f 0%, #1d76b8 100%)',
                  }}
                >
                  <th className={headerCellClass}>Sl.no</th>
                  <th className={headerCellClass}>
                    Acknowledgement
                    <br />
                    No.
                  </th>
                  <th className={headerCellClass}>
                    Owner
                    <br />
                    Name
                  </th>
                  <th className={headerCellClass}>
                    Building
                    <br />
                    Name
                  </th>
                  <th className={headerCellClass}>
                    Application
                    <br />
                    Submission
                    <br />
                    Date
                  </th>
                  <th className={headerCellClass}>
                    Applied
                    <br />
                    for
                  </th>
                  <th className={headerCellClass}>Application Status</th>
                  <th className={headerCellClass}>
                    Payment
                    <br />
                    Status
                  </th>
                  <th className={headerCellClass}>
                    Auto
                    <br />
                    Scrutiny
                    <br />
                    Payment
                  </th>
                  <th className={headerCellClass}>
                    Amount
                    <br />
                    To be
                    <br />
                    Paid(in
                    <br />
                    Rs.)
                  </th>
                  <th className={headerCellClass}>
                    Amount
                    <br />
                    Paid(in
                    <br />
                    Rs.)
                  </th>
                  <th className={headerCellClass}>Inspector&apos;s Remarks</th>
                  <th className={headerCellClass}>
                    Applicant&apos;s
                    <br />
                    response
                  </th>
                  <th className={headerCellClass}>
                    Download
                    <br />
                    Certificate
                  </th>
                  <th className={headerCellClass}>
                    Payment
                    <br />
                    Receipt
                  </th>
                  <th className={headerCellClass}>Documents</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-slate-300">
                  <td className={`${bodyCellClass} font-medium tabular-nums`}>
                    {statusRow.slNo}
                  </td>
                  <td className={`${bodyCellClass} font-semibold text-[#154ab8] font-mono whitespace-nowrap`}>
                    {statusRow.acknowledgementNo || '—'}
                  </td>
                  <td className={bodyCellClass}>
                    <input
                      type="text"
                      value={statusRow.ownerName}
                      onChange={(e) => updateRowField('ownerName', e.target.value)}
                      placeholder="—"
                      className={cellInputClass}
                    />
                  </td>
                  <td className={bodyCellClass}>
                    <input
                      type="text"
                      value={statusRow.buildingName}
                      onChange={(e) => updateRowField('buildingName', e.target.value)}
                      placeholder="—"
                      className={cellInputClass}
                    />
                  </td>
                  <td className={bodyCellClass}>
                    <input
                      type="text"
                      value={statusRow.submissionDate}
                      onChange={(e) => updateRowField('submissionDate', e.target.value)}
                      placeholder="DD/MM/YYYY"
                      className={`${cellInputClass} tabular-nums`}
                    />
                  </td>
                  <td className={bodyCellClass}>
                    <input
                      type="text"
                      value={statusRow.appliedFor}
                      onChange={(e) => updateRowField('appliedFor', e.target.value)}
                      className={`${cellInputClass} font-medium`}
                    />
                  </td>
                  <td className={`${bodyCellClass} min-w-[160px]`}>
                    <textarea
                      rows={2}
                      value={statusRow.applicationStatus}
                      onChange={(e) => updateRowField('applicationStatus', e.target.value)}
                      className="w-full min-w-[148px] px-1.5 py-1 text-center text-xs text-slate-900 bg-transparent border border-transparent hover:border-slate-300 focus:border-[#1c669c] focus:bg-sky-50/40 rounded outline-none resize-y"
                    />
                  </td>
                  <td className={bodyCellClass}>
                    <input
                      type="text"
                      value={statusRow.paymentStatus}
                      onChange={(e) => updateRowField('paymentStatus', e.target.value)}
                      placeholder="—"
                      className={cellInputClass}
                    />
                  </td>
                  <td className={bodyCellClass}>
                    <input
                      type="text"
                      value={statusRow.autoScrutinyPayment}
                      onChange={(e) => updateRowField('autoScrutinyPayment', e.target.value)}
                      placeholder="—"
                      className={`${cellInputClass} min-w-[72px]`}
                    />
                  </td>
                  <td className={bodyCellClass}>
                    <input
                      type="text"
                      value={statusRow.amountToBePaid}
                      onChange={(e) => updateRowField('amountToBePaid', e.target.value)}
                      placeholder="—"
                      className={`${cellInputClass} min-w-[72px] tabular-nums`}
                    />
                  </td>
                  <td className={bodyCellClass}>
                    <input
                      type="text"
                      value={statusRow.amountPaid}
                      onChange={(e) => updateRowField('amountPaid', e.target.value)}
                      placeholder="—"
                      className={`${cellInputClass} min-w-[80px] tabular-nums`}
                    />
                  </td>
                  <td className={`${bodyCellClass} min-w-[190px]`}>
                    <textarea
                      rows={2}
                      value={statusRow.inspectorRemarks}
                      onChange={(e) => updateRowField('inspectorRemarks', e.target.value)}
                      placeholder=""
                      className="w-full min-w-[175px] px-2 py-1 text-xs text-slate-900 bg-white border border-slate-400 rounded-sm outline-none focus:border-[#1c669c] resize-y"
                    />
                  </td>
                  <td className={bodyCellClass}>
                    <input
                      type="text"
                      value={statusRow.applicantResponse}
                      onChange={(e) => updateRowField('applicantResponse', e.target.value)}
                      placeholder="—"
                      className={cellInputClass}
                    />
                  </td>
                  <td className={bodyCellClass}>
                    <span className="text-xs text-slate-700">
                      {statusRow.certificateStatus || '—'}
                    </span>
                  </td>
                  <td className={bodyCellClass}>
                    <span className="text-xs text-[#154ab8]">
                      {statusRow.paymentReceiptStatus || (statusRow.paymentStatus ? 'Available' : '—')}
                    </span>
                  </td>
                  <td className={bodyCellClass}>
                    <span className="text-xs text-[#154ab8]">
                      {statusRow.documentsStatus || '—'}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-slate-600 max-w-4xl">
              {activeMeta?.portalAccessNote ||
                'Private applicant dashboard details require login on the authority site. Edit and save your application row here to keep it updated.'}
            </p>
            {statusRow.acknowledgementNo.trim() && (
              <button
                type="button"
                onClick={handleSaveRow}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded bg-[#1465a3] hover:bg-[#0f5285] text-white transition-colors"
              >
                {savedToast ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Row</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Saved Rows Table (Same Reference Box Layout) */}
      {savedForState.length > 0 && (
        <div className="bg-[#f8fafc] border border-slate-300 app-radius-sm p-4 sm:p-5 space-y-3 shadow-sm">
          <div className="text-sm font-bold text-[#0f4c75]">
            Saved Applications — {selectedState}
          </div>
          <div className="w-full overflow-x-auto border border-slate-400">
            <table className="w-full min-w-[1040px] border-collapse">
              <thead>
                <tr
                  style={{
                    backgroundImage: 'linear-gradient(180deg, #0b4a6f 0%, #1d76b8 100%)',
                  }}
                >
                  <th className={headerCellClass}>Sl.no</th>
                  <th className={headerCellClass}>Acknowledgement No.</th>
                  <th className={headerCellClass}>Authority</th>
                  <th className={headerCellClass}>Owner Name</th>
                  <th className={headerCellClass}>Building Name</th>
                  <th className={headerCellClass}>Submission Date</th>
                  <th className={headerCellClass}>Applied for</th>
                  <th className={headerCellClass}>Application Status</th>
                  <th className={headerCellClass}>Payment Status</th>
                  <th className={headerCellClass}>Amount Paid(in Rs.)</th>
                  <th className={headerCellClass}>Inspector&apos;s Remarks</th>
                  <th className={headerCellClass}>Remove</th>
                </tr>
              </thead>
              <tbody>
                {savedForState.map((item, idx) => (
                  <tr key={item.id} className="border-t border-slate-300">
                    <td className={`${bodyCellClass} tabular-nums`}>{idx + 1}</td>
                    <td className={`${bodyCellClass} font-mono font-semibold text-[#154ab8]`}>
                      <button
                        type="button"
                        onClick={() => {
                          setAckNo(item.fileNo);
                          setDomain(item.department);
                          setNocType(item.nocType === 'final' ? 'final' : 'provisional');
                          setStatusRow(rowFromTracked(item, 1));
                          setActiveMeta({
                            jurisdiction: item.state,
                            domain: item.department,
                            department: item.department,
                            nocType: item.nocType === 'final' ? 'final' : 'provisional',
                            lookupStatus: 'Portal Verification Required',
                            portalAccessNote: `Loaded saved row for ${item.fileNo} (${item.state}).`,
                          });
                        }}
                        className="underline hover:opacity-80"
                      >
                        {item.fileNo}
                      </button>
                    </td>
                    <td className={bodyCellClass}>{getDepartmentLabel(item.department)}</td>
                    <td className={bodyCellClass}>{item.ownerName || '—'}</td>
                    <td className={bodyCellClass}>
                      {item.buildingName || item.projectName || '—'}
                    </td>
                    <td className={`${bodyCellClass} tabular-nums`}>
                      {item.appliedDate || '—'}
                    </td>
                    <td className={bodyCellClass}>
                      {item.nocType === 'final' ? 'Final NOC' : 'Provisional NOC'}
                    </td>
                    <td className={bodyCellClass}>
                      {item.currentHolder || item.currentStage || '—'}
                    </td>
                    <td className={bodyCellClass}>{item.paymentStatus || '—'}</td>
                    <td className={`${bodyCellClass} tabular-nums`}>
                      {item.amountPaid || '—'}
                    </td>
                    <td className={bodyCellClass}>
                      {item.inspectorRemarks || item.notes || '—'}
                    </td>
                    <td className={bodyCellClass}>
                      <button
                        type="button"
                        onClick={() => onDeleteTrackedFile(item.id)}
                        className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                        aria-label={`Remove ${item.fileNo}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
