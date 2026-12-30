import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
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
import {
  getSurfaceClasses,
  safeFetchJson,
} from '../utils/storage';
import {
  buildFallbackDrawingReport,
  extractReadableTextFromBase64,
} from '../utils/nocEvaluator';

interface DrawingReaderViewProps {
  config: ThemeConfig;
  selectedState: string;
  onStateChange: (state: string) => void;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
}

interface UploadedDrawingFile {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  lastModified: number;
  dataBase64: string;
  textContent?: string;
  previewUrl: string;
  isImage: boolean;
  dimensions?: string;
  pageCount?: number | null;
}

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_TOTAL_BASE64_CHARS = 48 * 1024 * 1024;
const MAX_FILES = 5;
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

function formatFileDate(timestamp: number): string {
  if (!timestamp) return 'Not available';
  try {
    return new Date(timestamp).toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Not available';
  }
}

function formatMimeLabel(mimeType: string): string {
  switch (mimeType) {
    case 'application/pdf':
      return 'PDF Drawing';
    case 'image/jpeg':
      return 'JPEG Image';
    case 'image/png':
      return 'PNG Image';
    case 'image/webp':
      return 'WebP Image';
    default:
      return mimeType || 'File';
  }
}

function estimatePdfPages(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const buffer = reader.result;
        if (!(buffer instanceof ArrayBuffer)) {
          resolve(null);
          return;
        }
        const bytes = new Uint8Array(buffer);
        const decoder = new TextDecoder('latin1');
        const text = decoder.decode(bytes);
        const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
        resolve(matches && matches.length > 0 ? matches.length : null);
      } catch {
        resolve(null);
      }
    };
    reader.onerror = () => resolve(null);
    reader.readAsArrayBuffer(file);
  });
}

function readImageDimensions(previewUrl: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(`${img.naturalWidth} × ${img.naturalHeight} px`);
      } else {
        resolve(undefined);
      }
    };
    img.onerror = () => resolve(undefined);
    img.src = previewUrl;
  });
}

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result.includes(',') ? result.split(',')[1] : result);
    };
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

function resolveFileMime(file: File): string {
  const mime = (file.type || '').trim().toLowerCase();
  if (ALLOWED_TYPES.includes(mime)) return mime;
  const lower = (file.name || '').trim().toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.dxf')) return 'application/dxf';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.txt') || lower.endsWith('.csv') || lower.endsWith('.json')) return 'text/plain';
  return mime || 'application/octet-stream';
}

function isTextLikeFile(file: File, mimeType: string): boolean {
  const lower = (file.name || '').toLowerCase();
  return (
    mimeType.startsWith('text/') ||
    mimeType === 'application/json' ||
    mimeType === 'application/xml' ||
    mimeType === 'image/svg+xml' ||
    /\.(txt|csv|tsv|json|xml|md|log|dxf|svg|html|htm|ini|cfg)$/.test(lower)
  );
}

function convertOrCompressImage(previewUrl: string, maxDim = 2200, quality = 0.85): Promise<{ base64: string; mimeType: string } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({ base64: dataUrl.split(',')[1] || '', mimeType: 'image/jpeg' });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = previewUrl;
  });
}

function formatEntryTitle(entry: SavedDrawingReviewEntry): string {
  if (entry.fileNames && entry.fileNames.length > 1) {
    return `${entry.fileNames[0]} +${entry.fileNames.length - 1} more`;
  }
  return entry.fileName;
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
  const [attachments, setAttachments] = useState<UploadedDrawingFile[]>([]);
  const [openPdfIds, setOpenPdfIds] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);

  const [report, setReport] = useState<DrawingReviewReport | null>(null);
  const [reportState, setReportState] = useState<string>(selectedState);
  const [reportFileNames, setReportFileNames] = useState<string[]>([]);
  const [reportPortals, setReportPortals] = useState<OfficialPortalRef[]>([]);
  const [fixedErrors, setFixedErrors] = useState<number[]>([]);
  const [savedReviews, setSavedReviews] = useState<SavedDrawingReviewEntry[]>(() =>
    readSavedReviews()
  );
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlsRef = useRef<Set<string>>(new Set());
  const surface = getSurfaceClasses(config);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const togglePdfPreview = (id: string) => {
    setOpenPdfIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const processFiles = async (fileList: File[]) => {
    if (fileList.length === 0) return;

    const remaining = MAX_FILES - attachments.length;
    if (remaining <= 0) return;

    const accepted = fileList.slice(0, remaining);
    const loaded: UploadedDrawingFile[] = [];

    for (const file of accepted) {
      let mimeType = resolveFileMime(file);
      const isImgMime = mimeType.startsWith('image/');
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.add(previewUrl);

      let dataBase64 = '';
      let textContent = '';
      let dimensions: string | undefined;
      let pageCount: number | null = null;

      try {
        if (isTextLikeFile(file, mimeType)) {
          textContent = (await file.text()).slice(0, 60000);
        } else {
          dataBase64 = await readBase64(file);
          if (isImgMime) {
            dimensions = await readImageDimensions(previewUrl);
            if (!ALLOWED_TYPES.includes(mimeType) || file.size > 4 * 1024 * 1024) {
              const converted = await convertOrCompressImage(previewUrl);
              if (converted && converted.base64) {
                dataBase64 = converted.base64;
                mimeType = converted.mimeType;
              }
            }
          } else if (mimeType === 'application/pdf') {
            pageCount = await estimatePdfPages(file);
            textContent = extractReadableTextFromBase64(dataBase64, mimeType, file.name);
          } else {
            textContent = extractReadableTextFromBase64(dataBase64, mimeType, file.name);
          }
        }
      } catch {
        // Keep metadata even if file preview/read fails
      }

      loaded.push({
        id: `drw-file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        fileName: file.name,
        mimeType,
        sizeBytes: file.size,
        lastModified: file.lastModified || 0,
        dataBase64: dataBase64.length <= 21500000 ? dataBase64 : '',
        textContent,
        previewUrl,
        isImage: isImgMime && ALLOWED_TYPES.includes(mimeType),
        dimensions,
        pageCount,
      });
    }

    if (loaded.length > 0) {
      const nextList = [...attachments, ...loaded].slice(0, MAX_FILES);
      setAttachments(nextList);
      void executeAnalyze(nextList);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length > 0) void processFiles(picked);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = Array.from(e.dataTransfer.files ?? []);
    if (dropped.length > 0) void processFiles(dropped);
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
    setOpenPdfIds((prev) => prev.filter((item) => item !== id));
  };

  const clearAllAttachments = () => {
    attachments.forEach((item) => {
      if (item.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
        previewUrlsRef.current.delete(item.previewUrl);
      }
    });
    setAttachments([]);
    setOpenPdfIds([]);
  };

  const executeAnalyze = async (filesOverride?: UploadedDrawingFile[]) => {
    const activeFiles = filesOverride ?? attachments;
    if (activeFiles.length === 0) return;

    setLoading(true);
    const uploadedNames = activeFiles.map((item) => item.fileName);
    const buildLocalDrawing = (): DrawingReviewReport =>
      buildFallbackDrawingReport({
        domain,
        jurisdiction: selectedState,
        projectType,
        submittedData: notes,
        files: activeFiles.map((item) => ({
          fileName: item.fileName,
          mimeType: item.mimeType,
          sizeBytes: item.sizeBytes,
          textSnippet: item.textContent,
          dimensions: item.dimensions,
          pageCount: item.pageCount,
        })),
      });

    // Immediately show deterministic drawing report (zero blank wait, zero error)
    const immediateReport = buildLocalDrawing();
    setReport(immediateReport);
    setReportState(selectedState);
    setReportFileNames(uploadedNames);
    setFixedErrors([]);

    try {
      let remainingPayload = MAX_TOTAL_BASE64_CHARS;
      const serializedAttachments = activeFiles.map(
        ({ fileName, mimeType, dataBase64, textContent, sizeBytes, dimensions, pageCount }) => {
          const includeBase64 =
            dataBase64 && dataBase64.length <= remainingPayload ? dataBase64 : '';
          remainingPayload -= includeBase64.length;
          return {
            fileName,
            mimeType,
            dataBase64: includeBase64,
            textContent,
            sizeBytes,
            dimensions,
            pageCount,
          };
        }
      );

      const payload = await safeFetchJson<{
        report?: Partial<DrawingReviewReport>;
        statePortals?: OfficialPortalRef[];
      }>(
        '/api/noc/drawing-review',
        {
          domain,
          jurisdiction: selectedState,
          language,
          projectType,
          notes,
          attachments: serializedAttachments,
        },
        95000
      );

      const raw = payload.report ?? {};
      const localFallback = buildLocalDrawing();
      const nextReport: DrawingReviewReport = {
        scopeStatus: 'IN_SCOPE',
        drawingType:
          typeof raw.drawingType === 'string' && raw.drawingType && raw.drawingType !== 'Not a Drawing'
            ? raw.drawingType
            : localFallback.drawingType,
        stateComplianceVerdict:
          raw.stateComplianceVerdict && raw.stateComplianceVerdict !== 'Out of Scope'
            ? (raw.stateComplianceVerdict as DrawingStateVerdict)
            : localFallback.stateComplianceVerdict,
        modificationsRequired:
          typeof raw.modificationsRequired === 'boolean'
            ? raw.modificationsRequired
            : localFallback.modificationsRequired,
        verdictHeadline:
          typeof raw.verdictHeadline === 'string' && raw.verdictHeadline.trim() && raw.verdictHeadline !== 'Coming soon'
            ? raw.verdictHeadline
            : localFallback.verdictHeadline,
        verdictSummary:
          typeof raw.verdictSummary === 'string' && raw.verdictSummary.trim() && raw.verdictSummary !== 'Coming soon'
            ? raw.verdictSummary
            : localFallback.verdictSummary,
        stateLimitsUsed:
          Array.isArray(raw.stateLimitsUsed) && raw.stateLimitsUsed.length > 0
            ? raw.stateLimitsUsed
            : localFallback.stateLimitsUsed,
        sheetDetails:
          Array.isArray(raw.sheetDetails) && raw.sheetDetails.length > 0
            ? raw.sheetDetails
            : localFallback.sheetDetails,
        extractedDimensions:
          Array.isArray(raw.extractedDimensions) && raw.extractedDimensions.length > 0
            ? raw.extractedDimensions
            : localFallback.extractedDimensions,
        errors: Array.isArray(raw.errors) ? raw.errors : localFallback.errors,
        modificationsList:
          Array.isArray(raw.modificationsList) && raw.modificationsList.length > 0
            ? raw.modificationsList
            : localFallback.modificationsList,
        disclaimer:
          typeof raw.disclaimer === 'string' && raw.disclaimer.trim()
            ? raw.disclaimer
            : localFallback.disclaimer,
      };

      setReport(nextReport);
      setReportState(selectedState);
      setReportFileNames(uploadedNames);
      setReportPortals(Array.isArray(payload.statePortals) ? payload.statePortals : []);
      setFixedErrors([]);

      if (nextReport.scopeStatus === 'IN_SCOPE') {
        const entry: SavedDrawingReviewEntry = {
          id: `drw-${Date.now()}`,
          fileName: uploadedNames[0] || 'Drawing',
          fileNames: uploadedNames,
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
    } catch {
      const fallbackReport = buildLocalDrawing();
      setReport(fallbackReport);
      setReportState(selectedState);
      setReportFileNames(uploadedNames);
      setReportPortals([]);
      setFixedErrors([]);
      const entry: SavedDrawingReviewEntry = {
        id: `drw-${Date.now()}`,
        fileName: uploadedNames[0] || 'Drawing',
        fileNames: uploadedNames,
        projectType: projectType.trim(),
        jurisdiction: selectedState,
        domain,
        savedAt: new Date().toLocaleDateString([], {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        report: fallbackReport,
        fixedErrors: [],
      };
      const nextSaved = [entry, ...savedReviews].slice(0, 20);
      setSavedReviews(nextSaved);
      setActiveSavedId(entry.id);
      writeSavedReviews(nextSaved);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    void executeAnalyze();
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
    setReportFileNames(
      entry.fileNames && entry.fileNames.length > 0 ? entry.fileNames : [entry.fileName]
    );
    setProjectType(entry.projectType);
    setDomain(entry.domain);
    onStateChange(entry.jurisdiction);
    setFixedErrors(entry.fixedErrors || []);
    setReportPortals([]);
    setShowHistory(false);
  };

  const deleteSavedReview = (id: string) => {
    const next = savedReviews.filter((entry) => entry.id !== id);
    setSavedReviews(next);
    writeSavedReviews(next);
    if (activeSavedId === id) setActiveSavedId(null);
  };

  const formatReportText = (r: DrawingReviewReport): string => {
    const correctCount = r.extractedDimensions.filter((d) => d.status === 'Within Limit').length;
    const wrongCount = r.extractedDimensions.filter((d) => d.status === 'Exceeds / Shortfall').length;
    const missingCount = r.extractedDimensions.filter(
      (d) => d.status === 'Missing / Unreadable' || d.status === 'Verify'
    ).length;

    const lines: string[] = [
      `DRAWING COMPLIANCE AUDIT — ${reportState.toUpperCase()} & GOVT STANDARDS`,
      `Files Checked (${reportFileNames.length || 1}): ${reportFileNames.join(', ') || 'Uploaded drawing'}`,
      `Drawing Type: ${r.drawingType}`,
      `State & Govt Verdict: ${r.stateComplianceVerdict}`,
      `Summary Counts: ${correctCount} Correct | ${wrongCount} Wrong / Fix Needed | ${missingCount} Missing / Verify | ${r.errors.length} Total Corrections`,
      `Modifications Required: ${r.modificationsRequired ? 'YES' : 'NO'}`,
      '',
      `VERDICT & SUMMARY`,
      r.verdictHeadline,
      r.verdictSummary,
    ];

    if (r.sheetDetails && r.sheetDetails.length > 0) {
      lines.push('', `ALL DRAWING DETAILS & TITLE BLOCK SPECS`);
      r.sheetDetails.forEach((detail) => lines.push(`- ${detail.label}: ${detail.value}`));
    }

    if (r.stateLimitsUsed.length > 0) {
      lines.push('', `STATE & GOVERNMENT STANDARDS CHECKED (${reportState})`);
      r.stateLimitsUsed.forEach((lim) => lines.push(`- ${lim}`));
    }

    if (r.errors.length > 0) {
      lines.push('', `WHAT NEEDS TO BE CORRECTED & EXACT PLACES ON DRAWING`);
      r.errors.forEach((err, idx) => {
        const mark = fixedErrors.includes(idx) ? '[x]' : '[ ]';
        lines.push(
          `${idx + 1}. ${mark} [${err.severity}] ${err.errorTitle}`,
          ...(err.fileName ? [`   File: ${err.fileName}`] : []),
          `   Where to correct: ${err.whereItHappened}`,
          `   Wrong / Current Value: ${err.foundValue}`,
          `   Required ${reportState} & Govt Standard: ${err.requiredStateLimit}`,
          `   What to correct: ${err.howToRectify}`
        );
      });
    }

    if (r.extractedDimensions.length > 0) {
      lines.push('', `CORRECT / WRONG CHECK VS ${reportState.toUpperCase()} & GOVT STANDARDS`);
      r.extractedDimensions.forEach((d) => {
        const lbl =
          d.status === 'Within Limit'
            ? 'Correct'
            : d.status === 'Exceeds / Shortfall'
              ? 'Wrong / Fix Needed'
              : d.status === 'Missing / Unreadable'
                ? 'Missing on Drawing'
                : 'Verify on Sheet';
        lines.push(
          `- [${lbl}] ${d.item}: Read "${d.valueRead}" | Limit: ${d.stateLimit} (${d.reference})`
        );
      });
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
        return {
          label: 'Correct',
          text: 'text-emerald-500',
          badge: 'bg-emerald-500/12 text-emerald-500 border border-emerald-500/30',
          icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
        };
      case 'Exceeds / Shortfall':
        return {
          label: 'Wrong / Fix Needed',
          text: 'text-rose-500',
          badge: 'bg-rose-500/12 text-rose-500 border border-rose-500/30',
          icon: <XCircle className="h-3.5 w-3.5 shrink-0" />,
        };
      case 'Missing / Unreadable':
        return {
          label: 'Missing on Drawing',
          text: 'text-amber-500',
          badge: 'bg-amber-500/12 text-amber-500 border border-amber-500/30',
          icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" />,
        };
      default:
        return {
          label: 'Verify on Sheet',
          text: 'text-sky-500',
          badge: 'bg-sky-500/12 text-sky-500 border border-sky-500/30',
          icon: <HelpCircle className="h-3.5 w-3.5 shrink-0" />,
        };
    }
  };

  const activeVerdictMeta = report ? verdictMeta(report.stateComplianceVerdict) : null;
  const totalUploadedBytes = attachments.reduce((sum, item) => sum + item.sizeBytes, 0);
  const matchingReportFiles = attachments.filter((item) =>
    reportFileNames.includes(item.fileName)
  );
  const reportTitleLabel =
    reportFileNames.length > 1
      ? `${reportFileNames[0]} +${reportFileNames.length - 1} more`
      : reportFileNames[0] || 'Drawing';

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      {/* Header */}
      <section className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className={`text-xs font-medium ${surface.textSecondary}`}>
            Multi-File Upload · Up to 15 MB per File · State Limits Only · Full Sheet Details
          </p>
          <h1
            className={`font-display text-3xl sm:text-4xl font-semibold tracking-tight ${surface.textPrimary}`}
          >
            Drawing Reader
          </h1>
          <p className={`text-sm ${surface.textSecondary}`}>
            Upload up to {MAX_FILES} drawing images or PDFs (up to 15 MB each) to view full file
            details, preview sheets, inspect every extracted title-block specification, check
            strictly against your selected state&apos;s limits, locate every error, and see how to
            rectify it.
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
                        {formatEntryTitle(entry)}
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
          Strictly evaluates all uploaded drawings against{' '}
          <span className={`font-semibold ${surface.textPrimary}`}>{selectedState}</span> limits
          only—other states&apos; bye-laws are excluded.
        </p>

        {/* Multi-File Drawing Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`p-5 app-radius border-2 border-dashed transition-colors space-y-4 ${
            isDragging ? 'accent-border ' + surface.panelMuted : `${surface.border} ${surface.panelMuted}`
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileInput}
            className="hidden"
          />

          {attachments.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center gap-3 py-5">
              <div className={`p-3 app-radius-sm border ${surface.border} ${surface.panel}`}>
                <Upload className="h-5 w-5 accent-text" />
              </div>
              <div className="space-y-1">
                <p className={`text-sm font-semibold ${surface.textPrimary}`}>
                  Drop up to {MAX_FILES} drawing images, PDFs, or files here
                </p>
                <p className={`text-xs ${surface.textMuted}`}>
                  Supports floor plans, site plans, fire layouts, elevations, sections, STP/ETP
                  sheets, CAD/DXF, or PDFs — automatically reads and checks against {selectedState}{' '}
                  limits.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium app-radius-sm accent-bg"
              >
                <FileImage className="h-3.5 w-3.5" />
                <span>Choose Drawing Files</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={`text-xs font-semibold tabular-nums ${surface.textPrimary}`}>
                  Uploaded Files &amp; Full Details ({attachments.length}/{MAX_FILES} ·{' '}
                  {formatBytes(totalUploadedBytes)} total · max 15 MB each)
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={attachments.length >= MAX_FILES}
                    onClick={() => fileInputRef.current?.click()}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium app-radius-sm border disabled:opacity-50 ${surface.border} ${surface.textPrimary}`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Add more files</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearAllAttachments}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-500 hover:underline"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Clear all</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {attachments.map((file, idx) => {
                  const isPdf = file.mimeType === 'application/pdf';
                  const pdfExpanded = openPdfIds.includes(file.id);
                  return (
                    <div
                      key={file.id}
                      className={`p-4 app-radius-sm border space-y-3 ${surface.border} ${surface.panel}`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                        {file.isImage ? (
                          <img
                            src={file.previewUrl}
                            alt={file.fileName}
                            className={`h-24 w-32 object-cover app-radius-sm border shrink-0 bg-white/5 ${surface.border}`}
                          />
                        ) : (
                          <div
                            className={`h-24 w-32 flex flex-col items-center justify-center gap-1 app-radius-sm border shrink-0 ${surface.border} ${surface.panelMuted}`}
                          >
                            <FileText className="h-7 w-7 accent-text" />
                            <span className={`text-[10px] font-medium tabular-nums ${surface.textMuted}`}>
                              {isPdf
                                ? file.pageCount
                                  ? `${file.pageCount} Page${file.pageCount > 1 ? 's' : ''}`
                                  : 'PDF Sheet'
                                : 'Drawing File'}
                            </span>
                          </div>
                        )}

                        <div className="flex-1 min-w-0 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className={`text-sm font-semibold break-all ${surface.textPrimary}`}>
                                {idx + 1}. {file.fileName}
                              </div>
                              <div className={`text-[11px] ${surface.textMuted}`}>
                                {formatMimeLabel(file.mimeType)} ({file.mimeType})
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeAttachment(file.id)}
                              aria-label={`Remove ${file.fileName}`}
                              className={`p-1 shrink-0 ${surface.textMuted} hover:text-rose-500`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs pt-2 border-t border-black/10 dark:border-white/10">
                            <div>
                              <span className={`block text-[10px] uppercase tracking-wide ${surface.textMuted}`}>
                                File Size
                              </span>
                              <span className={`tabular-nums font-medium ${surface.textPrimary}`}>
                                {formatBytes(file.sizeBytes)}
                              </span>
                            </div>
                            <div>
                              <span className={`block text-[10px] uppercase tracking-wide ${surface.textMuted}`}>
                                Format
                              </span>
                              <span className={`font-medium ${surface.textPrimary}`}>
                                {isPdf
                                  ? 'PDF Document'
                                  : file.isImage
                                    ? 'Image Sheet'
                                    : file.fileName.toLowerCase().endsWith('.dxf')
                                      ? 'CAD / DXF Drawing'
                                      : 'Drawing / Data File'}
                              </span>
                            </div>
                            <div>
                              <span className={`block text-[10px] uppercase tracking-wide ${surface.textMuted}`}>
                                {isPdf
                                  ? 'Estimated Pages'
                                  : file.isImage
                                    ? 'Dimensions'
                                    : 'Content Read'}
                              </span>
                              <span className={`tabular-nums font-medium ${surface.textPrimary}`}>
                                {isPdf
                                  ? file.pageCount
                                    ? `${file.pageCount} page${file.pageCount > 1 ? 's' : ''}`
                                    : 'Multi/Single'
                                  : file.isImage
                                    ? file.dimensions || 'Image ready'
                                    : file.textContent
                                      ? `${file.textContent.length.toLocaleString()} chars`
                                      : 'Ready'}
                              </span>
                            </div>
                            <div>
                              <span className={`block text-[10px] uppercase tracking-wide ${surface.textMuted}`}>
                                Last Modified
                              </span>
                              <span className={`tabular-nums font-medium ${surface.textPrimary}`}>
                                {formatFileDate(file.lastModified)}
                              </span>
                            </div>
                          </div>

                          {isPdf && (
                            <button
                              type="button"
                              onClick={() => togglePdfPreview(file.id)}
                              className={`inline-flex items-center gap-1.5 text-xs font-medium accent-text hover:underline`}
                            >
                              {pdfExpanded ? (
                                <>
                                  <EyeOff className="h-3.5 w-3.5" />
                                  <span>Hide PDF Preview</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>Preview PDF Sheet</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {isPdf && pdfExpanded && (
                        <div className={`p-3.5 app-radius-sm border space-y-2 ${surface.border} ${surface.panelMuted}`}>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className={`font-semibold ${surface.textPrimary}`}>
                              Sheet Content Summary ({file.pageCount ? `${file.pageCount} page${file.pageCount > 1 ? 's' : ''}` : 'PDF'})
                            </span>
                            <a
                              href={file.previewUrl}
                              download={file.fileName}
                              className="inline-flex items-center gap-1 font-medium accent-text hover:underline"
                            >
                              <Download className="h-3 w-3" />
                              <span>Download PDF</span>
                            </a>
                          </div>
                          {file.textContent ? (
                            <pre className={`text-[11px] leading-relaxed whitespace-pre-wrap break-words max-h-[220px] overflow-y-auto ${surface.textSecondary}`}>
                              {file.textContent.slice(0, 2500)}
                            </pre>
                          ) : (
                            <p className={`text-xs ${surface.textMuted}`}>
                              Scanned / image-based drawing PDF attached safely ({formatBytes(file.sizeBytes)}) and included in the {selectedState} state-limit audit.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/10 dark:border-white/10 text-xs">
                <span className="inline-flex items-center gap-1.5 text-emerald-500 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {attachments.length} file{attachments.length > 1 ? 's' : ''} loaded and ready for{' '}
                    {selectedState} limit audit
                  </span>
                </span>
                <span className={surface.textMuted}>
                  Click Check Drawing below for the full detailed report
                </span>
              </div>
            </div>
          )}
        </div>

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
            placeholder="e.g., Approach road is 12m wide, plot 1,000 sq.m, please check rear setback, staircase width, and fire tank size across all sheets..."
            className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none resize-y ${surface.input}`}
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`text-xs ${surface.textMuted}`}>
            Extracts all sheet details, title-block data, dimensions, setbacks, exits, tanks, and
            STP/ETP limits across all uploaded files.
          </span>
          <button
            type="submit"
            disabled={loading || attachments.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium app-radius-sm accent-bg disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Reading Drawing{attachments.length > 1 ? 's' : ''}...</span>
              </>
            ) : (
              <>
                <Ruler className="h-4 w-4" />
                <span>
                  Check {attachments.length > 1 ? `${attachments.length} Drawings` : 'Drawing'}{' '}
                  Against State Limits
                </span>
              </>
            )}
          </button>
        </div>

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
                  {reportTitleLabel} · {reportState} Limits Only · {report.drawingType}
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
                    Drawing Review Ready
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

            {report.scopeStatus === 'IN_SCOPE' && (() => {
              const correctCount = report.extractedDimensions.filter(
                (d) => d.status === 'Within Limit'
              ).length;
              const wrongCount = report.extractedDimensions.filter(
                (d) => d.status === 'Exceeds / Shortfall'
              ).length;
              const missingCount = report.extractedDimensions.filter(
                (d) => d.status === 'Missing / Unreadable' || d.status === 'Verify'
              ).length;
              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className={`p-3 app-radius-sm border ${surface.border} bg-emerald-500/10`}>
                    <div className="text-[11px] font-medium text-emerald-500">Correct</div>
                    <div className="text-xl font-semibold tabular-nums text-emerald-500">
                      {correctCount}
                    </div>
                  </div>
                  <div className={`p-3 app-radius-sm border ${surface.border} bg-rose-500/10`}>
                    <div className="text-[11px] font-medium text-rose-500">Wrong / Fix Needed</div>
                    <div className="text-xl font-semibold tabular-nums text-rose-500">
                      {wrongCount}
                    </div>
                  </div>
                  <div className={`p-3 app-radius-sm border ${surface.border} bg-amber-500/10`}>
                    <div className="text-[11px] font-medium text-amber-500">Missing / Verify</div>
                    <div className="text-xl font-semibold tabular-nums text-amber-500">
                      {missingCount}
                    </div>
                  </div>
                  <div className={`p-3 app-radius-sm border ${surface.border} ${surface.panelMuted}`}>
                    <div className={`text-[11px] font-medium ${surface.textMuted}`}>
                      Total Corrections
                    </div>
                    <div className={`text-xl font-semibold tabular-nums ${surface.textPrimary}`}>
                      {report.errors.length}
                    </div>
                  </div>
                </div>
              );
            })()}
          </section>

          {report.scopeStatus === 'IN_SCOPE' && (
            <>
              {/* All Drawing Details & Title Block Specs */}
              {report.sheetDetails && report.sheetDetails.length > 0 && (
                <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
                  <div>
                    <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                      All Drawing Details &amp; Title Block Specs
                    </h3>
                    <p className={`text-xs ${surface.textMuted}`}>
                      Every sheet metadata item, occupancy detail, area calculation, floor count,
                      road width, and service specification extracted from your uploaded file
                      {reportFileNames.length > 1 ? 's' : ''}.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {report.sheetDetails.map((detail, idx) => (
                      <div
                        key={`${detail.label}-${idx}`}
                        className={`p-3.5 app-radius-sm border space-y-1 ${surface.border} ${surface.panelMuted}`}
                      >
                        <div className={`text-[11px] font-medium uppercase tracking-wide ${surface.textMuted}`}>
                          {detail.label}
                        </div>
                        <div className={`text-sm font-medium break-words ${surface.textPrimary}`}>
                          {detail.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Errors Found, Where They Happened & How to Rectify */}
              <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                      What Needs to Be Corrected &amp; Exact Places on Drawing
                    </h3>
                    <p className={`text-xs ${surface.textMuted}`}>
                      Checked strictly against {reportState} authority data and central government
                      standards. Tick each item after correcting that place on the drawing.
                    </p>
                  </div>
                  {report.errors.length > 0 && (
                    <span className={`text-xs tabular-nums ${surface.textMuted}`}>
                      {fixedErrors.length} / {report.errors.length} corrected
                    </span>
                  )}
                </div>

                {report.errors.length === 0 ? (
                  <div
                    className={`p-4 app-radius-sm flex items-center gap-2.5 text-sm ${surface.panelMuted} text-emerald-500`}
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      Everything readable on your uploaded drawing{reportFileNames.length > 1 ? 's' : ''}{' '}
                      matches {reportState} authority and government standards. Double-check any
                      unreadable or omitted labels before filing.
                    </span>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {report.errors.map((errItem, idx) => {
                      const isFixed = fixedErrors.includes(idx);
                      const sevColor =
                        errItem.severity === 'High'
                          ? 'text-rose-500 border-l-rose-500/80'
                          : errItem.severity === 'Medium'
                            ? 'text-amber-500 border-l-amber-500/80'
                            : `${surface.textMuted} border-l-sky-500/70`;
                      return (
                        <div
                          key={idx}
                          className={`p-4 app-radius-sm border-l-4 space-y-3 transition-opacity ${sevColor} ${surface.panelMuted} ${
                            isFixed ? 'opacity-65' : ''
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => toggleErrorFixed(idx)}
                              aria-label={isFixed ? 'Mark correction undone' : 'Mark corrected'}
                              className={`no-print mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                                isFixed ? 'accent-bg border-transparent' : surface.border
                              }`}
                            >
                              {isFixed && <Check className="h-3 w-3" />}
                            </button>

                            <div className="flex-1 min-w-0 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span
                                  className={`text-sm font-semibold ${
                                    isFixed
                                      ? `line-through ${surface.textMuted}`
                                      : surface.textPrimary
                                  }`}
                                >
                                  Correction {idx + 1}: {errItem.errorTitle}
                                </span>
                                <div className="flex flex-wrap items-center gap-2">
                                  {errItem.fileName && (
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] app-radius-sm border ${surface.border} ${surface.panel} ${surface.textSecondary}`}
                                    >
                                      <FileText className="h-3 w-3 shrink-0" />
                                      <span className="max-w-[180px] truncate">
                                        {errItem.fileName}
                                      </span>
                                    </span>
                                  )}
                                  <span className={`text-[11px] font-semibold ${sevColor.split(' ')[0]}`}>
                                    {errItem.severity} Priority
                                  </span>
                                </div>
                              </div>

                              <div
                                className={`flex items-start gap-2 p-2.5 app-radius-sm border text-xs ${surface.border} ${surface.panel} ${surface.textPrimary}`}
                              >
                                <MapPin className="h-4 w-4 accent-text shrink-0 mt-0.5" />
                                <span>
                                  <span className="font-semibold">Where to correct on drawing:</span>{' '}
                                  {errItem.whereItHappened}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className={`p-2.5 app-radius-sm border ${surface.border} ${surface.panel}`}>
                                  <span className={`block mb-0.5 font-medium ${surface.textMuted}`}>
                                    Wrong / Current Value on Drawing
                                  </span>
                                  <span className={`tabular-nums font-medium ${errItem.severity === 'High' ? 'text-rose-500' : surface.textPrimary}`}>
                                    {errItem.foundValue}
                                  </span>
                                </div>
                                <div className={`p-2.5 app-radius-sm border ${surface.border} ${surface.panel}`}>
                                  <span className={`block mb-0.5 font-medium ${surface.textMuted}`}>
                                    Required {reportState} &amp; Govt Standard
                                  </span>
                                  <span className="tabular-nums font-medium text-emerald-500">
                                    {errItem.requiredStateLimit}
                                  </span>
                                </div>
                              </div>

                              <div
                                className={`pt-2 border-t text-xs leading-relaxed ${surface.border}`}
                              >
                                <span className="font-semibold accent-text">
                                  What to correct:{' '}
                                </span>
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

              {/* Uploaded Drawings Reference Gallery + Required Modifications & State Codes */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {matchingReportFiles.length > 0 && (
                  <section className={`lg:col-span-5 p-5 app-radius space-y-3 ${surface.panel}`}>
                    <h3 className={`text-sm font-semibold ${surface.textPrimary}`}>
                      Uploaded Drawing Reference ({matchingReportFiles.length})
                    </h3>
                    <div className="space-y-3">
                      {matchingReportFiles.map((file) => {
                        const isPdf = file.mimeType === 'application/pdf';
                        const pdfExpanded = openPdfIds.includes(`report-${file.id}`);
                        return (
                          <div
                            key={file.id}
                            className={`p-3 app-radius-sm border space-y-2 ${surface.border} ${surface.panelMuted}`}
                          >
                            {file.isImage ? (
                              <>
                                <img
                                  src={file.previewUrl}
                                  alt={file.fileName}
                                  className={`w-full max-h-[260px] object-contain app-radius-sm border bg-white/5 ${surface.border}`}
                                />
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className={`truncate ${surface.textPrimary}`}>
                                    {file.fileName}
                                  </span>
                                  <span className={`tabular-nums shrink-0 ${surface.textMuted}`}>
                                    {formatBytes(file.sizeBytes)}
                                    {file.dimensions ? ` · ${file.dimensions}` : ''}
                                  </span>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <FileText className="h-4 w-4 accent-text shrink-0" />
                                    <span className={`text-xs font-medium truncate ${surface.textPrimary}`}>
                                      {file.fileName}
                                    </span>
                                  </div>
                                  {isPdf && (
                                    <button
                                      type="button"
                                      onClick={() => togglePdfPreview(`report-${file.id}`)}
                                      className="text-[11px] font-medium accent-text hover:underline shrink-0"
                                    >
                                      {pdfExpanded ? 'Hide' : 'View PDF'}
                                    </button>
                                  )}
                                </div>
                                <div className={`text-[11px] tabular-nums ${surface.textMuted}`}>
                                  {formatBytes(file.sizeBytes)}
                                  {file.pageCount ? ` · ${file.pageCount} page${file.pageCount > 1 ? 's' : ''}` : ''}
                                </div>
                                {isPdf && pdfExpanded && (
                                  <div className={`p-3 app-radius-sm border space-y-2 ${surface.border} ${surface.panel}`}>
                                    <div className="flex items-center justify-between gap-2 text-[11px]">
                                      <span className={`font-semibold ${surface.textPrimary}`}>
                                        Drawing Sheet Details
                                      </span>
                                      <a
                                        href={file.previewUrl}
                                        download={file.fileName}
                                        className="inline-flex items-center gap-1 font-medium accent-text hover:underline"
                                      >
                                        <Download className="h-3 w-3" />
                                        <span>Download</span>
                                      </a>
                                    </div>
                                    <p className={`text-[11px] whitespace-pre-wrap break-words max-h-[180px] overflow-y-auto ${surface.textSecondary}`}>
                                      {file.textContent
                                        ? file.textContent.slice(0, 1800)
                                        : `Scanned drawing PDF (${formatBytes(file.sizeBytes)}) attached safely and included in the audit.`}
                                    </p>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                <section
                  className={`${
                    matchingReportFiles.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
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
                  <div>
                    <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                      Correct / Wrong Check vs. {reportState} &amp; Govt Standards
                    </h3>
                    <p className={`text-xs ${surface.textMuted}`}>
                      Item-by-item check comparing values read from your drawing against official{' '}
                      {reportState} authority rules and central government baseline limits.
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className={`border-b text-xs ${surface.border} ${surface.textMuted}`}>
                          <th className="py-2.5 pr-4 font-medium">Drawing Item</th>
                          <th className="py-2.5 pr-4 font-medium">Read from Drawing</th>
                          <th className="py-2.5 pr-4 font-medium">{reportState} &amp; Govt Limit</th>
                          <th className="py-2.5 pr-4 font-medium">Result</th>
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
                                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold app-radius-sm ${dTone.badge}`}
                                >
                                  {dTone.icon}
                                  <span>{dTone.label}</span>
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
