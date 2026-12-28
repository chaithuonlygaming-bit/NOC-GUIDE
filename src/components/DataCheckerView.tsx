import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Droplets,
  Eye,
  EyeOff,
  FileImage,
  FileText,
  Flame,
  HelpCircle,
  History,
  Loader2,
  Paperclip,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Trees,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { INDIA_STATES, LANGUAGE_OPTIONS } from '../data/states';
import {
  ComplianceReport,
  DepartmentNocVerdict,
  LanguageCode,
  NocDomain,
  NocVerdictStatus,
  OfficialPortalRef,
  SavedReportEntry,
  ThemeConfig,
} from '../types';
import {
  getSurfaceClasses,
  safeFetchJson,
} from '../utils/storage';
import {
  buildFallbackComplianceReport,
  calculateCheckGainPct,
  computeNocPredictionScore,
  extractReadableTextFromBase64,
} from '../utils/nocEvaluator';
import governmentLimitsData from '../../backend/data/governmentLimits.json';
import officialPortalsData from '../../backend/data/officialPortals.json';

interface DataCheckerViewProps {
  config: ThemeConfig;
  initialDomain?: NocDomain;
  selectedState: string;
  onStateChange: (state: string) => void;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  savedReports: SavedReportEntry[];
  onSaveReport: (entry: SavedReportEntry) => void;
  onDeleteReport: (id: string) => void;
  onClearReports: () => void;
  onUpdateAppliedFixes: (id: string, appliedFixes: number[]) => void;
}

const SAMPLE_DATA: Record<
  'fire' | 'environment' | 'pcb',
  { name: string; type: string; data: string }
> = {
  fire: {
    name: 'Sunrise Commercial Arcade',
    type: 'Commercial Office Building (18m height)',
    data: `Building Height: 18 meters (G+4 floors)
Plot Area: 1,200 sq.m
Floor Area per floor: 650 sq.m
Setbacks: Front 5m, Sides 3.2m, Rear 3.5m
Staircases: 1 staircase of 1.25m width
Underground Fire Water Tank: 25,000 Liters
Overhead Terrace Tank: 5,000 Liters
Fire Equipment Provided: Portable CO2 extinguishers on each floor, manual call points. No automatic sprinkler system listed.
Fire Pump: 1 electric pump (1,620 LPM), no standby diesel pump mentioned.`,
  },
  environment: {
    name: 'Greenview Residential Enclave',
    type: 'Residential Township Project',
    data: `Total Built-Up Area: 24,500 sq.m
Plot Area: 12,000 sq.m
Green Belt / Landscape Area: 1,200 sq.m (10% of plot area)
Water Demand: 180 KLD (Source: Municipal + 2 borewells)
Wastewater Generation: 145 KLD
STP Capacity Proposed: 100 KLD
Rainwater Harvesting: 1 recharge pit planned
Solid Waste: Mixed municipal collection, no organic waste converter mentioned.`,
  },
  pcb: {
    name: 'Deccan Metal Finishing Unit',
    type: 'Small Electroplating & Powder Coating Workshop (Red/Orange check)',
    data: `Activity: Metal electroplating and powder coating
Production Capacity: 12 tons/month
Process Wastewater Effluent: 8 KLD
Effluent Analysis (raw): pH 4.2, BOD 65 mg/L, COD 420 mg/L, TSS 180 mg/L, Oil & Grease 14 mg/L
ETP Capacity: 6 KLD, no ZLD plan specified
Fuel / Boiler: Diesel generator 125 KVA, stack height 2m above roof
Hazardous Waste: Plating sludge stored in open drums outside shed
Acoustic Enclosure for DG Set: Not installed.`,
  },
};

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_TOTAL_BASE64_CHARS = 48 * 1024 * 1024;
const MAX_FILES = 5;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

interface CheckerAttachment {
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
      return 'PDF Document';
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
        const text = new TextDecoder('latin1').decode(new Uint8Array(buffer));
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
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result.includes(',') ? result.split(',')[1] : result);
    };
    reader.onerror = () => resolve('');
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
  if (lower.endsWith('.txt') || lower.endsWith('.log') || lower.endsWith('.md')) return 'text/plain';
  if (lower.endsWith('.csv') || lower.endsWith('.tsv')) return 'text/csv';
  if (lower.endsWith('.json')) return 'application/json';
  if (lower.endsWith('.xml')) return 'application/xml';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.dxf')) return 'application/dxf';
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

export const DataCheckerView: React.FC<DataCheckerViewProps> = ({
  config,
  initialDomain = 'all',
  selectedState,
  onStateChange,
  language,
  onLanguageChange,
  savedReports,
  onSaveReport,
  onDeleteReport,
  onClearReports,
  onUpdateAppliedFixes,
}) => {
  const [domain, setDomain] = useState<NocDomain>(initialDomain);
  const [projectName, setProjectName] = useState('');
  const [projectType, setProjectType] = useState('');
  const [submittedData, setSubmittedData] = useState('');
  const [attachments, setAttachments] = useState<CheckerAttachment[]>([]);
  const [openPdfIds, setOpenPdfIds] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [report, setReport] = useState<ComplianceReport | null>(null);
  const [reportFileNames, setReportFileNames] = useState<string[]>([]);
  const [reportPortals, setReportPortals] = useState<OfficialPortalRef[]>([]);
  const [appliedFixes, setAppliedFixes] = useState<number[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const checkRequestIdRef = useRef(0);
  const previewUrlsRef = useRef<Set<string>>(new Set());
  const surface = getSurfaceClasses(config);

  useEffect(() => {
    setDomain(initialDomain);
  }, [initialDomain]);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const liveInputPreview = useMemo(() => {
    if (attachments.length === 0 && submittedData.trim().length < 10) return null;
    return buildFallbackComplianceReport({
      domain,
      jurisdiction: selectedState,
      projectName,
      projectType,
      submittedData,
      files: attachments.map((item) => ({
        fileName: item.fileName,
        mimeType: item.mimeType,
        sizeBytes: item.sizeBytes,
        textSnippet: item.textContent,
        dimensions: item.dimensions,
        pageCount: item.pageCount,
      })),
    });
  }, [attachments, domain, projectName, projectType, selectedState, submittedData]);

  const togglePdfPreview = (id: string) => {
    setOpenPdfIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const loadSample = (key: 'fire' | 'environment' | 'pcb') => {
    const sample = SAMPLE_DATA[key];
    setDomain(key);
    setProjectName(sample.name);
    setProjectType(sample.type);
    setSubmittedData(sample.data);
    setReport(null);
    setActiveReportId(null);
    setAppliedFixes([]);
  };

  const handleOpenSavedReport = (entry: SavedReportEntry) => {
    setActiveReportId(entry.id);
    setReport(entry.report);
    setReportFileNames(Array.isArray(entry.fileNames) ? entry.fileNames : []);
    setProjectName(entry.projectName);
    setProjectType(entry.projectType);
    setDomain(entry.domain);
    onStateChange(entry.jurisdiction);
    setAppliedFixes(entry.appliedFixes || []);
    setShowHistory(false);
  };

  const toggleFix = (index: number) => {
    const next = appliedFixes.includes(index)
      ? appliedFixes.filter((i) => i !== index)
      : [...appliedFixes, index];
    setAppliedFixes(next);
    if (activeReportId) {
      onUpdateAppliedFixes(activeReportId, next);
    }
  };

  const processFiles = async (picked: File[]) => {
    if (picked.length === 0) return;

    const remaining = MAX_FILES - attachments.length;
    if (remaining <= 0) {
      void executeCheck(attachments);
      return;
    }

    const accepted = picked.slice(0, remaining);
    const loaded: CheckerAttachment[] = [];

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
          textContent = (await file.text()).slice(0, 15000);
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
        // Keep attachment metadata even if browser cannot decode preview/contents
      }

      loaded.push({
        id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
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
      void executeCheck(nextList, true);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setOpenPdfIds((prev) => prev.filter((item) => item !== id && item !== `report-${id}`));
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

  const executeCheck = async (filesOverride?: CheckerAttachment[], shouldScroll = false) => {
    const activeFiles = filesOverride ?? attachments;
    const requestId = ++checkRequestIdRef.current;
    setLoading(true);
    const uploadedNames = activeFiles.map((item) => item.fileName);
    const buildLocalPrediction = (): ComplianceReport =>
      buildFallbackComplianceReport({
        domain,
        jurisdiction: selectedState,
        projectName,
        projectType,
        submittedData,
        files: activeFiles.map((item) => ({
          fileName: item.fileName,
          mimeType: item.mimeType,
          sizeBytes: item.sizeBytes,
          textSnippet: item.textContent,
          dimensions: item.dimensions,
          pageCount: item.pageCount,
        })),
      });

    // Show immediate deterministic answer & NOC percentage right away (zero wait, zero error)
    const immediateReport = buildLocalPrediction();
    setReport(immediateReport);
    setReportFileNames(uploadedNames);
    setAppliedFixes([]);

    if (shouldScroll) {
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }

    try {
      let remainingPayload = MAX_TOTAL_BASE64_CHARS;
      const serializedAttachments =
        activeFiles.length > 0
          ? activeFiles.map(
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
            )
          : undefined;

      const payload = await safeFetchJson<{
        report?: Partial<ComplianceReport>;
        officialPortals?: OfficialPortalRef[];
      }>(
        '/api/noc/check',
        {
          domain,
          jurisdiction: selectedState,
          language,
          projectName,
          projectType,
          submittedData,
          attachments: serializedAttachments,
        },
        95000
      );

      if (requestId !== checkRequestIdRef.current) return;
      const raw = payload.report ?? {};
      const localFallback = buildLocalPrediction();
      const effectiveScope: ComplianceReport['scopeStatus'] = 'IN_SCOPE';
      const extractedDetails =
        Array.isArray(raw.extractedDetails) && raw.extractedDetails.length > 0
          ? raw.extractedDetails
          : localFallback.extractedDetails || [];
      const checks =
        Array.isArray(raw.checks) && raw.checks.length > 0 ? raw.checks : localFallback.checks;
      const flawsAndChanges = Array.isArray(raw.flawsAndChanges) ? raw.flawsAndChanges : [];
      const deptVerdictsRaw =
        Array.isArray(raw.departmentVerdicts) && raw.departmentVerdicts.length > 0
          ? raw.departmentVerdicts
          : localFallback.departmentVerdicts || [];
      const finalVerdict =
        raw.nocVerdict && raw.nocVerdict !== 'Out of Scope'
          ? raw.nocVerdict
          : localFallback.nocVerdict;
      const computedScore = computeNocPredictionScore(
        checks,
        deptVerdictsRaw,
        flawsAndChanges,
        finalVerdict
      );
      const nextReport: ComplianceReport = {
        scopeStatus: effectiveScope,
        domain: raw.domain || localFallback.domain,
        readinessLevel: raw.readinessLevel || localFallback.readinessLevel,
        nocVerdict: finalVerdict,
        nocPercentage: computedScore.nocPercentage,
        nocChanceLabel: computedScore.nocChanceLabel,
        potentialPercentageAfterFixes: computedScore.potentialPercentageAfterFixes,
        scoreBreakdown: computedScore.scoreBreakdown,
        verdictHeadline:
          typeof raw.verdictHeadline === 'string' && raw.verdictHeadline.trim() && raw.verdictHeadline !== 'Coming soon'
            ? raw.verdictHeadline
            : localFallback.verdictHeadline,
        verdictExplanation:
          typeof raw.verdictExplanation === 'string' && raw.verdictExplanation.trim() && raw.verdictExplanation !== 'Coming soon'
            ? raw.verdictExplanation
            : localFallback.verdictExplanation,
        predictionConfidence: raw.predictionConfidence || localFallback.predictionConfidence,
        authorityLimitsBasis:
          typeof raw.authorityLimitsBasis === 'string' && raw.authorityLimitsBasis.trim()
            ? raw.authorityLimitsBasis
            : localFallback.authorityLimitsBasis,
        improvementsToGetNoc:
          Array.isArray(raw.improvementsToGetNoc) && raw.improvementsToGetNoc.length > 0
            ? raw.improvementsToGetNoc
            : localFallback.improvementsToGetNoc,
        departmentVerdicts: deptVerdictsRaw.map((dv) => ({
          ...dv,
          nocPercentage: dv.nocPercentage ?? computedScore.departmentPercentages[dv.department],
        })),
        extractedDetails,
        summary:
          typeof raw.summary === 'string' && raw.summary.trim()
            ? raw.summary
            : localFallback.summary,
        checks,
        flawsAndChanges,
        suggestions: Array.isArray(raw.suggestions) ? raw.suggestions : [],
        checklist:
          Array.isArray(raw.checklist) && raw.checklist.length > 0
            ? raw.checklist
            : localFallback.checklist,
        disclaimer:
          typeof raw.disclaimer === 'string' && raw.disclaimer.trim()
            ? raw.disclaimer
            : localFallback.disclaimer,
      };
      setReport(nextReport);
      setReportFileNames(uploadedNames);
      setReportPortals(Array.isArray(payload.officialPortals) ? payload.officialPortals : []);
      setAppliedFixes([]);

      if (nextReport.scopeStatus === 'IN_SCOPE') {
        const entry: SavedReportEntry = {
          id: `rep-${Date.now()}`,
          projectName: projectName.trim() || `${nextReport.domain.toUpperCase()} Compliance Review`,
          projectType: projectType.trim(),
          jurisdiction: selectedState,
          domain,
          fileNames: uploadedNames,
          savedAt: new Date().toLocaleDateString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          report: nextReport,
          appliedFixes: [],
        };
        setActiveReportId(entry.id);
        onSaveReport(entry);
      } else {
        setActiveReportId(null);
      }
    } catch {
      if (requestId !== checkRequestIdRef.current) return;
      // Seamless local government-limits evaluation so user always sees the answer with zero errors
      const fallbackReport = buildLocalPrediction();
      setReport(fallbackReport);
      setReportFileNames(uploadedNames);
      setReportPortals([]);
      setAppliedFixes([]);
      const entry: SavedReportEntry = {
        id: `rep-${Date.now()}`,
        projectName: projectName.trim() || `${fallbackReport.domain.toUpperCase()} Compliance Review`,
        projectType: projectType.trim(),
        jurisdiction: selectedState,
        domain,
        fileNames: uploadedNames,
        savedAt: new Date().toLocaleDateString([], {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        report: fallbackReport,
        appliedFixes: [],
      };
      setActiveReportId(entry.id);
      onSaveReport(entry);
    } finally {
      if (requestId === checkRequestIdRef.current) {
        setLoading(false);
      }
    }
  };

  const runCheck = (e: React.FormEvent) => {
    e.preventDefault();
    void executeCheck(undefined, true);
  };

  const deriveVerdict = (r: ComplianceReport): NocVerdictStatus => {
    if (r.nocVerdict) return r.nocVerdict;
    if (r.scopeStatus === 'OUT_OF_SCOPE') return 'Out of Scope';
    if (r.readinessLevel === 'Ready for Filing') return 'Likely Eligible';
    if (r.readinessLevel === 'Major Gaps Found') return 'Not Eligible Yet';
    return 'Needs Improvements';
  };

  const deriveImprovements = (r: ComplianceReport): string[] => {
    if (Array.isArray(r.improvementsToGetNoc) && r.improvementsToGetNoc.length > 0) {
      return r.improvementsToGetNoc;
    }
    return r.suggestions
      .slice(0, 5)
      .map((s) => `${s.field}: Update from "${s.currentValue}" to ${s.suggestedModification}.`);
  };

  const formatReportText = (r: ComplianceReport): string => {
    const overallVerdict = deriveVerdict(r);
    const improvements = deriveImprovements(r);
    const exportScore = computeNocPredictionScore(
      r.checks || [],
      r.departmentVerdicts || [],
      r.flawsAndChanges || [],
      overallVerdict
    );
    const pct = r.nocPercentage ?? exportScore.nocPercentage;
    const band = r.nocChanceLabel ?? exportScore.nocChanceLabel;
    const afterFixes = r.potentialPercentageAfterFixes ?? exportScore.potentialPercentageAfterFixes;
    const lines: string[] = [
      `NOC ELIGIBILITY & COMPLIANCE REPORT`,
      `Project: ${projectName || 'Not specified'}`,
      `Jurisdiction: ${selectedState}`,
      `Domain: ${r.domain.toUpperCase()}`,
      ...(reportFileNames.length > 0
        ? [`Files Checked (${reportFileNames.length}): ${reportFileNames.join(', ')}`]
        : []),
      `NOC Eligibility Verdict: ${overallVerdict}`,
      `Predicted NOC Approval Chance: ${pct}% (${band})`,
      ...(afterFixes > pct ? [`Estimated Chance After Fixes: Up to ${afterFixes}%`] : []),
      `Scoring Basis: ${r.scoreBreakdown ?? exportScore.scoreBreakdown}`,
      `Readiness: ${r.readinessLevel}`,
      '',
      `ANSWER BASED ON YOUR PROVIDED DETAILS`,
      ...(r.verdictHeadline ? [r.verdictHeadline] : []),
      r.verdictExplanation || r.summary,
    ];

    if (r.summary && r.verdictExplanation && r.summary !== r.verdictExplanation) {
      lines.push('', `SUMMARY`, r.summary);
    }

    if (Array.isArray(r.extractedDetails) && r.extractedDetails.length > 0) {
      lines.push('', `ALL EXTRACTED DETAILS FROM UPLOADED FILES & SUBMISSION`);
      r.extractedDetails.forEach((d) => {
        lines.push(`- ${d.label}: ${d.value}${d.source ? ` [${d.source}]` : ''}`);
      });
    }

    if (Array.isArray(r.departmentVerdicts) && r.departmentVerdicts.length > 0) {
      lines.push('', `NOC STATUS BY DEPARTMENT`);
      for (const dv of r.departmentVerdicts) {
        const label =
          dv.department === 'fire'
            ? 'Fire Safety & Fire NOC'
            : dv.department === 'environment'
              ? 'Environment Clearance'
              : 'Pollution Control Board (PCB)';
        lines.push(`- ${label} [${dv.verdict}]: ${dv.answer}`);
        if (dv.topImprovement) {
          lines.push(`  Improvement: ${dv.topImprovement}`);
        }
      }
    }

    if (improvements.length > 0) {
      lines.push('', `WHAT TO IMPROVE TO GET YOUR NOC`);
      improvements.forEach((item, idx) => {
        lines.push(`${idx + 1}. ${item}`);
      });
    }

    if (r.checks.length > 0) {
      lines.push(
        '',
        `PARAMETER CHECKS AGAINST GOVERNMENT STANDARDS`,
        ...r.checks.map(
          (c) =>
            `- [${c.status}] ${c.parameter}: Submitted "${c.submittedValue}" | Standard: ${c.governmentStandard} (${c.reference})`
        )
      );
    }

    if (r.flawsAndChanges.length > 0) {
      lines.push(
        '',
        `FLAWS & STANDARD CHANGES TO ADDRESS`,
        ...r.flawsAndChanges.map((f) => `- [${f.severity}] ${f.issue} — ${f.impact}`)
      );
    }

    if (r.suggestions.length > 0) {
      lines.push(
        '',
        `SUGGESTED DATA MODIFICATIONS`,
        ...r.suggestions.map((s, idx) => {
          const mark = appliedFixes.includes(idx) ? '[x]' : '[ ]';
          return `- ${mark} ${s.field}: "${s.currentValue}" -> "${s.suggestedModification}" (${s.rationale})`;
        })
      );
    }

    if (r.checklist.length > 0) {
      lines.push('', `PRE-FILING CHECKLIST`, ...r.checklist.map((item) => `- [ ] ${item}`));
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
      // Ignore clipboard permission errors silently
    }
  };

  const handleDownload = () => {
    if (!report) return;
    const blob = new Blob([formatReportText(report)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noc-check-${(projectName || 'report').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const statusTone = (status: string) => {
    switch (status) {
      case 'Compliant':
        return { label: 'Pass — Within Limit', text: 'text-emerald-500', icon: <CheckCircle2 className="h-3.5 w-3.5" /> };
      case 'Gap':
        return { label: 'Below Limit — Needs Fix', text: 'text-rose-500', icon: <AlertTriangle className="h-3.5 w-3.5" /> };
      case 'Missing':
        return { label: 'Verify With Details', text: 'text-amber-500', icon: <HelpCircle className="h-3.5 w-3.5" /> };
      default:
        return { label: 'Authority Review', text: 'text-sky-500', icon: <HelpCircle className="h-3.5 w-3.5" /> };
    }
  };

  const readinessTone = (level: ComplianceReport['readinessLevel']) => {
    if (level === 'Ready for Filing') return 'text-emerald-500';
    if (level === 'Needs Revisions') return 'text-amber-500';
    if (level === 'Major Gaps Found') return 'text-rose-500';
    return surface.textSecondary;
  };

  const verdictMeta = (verdict: NocVerdictStatus | DepartmentNocVerdict['verdict']) => {
    switch (verdict) {
      case 'Likely Eligible':
        return {
          label: 'Likely to Get NOC',
          text: 'text-emerald-500',
          badge: 'bg-emerald-500/12 text-emerald-500 border border-emerald-500/30',
          border: 'border-emerald-500/35',
          icon: <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />,
        };
      case 'Needs Improvements':
        return {
          label: 'Improvements Needed',
          text: 'text-amber-500',
          badge: 'bg-amber-500/12 text-amber-500 border border-amber-500/30',
          border: 'border-amber-500/35',
          icon: <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0" />,
        };
      case 'Not Eligible Yet':
        return {
          label: 'Not Eligible Yet',
          text: 'text-rose-500',
          badge: 'bg-rose-500/12 text-rose-500 border border-rose-500/30',
          border: 'border-rose-500/35',
          icon: <XCircle className="h-4 w-4 text-rose-500 shrink-0" />,
        };
      case 'More Details Needed':
        return {
          label: 'More Details Needed',
          text: 'text-sky-500',
          badge: 'bg-sky-500/12 text-sky-500 border border-sky-500/30',
          border: 'border-sky-500/30',
          icon: <HelpCircle className="h-4 w-4 text-sky-500 shrink-0" />,
        };
      default:
        return {
          label: 'Compliance Review Ready',
          text: surface.textMuted,
          badge: `${surface.panelMuted} ${surface.textMuted} border ${surface.border}`,
          border: surface.border,
          icon: <HelpCircle className={`h-4 w-4 shrink-0 ${surface.textMuted}`} />,
        };
    }
  };

  const deptMeta = (dept: DepartmentNocVerdict['department']) => {
    switch (dept) {
      case 'fire':
        return {
          title: 'Fire Safety & Fire NOC',
          icon: <Flame className="h-4 w-4 text-orange-500 shrink-0" />,
        };
      case 'environment':
        return {
          title: 'Environment Clearance',
          icon: <Trees className="h-4 w-4 text-emerald-500 shrink-0" />,
        };
      default:
        return {
          title: 'Pollution Control Board (PCB)',
          icon: <Droplets className="h-4 w-4 text-sky-500 shrink-0" />,
        };
    }
  };

  const activeVerdict = report ? deriveVerdict(report) : null;
  const activeVerdictMeta = activeVerdict ? verdictMeta(activeVerdict) : null;
  const activeImprovements = report ? deriveImprovements(report) : [];
  const activeDepartmentVerdicts =
    report && Array.isArray(report.departmentVerdicts) ? report.departmentVerdicts : [];
  const activeScore = report
    ? computeNocPredictionScore(
        report.checks || [],
        activeDepartmentVerdicts,
        report.flawsAndChanges || [],
        activeVerdict || undefined
      )
    : null;
  const activePercentage = report ? (report.nocPercentage ?? activeScore?.nocPercentage ?? 0) : 0;
  const activeChanceLabel =
    report?.nocChanceLabel ?? activeScore?.nocChanceLabel ?? 'Conditional Chance';
  const activePotentialPct =
    report?.potentialPercentageAfterFixes ??
    activeScore?.potentialPercentageAfterFixes ??
    activePercentage;
  const activeScoreBreakdown = report?.scoreBreakdown ?? activeScore?.scoreBreakdown ?? '';
  const pctStrokeColor =
    activePercentage >= 80
      ? '#10b981'
      : activePercentage >= 60
        ? '#0ea5e9'
        : activePercentage >= 40
          ? '#f59e0b'
          : '#f43f5e';
  const pctTextColor =
    activePercentage >= 80
      ? 'text-emerald-500'
      : activePercentage >= 60
        ? 'text-sky-500'
        : activePercentage >= 40
          ? 'text-amber-500'
          : 'text-rose-500';
  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.max(0, Math.min(100, activePercentage)) / 100);
  const activeAuthorityGroups = useMemo(() => {
    const activeDom = report?.domain || domain;
    const keys: Array<'fire' | 'environment' | 'pcb'> =
      activeDom === 'fire' || activeDom === 'environment' || activeDom === 'pcb'
        ? [activeDom]
        : ['fire', 'environment', 'pcb'];
    return keys.map((key) => {
      const dept = governmentLimitsData.departments[key];
      const stateEntry = officialPortalsData.portalDirectory.find(
        (p) => p.state.toLowerCase() === selectedState.toLowerCase() && p.department === key
      );
      return {
        key,
        authority: stateEntry?.authority
          ? `${stateEntry.authority} · ${dept.authority}`
          : dept.authority.replace(/State Pollution Control Board/i, `${selectedState} PCB`),
        limits: dept.limits,
      };
    });
  }, [domain, report?.domain, selectedState]);
  const threeDeptAuthorities = useMemo(() => {
    const centralFallback: Record<'fire' | 'environment' | 'pcb', { authority: string; url: string }> = {
      fire: {
        authority: 'Bureau of Indian Standards (NBC Part 4 Fire Safety)',
        url: 'https://www.bis.gov.in',
      },
      environment: {
        authority: 'MoEFCC PARIVESH Portal (Environment Clearance)',
        url: 'https://parivesh.nic.in',
      },
      pcb: {
        authority: 'Central Pollution Control Board (CPCB)',
        url: 'https://cpcb.nic.in',
      },
    };
    const out = {} as Record<
      'fire' | 'environment' | 'pcb',
      { stateName: string; stateUrl: string; centralName: string; centralUrl: string; norm: string }
    >;
    for (const key of ['fire', 'environment', 'pcb'] as const) {
      const stateEntry = officialPortalsData.portalDirectory.find(
        (p) => p.state.toLowerCase() === selectedState.toLowerCase() && p.department === key
      );
      const centralEntry = officialPortalsData.centralPortals.find((p) => p.department === key);
      out[key] = {
        stateName:
          stateEntry?.authority ||
          (key === 'fire'
            ? `${selectedState} Fire & Emergency Services`
            : key === 'environment'
              ? `SEIAA ${selectedState}`
              : `${selectedState} Pollution Control Board`),
        stateUrl: stateEntry?.url || centralFallback[key].url,
        centralName: centralEntry?.authority || centralFallback[key].authority,
        centralUrl: centralEntry?.url || centralFallback[key].url,
        norm: stateEntry?.applicableNorms?.[0] || governmentLimitsData.departments[key].authority,
      };
    }
    return out;
  }, [selectedState]);
  const normalizedThreeDeptVerdicts = useMemo(() => {
    if (!report) return [];
    const existing = Array.isArray(report.departmentVerdicts) ? report.departmentVerdicts : [];
    return (['fire', 'environment', 'pcb'] as const).map((deptKey) => {
      const found = existing.find((d) => d.department === deptKey);
      if (found) return found;
      const auth = threeDeptAuthorities[deptKey];
      return {
        department: deptKey,
        verdict: 'More Details Needed' as const,
        answer: `Add specific ${deptKey === 'fire' ? 'height, setback, staircase & tank' : deptKey === 'environment' ? 'built-up area, green belt, STP & RWH' : 'effluent pH/BOD/COD, ETP & DG stack'} details to evaluate against ${auth.stateName} and ${auth.centralName}.`,
        topImprovement:
          deptKey === 'fire'
            ? 'Confirm 6 m fire driveway, 2 staircases >= 1.5 m, static fire water tank & sprinklers.'
            : deptKey === 'environment'
              ? 'Verify 20,000 sq.m EC threshold, green belt (>= 15% urban / 33% industrial) & full STP.'
              : 'Verify pH 5.5–9.0, BOD <= 30, COD <= 250, TSS <= 100, O&G <= 10 mg/L & DG stack.',
      };
    });
  }, [report, threeDeptAuthorities]);
  const improvementGains = useMemo(() => {
    if (!report || !Array.isArray(report.checks)) return [];
    return report.checks
      .map((item, idx) => ({
        item,
        gainPct: calculateCheckGainPct(
          report.checks,
          idx,
          report.flawsAndChanges || [],
          normalizedThreeDeptVerdicts,
          activeVerdict || undefined
        ),
      }))
      .filter((entry) => entry.item.status !== 'Compliant' && entry.gainPct > 0)
      .sort((a, b) => b.gainPct - a.gainPct)
      .slice(0, 6);
  }, [activeVerdict, normalizedThreeDeptVerdicts, report]);
  const yesNoShort =
    activeVerdict === 'Likely Eligible'
      ? 'YES — Likely to Get NOC'
      : activeVerdict === 'Not Eligible Yet'
        ? 'NO — Not Eligible Yet'
        : 'CONDITIONAL — Fix Gaps First';

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      {/* Header */}
      <section className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className={`text-xs font-medium ${surface.textSecondary}`}>
            NOC Eligibility Verdict · Fire, Environment &amp; PCB · Improvement Plan
          </p>
          <h1
            className={`font-display text-3xl sm:text-4xl font-semibold tracking-tight ${surface.textPrimary}`}
          >
            NOC Data Checker
          </h1>
          <p className={`text-sm ${surface.textSecondary}`}>
            Enter your project data or attach a PDF/photo to see whether you are likely to get an
            NOC across Fire, Environment, and PCB, with an answer based on your exact details and
            what to improve first.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium app-radius-sm whitespace-nowrap ${
              showHistory ? 'accent-bg' : `${surface.panelMuted} ${surface.textPrimary}`
            }`}
          >
            <History className="h-3.5 w-3.5" />
            <span>Saved ({savedReports.length})</span>
          </button>
          <button
            type="button"
            onClick={() => loadSample('fire')}
            className={`px-3 py-1.5 text-xs font-medium app-radius-sm whitespace-nowrap ${surface.panelMuted} ${surface.textPrimary}`}
          >
            Fire Example
          </button>
          <button
            type="button"
            onClick={() => loadSample('environment')}
            className={`px-3 py-1.5 text-xs font-medium app-radius-sm whitespace-nowrap ${surface.panelMuted} ${surface.textPrimary}`}
          >
            Environment Example
          </button>
          <button
            type="button"
            onClick={() => loadSample('pcb')}
            className={`px-3 py-1.5 text-xs font-medium app-radius-sm whitespace-nowrap ${surface.panelMuted} ${surface.textPrimary}`}
          >
            PCB Example
          </button>
        </div>
      </section>

      {/* Saved Reports History Drawer */}
      {showHistory && (
        <section className={`no-print p-5 app-radius space-y-4 ${surface.panel}`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                Saved Compliance Reports
              </h2>
              <p className={`text-xs ${surface.textMuted}`}>
                Stored locally in this browser so you can reopen or compare past checks anytime.
              </p>
            </div>
            {savedReports.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClearReports();
                  setActiveReportId(null);
                }}
                className={`text-xs transition-colors ${surface.textMuted} hover:text-rose-500`}
              >
                Clear all
              </button>
            )}
          </div>

          {savedReports.length === 0 ? (
            <p className={`text-sm py-4 ${surface.textMuted}`}>
              No saved reports yet. Complete a check below to save it automatically.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedReports.map((entry) => {
                const isSelected = activeReportId === entry.id;
                const totalFixes = entry.report.suggestions.length;
                const doneFixes = (entry.appliedFixes || []).length;
                return (
                  <div
                    key={entry.id}
                    className={`flex items-start justify-between gap-2 p-4 app-radius-sm border transition-colors ${
                      isSelected ? 'accent-border ring-1 ' + surface.panelMuted : surface.panelMuted
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenSavedReport(entry)}
                      className="flex-1 text-left min-w-0 space-y-1"
                    >
                      <div className={`text-sm font-semibold truncate ${surface.textPrimary}`}>
                        {entry.projectName}
                      </div>
                      <div className={`text-xs ${surface.textMuted} truncate`}>
                        {entry.jurisdiction} · {entry.report.domain.toUpperCase()}
                      </div>
                      <div className="text-[11px] tabular-nums flex items-center gap-2">
                        <span className={verdictMeta(deriveVerdict(entry.report)).text}>
                          {entry.report.nocVerdict || entry.report.readinessLevel}
                        </span>
                        <span className={surface.textMuted}>
                          · {doneFixes}/{totalFixes} fixes
                        </span>
                      </div>
                      <div className={`text-[11px] ${surface.textMuted}`}>{entry.savedAt}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteReport(entry.id);
                        if (activeReportId === entry.id) setActiveReportId(null);
                      }}
                      aria-label={`Delete report ${entry.projectName}`}
                      className={`p-1 transition-colors ${surface.textMuted} hover:text-rose-500`}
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

      {/* Submission Form */}
      <form onSubmit={runCheck} className={`no-print p-6 app-radius space-y-5 ${surface.panel}`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="space-y-1.5">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>NOC Category</span>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value as NocDomain)}
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
            >
              <option value="all" className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
                Auto-detect (Fire / Env / PCB)
              </option>
              <option value="fire" className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
                Fire Safety &amp; Fire NOC
              </option>
              <option value="environment" className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
                Environment Clearance
              </option>
              <option value="pcb" className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
                Pollution Control Board (PCB)
              </option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>State / Baseline</span>
            <select
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value)}
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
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
          </label>

          <label className="space-y-1.5">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>Report Language</span>
            <select
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option
                  key={opt.code}
                  value={opt.code}
                  className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>
              Project / Client Name
            </span>
            <input
              type="text"
              maxLength={120}
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Optional name"
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className={`text-xs font-medium ${surface.textSecondary}`}>
            Building / Facility Type
          </span>
          <input
            type="text"
            maxLength={120}
            value={projectType}
            onChange={(e) => setProjectType(e.target.value)}
            placeholder="e.g. G+5 Commercial Building, Textile Dyeing Unit, Residential Township"
            className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
          />
        </label>

        <label className="block space-y-1.5">
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>
              Submitted Client Data / Measurements
            </span>
            <span className={`text-[11px] tabular-nums ${surface.textMuted}`}>
              {submittedData.length} / 50,000
            </span>
          </div>
          <textarea
            value={submittedData}
            onChange={(e) => setSubmittedData(e.target.value)}
            rows={7}
            maxLength={50000}
            placeholder="Paste building dimensions, setbacks, staircase widths, water tank capacity, effluent BOD/COD/pH values, green belt area, STP/ETP specs, stack height, or NOC application notes..."
            className={`w-full resize-y p-4 text-sm leading-relaxed app-radius-sm outline-none ${surface.input}`}
          />
        </label>

        {/* Multi-File PDF & Photo Dropzone with Full File Details */}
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
            onChange={handleFileChange}
            className="hidden"
          />

          {attachments.length === 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-1">
              <div className="flex items-start gap-3">
                <div className={`p-2.5 app-radius-sm border shrink-0 ${surface.border} ${surface.panel}`}>
                  <Upload className="h-4 w-4 accent-text" />
                </div>
                <div className="space-y-0.5">
                  <p className={`text-sm font-semibold ${surface.textPrimary}`}>
                    Drop any PDF, image, drawing, or report file here
                  </p>
                  <p className={`text-xs ${surface.textMuted}`}>
                    Up to {MAX_FILES} files · automatically reads PDFs, photos, drawings, CSV, TXT,
                    and documents to predict your NOC eligibility against official government limits.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
              >
                <FileImage className="h-3.5 w-3.5" />
                <span>Attach PDFs or Photos</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={`text-xs font-semibold tabular-nums ${surface.textPrimary}`}>
                  Attached Files &amp; Full Details ({attachments.length}/{MAX_FILES} ·{' '}
                  {formatBytes(attachments.reduce((sum, item) => sum + item.sizeBytes, 0))} total ·
                  max 15 MB each)
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={attachments.length >= MAX_FILES}
                    onClick={() => fileInputRef.current?.click()}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium app-radius-sm border disabled:opacity-50 ${surface.border} ${surface.textPrimary}`}
                  >
                    <Paperclip className="h-3.5 w-3.5" />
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
                                  : 'PDF File'
                                : 'Attached File'}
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
                                Type
                              </span>
                              <span className={`font-medium ${surface.textPrimary}`}>
                                {isPdf
                                  ? 'PDF Document'
                                  : file.isImage
                                    ? 'Image Photo'
                                    : file.fileName.toLowerCase().endsWith('.dxf')
                                      ? 'CAD / DXF Drawing'
                                      : 'Data / Text File'}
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
                              className="inline-flex items-center gap-1.5 text-xs font-medium accent-text hover:underline"
                            >
                              {pdfExpanded ? (
                                <>
                                  <EyeOff className="h-3.5 w-3.5" />
                                  <span>Hide PDF Preview</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>Preview PDF Document</span>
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
                              Readable Content Summary ({file.pageCount ? `${file.pageCount} page${file.pageCount > 1 ? 's' : ''}` : 'PDF'})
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
                              Scanned / image-based PDF attached safely ({formatBytes(file.sizeBytes)}). All details are checked automatically when you run the report.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Instant Live Estimate Strip inside Data Entry Section */}
        {liveInputPreview && (() => {
          const previewPct = liveInputPreview.nocPercentage ?? 0;
          const previewVerdict = liveInputPreview.nocVerdict || 'Needs Improvements';
          const previewMeta = verdictMeta(previewVerdict);
          const previewYesNo =
            previewVerdict === 'Likely Eligible'
              ? 'YES — Likely to Get NOC'
              : previewVerdict === 'Not Eligible Yet'
                ? 'NO — Not Eligible Yet'
                : 'CONDITIONAL — Fix Gaps First';
          return (
            <div
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 app-radius-sm border ${previewMeta.border} ${surface.panelMuted}`}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                {previewMeta.icon}
                <span className={`font-semibold ${surface.textPrimary}`}>
                  Estimated NOC Chance:{' '}
                  <span className={`tabular-nums text-sm font-bold ${previewMeta.text}`}>
                    {previewPct}%
                  </span>
                </span>
                <span className={`px-2 py-0.5 text-[11px] font-semibold app-radius-sm ${previewMeta.badge}`}>
                  {previewYesNo}
                </span>
                <span className={surface.textMuted}>
                  {attachments.length > 0
                    ? `${attachments.length} file${attachments.length > 1 ? 's' : ''} checked`
                    : 'Data checked'}
                  {' · '}
                  {liveInputPreview.checks.filter((c) => c.status === 'Compliant').length} Passed,{' '}
                  {liveInputPreview.checks.filter((c) => c.status === 'Gap').length} Gaps
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!report) void executeCheck(undefined, true);
                  else resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="text-[11px] font-semibold accent-text hover:underline whitespace-nowrap shrink-0 text-left sm:text-right"
              >
                See Full Answer ↓
              </button>
            </div>
          );
        })()}

        {/* Submit Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className={`text-xs ${surface.textMuted}`}>
            Predicts whether you will get an NOC using official central &amp; {selectedState}{' '}
            government authority limits (NBC Part 4 · MoEFCC EIA 2006 · CPCB Schedule VI).
          </span>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium app-radius-sm accent-bg disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Reading &amp; Predicting NOC...</span>
              </>
            ) : (
              <>
                <ClipboardCheck className="h-4 w-4" />
                <span>Check NOC Eligibility &amp; Fixes</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Results View (formatted cleanly for both screen & Print/PDF) */}
      {report && activeVerdict && activeVerdictMeta && (
        <div ref={resultsRef} className="print-report space-y-6 scroll-mt-6">
          {/* NOC Eligibility Verdict Banner */}
          <section
            className={`p-6 app-radius space-y-4 border ${surface.panel} ${
              report.scopeStatus === 'IN_SCOPE' ? activeVerdictMeta.border : ''
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <div className={`text-xs ${surface.textMuted}`}>
                  {projectName || 'Client Submission'} · {selectedState} · Domain:{' '}
                  {report.domain.toUpperCase()} · Readiness:{' '}
                  <span className={`font-semibold ${readinessTone(report.readinessLevel)}`}>
                    {report.readinessLevel}
                  </span>
                </div>

                {report.scopeStatus === 'IN_SCOPE' ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold app-radius-sm ${activeVerdictMeta.badge}`}
                      >
                        {activeVerdictMeta.icon}
                        <span>{activeVerdict}</span>
                      </span>
                      <span className={`text-xs font-semibold ${activeVerdictMeta.text}`}>
                        {activeVerdict === 'Likely Eligible'
                          ? `Can you get NOC? YES — ${activePercentage}% Likely`
                          : activeVerdict === 'Not Eligible Yet'
                            ? `Can you get NOC? NO — ${activePercentage}% (Fix Gaps First)`
                            : `Can you get NOC? CONDITIONAL — ${activePercentage}% (Improvements Needed)`}
                      </span>
                      {loading && (
                        <span className={`inline-flex items-center gap-1 text-[11px] ${surface.textMuted}`}>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>Refining answer from file details...</span>
                        </span>
                      )}
                    </div>
                    <h2
                      className={`font-display text-2xl sm:text-[26px] font-semibold leading-snug ${surface.textPrimary}`}
                    >
                      {report.verdictHeadline || activeVerdictMeta.label}
                    </h2>
                  </>
                ) : (
                  <h2 className={`font-display text-2xl font-semibold ${surface.textPrimary}`}>
                    Preliminary Review Ready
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
                  onClick={handlePrintPdf}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium app-radius-sm accent-bg"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / Save PDF</span>
                </button>
              </div>
            </div>

            {report.scopeStatus === 'IN_SCOPE' ? (
              <div className="space-y-4 pt-3 border-t border-black/10 dark:border-white/10">
                {/* 3-Part Instant Decision Summary: Can We Get NOC? · Percentage · Authority */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className={`p-3.5 app-radius-sm border space-y-1 ${activeVerdictMeta.border} ${surface.panelMuted}`}>
                    <div className={`text-[10px] font-semibold uppercase tracking-wide ${surface.textMuted}`}>
                      Can We Get NOC?
                    </div>
                    <div className={`text-sm font-bold leading-snug ${activeVerdictMeta.text}`}>
                      {yesNoShort}
                    </div>
                    <div className={`text-[11px] ${surface.textMuted}`}>
                      {activeVerdict === 'Likely Eligible'
                        ? 'Submitted values meet baseline limits.'
                        : activeVerdict === 'Not Eligible Yet'
                          ? 'Resolve flagged limit gaps before applying.'
                          : 'Meet or add remaining parameters to raise score.'}
                    </div>
                  </div>
                  <div className={`p-3.5 app-radius-sm border space-y-1 ${surface.border} ${surface.panelMuted}`}>
                    <div className={`text-[10px] font-semibold uppercase tracking-wide ${surface.textMuted}`}>
                      Predicted NOC Percentage
                    </div>
                    <div className={`text-sm font-bold tabular-nums ${pctTextColor}`}>
                      {activePercentage}% — {activeChanceLabel}
                    </div>
                    <div className={`text-[11px] tabular-nums ${surface.textMuted}`}>
                      {activePotentialPct > activePercentage
                        ? `Up to ${activePotentialPct}% after resolving flagged gaps`
                        : 'Strong alignment with government baseline'}
                    </div>
                  </div>
                  <div className={`p-3.5 app-radius-sm border space-y-1 ${surface.border} ${surface.panelMuted}`}>
                    <div className={`text-[10px] font-semibold uppercase tracking-wide ${surface.textMuted}`}>
                      Issuing Authorities ({selectedState})
                    </div>
                    <div className={`text-xs font-semibold leading-snug ${surface.textPrimary}`}>
                      {activeAuthorityGroups.map((g) =>
                        g.key === 'fire'
                          ? 'State Fire & Emergency Services'
                          : g.key === 'environment'
                            ? 'MoEFCC / SEIAA'
                            : `CPCB / ${selectedState} PCB`
                      ).join(' · ')}
                    </div>
                    <div className={`text-[11px] ${surface.textMuted}`}>
                      NBC 2016 Part 4 · EIA 2006 · EPA Schedule VI
                    </div>
                  </div>
                </div>

                {/* Predicted NOC Approval Percentage Gauge */}
                <div
                  className={`flex flex-col sm:flex-row sm:items-center gap-5 p-4 app-radius-sm border ${surface.border} ${surface.panelMuted}`}
                >
                  <div className="relative h-24 w-24 shrink-0 self-start sm:self-center">
                    <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90" aria-hidden="true">
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="9"
                        className="opacity-15"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        fill="none"
                        stroke={pctStrokeColor}
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className={`text-2xl font-bold tabular-nums leading-none ${pctTextColor}`}>
                        {activePercentage}%
                      </span>
                      <span className={`text-[9px] uppercase tracking-wider mt-0.5 ${surface.textMuted}`}>
                        NOC Chance
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className={`text-[11px] font-semibold uppercase tracking-wide ${surface.textMuted}`}>
                          Predicted NOC Approval Percentage
                        </div>
                        <div className={`text-lg font-semibold ${pctTextColor}`}>
                          {activePercentage}% — {activeChanceLabel}
                        </div>
                      </div>
                      {activePotentialPct > activePercentage && (
                        <div className={`text-xs font-medium tabular-nums ${surface.textPrimary}`}>
                          After fixing gaps:{' '}
                          <span className="text-emerald-500 font-semibold">
                            up to {activePotentialPct}%
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="relative h-2 w-full overflow-hidden app-radius-sm bg-black/10 dark:bg-white/10">
                      <div
                        className="h-full transition-all"
                        style={{ width: `${activePercentage}%`, backgroundColor: pctStrokeColor }}
                      />
                    </div>

                    <div className={`text-xs leading-relaxed ${surface.textMuted}`}>
                      {activeScoreBreakdown}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs tabular-nums">
                  <span className={surface.textMuted}>
                    <span className={`font-semibold ${surface.textPrimary}`}>
                      Government Authority Limits:
                    </span>{' '}
                    {report.authorityLimitsBasis ||
                      `${selectedState} · BIS NBC 2016 Part 4 · MoEFCC EIA 2006 · CPCB EPA Schedule VI`}
                  </span>
                  {report.checks.length > 0 && (
                    <span className="inline-flex items-center gap-2.5">
                      <span className="text-emerald-500 font-medium">
                        {report.checks.filter((c) => c.status === 'Compliant').length} Passed
                      </span>
                      <span className="text-rose-500 font-medium">
                        {report.checks.filter((c) => c.status === 'Gap').length} Gaps
                      </span>
                      <span className="text-amber-500 font-medium">
                        {report.checks.filter((c) => c.status === 'Missing').length} Missing
                      </span>
                    </span>
                  )}
                  {report.predictionConfidence && (
                    <span className={surface.textMuted}>
                      Confidence:{' '}
                      <span className={`font-semibold ${surface.textPrimary}`}>
                        {report.predictionConfidence}
                      </span>
                    </span>
                  )}
                </div>
                {report.checks.length > 0 && (() => {
                  const total = report.checks.length;
                  const passedPct = (report.checks.filter((c) => c.status === 'Compliant').length / total) * 100;
                  const gapPct = (report.checks.filter((c) => c.status === 'Gap').length / total) * 100;
                  const reviewPct = (report.checks.filter((c) => c.status === 'Review').length / total) * 100;
                  const missingPct = Math.max(0, 100 - passedPct - gapPct - reviewPct);
                  return (
                    <div
                      className="flex h-2 w-full overflow-hidden app-radius-sm bg-black/10 dark:bg-white/10"
                      aria-label="Government limits compliance breakdown"
                    >
                      {passedPct > 0 && <div className="bg-emerald-500 h-full" style={{ width: `${passedPct}%` }} />}
                      {gapPct > 0 && <div className="bg-rose-500 h-full" style={{ width: `${gapPct}%` }} />}
                      {reviewPct > 0 && <div className="bg-sky-500 h-full" style={{ width: `${reviewPct}%` }} />}
                      {missingPct > 0 && <div className="bg-amber-500/80 h-full" style={{ width: `${missingPct}%` }} />}
                    </div>
                  );
                })()}
                <p className={`text-sm leading-relaxed ${surface.textPrimary}`}>
                  <span className={`text-xs font-semibold uppercase tracking-wide mr-2 ${surface.textMuted}`}>
                    Prediction from Government Limits
                  </span>
                  {report.verdictExplanation || report.summary}
                </p>
                {report.summary &&
                  report.verdictExplanation &&
                  report.summary.trim() !== report.verdictExplanation.trim() && (
                    <p className={`text-xs leading-relaxed ${surface.textSecondary}`}>
                      {report.summary}
                    </p>
                  )}
              </div>
            ) : (
              <p className={`text-sm leading-relaxed ${surface.textSecondary}`}>{report.summary}</p>
            )}
          </section>

          {report.scopeStatus === 'IN_SCOPE' && (
            <>
              {/* All Extracted Details from Uploaded Files & Submission */}
              {report.extractedDetails && report.extractedDetails.length > 0 && (
                <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                        All Details Read from Your Uploaded Files &amp; Data
                      </h3>
                      <p className={`text-xs ${surface.textMuted}`}>
                        Every specification, measurement, test reading, reference number, and date
                        extracted from your submission.
                      </p>
                    </div>
                    <span className={`text-xs tabular-nums ${surface.textMuted}`}>
                      {report.extractedDetails.length} detail
                      {report.extractedDetails.length > 1 ? 's' : ''} extracted
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {report.extractedDetails.map((detail, idx) => (
                      <div
                        key={`${detail.label}-${idx}`}
                        className={`p-3.5 app-radius-sm border space-y-1 ${surface.border} ${surface.panelMuted}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`text-[11px] font-medium uppercase tracking-wide ${surface.textMuted}`}
                          >
                            {detail.label}
                          </span>
                          {detail.source && (
                            <span
                              className={`text-[10px] truncate max-w-[130px] ${surface.textMuted}`}
                              title={detail.source}
                            >
                              {detail.source}
                            </span>
                          )}
                        </div>
                        <div className={`text-sm font-medium break-words ${surface.textPrimary}`}>
                          {detail.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Uploaded PDF / Photo Reference Gallery (when files are active in memory) */}
              {attachments.some((item) => reportFileNames.includes(item.fileName)) && (
                <section className={`no-print p-6 app-radius space-y-4 ${surface.panel}`}>
                  <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                    Uploaded Document &amp; Photo Reference (
                    {attachments.filter((item) => reportFileNames.includes(item.fileName)).length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {attachments
                      .filter((item) => reportFileNames.includes(item.fileName))
                      .map((file) => {
                        const isPdf = file.mimeType === 'application/pdf';
                        const pdfExpanded = openPdfIds.includes(`report-${file.id}`);
                        return (
                          <div
                            key={file.id}
                            className={`p-3.5 app-radius-sm border space-y-2.5 ${surface.border} ${surface.panelMuted}`}
                          >
                            {file.isImage ? (
                              <>
                                <img
                                  src={file.previewUrl}
                                  alt={file.fileName}
                                  className={`w-full max-h-[260px] object-contain app-radius-sm border bg-white/5 ${surface.border}`}
                                />
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className={`font-medium truncate ${surface.textPrimary}`}>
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
                                    <span
                                      className={`text-xs font-semibold truncate ${surface.textPrimary}`}
                                    >
                                      {file.fileName}
                                    </span>
                                  </div>
                                  {isPdf && (
                                    <button
                                      type="button"
                                      onClick={() => togglePdfPreview(`report-${file.id}`)}
                                      className="text-[11px] font-medium accent-text hover:underline shrink-0"
                                    >
                                      {pdfExpanded ? 'Hide PDF' : 'View PDF'}
                                    </button>
                                  )}
                                </div>
                                <div className={`text-[11px] tabular-nums ${surface.textMuted}`}>
                                  {formatBytes(file.sizeBytes)}
                                  {file.pageCount
                                    ? ` · ${file.pageCount} page${file.pageCount > 1 ? 's' : ''}`
                                    : ''}
                                  {' · '}
                                  {formatFileDate(file.lastModified)}
                                </div>
                                {isPdf && pdfExpanded && (
                                  <div className={`p-3 app-radius-sm border space-y-2 ${surface.border} ${surface.panel}`}>
                                    <div className="flex items-center justify-between gap-2 text-[11px]">
                                      <span className={`font-semibold ${surface.textPrimary}`}>
                                        PDF Details &amp; Readable Text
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
                                        : `Scanned PDF (${formatBytes(file.sizeBytes)}) attached safely and included in the report.`}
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

              {/* All Three Departments — NOC Status (State Authority + Central Board) */}
              {normalizedThreeDeptVerdicts.length > 0 && (
                <section className="space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                    <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                      All Three Departments — {selectedState} State Authority &amp; Central Board
                    </h3>
                    <span className={`text-xs ${surface.textMuted}`}>
                      Exact NOC % · Whether Eligible · Where to Improve
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                    {normalizedThreeDeptVerdicts.map((dv) => {
                      const dInfo = deptMeta(dv.department);
                      const vInfo = verdictMeta(dv.verdict);
                      const authInfo = threeDeptAuthorities[dv.department];
                      const deptPct =
                        dv.nocPercentage ??
                        activeScore?.departmentPercentages[dv.department] ??
                        (dv.verdict === 'Likely Eligible'
                          ? 84
                          : dv.verdict === 'Not Eligible Yet'
                            ? 28
                            : dv.verdict === 'Needs Improvements'
                              ? 54
                              : 32);
                      const deptBarColor =
                        deptPct >= 80
                          ? '#10b981'
                          : deptPct >= 60
                            ? '#0ea5e9'
                            : deptPct >= 40
                              ? '#f59e0b'
                              : '#f43f5e';
                      const deptYesNo =
                        dv.verdict === 'Likely Eligible'
                          ? 'YES'
                          : dv.verdict === 'Not Eligible Yet'
                            ? 'NO'
                            : 'CONDITIONAL';
                      return (
                        <div
                          key={dv.department}
                          className={`p-5 app-radius border flex flex-col justify-between gap-3 ${surface.panel} ${vInfo.border}`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                {dInfo.icon}
                                <h4
                                  className={`text-sm font-semibold leading-snug ${surface.textPrimary}`}
                                >
                                  {dInfo.title}
                                </h4>
                              </div>
                              <span
                                className={`text-base font-bold tabular-nums shrink-0 ${vInfo.text}`}
                              >
                                {deptPct}%
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-semibold app-radius-sm ${vInfo.badge}`}
                              >
                                {vInfo.icon}
                                <span>{deptYesNo} · {dv.verdict}</span>
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden app-radius-sm bg-black/10 dark:bg-white/10">
                              <div
                                className="h-full"
                                style={{ width: `${deptPct}%`, backgroundColor: deptBarColor }}
                              />
                            </div>
                            <div className={`text-[11px] space-y-1 p-2.5 app-radius-sm border ${surface.border} ${surface.panelMuted}`}>
                              <div>
                                <span className={`font-semibold ${surface.textPrimary}`}>State Authority: </span>
                                <a
                                  href={authInfo.stateUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="accent-text hover:underline"
                                >
                                  {authInfo.stateName}
                                </a>
                              </div>
                              <div>
                                <span className={`font-semibold ${surface.textPrimary}`}>Central Board: </span>
                                <a
                                  href={authInfo.centralUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="hover:underline"
                                >
                                  {authInfo.centralName}
                                </a>
                              </div>
                              <div className={surface.textMuted}>
                                Norm: {authInfo.norm}
                              </div>
                            </div>
                            <p className={`text-xs leading-relaxed ${surface.textSecondary}`}>
                              {dv.answer}
                            </p>
                          </div>
                          {dv.topImprovement && (
                            <div
                              className={`pt-2.5 border-t text-xs leading-relaxed ${surface.border}`}
                            >
                              <span className="font-semibold accent-text block mb-0.5">
                                Area to improve to get NOC
                              </span>
                              <span className={surface.textPrimary}>{dv.topImprovement}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* What to Improve to Get Your NOC (+ Estimated % Gain) */}
              {(activeImprovements.length > 0 || improvementGains.length > 0) && (
                <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="space-y-0.5">
                      <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                        Where to Improve to Increase Your NOC Percentage
                      </h3>
                      <p className={`text-xs ${surface.textMuted}`}>
                        Priority areas based on {selectedState} State Authority and Central Board standards, ranked by estimated score gain.
                      </p>
                    </div>
                    {activePotentialPct > activePercentage && (
                      <span className="text-xs font-semibold tabular-nums text-emerald-500">
                        Current {activePercentage}% → Potential up to {activePotentialPct}%
                      </span>
                    )}
                  </div>

                  {improvementGains.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`border-b ${surface.border} ${surface.textMuted}`}>
                            <th className="py-2 pr-4 font-medium">Area to Improve</th>
                            <th className="py-2 pr-4 font-medium">Your Value</th>
                            <th className="py-2 pr-4 font-medium">Target Authority Limit</th>
                            <th className="py-2 font-medium text-right whitespace-nowrap">Est. Lift</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/10 dark:divide-white/10">
                          {improvementGains.map((g, idx) => (
                            <tr key={`${g.item.parameter}-${idx}`} className="align-top">
                              <td className={`py-2.5 pr-4 font-medium ${surface.textPrimary}`}>
                                {g.item.parameter}
                                <span className={`block text-[11px] font-normal ${surface.textMuted}`}>
                                  {g.item.reference}
                                </span>
                              </td>
                              <td className={`py-2.5 pr-4 tabular-nums ${surface.textSecondary}`}>
                                {g.item.submittedValue}
                              </td>
                              <td className={`py-2.5 pr-4 tabular-nums ${surface.textSecondary}`}>
                                {g.item.governmentStandard}
                              </td>
                              <td className="py-2.5 text-right whitespace-nowrap font-bold tabular-nums text-emerald-500">
                                +{g.gainPct}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {activeImprovements.length > 0 && (
                    <ol className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      {activeImprovements.map((item, idx) => (
                        <li
                          key={idx}
                          className={`flex items-start gap-3 p-3.5 app-radius-sm text-sm ${surface.panelMuted}`}
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-[11px] font-semibold app-radius-sm accent-bg tabular-nums">
                            {idx + 1}
                          </span>
                          <span className={`leading-relaxed ${surface.textPrimary}`}>{item}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              )}

              {/* Standards Comparison Table */}
              {report.checks.length > 0 && (
                <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
                  <div className="space-y-0.5">
                    <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                      Your Details vs. Government Standard Limits &amp; Authority
                    </h3>
                    <p className={`text-xs ${surface.textMuted}`}>
                      Direct comparison of details provided in your file/submission against official {selectedState} &amp; central authority limits.
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className={`border-b text-xs ${surface.border} ${surface.textMuted}`}>
                          <th className="py-2.5 pr-4 font-medium">Parameter</th>
                          <th className="py-2.5 pr-4 font-medium">Your Provided Detail</th>
                          <th className="py-2.5 pr-4 font-medium">Official Government Limit</th>
                          <th className="py-2.5 pr-4 font-medium">Status</th>
                          <th className="py-2.5 font-medium">Authority / Standard</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/10 dark:divide-white/10">
                        {report.checks.map((item, idx) => {
                          const tone = statusTone(item.status);
                          return (
                            <tr key={`${item.parameter}-${idx}`} className="align-top">
                              <td className={`py-3 pr-4 font-medium ${surface.textPrimary}`}>
                                {item.parameter}
                              </td>
                              <td className={`py-3 pr-4 tabular-nums ${surface.textSecondary}`}>
                                {item.submittedValue}
                              </td>
                              <td className={`py-3 pr-4 tabular-nums ${surface.textSecondary}`}>
                                {item.governmentStandard}
                              </td>
                              <td className="py-3 pr-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${tone.text}`}
                                >
                                  {tone.icon}
                                  <span>{tone.label}</span>
                                </span>
                              </td>
                              <td className={`py-3 text-xs ${surface.textMuted}`}>
                                {item.reference}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* Official Government Authority Limits Reference */}
              <section className={`p-6 app-radius space-y-5 ${surface.panel}`}>
                <div className="space-y-0.5">
                  <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                    Official Government Limits &amp; Issuing Authorities ({selectedState})
                  </h3>
                  <p className={`text-xs ${surface.textMuted}`}>
                    Standard thresholds enforced by Fire, Environment, and Pollution Control authorities used to calculate your NOC percentage.
                  </p>
                </div>
                <div className="space-y-5">
                  {activeAuthorityGroups.map((group) => (
                    <div key={group.key} className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {deptMeta(group.key).icon}
                        <span className={`text-sm font-semibold ${surface.textPrimary}`}>
                          {deptMeta(group.key).title}
                        </span>
                        <span className={`text-xs ${surface.textMuted}`}>
                          — Issuing Authority: {group.authority}
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className={`border-b ${surface.border} ${surface.textMuted}`}>
                              <th className="py-2 pr-4 font-medium w-[24%]">Parameter</th>
                              <th className="py-2 pr-4 font-medium w-[52%]">Official Government Limit</th>
                              <th className="py-2 font-medium w-[24%]">Act / Code Reference</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10 dark:divide-white/10">
                            {group.limits.map((lim) => (
                              <tr key={lim.id} className="align-top">
                                <td className={`py-2 pr-4 font-medium ${surface.textPrimary}`}>
                                  {lim.parameter}
                                </td>
                                <td className={`py-2 pr-4 tabular-nums ${surface.textSecondary}`}>
                                  {lim.limitText}
                                </td>
                                <td className={`py-2 ${surface.textMuted}`}>
                                  {lim.reference}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Flaws & Checkable Data Modification Sheet */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <section className={`lg:col-span-5 p-6 app-radius space-y-4 ${surface.panel}`}>
                  <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                    Flaws &amp; Rule Changes Detected
                  </h3>
                  {report.flawsAndChanges.length === 0 ? (
                    <p className={`text-sm ${surface.textMuted}`}>
                      No major flaws flagged from the submitted details.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {report.flawsAndChanges.map((flaw, idx) => (
                        <div key={idx} className={`p-4 app-radius-sm space-y-1 ${surface.panelMuted}`}>
                          <div
                            className={`text-xs font-semibold ${
                              flaw.severity === 'High'
                                ? 'text-rose-500'
                                : flaw.severity === 'Medium'
                                  ? 'text-amber-500'
                                  : surface.textMuted
                            }`}
                          >
                            {flaw.severity} Priority
                          </div>
                          <div className={`text-sm font-medium ${surface.textPrimary}`}>
                            {flaw.issue}
                          </div>
                          <p className={`text-xs leading-relaxed ${surface.textSecondary}`}>
                            {flaw.impact}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className={`lg:col-span-7 p-6 app-radius space-y-4 ${surface.panel}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                      Revision Checklist &amp; Suggested Fixes
                    </h3>
                    {report.suggestions.length > 0 && (
                      <span className={`text-xs tabular-nums ${surface.textMuted}`}>
                        {appliedFixes.length} / {report.suggestions.length} done
                      </span>
                    )}
                  </div>

                  {report.suggestions.length === 0 ? (
                    <p className={`text-sm ${surface.textMuted}`}>
                      No revisions suggested based on the provided values.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {report.suggestions.map((sug, idx) => {
                        const checked = appliedFixes.includes(idx);
                        return (
                          <div
                            key={idx}
                            className={`p-4 app-radius-sm space-y-2 transition-opacity ${surface.panelMuted} ${
                              checked ? 'opacity-75' : ''
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <button
                                type="button"
                                onClick={() => toggleFix(idx)}
                                aria-label={checked ? 'Unmark revision complete' : 'Mark revision complete'}
                                className={`no-print mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                                  checked ? 'accent-bg border-transparent' : surface.border
                                }`}
                              >
                                {checked && <Check className="h-3 w-3" />}
                              </button>
                              <div className="flex-1 space-y-2 min-w-0">
                                <div
                                  className={`text-sm font-semibold ${
                                    checked
                                      ? `line-through ${surface.textMuted}`
                                      : surface.textPrimary
                                  }`}
                                >
                                  {sug.field}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                  <div>
                                    <span className={`block mb-0.5 ${surface.textMuted}`}>
                                      Current
                                    </span>
                                    <span className={`tabular-nums ${surface.textSecondary}`}>
                                      {sug.currentValue}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="block mb-0.5 accent-text font-medium">
                                      Recommended Change
                                    </span>
                                    <span className={`tabular-nums font-medium ${surface.textPrimary}`}>
                                      {sug.suggestedModification}
                                    </span>
                                  </div>
                                </div>
                                <p
                                  className={`text-xs leading-relaxed pt-1 border-t ${surface.border} ${surface.textMuted}`}
                                >
                                  {sug.rationale}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              {/* Pre-Filing Checklist */}
              {report.checklist.length > 0 && (
                <section className={`p-6 app-radius space-y-3 ${surface.panel}`}>
                  <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                    Pre-Filing Document &amp; Action Checklist
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                    {report.checklist.map((item, idx) => (
                      <li
                        key={idx}
                        className={`flex items-start gap-2.5 p-3 app-radius-sm ${surface.panelMuted} ${surface.textSecondary}`}
                      >
                        <CheckCircle2 className="h-4 w-4 accent-text shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}

          {reportPortals.length > 0 && (
            <section className={`p-5 app-radius space-y-2.5 ${surface.panel}`}>
              <h3 className={`text-xs font-semibold ${surface.textPrimary}`}>
                Official Central &amp; State Board Portals Referenced
              </h3>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {reportPortals.map((portal) => (
                  <a
                    key={`${portal.authority}-${portal.url}`}
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`text-xs underline-offset-2 hover:underline ${surface.textSecondary}`}
                  >
                    {portal.scope} · {portal.authority} ({portal.url.replace(/^https?:\/\//, '')})
                  </a>
                ))}
              </div>
            </section>
          )}

          <p className={`text-xs ${surface.textMuted}`}>{report.disclaimer}</p>
        </div>
      )}
    </div>
  );
};
