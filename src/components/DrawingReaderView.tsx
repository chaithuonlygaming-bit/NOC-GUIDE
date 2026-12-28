import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  FileText,
  HelpCircle,
  History,
  Loader2,
  MapPin,
  Printer,
  Ruler,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { INDIA_STATES, LANGUAGE_OPTIONS } from '../data/states';
import {
  DrawingReviewReport,
  DrawingStateVerdict,
  LanguageCode,
  NocDomain,
  OfficialPortalRef,
  SavedDrawingReviewEntry,
  ThemeConfig,
} from '../types';
import { getSurfaceClasses, safeFetchJson } from '../utils/storage';

interface DrawingReaderViewProps {
  config: ThemeConfig;
  selectedState: string;
  onStateChange: (state: string) => void;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
}

const MAX_FILE_BYTES = 4 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const SAVED_DRAWINGS_KEY = 'chaithu_saved_drawing_reviews_v1';

function readSavedReviews(): SavedDrawingReviewEntry[] {
  try {
    const raw = window.localStorage.getItem(SAVED_DRAWINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSavedReviews(entries: SavedDrawingReviewEntry[]): void {
  try {
    window.localStorage.setItem(SAVED_DRAWINGS_KEY, JSON.stringify(entries.slice(0, 20)));
  } catch {
    // Ignore storage quota errors
  }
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

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const DrawingReaderView: React.FC<DrawingReaderViewProps> = ({
  config,
  selectedState,
  onStateChange,
  language,
  onLanguageChange,
}) => {
  const [domain, setDomain] = useState<NocDomain>('all');
  const [projectType, setProjectType] = useState('');
  const [notes, setNotes] = useState('');
  const [attachment, setAttachment] = useState<{
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    dataBase64: string;
    previewUrl: string | null;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [report, setReport] = useState<DrawingReviewReport | null>(null);
  const [reportState, setReportState] = useState<string>(selectedState);
  const [reportFileName, setReportFileName] = useState<string>('');
  const [reportPortals, setReportPortals] = useState<OfficialPortalRef[]>([]);
  const [fixedErrors, setFixedErrors] = useState<number[]>([]);
  const [savedReviews, setSavedReviews] = useState<SavedDrawingReviewEntry[]>(() =>
    readSavedReviews()
  );
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const surface = getSurfaceClasses(config);

  useEffect(() => {
    return () => {
      if (attachment?.previewUrl) {
        URL.revokeObjectURL(attachment.previewUrl);
      }
    };
  }, [attachment?.previewUrl]);

  const processFile = (file: File) => {
    setFileError(null);
    setError(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFileError('Supported drawing files: JPG, PNG, WebP images or PDF drawings.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError('Please upload a drawing image or PDF smaller than 4 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      if (attachment?.previewUrl) {
        URL.revokeObjectURL(attachment.previewUrl);
      }
      const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
      setAttachment({
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        dataBase64: base64,
        previewUrl,
      });
    };
    reader.onerror = () => setFileError('Could not read the selected drawing file.');
    reader.readAsDataURL(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const clearAttachment = () => {
    if (attachment?.previewUrl) {
      URL.revokeObjectURL(attachment.previewUrl);
    }
    setAttachment(null);
    setFileError(null);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attachment) {
      setError('Please upload a drawing image (JPG, PNG, WebP) or PDF file first.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const payload = await safeFetchJson<{
        report?: Partial<DrawingReviewReport>;
        statePortals?: OfficialPortalRef[];
      }>('/api/noc/drawing-review', {
        domain,
        jurisdiction: selectedState,
        language,
        projectType,
        notes,
        attachment: {
          fileName: attachment.fileName,
          mimeType: attachment.mimeType,
          dataBase64: attachment.dataBase64,
        },
      });

      const raw = payload.report ?? {};
      const nextReport: DrawingReviewReport = {
        scopeStatus: raw.scopeStatus === 'OUT_OF_SCOPE' ? 'OUT_OF_SCOPE' : 'IN_SCOPE',
        drawingType:
          typeof raw.drawingType === 'string' && raw.drawingType
            ? raw.drawingType
            : 'Building / Technical Drawing',
        stateComplianceVerdict:
          (raw.stateComplianceVerdict as DrawingStateVerdict) || 'More Details Needed',
        modificationsRequired: Boolean(raw.modificationsRequired),
        verdictHeadline:
          typeof raw.verdictHeadline === 'string' ? raw.verdictHeadline : 'Drawing check complete',
        verdictSummary:
          typeof raw.verdictSummary === 'string' ? raw.verdictSummary : '',
        stateLimitsUsed: Array.isArray(raw.stateLimitsUsed) ? raw.stateLimitsUsed : [],
        extractedDimensions: Array.isArray(raw.extractedDimensions)
          ? raw.extractedDimensions
          : [],
        errors: Array.isArray(raw.errors) ? raw.errors : [],
        modificationsList: Array.isArray(raw.modificationsList) ? raw.modificationsList : [],
        disclaimer:
          typeof raw.disclaimer === 'string'
            ? raw.disclaimer
            : `Preliminary check strictly against ${selectedState} limits only.`,
      };

      setReport(nextReport);
      setReportState(selectedState);
      setReportFileName(attachment.fileName);
      setReportPortals(Array.isArray(payload.statePortals) ? payload.statePortals : []);
      setFixedErrors([]);

      if (nextReport.scopeStatus === 'IN_SCOPE') {
        const entry: SavedDrawingReviewEntry = {
          id: `drw-${Date.now()}`,
          fileName: attachment.fileName,
          projectType: projectType.trim(),
          jurisdiction: selectedState,
          domain,
          savedAt: new Date().toLocaleDateString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          report: nextReport,
          fixedErrors: [],
        };
        const nextSaved = [entry, ...savedReviews].slice(0, 20);
        setSavedReviews(nextSaved);
        setActiveSavedId(entry.id);
        writeSavedReviews(nextSaved);
      } else {
        setActiveSavedId(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze this drawing right now.');
    } finally {
      setLoading(false);
    }
  };

  const toggleErrorFixed = (idx: number) => {
    const next = fixedErrors.includes(idx)
      ? fixedErrors.filter((i) => i !== idx)
      : [...fixedErrors, idx];
    setFixedErrors(next);
    if (activeSavedId) {
      const updated = savedReviews.map((entry) =>
        entry.id === activeSavedId ? { ...entry, fixedErrors: next } : entry
      );
      setSavedReviews(updated);
      writeSavedReviews(updated);
    }
  };

  const openSavedReview = (entry: SavedDrawingReviewEntry) => {
    setActiveSavedId(entry.id);
    setReport(entry.report);
    setReportState(entry.jurisdiction);
    setReportFileName(entry.fileName);
    setProjectType(entry.projectType);
    setDomain(entry.domain);
    onStateChange(entry.jurisdiction);
    setFixedErrors(entry.fixedErrors || []);
    setReportPortals([]);
    setShowHistory(false);
    setError(null);
  };

  const deleteSavedReview = (id: string) => {
    const next = savedReviews.filter((entry) => entry.id !== id);
    setSavedReviews(next);
    writeSavedReviews(next);
    if (activeSavedId === id) setActiveSavedId(null);
  };

  const formatReportText = (r: DrawingReviewReport): string => {
    const lines: string[] = [
      `DRAWING COMPLIANCE AUDIT — ${reportState.toUpperCase()} LIMITS ONLY`,
      `File: ${reportFileName || 'Uploaded drawing'}`,
      `Drawing Type: ${r.drawingType}`,
      `State Verdict: ${r.stateComplianceVerdict}`,
      `Modifications Required: ${r.modificationsRequired ? 'YES' : 'NO'}`,
      '',
      `VERDICT & SUMMARY`,
      r.verdictHeadline,
      r.verdictSummary,
    ];

    if (r.stateLimitsUsed.length > 0) {
      lines.push('', `STATE LIMITS & RULES CHECKED (${reportState})`);
      r.stateLimitsUsed.forEach((lim) => lines.push(`- ${lim}`));
    }

    if (r.errors.length > 0) {
      lines.push('', `ERRORS FOUND, LOCATION & HOW TO RECTIFY`);
      r.errors.forEach((err, idx) => {
        const mark = fixedErrors.includes(idx) ? '[x]' : '[ ]';
        lines.push(
          `${idx + 1}. ${mark} [${err.severity}] ${err.errorTitle}`,
          `   Where: ${err.whereItHappened}`,
          `   Found: ${err.foundValue}`,
          `   ${reportState} Limit: ${err.requiredStateLimit}`,
          `   How to Rectify: ${err.howToRectify}`
        );
      });
    }

    if (r.extractedDimensions.length > 0) {
      lines.push('', `EXTRACTED DIMENSIONS VS ${reportState.toUpperCase()} LIMITS`);
      r.extractedDimensions.forEach((d) =>
        lines.push(
          `- [${d.status}] ${d.item}: Read "${d.valueRead}" | Limit: ${d.stateLimit} (${d.reference})`
        )
      );
    }

    if (r.modificationsList.length > 0) {
      lines.push('', `MODIFICATIONS REQUIRED ON DRAWING`);
      r.modificationsList.forEach((m, idx) => lines.push(`${idx + 1}. ${m}`));
    }

    lines.push('', `Note: ${r.disclaimer}`);
    return lines.join('\n');
  };

  const handleCopy = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(formatReportText(report));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownload = () => {
    if (!report) return;
    const blob = new Blob([formatReportText(report)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `drawing-check-${reportState.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const verdictMeta = (verdict: DrawingStateVerdict) => {
    switch (verdict) {
      case 'Compliant with State Limits':
        return {
          text: 'text-emerald-500',
          badge: 'bg-emerald-500/12 text-emerald-500 border border-emerald-500/30',
          border: 'border-emerald-500/35',
          icon: <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />,
        };
      case 'Modifications Required':
        return {
          text: 'text-amber-500',
          badge: 'bg-amber-500/12 text-amber-500 border border-amber-500/30',
          border: 'border-amber-500/35',
          icon: <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0" />,
        };
      case 'Major Errors Found':
        return {
          text: 'text-rose-500',
          badge: 'bg-rose-500/12 text-rose-500 border border-rose-500/30',
          border: 'border-rose-500/35',
          icon: <XCircle className="h-4 w-4 text-rose-500 shrink-0" />,
        };
      case 'More Details Needed':
        return {
          text: 'text-sky-500',
          badge: 'bg-sky-500/12 text-sky-500 border border-sky-500/30',
          border: 'border-sky-500/30',
          icon: <HelpCircle className="h-4 w-4 text-sky-500 shrink-0" />,
        };
      default:
        return {
          text: surface.textMuted,
          badge: `${surface.panelMuted} ${surface.textMuted} border ${surface.border}`,
          border: surface.border,
          icon: <HelpCircle className={`h-4 w-4 shrink-0 ${surface.textMuted}`} />,
        };
    }
  };

  const dimStatusMeta = (status: string) => {
    switch (status) {
      case 'Within Limit':
        return { text: 'text-emerald-500', icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> };
      case 'Exceeds / Shortfall':
        return { text: 'text-rose-500', icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> };
      case 'Missing / Unreadable':
        return { text: 'text-amber-500', icon: <HelpCircle className="h-3.5 w-3.5 shrink-0" /> };
      default:
        return { text: 'text-sky-500', icon: <HelpCircle className="h-3.5 w-3.5 shrink-0" /> };
    }
  };

  const activeVerdictMeta = report ? verdictMeta(report.stateComplianceVerdict) : null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      {/* Header */}
      <section className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className={`text-xs font-medium ${surface.textSecondary}`}>
            Image &amp; PDF Drawings · State Limits Only · Exact Error Location &amp; Fixes
          </p>
          <h1
            className={`font-display text-3xl sm:text-4xl font-semibold tracking-tight ${surface.textPrimary}`}
          >
            Drawing Reader
          </h1>
          <p className={`text-sm ${surface.textSecondary}`}>
            Upload any building, floor plan, site layout, elevation, fire safety, or STP/ETP drawing
            (image or PDF) to check strictly against your selected state&apos;s limits, see whether
            modifications are required, locate every error, and learn how to rectify it.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium app-radius-sm whitespace-nowrap shrink-0 self-start lg:self-auto ${
            showHistory ? 'accent-bg' : `${surface.panelMuted} ${surface.textPrimary}`
          }`}
        >
          <History className="h-3.5 w-3.5" />
          <span>Saved Drawings ({savedReviews.length})</span>
        </button>
      </section>

      {/* Saved Drawing Reviews Drawer */}
      {showHistory && (
        <section className={`no-print p-5 app-radius space-y-4 ${surface.panel}`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                Saved Drawing Reviews
              </h2>
              <p className={`text-xs ${surface.textMuted}`}>
                Stored locally in this browser (reports only; drawing files stay private in memory).
              </p>
            </div>
            {savedReviews.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSavedReviews([]);
                  writeSavedReviews([]);
                  setActiveSavedId(null);
                }}
                className={`text-xs transition-colors ${surface.textMuted} hover:text-rose-500`}
              >
                Clear all
              </button>
            )}
          </div>

          {savedReviews.length === 0 ? (
            <p className={`text-sm py-3 ${surface.textMuted}`}>
              No drawing reviews saved yet. Upload a drawing below to check it against state limits.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedReviews.map((entry) => {
                const isSelected = activeSavedId === entry.id;
                const vInfo = verdictMeta(entry.report.stateComplianceVerdict);
                return (
                  <div
                    key={entry.id}
                    className={`flex items-start justify-between gap-2 p-4 app-radius-sm border ${
                      isSelected ? 'accent-border ring-1 ' + surface.panelMuted : surface.panelMuted
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openSavedReview(entry)}
                      className="flex-1 text-left min-w-0 space-y-1"
                    >
                      <div className={`text-sm font-semibold truncate ${surface.textPrimary}`}>
                        {entry.fileName}
                      </div>
                      <div className={`text-xs truncate ${surface.textMuted}`}>
                        {entry.jurisdiction} · {entry.report.drawingType}
                      </div>
                      <div className="text-[11px] flex items-center gap-2 tabular-nums">
                        <span className={vInfo.text}>{entry.report.stateComplianceVerdict}</span>
                        <span className={surface.textMuted}>
                          · {(entry.fixedErrors || []).length}/{entry.report.errors.length} fixed
                        </span>
                      </div>
                      <div className={`text-[11px] ${surface.textMuted}`}>{entry.savedAt}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavedReview(entry.id)}
                      aria-label={`Delete drawing review ${entry.fileName}`}
                      className={`p-1 ${surface.textMuted} hover:text-rose-500`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Upload & Controls Form */}
      <form onSubmit={handleAnalyze} className={`no-print p-6 app-radius space-y-5 ${surface.panel}`}>
        {/* Strict State & Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="space-y-1.5">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>
              Check Against State Limits *
            </span>
            <select
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value)}
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
            >
              {INDIA_STATES.map((st) => (
                <option key={st} value={st} className="bg-slate-900 text-slate-100">
                  {st}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>Focus Area</span>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value as NocDomain)}
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
            >
              <option value="all" className="bg-slate-900 text-slate-100">
                All (Building, Fire, Env &amp; PCB)
              </option>
              <option value="fire" className="bg-slate-900 text-slate-100">
                Fire Safety &amp; Fire NOC
              </option>
              <option value="environment" className="bg-slate-900 text-slate-100">
                Environment Clearance
              </option>
              <option value="pcb" className="bg-slate-900 text-slate-100">
                Pollution Control Board (PCB)
              </option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>Report Language</span>
            <select
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="bg-slate-900 text-slate-100">
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>
              Building / Project Type
            </span>
            <input
              type="text"
              maxLength={140}
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              placeholder="e.g., G+5 Commercial, Residential"
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
            />
          </label>
        </div>

        <p className={`text-xs ${surface.textMuted}`}>
          Strictly evaluates your drawing against{' '}
          <span className={`font-semibold ${surface.textPrimary}`}>{selectedState}</span> limits
          only—other states&apos; bye-laws are excluded.
        </p>

        {/* Drawing Upload Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`p-5 app-radius border-2 border-dashed transition-colors ${
            isDragging ? 'accent-border ' + surface.panelMuted : `${surface.border} ${surface.panelMuted}`
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,image/jpeg,image/png,image/webp"
            onChange={handleFileInput}
            className="hidden"
          />

          {!attachment ? (
            <div className="flex flex-col items-center justify-center text-center gap-3 py-5">
              <div className={`p-3 app-radius-sm border ${surface.border} ${surface.panel}`}>
                <Upload className="h-5 w-5 accent-text" />
              </div>
              <div className="space-y-1">
                <p className={`text-sm font-semibold ${surface.textPrimary}`}>
                  Drop your drawing image or PDF here
                </p>
                <p className={`text-xs ${surface.textMuted}`}>
                  Supports floor plans, site plans, fire layouts, elevations, sections, STP/ETP
                  sheets, or CAD exports (JPG, PNG, WebP, PDF · max 4 MB).
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium app-radius-sm accent-bg"
              >
                <FileImage className="h-3.5 w-3.5" />
                <span>Choose Drawing File</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              {attachment.previewUrl ? (
                <img
                  src={attachment.previewUrl}
                  alt={attachment.fileName}
                  className={`h-24 w-32 object-cover app-radius-sm border shrink-0 bg-white/5 ${surface.border}`}
                />
              ) : (
                <div
                  className={`h-24 w-32 flex flex-col items-center justify-center gap-1 app-radius-sm border shrink-0 ${surface.border} ${surface.panel}`}
                >
                  <FileText className="h-7 w-7 accent-text" />
                  <span className={`text-[10px] font-medium ${surface.textMuted}`}>PDF Sheet</span>
                </div>
              )}

              <div className="flex-1 min-w-0 space-y-1">
                <div className={`text-sm font-semibold truncate ${surface.textPrimary}`}>
                  {attachment.fileName}
                </div>
                <div className={`text-xs tabular-nums ${surface.textMuted}`}>
                  {formatBytes(attachment.sizeBytes)} · {attachment.mimeType === 'application/pdf' ? 'PDF Document' : 'Image Drawing'}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`px-3 py-1.5 text-xs font-medium app-radius-sm border ${surface.border} ${surface.textPrimary}`}
                  >
                    Replace file
                  </button>
                  <button
                    type="button"
                    onClick={clearAttachment}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-500 hover:underline"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        {fileError && <p className="text-xs text-rose-500">{fileError}</p>}

        {/* Optional Drawing Notes */}
        <label className="block space-y-1.5">
          <span className={`text-xs font-medium ${surface.textSecondary}`}>
            Optional Notes (road width, plot size, floors, or area to double-check)
          </span>
          <textarea
            rows={2}
            maxLength={5000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Approach road is 12m wide, plot 1,000 sq.m, please check rear setback, staircase width, and fire tank size..."
            className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none resize-y ${surface.input}`}
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`text-xs ${surface.textMuted}`}>
            Checks dimensions, setbacks, exits, tanks, STP/ETP, and state rules read directly from
            the uploaded sheet.
          </span>
          <button
            type="submit"
            disabled={loading || !attachment}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium app-radius-sm accent-bg disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Reading Drawing...</span>
              </>
            ) : (
              <>
                <Ruler className="h-4 w-4" />
                <span>Check Drawing Against State Limits</span>
              </>
            )}
          </button>
        </div>

        {error && <p className="text-xs text-rose-500">{error}</p>}
      </form>

      {/* Results View */}
      {report && activeVerdictMeta && (
        <div className="print-report space-y-6">
          {/* Verdict Banner */}
          <section
            className={`p-6 app-radius space-y-4 border ${surface.panel} ${
              report.scopeStatus === 'IN_SCOPE' ? activeVerdictMeta.border : ''
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <div className={`text-xs ${surface.textMuted}`}>
                  {reportFileName || 'Drawing'} · {reportState} Limits Only · {report.drawingType}
                </div>

                {report.scopeStatus === 'IN_SCOPE' ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold app-radius-sm ${activeVerdictMeta.badge}`}
                      >
                        {activeVerdictMeta.icon}
                        <span>{report.stateComplianceVerdict}</span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold app-radius-sm border ${
                          report.modificationsRequired
                            ? 'bg-amber-500/12 text-amber-500 border-amber-500/30'
                            : 'bg-emerald-500/12 text-emerald-500 border-emerald-500/30'
                        }`}
                      >
                        <Wrench className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Modifications Required: {report.modificationsRequired ? 'Yes' : 'No'}
                        </span>
                      </span>
                    </div>
                    <h2
                      className={`font-display text-2xl sm:text-[26px] font-semibold leading-snug ${surface.textPrimary}`}
                    >
                      {report.verdictHeadline}
                    </h2>
                  </>
                ) : (
                  <h2 className={`font-display text-2xl font-semibold ${surface.textPrimary}`}>
                    Coming soon
                  </h2>
                )}
              </div>

              <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium app-radius-sm ${surface.panelMuted} ${surface.textPrimary}`}
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium app-radius-sm ${surface.panelMuted} ${surface.textPrimary}`}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Text File</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium app-radius-sm accent-bg"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / Save PDF</span>
                </button>
              </div>
            </div>

            <p className={`text-sm leading-relaxed ${surface.textSecondary}`}>
              {report.verdictSummary}
            </p>
          </section>

          {report.scopeStatus === 'IN_SCOPE' && (
            <>
              {/* Errors Found, Where They Happened & How to Rectify */}
              <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                      Errors Found, Exact Location &amp; How to Rectify
                    </h3>
                    <p className={`text-xs ${surface.textMuted}`}>
                      Checked strictly against {reportState} limits. Tick each item after updating
                      the drawing.
                    </p>
                  </div>
                  {report.errors.length > 0 && (
                    <span className={`text-xs tabular-nums ${surface.textMuted}`}>
                      {fixedErrors.length} / {report.errors.length} rectified
                    </span>
                  )}
                </div>

                {report.errors.length === 0 ? (
                  <div
                    className={`p-4 app-radius-sm flex items-center gap-2.5 text-sm ${surface.panelMuted} text-emerald-500`}
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      No errors or state-limit breaches were spotted on the readable portions of
                      this drawing. Double-check any unreadable or omitted labels before filing.
                    </span>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {report.errors.map((errItem, idx) => {
                      const isFixed = fixedErrors.includes(idx);
                      const sevColor =
                        errItem.severity === 'High'
                          ? 'text-rose-500 border-l-rose-500/75'
                          : errItem.severity === 'Medium'
                            ? 'text-amber-500 border-l-amber-500/75'
                            : `${surface.textMuted} border-l-sky-500/70`;
                      return (
                        <div
                          key={idx}
                          className={`p-4 app-radius-sm border-l-2 space-y-2.5 transition-opacity ${sevColor} ${surface.panelMuted} ${
                            isFixed ? 'opacity-70' : ''
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => toggleErrorFixed(idx)}
                              aria-label={isFixed ? 'Mark error unfixed' : 'Mark error rectified'}
                              className={`no-print mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                                isFixed ? 'accent-bg border-transparent' : surface.border
                              }`}
                            >
                              {isFixed && <Check className="h-3 w-3" />}
                            </button>

                            <div className="flex-1 min-w-0 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span
                                  className={`text-sm font-semibold ${
                                    isFixed
                                      ? `line-through ${surface.textMuted}`
                                      : surface.textPrimary
                                  }`}
                                >
                                  Error {idx + 1}: {errItem.errorTitle}
                                </span>
                                <span className={`text-[11px] font-semibold ${sevColor.split(' ')[0]}`}>
                                  {errItem.severity} Priority
                                </span>
                              </div>

                              <div
                                className={`flex items-start gap-1.5 text-xs ${surface.textPrimary}`}
                              >
                                <MapPin className="h-3.5 w-3.5 accent-text shrink-0 mt-0.5" />
                                <span>
                                  <span className="font-semibold">Where it happened:</span>{' '}
                                  {errItem.whereItHappened}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                <div>
                                  <span className={`block mb-0.5 ${surface.textMuted}`}>
                                    Found on Drawing
                                  </span>
                                  <span className={`tabular-nums ${surface.textSecondary}`}>
                                    {errItem.foundValue}
                                  </span>
                                </div>
                                <div>
                                  <span className={`block mb-0.5 ${surface.textMuted}`}>
                                    {reportState} Limit Required
                                  </span>
                                  <span className={`tabular-nums font-medium ${surface.textPrimary}`}>
                                    {errItem.requiredStateLimit}
                                  </span>
                                </div>
                              </div>

                              <div
                                className={`pt-2 border-t text-xs leading-relaxed ${surface.border}`}
                              >
                                <span className="font-semibold accent-text">How to rectify: </span>
                                <span className={surface.textPrimary}>{errItem.howToRectify}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Drawing Preview (if image loaded) + State Limits Referenced */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {attachment?.previewUrl && reportFileName === attachment.fileName && (
                  <section className={`lg:col-span-5 p-5 app-radius space-y-3 ${surface.panel}`}>
                    <h3 className={`text-sm font-semibold ${surface.textPrimary}`}>
                      Uploaded Drawing Reference
                    </h3>
                    <img
                      src={attachment.previewUrl}
                      alt={attachment.fileName}
                      className={`w-full max-h-[340px] object-contain app-radius-sm border bg-white/5 ${surface.border}`}
                    />
                    <p className={`text-[11px] truncate ${surface.textMuted}`}>
                      {attachment.fileName}
                    </p>
                  </section>
                )}

                <section
                  className={`${
                    attachment?.previewUrl && reportFileName === attachment.fileName
                      ? 'lg:col-span-7'
                      : 'lg:col-span-12'
                  } p-6 app-radius space-y-4 ${surface.panel}`}
                >
                  <div className="space-y-2">
                    <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                      Required Drawing Modifications
                    </h3>
                    {report.modificationsList.length === 0 ? (
                      <p className={`text-sm ${surface.textMuted}`}>
                        No mandatory modifications flagged based on the readable drawing contents.
                      </p>
                    ) : (
                      <ol className="space-y-2.5">
                        {report.modificationsList.map((mod, idx) => (
                          <li
                            key={idx}
                            className={`flex items-start gap-3 p-3 app-radius-sm text-sm ${surface.panelMuted}`}
                          >
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-[11px] font-semibold app-radius-sm accent-bg tabular-nums">
                              {idx + 1}
                            </span>
                            <span className={`leading-relaxed ${surface.textPrimary}`}>{mod}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>

                  {report.stateLimitsUsed.length > 0 && (
                    <div className={`pt-3 border-t space-y-2 ${surface.border}`}>
                      <div className={`text-xs font-semibold ${surface.textPrimary}`}>
                        {reportState} Codes &amp; Limits Applied
                      </div>
                      <ul className={`list-disc pl-4 space-y-1 text-xs ${surface.textSecondary}`}>
                        {report.stateLimitsUsed.map((lim, idx) => (
                          <li key={idx}>{lim}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              </div>

              {/* Extracted Dimensions Comparison Table */}
              {report.extractedDimensions.length > 0 && (
                <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
                  <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                    Dimensions &amp; Labels Read vs. {reportState} Limits
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className={`border-b text-xs ${surface.border} ${surface.textMuted}`}>
                          <th className="py-2.5 pr-4 font-medium">Drawing Item</th>
                          <th className="py-2.5 pr-4 font-medium">Read from Drawing</th>
                          <th className="py-2.5 pr-4 font-medium">{reportState} Limit</th>
                          <th className="py-2.5 pr-4 font-medium">Status</th>
                          <th className="py-2.5 font-medium">Reference</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/10 dark:divide-white/10">
                        {report.extractedDimensions.map((dim, idx) => {
                          const dTone = dimStatusMeta(dim.status);
                          return (
                            <tr key={`${dim.item}-${idx}`} className="align-top">
                              <td className={`py-3 pr-4 font-medium ${surface.textPrimary}`}>
                                {dim.item}
                              </td>
                              <td className={`py-3 pr-4 tabular-nums ${surface.textSecondary}`}>
                                {dim.valueRead}
                              </td>
                              <td className={`py-3 pr-4 tabular-nums ${surface.textSecondary}`}>
                                {dim.stateLimit}
                              </td>
                              <td className="py-3 pr-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${dTone.text}`}
                                >
                                  {dTone.icon}
                                  <span>{dim.status}</span>
                                </span>
                              </td>
                              <td className={`py-3 text-xs ${surface.textMuted}`}>
                                {dim.reference}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* State-only Official Portals Referenced */}
              {reportPortals.length > 0 && (
                <section className={`p-5 app-radius space-y-2.5 ${surface.panel}`}>
                  <h3 className={`text-xs font-semibold ${surface.textPrimary}`}>
                    Official {reportState} Portals Referenced
                  </h3>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {reportPortals.map((portal) => {
                      const safeUrl = safeExternalUrl(portal.url);
                      if (!safeUrl) return null;
                      return (
                        <a
                          key={`${portal.authority}-${portal.url}`}
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline ${surface.textSecondary}`}
                        >
                          <span>
                            {portal.authority} ({portal.url.replace(/^https?:\/\//, '')})
                          </span>
                          <ArrowUpRight className="h-3 w-3 shrink-0" />
                        </a>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}

          <p className={`text-xs ${surface.textMuted}`}>{report.disclaimer}</p>
        </div>
      )}
    </div>
  );
};
