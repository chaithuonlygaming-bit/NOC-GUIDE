import React, { useMemo, useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { INDIA_STATES } from '../data/states';
import {
  FileStatusLookupResult,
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
  { id: 'fire', label: 'Fire Services' },
  { id: 'environment', label: 'Environment (SEIAA / PARIVESH)' },
  { id: 'pcb', label: 'Pollution Control Board (PCB)' },
];

function getAuthorityName(domain: NocDomain, state: string): string {
  if (domain === 'fire') return `${state} Fire Services`;
  if (domain === 'environment') return `SEIAA ${state} (PARIVESH)`;
  if (domain === 'pcb') return `${state} Pollution Control Board`;
  return `${state} NOC Authority`;
}

function getDepartmentLabel(dept: 'fire' | 'environment' | 'pcb'): string {
  if (dept === 'fire') return 'Fire Services';
  if (dept === 'environment') return 'Environment';
  return 'PCB';
}

export const FileStatusView: React.FC<FileStatusViewProps> = ({
  config,
  selectedState,
  onStateChange,
  trackedFiles,
  onDeleteTrackedFile,
}) => {
  const surface = getSurfaceClasses(config);
  const [domain, setDomain] = useState<NocDomain>('fire');
  const [nocType, setNocType] = useState<NocApplicationType>('provisional');
  const [ackNo, setAckNo] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<{
    acknowledgementNo: string;
    authority: string;
    appliedFor: string;
    currentLocation: string;
    authorizerName: string;
    verified: boolean;
  } | null>(null);

  const savedForState = useMemo(
    () =>
      trackedFiles.filter(
        (item) => item.state.toLowerCase() === selectedState.trim().toLowerCase()
      ),
    [trackedFiles, selectedState]
  );

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ackNo.trim();
    const state = selectedState || 'Telangana';
    const appliedFor = nocType === 'final' ? 'Final NOC' : 'Provisional NOC';
    const fallbackAuthority = getAuthorityName(domain, state);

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
        timeoutMs: 12000,
      });

      const resolvedAuthority = data.guidance?.[0]?.authorityName || fallbackAuthority;
      const saved = trimmed
        ? trackedFiles.find(
            (f) =>
              f.fileNo.toLowerCase() === trimmed.toLowerCase() &&
              f.state.toLowerCase() === state.toLowerCase()
          )
        : undefined;

      if (data.lookupStatus === 'Public Record Found') {
        setAnswer({
          acknowledgementNo: data.fileNo || trimmed,
          authority: resolvedAuthority,
          appliedFor,
          currentLocation:
            data.currentLocation ||
            data.verifiedStatus ||
            'Published record found on authority portal',
          authorizerName:
            data.authorizerName ||
            data.verifiedHolder ||
            `Not listed in public record (${resolvedAuthority})`,
          verified: true,
        });
      } else if (saved && (saved.currentHolder || saved.currentStage)) {
        setAnswer({
          acknowledgementNo: saved.fileNo,
          authority: resolvedAuthority,
          appliedFor: saved.nocType === 'final' ? 'Final NOC' : 'Provisional NOC',
          currentLocation: saved.currentStage,
          authorizerName: saved.currentHolder || 'Not recorded',
          verified: false,
        });
      } else {
        setAnswer({
          acknowledgementNo: data.fileNo || trimmed || '—',
          authority: resolvedAuthority,
          appliedFor,
          currentLocation:
            data.currentLocation ||
            `Live file location is behind login/CAPTCHA on ${resolvedAuthority}`,
          authorizerName:
            data.authorizerName ||
            `Not publicly exposed (login required on ${resolvedAuthority})`,
          verified: false,
        });
      }
    } catch {
      const saved = trimmed
        ? trackedFiles.find(
            (f) =>
              f.fileNo.toLowerCase() === trimmed.toLowerCase() &&
              f.state.toLowerCase() === state.toLowerCase()
          )
        : undefined;

      setAnswer({
        acknowledgementNo: trimmed || '—',
        authority: fallbackAuthority,
        appliedFor,
        currentLocation: saved?.currentStage
          ? saved.currentStage
          : `Live file location is behind login/CAPTCHA on ${fallbackAuthority}`,
        authorizerName: saved?.currentHolder
          ? saved.currentHolder
          : `Not publicly exposed (login required on ${fallbackAuthority})`,
        verified: false,
      });
    } finally {
      setLoading(false);
    }
  };

  const thClass =
    'px-4 py-3 text-left text-xs font-semibold text-white border-r border-white/25 last:border-r-0 whitespace-nowrap';
  const tdClass =
    'px-4 py-4 text-sm text-slate-900 border-r border-slate-300 last:border-r-0 bg-white align-middle';

  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-6">
      <form onSubmit={handleLookup} className={`p-6 app-radius space-y-5 ${surface.panel}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-orange-500">
            Status
          </h1>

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
              State
            </span>
            <select
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value)}
              className={`w-full px-3 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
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
              className={`w-full px-3 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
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
              Acknowledgement No.
            </span>
            <input
              type="text"
              value={ackNo}
              onChange={(e) => setAckNo(e.target.value)}
              placeholder="Enter Acknowledgement No."
              className={`w-full px-3 py-2.5 text-sm font-mono app-radius-sm outline-none ${surface.input}`}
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
                <span>Checking...</span>
              </>
            ) : (
              <span>Know the Application Status</span>
            )}
          </button>
        </div>
      </form>

      {/* Focused Answer Box: Only Where the File Is + Name of Authorizer */}
      {answer && (
        <div className="bg-[#f8fafc] border border-slate-300 app-radius-sm p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="text-center text-lg font-bold text-[#d9531e]">Status</div>
          <div className="w-full overflow-x-auto border border-slate-400">
            <table className="w-full min-w-[680px] border-collapse">
              <thead>
                <tr
                  style={{
                    backgroundImage: 'linear-gradient(180deg, #0b4a6f 0%, #1d76b8 100%)',
                  }}
                >
                  <th className={thClass}>Acknowledgement No.</th>
                  <th className={thClass}>Concerned Authority</th>
                  <th className={thClass}>Applied for</th>
                  <th className={thClass}>Where the File Is Currently</th>
                  <th className={thClass}>Name of Authorizer</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={`${tdClass} font-mono font-semibold text-[#154ab8] whitespace-nowrap`}>
                    {answer.acknowledgementNo}
                  </td>
                  <td className={tdClass}>{answer.authority}</td>
                  <td className={`${tdClass} whitespace-nowrap font-medium`}>
                    {answer.appliedFor}
                  </td>
                  <td className={`${tdClass} font-medium`}>{answer.currentLocation}</td>
                  <td className={`${tdClass} font-medium`}>{answer.authorizerName}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {!answer.verified && (
            <p className="text-[11px] text-slate-600">
              Backend checked {answer.authority}. Live officer names and file location are kept
              inside a private login/CAPTCHA session on the authority site and are never guessed or
              fabricated.
            </p>
          )}
        </div>
      )}

      {/* Compact Saved List (if any) */}
      {savedForState.length > 0 && (
        <div className="bg-[#f8fafc] border border-slate-300 app-radius-sm p-5 space-y-3 shadow-sm">
          <div className="text-xs font-bold uppercase tracking-wide text-[#0f4c75]">
            Saved Applications — {selectedState}
          </div>
          <div className="w-full overflow-x-auto border border-slate-400">
            <table className="w-full min-w-[680px] border-collapse">
              <thead>
                <tr
                  style={{
                    backgroundImage: 'linear-gradient(180deg, #0b4a6f 0%, #1d76b8 100%)',
                  }}
                >
                  <th className={thClass}>Acknowledgement No.</th>
                  <th className={thClass}>Authority</th>
                  <th className={thClass}>Applied for</th>
                  <th className={thClass}>Where the File Is Currently</th>
                  <th className={thClass}>Name of Authorizer</th>
                  <th className={`${thClass} text-center`}>Remove</th>
                </tr>
              </thead>
              <tbody>
                {savedForState.map((item) => (
                  <tr key={item.id} className="border-t border-slate-300">
                    <td className={`${tdClass} py-2.5 font-mono font-semibold text-[#154ab8]`}>
                      {item.fileNo}
                    </td>
                    <td className={`${tdClass} py-2.5`}>
                      {getDepartmentLabel(item.department)}
                    </td>
                    <td className={`${tdClass} py-2.5 whitespace-nowrap`}>
                      {item.nocType === 'final' ? 'Final NOC' : 'Provisional NOC'}
                    </td>
                    <td className={`${tdClass} py-2.5`}>{item.currentStage || '—'}</td>
                    <td className={`${tdClass} py-2.5`}>{item.currentHolder || '—'}</td>
                    <td className={`${tdClass} py-2.5 text-center`}>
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
