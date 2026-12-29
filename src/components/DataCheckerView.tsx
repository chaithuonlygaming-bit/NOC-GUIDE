import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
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
import { getSurfaceClasses, safeFetchJson } from '../utils/storage';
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

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB per file
const MAX_TOTAL_BASE64_CHARS = 24 * 1024 * 1024; // Safe multi-file payload budget
const MAX_FILES = 5;
const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_SERVER_MIMES = [...ALLOWED_IMAGE_MIMES, 'application/pdf'];

interface CheckerAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  lastModified: number;
  dataBase64: string;
  textContent: string;
  previewUrl: string;
  isImage: boolean;
  dimensions?: string;
  pageCount?: number | null;
  processingNote?: string;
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

function formatFileKind(fileName: string, mimeType: string, isImage: boolean): string {
  const lower = fileName.toLowerCase();
  if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) return 'PDF Document';
  if (/\.(dxf|dwg|cad)$/.test(lower)) return 'CAD / Drawing';
  if (lower.endsWith('.svg') || mimeType === 'image/svg+xml') return 'Vector Drawing';
  if (isImage || mimeType.startsWith('image/')) return 'Image / Photo';
  if (/\.(csv|tsv)$/.test(lower) || mimeType === 'text/csv') return 'Spreadsheet / CSV';
  if (/\.(txt|md|log|json|xml)$/.test(lower) || mimeType.startsWith('text/')) return 'Text / Data File';
  return 'Document / File';
}

function classifyCheckDepartment(
  parameter: string,
  reference: string
): 'fire' | 'environment' | 'pcb' | null {
  const text = `${parameter} ${reference}`.toLowerCase();
  if (/fire|nbc|staircase|exit|hydrant|sprinkler|setback|tender|alarm|extinguisher|evacuation|smoke/.test(text)) {
    return 'fire';
  }
  if (/pcb|cpcb|spcb|effluent|etp|zld|bod|cod|tss|tds|ph\b|oil\s*&?\s*grease|stack|emission|pm10|pm2\.5|so2|nox|noise|dg\s*set|hazardous|cte|cto|pollution|electroplating|dyeing/.test(text)) {
    return 'pcb';
  }
  if (/environment|seiaa|seac|moefcc|parivesh|eia|green\s*belt|stp|sewage|rainwater|rwh|built-?up|solid\s*waste|organic\s*waste|township|ec\b/.test(text)) {
    return 'environment';
  }
  return null;
}

function resolveFileMime(file: File): string {
  const mime = (file.type || '').trim().toLowerCase();
  if (ALLOWED_SERVER_MIMES.includes(mime)) return mime;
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

function readBlobAsBase64(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result.includes(',') ? result.split(',')[1] : result);
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(blob);
  });
}

function readBlobAsText(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => resolve('');
    reader.readAsText(blob);
  });
}

function estimatePdfPages(blob: Blob): Promise<number | null> {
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
    reader.readAsArrayBuffer(blob);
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

function compressImageToFit(
  previewUrl: string,
  maxBytes = MAX_FILE_BYTES,
  initialMaxDim = 2600
): Promise<{ base64: string; mimeType: string; approxBytes: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const attempts = [
          { dim: initialMaxDim, quality: 0.9 },
          { dim: 2000, quality: 0.8 },
          { dim: 1500, quality: 0.68 },
        ];
        for (const step of attempts) {
          const scale = Math.min(1, step.dim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
          const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', step.quality);
          const base64 = dataUrl.split(',')[1] || '';
          const approxBytes = Math.floor((base64.length * 3) / 4);
          if (base64 && (approxBytes <= maxBytes || step === attempts[attempts.length - 1])) {
            resolve({ base64, mimeType: 'image/jpeg', approxBytes });
            return;
          }
        }
        resolve(null);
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
  const [openPreviewIds, setOpenPreviewIds] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [readingMode, setReadingMode] = useState<'deep' | 'text' | 'local' | null>(null);
  const [readingFileNames, setReadingFileNames] = useState<string[]>([]);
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
    if (attachments.length === 0 && submittedData.trim().length < 8) return null;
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

  const togglePreview = (id: string) => {
    setOpenPreviewIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const loadSample = (key: 'fire' | 'environment' | 'pcb') => {
    const sample = SAMPLE_DATA[key];
    setDomain(key);
    setProjectName(sample.name);
    setProjectType(sample.type);
    setSubmittedData(sample.data);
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
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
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
      // Already holding 5 files: re-run evaluation cleanly with zero error message
      void executeCheck(attachments, true);
      return;
    }

    const accepted = picked.slice(0, remaining);
    const loaded: CheckerAttachment[] = [];

    for (const file of accepted) {
      let mimeType = resolveFileMime(file);
      const isImgMime = mimeType.startsWith('image/') && mimeType !== 'image/svg+xml';
      const isOver5Mb = file.size > MAX_FILE_BYTES;
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.add(previewUrl);

      let dataBase64 = '';
      let textContent = '';
      let dimensions: string | undefined;
      let pageCount: number | null = null;
      let processingNote: string | undefined;

      try {
        if (isTextLikeFile(file, mimeType)) {
          const textBlob = isOver5Mb ? file.slice(0, MAX_FILE_BYTES) : file;
          textContent = (await readBlobAsText(textBlob)).slice(0, 15000);
          if (isOver5Mb) {
            processingNote = 'First 5 MB analyzed automatically';
          }
        } else if (isImgMime) {
          dimensions = await readImageDimensions(previewUrl);
          if (isOver5Mb || !ALLOWED_IMAGE_MIMES.includes(mimeType) || file.size > 4.5 * 1024 * 1024) {
            const compressed = await compressImageToFit(previewUrl, MAX_FILE_BYTES);
            if (compressed && compressed.base64) {
              dataBase64 = compressed.base64;
              mimeType = compressed.mimeType;
              if (isOver5Mb) {
                processingNote = `Auto-optimized from ${formatBytes(file.size)} to ~${formatBytes(compressed.approxBytes)}`;
              }
            } else {
              const sampleBlob = isOver5Mb ? file.slice(0, MAX_FILE_BYTES) : file;
              dataBase64 = await readBlobAsBase64(sampleBlob);
              if (isOver5Mb) processingNote = 'Sampled within 5 MB limit';
            }
          } else {
            dataBase64 = await readBlobAsBase64(file);
          }
        } else {
          // PDF, CAD/DXF/DWG, or any other document — keep under 5 MB slice for smooth zero-error reading
          const readBlob = isOver5Mb ? file.slice(0, MAX_FILE_BYTES) : file;
          if (mimeType === 'application/pdf') {
            pageCount = await estimatePdfPages(readBlob);
          }
          dataBase64 = await readBlobAsBase64(readBlob);
          textContent = extractReadableTextFromBase64(dataBase64, mimeType, file.name);
          if (isOver5Mb) {
            // Do not send truncated invalid PDF bytes as raw multimodal document; rely on extracted text summary
            dataBase64 = '';
            processingNote = `File exceeds 5 MB (${formatBytes(file.size)}); readable content extracted within 5 MB limit`;
          }
        }
      } catch {
        processingNote = 'Metadata and readable details captured';
      }

      const maxBase64Len = Math.ceil((MAX_FILE_BYTES * 4) / 3) + 4096;
      const safeBase64 = dataBase64 && dataBase64.length <= maxBase64Len ? dataBase64 : '';

      loaded.push({
        id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        fileName: file.name,
        mimeType,
        sizeBytes: file.size,
        lastModified: file.lastModified || 0,
        dataBase64: safeBase64,
        textContent,
        previewUrl,
        isImage: isImgMime && ALLOWED_IMAGE_MIMES.includes(mimeType),
        dimensions,
        pageCount,
        processingNote,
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
    setOpenPreviewIds((prev) => prev.filter((item) => item !== id && item !== `report-${id}`));
  };

  const clearAllAttachments = () => {
    attachments.forEach((item) => {
      if (item.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
        previewUrlsRef.current.delete(item.previewUrl);
      }
    });
    setAttachments([]);
    setOpenPreviewIds([]);
  };

  const saveReportLocally = (finalReport: ComplianceReport, uploadedNames: string[]) => {
    const entry: SavedReportEntry = {
      id: `rep-${Date.now()}`,
      projectName:
        projectName.trim() ||
        (uploadedNames.length > 0
          ? uploadedNames[0]
          : `${finalReport.domain.toUpperCase()} NOC Review`),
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
      report: finalReport,
      appliedFixes: [],
    };
    setActiveReportId(entry.id);
    onSaveReport(entry);
  };

  const executeCheck = async (filesOverride?: CheckerAttachment[], shouldScroll = false) => {
    const activeFiles = filesOverride ?? attachments;
    const requestId = ++checkRequestIdRef.current;
    const uploadedNames = activeFiles.map((item) => item.fileName);

    setLoading(true);
    setReadingMode(null);
    setReadingFileNames(uploadedNames);
    setReport(null);
    setReportFileNames(uploadedNames);
    setAppliedFixes([]);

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
        readingMode?: 'deep' | 'text' | 'local';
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
        14000
      );

      if (requestId !== checkRequestIdRef.current) return;

      const mode = payload.readingMode || 'deep';
      setReadingMode(mode);
      const raw = payload.report ?? {};
      const localFallback = buildLocalPrediction();
      const extractedDetails =
        Array.isArray(raw.extractedDetails) && raw.extractedDetails.length > 0
          ? raw.extractedDetails
          : localFallback.extractedDetails || [];
      const rawChecks =
        Array.isArray(raw.checks) && raw.checks.length > 0 ? raw.checks : localFallback.checks;
      const scopedChecks =
        domain === 'all'
          ? rawChecks
          : rawChecks.filter((c) => {
              const dept = classifyCheckDepartment(c.parameter, c.reference);
              return dept === null || dept === domain;
            });
      const checks = scopedChecks.length > 0 ? scopedChecks : localFallback.checks;
      const flawsAndChanges =
        Array.isArray(raw.flawsAndChanges) && raw.flawsAndChanges.length > 0
          ? raw.flawsAndChanges
          : localFallback.flawsAndChanges;
      const rawDeptVerdicts =
        Array.isArray(raw.departmentVerdicts) && raw.departmentVerdicts.length > 0
          ? raw.departmentVerdicts
          : localFallback.departmentVerdicts || [];
      const deptVerdictsRaw =
        domain === 'all'
          ? rawDeptVerdicts
          : rawDeptVerdicts.filter((d) => d.department === domain);
      const effectiveDeptVerdicts =
        deptVerdictsRaw.length > 0 ? deptVerdictsRaw : localFallback.departmentVerdicts || [];
      const finalVerdict: NocVerdictStatus =
        raw.nocVerdict && raw.nocVerdict !== 'Out of Scope'
          ? raw.nocVerdict
          : localFallback.nocVerdict || 'Needs Improvements';
      const computedScore = computeNocPredictionScore(
        checks,
        effectiveDeptVerdicts,
        flawsAndChanges,
        finalVerdict
      );
      const nextReport: ComplianceReport = {
        scopeStatus: 'IN_SCOPE',
        domain: domain === 'all' ? (raw.domain || localFallback.domain) : domain,
        readinessLevel: raw.readinessLevel || localFallback.readinessLevel,
        nocVerdict: finalVerdict,
        nocPercentage: computedScore.nocPercentage,
        nocChanceLabel: computedScore.nocChanceLabel,
        potentialPercentageAfterFixes: computedScore.potentialPercentageAfterFixes,
        scoreBreakdown: computedScore.scoreBreakdown,
        verdictHeadline:
          typeof raw.verdictHeadline === 'string' && raw.verdictHeadline.trim()
            ? raw.verdictHeadline
            : localFallback.verdictHeadline,
        verdictExplanation:
          typeof raw.verdictExplanation === 'string' && raw.verdictExplanation.trim()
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
        departmentVerdicts: effectiveDeptVerdicts.map((dv) => ({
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
        suggestions:
          Array.isArray(raw.suggestions) && raw.suggestions.length > 0
            ? raw.suggestions
            : localFallback.suggestions,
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
      saveReportLocally(nextReport, uploadedNames);
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } catch {
      if (requestId !== checkRequestIdRef.current) return;
      // Seamless local government-limits answer with zero errors ever displayed
      setReadingMode('local');
      const fallbackReport = buildLocalPrediction();
      setReport(fallbackReport);
      setReportFileNames(uploadedNames);
      setReportPortals([]);
      setAppliedFixes([]);
      saveReportLocally(fallbackReport, uploadedNames);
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
    if (r.nocVerdict && r.nocVerdict !== 'Out of Scope') return r.nocVerdict;
    if (r.readinessLevel === 'Ready for Filing') return 'Likely Eligible';
    if (r.readinessLevel === 'Major Gaps Found') return 'Not Eligible Yet';
    return 'Needs Improvements';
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

  const verdictMeta = (verdict: NocVerdictStatus | DepartmentNocVerdict['verdict']) => {
    switch (verdict) {
      case 'Likely Eligible':
        return {
          label: 'YES — Likely to Get NOC',
          text: 'text-emerald-500',
          badge: 'bg-emerald-500/12 text-emerald-500 border border-emerald-500/30',
          border: 'border-emerald-500/35',
          icon: <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />,
        };
      case 'Not Eligible Yet':
        return {
          label: 'NO — Not Eligible Yet',
          text: 'text-rose-500',
          badge: 'bg-rose-500/12 text-rose-500 border border-rose-500/30',
          border: 'border-rose-500/35',
          icon: <XCircle className="h-4 w-4 text-rose-500 shrink-0" />,
        };
      case 'More Details Needed':
        return {
          label: 'CONDITIONAL — More Details Needed',
          text: 'text-sky-500',
          badge: 'bg-sky-500/12 text-sky-500 border border-sky-500/30',
          border: 'border-sky-500/30',
          icon: <HelpCircle className="h-4 w-4 text-sky-500 shrink-0" />,
        };
      default:
        return {
          label: 'CONDITIONAL — Fix Gaps to Get NOC',
          text: 'text-amber-500',
          badge: 'bg-amber-500/12 text-amber-500 border border-amber-500/30',
          border: 'border-amber-500/35',
          icon: <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0" />,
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

  const isNationalBaseline = selectedState.trim().toLowerCase() === 'india (national baseline)';
  const activeDeptKeys = useMemo<Array<'fire' | 'environment' | 'pcb'>>(
    () => (domain === 'all' ? ['fire', 'environment', 'pcb'] : [domain]),
    [domain]
  );
  const selectedBoardLabel =
    domain === 'all' ? 'All 3 Boards (Fire · Environment · PCB)' : deptMeta(domain).title;

  const normalizedScopedVerdicts = useMemo(() => {
    if (!report) return [];
    const existing = Array.isArray(report.departmentVerdicts) ? report.departmentVerdicts : [];
    return activeDeptKeys.map((deptKey) => {
      const found = existing.find((d) => d.department === deptKey);
      if (found) return found;
      const auth = threeDeptAuthorities[deptKey];
      const authorityLabel = isNationalBaseline ? auth.centralName : auth.stateName;
      return {
        department: deptKey,
        verdict: 'More Details Needed' as const,
        answer: `Add specific ${deptKey === 'fire' ? 'height, setback, staircase & tank' : deptKey === 'environment' ? 'built-up area, green belt, STP & RWH' : 'effluent pH/BOD/COD, ETP & DG stack'} details to evaluate against ${authorityLabel}.`,
        topImprovement:
          deptKey === 'fire'
            ? 'Confirm 6 m fire driveway, 2 staircases >= 1.5 m, static fire water tank & sprinklers.'
            : deptKey === 'environment'
              ? 'Verify 20,000 sq.m EC threshold, green belt (>= 15% urban / 33% industrial) & full STP.'
              : 'Verify pH 5.5–9.0, BOD <= 30, COD <= 250, TSS <= 100, O&G <= 10 mg/L & DG stack.',
      };
    });
  }, [activeDeptKeys, isNationalBaseline, report, threeDeptAuthorities]);

  const displayedChecks = useMemo(() => {
    if (!report || !Array.isArray(report.checks)) return [];
    if (domain === 'all') return report.checks;
    return report.checks.filter((c) => {
      const dept = classifyCheckDepartment(c.parameter, c.reference);
      return dept === null || dept === domain;
    });
  }, [domain, report]);

  const activeScore = report
    ? computeNocPredictionScore(
        displayedChecks,
        normalizedScopedVerdicts,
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
    return activeDeptKeys.map((key) => {
      const dept = governmentLimitsData.departments[key];
      const stateEntry = officialPortalsData.portalDirectory.find(
        (p) => p.state.toLowerCase() === selectedState.toLowerCase() && p.department === key
      );
      return {
        key,
        authority: isNationalBaseline
          ? dept.authority
          : stateEntry?.authority ||
            (key === 'fire'
              ? `${selectedState} Fire & Emergency Services`
              : key === 'environment'
                ? `SEIAA ${selectedState}`
                : `${selectedState} Pollution Control Board`),
        limits: dept.limits,
      };
    });
  }, [activeDeptKeys, isNationalBaseline, selectedState]);

  const strictReportPortals = useMemo(() => {
    const stateOnlyServerPortals = reportPortals.filter((p) => {
      if (domain !== 'all' && p.department !== domain) return false;
      if (isNationalBaseline) return p.scope === 'Central';
      return p.scope === 'State';
    });
    if (stateOnlyServerPortals.length > 0) return stateOnlyServerPortals;
    if (isNationalBaseline) {
      return officialPortalsData.centralPortals
        .filter((p) => domain === 'all' || p.department === domain)
        .map((p) => ({
          authority: p.authority,
          department: p.department,
          scope: 'Central' as const,
          url: p.url,
        }));
    }
    return officialPortalsData.portalDirectory
      .filter(
        (p) =>
          p.state.toLowerCase() === selectedState.toLowerCase() &&
          (domain === 'all' || p.department === domain)
      )
      .map((p) => ({
        authority: p.authority,
        department: p.department,
        scope: 'State' as const,
        url: p.url,
      }));
  }, [domain, isNationalBaseline, reportPortals, selectedState]);

  const reasonsForNotGettingNoc = useMemo(() => {
    if (!report) return [];
    const list: Array<{ title: string; detail: string; severity: 'High' | 'Medium' | 'Low'; standard?: string }> = [];
    for (const c of displayedChecks) {
      if (c.status === 'Gap') {
        list.push({
          title: `${c.parameter} (${c.submittedValue})`,
          detail: `Does not meet the official limit: ${c.governmentStandard}.`,
          severity: 'High',
          standard: c.reference,
        });
      }
    }
    for (const f of report.flawsAndChanges || []) {
      const dup = list.some((existing) =>
        existing.title.toLowerCase().includes(f.issue.toLowerCase().slice(0, 14))
      );
      if (!dup) {
        list.push({
          title: f.issue,
          detail: f.impact,
          severity: f.severity,
        });
      }
    }
    if (list.length === 0) {
      for (const c of displayedChecks) {
        if (c.status === 'Missing' || c.status === 'Review') {
          list.push({
            title: `${c.parameter} needs confirmation`,
            detail: `Authority checks against: ${c.governmentStandard}. Provide exact measurement or document proof to raise your approval percentage.`,
            severity: c.status === 'Review' ? 'Medium' : 'Low',
            standard: c.reference,
          });
        }
      }
    }
    return list;
  }, [displayedChecks, report]);

  const improvementGains = useMemo(() => {
    if (!report || displayedChecks.length === 0) return [];
    return displayedChecks
      .map((item, idx) => ({
        item,
        gainPct: calculateCheckGainPct(
          displayedChecks,
          idx,
          report.flawsAndChanges || [],
          normalizedScopedVerdicts,
          activeVerdict || undefined
        ),
      }))
      .filter((entry) => entry.item.status !== 'Compliant' && entry.gainPct > 0)
      .sort((a, b) => b.gainPct - a.gainPct)
      .slice(0, 8);
  }, [activeVerdict, displayedChecks, normalizedScopedVerdicts, report]);

  const activeImprovements = useMemo(() => {
    if (!report) return [];
    if (Array.isArray(report.improvementsToGetNoc) && report.improvementsToGetNoc.length > 0) {
      return report.improvementsToGetNoc;
    }
    return (report.suggestions || [])
      .slice(0, 6)
      .map((s) => `${s.field}: Update from "${s.currentValue}" to ${s.suggestedModification}.`);
  }, [report]);

  const formatReportText = (r: ComplianceReport): string => {
    const verdict = deriveVerdict(r);
    const lines: string[] = [
      `NOC ELIGIBILITY & PERCENTAGE REPORT`,
      `Project: ${projectName || 'Client Submission'}`,
      `Selected State: ${selectedState}`,
      `Selected Control Board: ${selectedBoardLabel}`,
      `Files Checked (${reportFileNames.length}): ${reportFileNames.join(', ') || 'Text submission'}`,
      `Will You Get NOC?: ${verdictMeta(verdict).label}`,
      `Estimated NOC Percentage: ${activePercentage}% (${activeChanceLabel})`,
      ...(activePotentialPct > activePercentage
        ? [`Potential Percentage After Improvements: Up to ${activePotentialPct}%`]
        : []),
      `Scoring Breakdown: ${activeScoreBreakdown}`,
      '',
      `SUMMARY`,
      r.verdictExplanation || r.summary,
    ];

    if (reasonsForNotGettingNoc.length > 0) {
      lines.push('', `REASONS FOR NOT GETTING / DELAY IN NOC`);
      reasonsForNotGettingNoc.forEach((reason, idx) => {
        lines.push(`${idx + 1}. [${reason.severity}] ${reason.title} — ${reason.detail}`);
      });
    }

    if (normalizedScopedVerdicts.length > 0) {
      lines.push(
        '',
        domain === 'all'
          ? `ALL THREE DEPARTMENTS (${selectedState.toUpperCase()})`
          : `${selectedBoardLabel.toUpperCase()} (${selectedState.toUpperCase()})`
      );
      normalizedScopedVerdicts.forEach((dv) => {
        const auth = threeDeptAuthorities[dv.department];
        const authorityLabel = isNationalBaseline ? auth.centralName : auth.stateName;
        const pct = dv.nocPercentage ?? activeScore?.departmentPercentages[dv.department] ?? 32;
        lines.push(
          `- ${deptMeta(dv.department).title}: ${pct}% (${dv.verdict}) | Authority: ${authorityLabel}`,
          `  ${dv.answer}`,
          ...(dv.topImprovement ? [`  Improvement: ${dv.topImprovement}`] : [])
        );
      });
    }

    if (activeImprovements.length > 0) {
      lines.push('', `IMPROVEMENTS TO GET NOC`);
      activeImprovements.forEach((item, idx) => lines.push(`${idx + 1}. ${item}`));
    }

    if (displayedChecks.length > 0) {
      lines.push(
        '',
        `COMPARISON AGAINST ${selectedState.toUpperCase()} STANDARDS`,
        ...displayedChecks.map(
          (c) =>
            `- [${c.status}] ${c.parameter}: ${c.submittedValue} | Limit: ${c.governmentStandard} (${c.reference})`
        )
      );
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
      // Ignore clipboard failures silently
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

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      {/* Header */}
      <section className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className={`text-xs font-medium ${surface.textSecondary}`}>
            PDF, Images &amp; Drawings · Multiple Files (Max 5 MB Each) · Instant NOC Verdict &amp; %
          </p>
          <h1
            className={`font-display text-3xl sm:text-4xl font-semibold tracking-tight ${surface.textPrimary}`}
          >
            NOC Data Checker
          </h1>
          <p className={`text-sm ${surface.textSecondary}`}>
            Upload up to 5 PDFs, photos, or drawings (max 5 MB each) for a fast result showing ONLY{' '}
            {selectedState} data and ONLY your selected control board ({selectedBoardLabel}).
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
            Fire Sample
          </button>
          <button
            type="button"
            onClick={() => loadSample('environment')}
            className={`px-3 py-1.5 text-xs font-medium app-radius-sm whitespace-nowrap ${surface.panelMuted} ${surface.textPrimary}`}
          >
            Environment Sample
          </button>
          <button
            type="button"
            onClick={() => loadSample('pcb')}
            className={`px-3 py-1.5 text-xs font-medium app-radius-sm whitespace-nowrap ${surface.panelMuted} ${surface.textPrimary}`}
          >
            PCB Sample
          </button>
        </div>
      </section>

      {/* Saved Reports History Drawer */}
      {showHistory && (
        <section className={`no-print p-5 app-radius space-y-4 ${surface.panel}`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                Saved NOC Reports
              </h2>
              <p className={`text-xs ${surface.textMuted}`}>
                Saved locally in this browser for quick comparison.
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
            <p className={`text-sm py-3 ${surface.textMuted}`}>
              No saved reports yet. Upload a file or check project data below to save automatically.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedReports.map((entry) => {
                const isSelected = activeReportId === entry.id;
                const entryVerdict = deriveVerdict(entry.report);
                return (
                  <div
                    key={entry.id}
                    className={`flex items-start justify-between gap-2 p-4 app-radius-sm border ${
                      isSelected ? `accent-border ${surface.panelMuted}` : `${surface.border} ${surface.panelMuted}`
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
                      <div className={`text-xs truncate ${surface.textMuted}`}>
                        {entry.jurisdiction} · {entry.report.domain.toUpperCase()}
                      </div>
                      <div className="text-[11px] tabular-nums flex items-center gap-2">
                        <span className={`font-semibold ${verdictMeta(entryVerdict).text}`}>
                          {entry.report.nocPercentage !== undefined
                            ? `${entry.report.nocPercentage}% · ${entryVerdict}`
                            : entryVerdict}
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

      {/* Submission Form */}
      <form onSubmit={runCheck} className={`no-print p-6 app-radius space-y-5 ${surface.panel}`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="space-y-1.5">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>NOC Department</span>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value as NocDomain)}
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
            >
              <option value="all" className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
                All 3 (Fire · Environment · PCB)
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
            <span className={`text-xs font-medium ${surface.textSecondary}`}>State Authority</span>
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
            <span className={`text-xs font-medium ${surface.textSecondary}`}>Project Name</span>
            <input
              type="text"
              maxLength={120}
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Optional project name"
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
            />
          </label>
        </div>

        {/* Multi-File Dropzone (Max 5 files · 5 MB per file) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`p-5 app-radius border-2 border-dashed transition-colors space-y-4 ${
            isDragging
              ? `accent-border ${surface.panelMuted}`
              : `${surface.border} ${surface.panelMuted}`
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
                    Upload PDFs, images, or drawings to get your instant NOC verdict &amp; %
                  </p>
                  <p className={`text-xs ${surface.textMuted}`}>
                    Multiple files supported (up to {MAX_FILES} files · max 5 MB each) · PDF, JPG,
                    PNG, WebP, DXF, DWG, SVG, CSV, TXT · Oversized photos are auto-optimized so you
                    always get results.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium app-radius-sm accent-bg whitespace-nowrap shrink-0"
              >
                <FileImage className="h-3.5 w-3.5" />
                <span>Attach Files (Max 5 MB)</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={`text-xs font-semibold tabular-nums ${surface.textPrimary}`}>
                  Attached Files ({attachments.length}/{MAX_FILES} ·{' '}
                  {formatBytes(attachments.reduce((sum, item) => sum + item.sizeBytes, 0))} total ·
                  5 MB limit per file)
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
                  const isPdf = file.mimeType === 'application/pdf' || file.fileName.toLowerCase().endsWith('.pdf');
                  const expanded = openPreviewIds.includes(file.id);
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
                            className={`h-20 w-28 object-cover app-radius-sm border shrink-0 bg-white/5 ${surface.border}`}
                          />
                        ) : (
                          <div
                            className={`h-20 w-28 flex flex-col items-center justify-center gap-1 app-radius-sm border shrink-0 ${surface.border} ${surface.panelMuted}`}
                          >
                            <FileText className="h-6 w-6 accent-text" />
                            <span className={`text-[10px] font-medium tabular-nums ${surface.textMuted}`}>
                              {isPdf
                                ? file.pageCount
                                  ? `${file.pageCount} pg`
                                  : 'PDF'
                                : formatFileKind(file.fileName, file.mimeType, file.isImage).split(' ')[0]}
                            </span>
                          </div>
                        )}

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className={`text-sm font-semibold break-all ${surface.textPrimary}`}>
                                {idx + 1}. {file.fileName}
                              </div>
                              <div className={`text-[11px] flex flex-wrap items-center gap-x-2 ${surface.textMuted}`}>
                                <span>{formatFileKind(file.fileName, file.mimeType, file.isImage)}</span>
                                <span>· {formatBytes(file.sizeBytes)}</span>
                                {file.dimensions && <span>· {file.dimensions}</span>}
                                {file.pageCount && <span>· {file.pageCount} page{file.pageCount > 1 ? 's' : ''}</span>}
                                <span>· {formatFileDate(file.lastModified)}</span>
                              </div>
                              {file.processingNote && (
                                <div className="text-[11px] accent-text mt-0.5">{file.processingNote}</div>
                              )}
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

                          <div className="flex flex-wrap items-center gap-4 text-xs">
                            <button
                              type="button"
                              onClick={() => togglePreview(file.id)}
                              className="inline-flex items-center gap-1 font-medium accent-text hover:underline"
                            >
                              {expanded ? (
                                <>
                                  <EyeOff className="h-3.5 w-3.5" />
                                  <span>Hide Extracted Content</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>View Extracted Content</span>
                                </>
                              )}
                            </button>
                            <a
                              href={file.previewUrl}
                              download={file.fileName}
                              className={`inline-flex items-center gap-1 font-medium hover:underline ${surface.textSecondary}`}
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Download</span>
                            </a>
                          </div>
                        </div>
                      </div>

                      {expanded && (
                        <div className={`p-3 app-radius-sm border ${surface.border} ${surface.panelMuted}`}>
                          {file.textContent ? (
                            <pre
                              className={`text-[11px] leading-relaxed whitespace-pre-wrap break-words max-h-[200px] overflow-y-auto ${surface.textSecondary}`}
                            >
                              {file.textContent.slice(0, 2500)}
                            </pre>
                          ) : (
                            <p className={`text-xs ${surface.textMuted}`}>
                              Visual / scanned file attached cleanly ({formatBytes(file.sizeBytes)}) and
                              sent for compliance reading automatically.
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

        {/* Optional Extra Specs */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <label className="space-y-1.5 lg:col-span-1">
            <span className={`text-xs font-medium ${surface.textSecondary}`}>
              Building / Industry Type
            </span>
            <input
              type="text"
              maxLength={120}
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              placeholder="e.g. G+5 Commercial, Textile Unit"
              className={`w-full px-3.5 py-2.5 text-sm app-radius-sm outline-none ${surface.input}`}
            />
          </label>
          <label className="space-y-1.5 lg:col-span-2">
            <div className="flex items-center justify-between">
              <span className={`text-xs font-medium ${surface.textSecondary}`}>
                Additional Project Measurements / Notes (Optional)
              </span>
              <span className={`text-[11px] tabular-nums ${surface.textMuted}`}>
                {submittedData.length} / 50,000
              </span>
            </div>
            <textarea
              value={submittedData}
              onChange={(e) => setSubmittedData(e.target.value)}
              rows={3}
              maxLength={50000}
              placeholder="Optional: building height, setbacks, staircases, fire tank, built-up area, green belt %, STP/ETP capacity, pH/BOD/COD/TSS, DG stack height..."
              className={`w-full resize-y p-3 text-sm leading-relaxed app-radius-sm outline-none ${surface.input}`}
            />
          </label>
        </div>

        {/* File Ready Status Strip (no premature guess before full file read) */}
        {(attachments.length > 0 || submittedData.trim().length > 0) && (
          <div
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 app-radius-sm border ${surface.border} ${surface.panelMuted}`}
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin accent-text shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              )}
              <span className={`font-medium ${surface.textPrimary}`}>
                {loading
                  ? `Reading ${readingFileNames.length > 0 ? readingFileNames.join(', ') : 'your data'} for ${selectedState} · ${selectedBoardLabel}...`
                  : attachments.length > 0
                    ? `${attachments.length} file${attachments.length > 1 ? 's' : ''} ready — fast check strictly for ${selectedState} · ${selectedBoardLabel}.`
                    : `Project details ready (${submittedData.trim().length} characters) — click Check for ${selectedState} · ${selectedBoardLabel}.`}
              </span>
            </div>
            {report && !loading && (
              <button
                type="button"
                onClick={() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="inline-flex items-center gap-1 text-[11px] font-semibold accent-text hover:underline whitespace-nowrap shrink-0"
              >
                <span>View Result</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

        {/* Submit Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className={`text-xs ${surface.textMuted}`}>
            Strictly shows only {selectedState} &amp; {selectedBoardLabel} data in seconds.
          </span>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium app-radius-sm accent-bg disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Checking Fast...</span>
              </>
            ) : (
              <>
                <ClipboardCheck className="h-4 w-4" />
                <span>Check NOC Eligibility &amp; %</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Fast Reading State */}
      {loading && (
        <section
          ref={resultsRef}
          className={`p-5 app-radius border flex items-center gap-3 scroll-mt-6 ${surface.panel} accent-border`}
        >
          <Loader2 className="h-5 w-5 animate-spin accent-text shrink-0" />
          <div className="space-y-0.5">
            <h2 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
              Evaluating {readingFileNames.length > 0 ? readingFileNames.join(', ') : 'Your Data'} in Seconds
            </h2>
            <p className={`text-xs ${surface.textSecondary}`}>
              Checking strictly against {selectedState} · {selectedBoardLabel} limits.
            </p>
          </div>
        </section>
      )}

      {/* Complete Verified Results View */}
      {!loading && report && activeVerdict && activeVerdictMeta && (
        <div ref={resultsRef} className="print-report space-y-6 scroll-mt-6">
          {/* 1. Primary NOC Verdict + Exact Percentage Card */}
          <section className={`p-6 app-radius space-y-5 border ${surface.panel} ${activeVerdictMeta.border}`}>
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <div className={`text-xs flex flex-wrap items-center gap-2 ${surface.textMuted}`}>
                  <span>{projectName || (reportFileNames[0] ? reportFileNames[0] : 'Client Submission')}</span>
                  <span>· {selectedState}</span>
                  <span>· {report.domain.toUpperCase()}</span>
                  {reportFileNames.length > 0 && (
                    <span>· {reportFileNames.length} file{reportFileNames.length > 1 ? 's' : ''} read</span>
                  )}
                  <span className="inline-flex items-center gap-1 text-emerald-500 font-medium">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>
                      {readingMode === 'deep'
                        ? 'Full file read complete'
                        : readingMode === 'text'
                          ? 'Extracted file text read'
                          : 'Readable content evaluated'}
                    </span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold app-radius-sm ${activeVerdictMeta.badge}`}
                  >
                    {activeVerdictMeta.icon}
                    <span>{activeVerdictMeta.label}</span>
                  </span>
                  <span className={`text-xs font-semibold tabular-nums ${pctTextColor}`}>
                    {activePercentage}% Estimated NOC Chance
                  </span>
                </div>

                <h2
                  className={`font-display text-2xl sm:text-[26px] font-semibold leading-snug ${surface.textPrimary}`}
                >
                  {report.verdictHeadline || activeVerdictMeta.label}
                </h2>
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
                  <span>Print / PDF</span>
                </button>
              </div>
            </div>

            {/* 3-Column Instant Answer Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className={`p-3.5 app-radius-sm border space-y-1 ${activeVerdictMeta.border} ${surface.panelMuted}`}>
                <div className={`text-[10px] font-semibold uppercase tracking-wide ${surface.textMuted}`}>
                  Will You Get the NOC?
                </div>
                <div className={`text-sm font-bold leading-snug ${activeVerdictMeta.text}`}>
                  {activeVerdictMeta.label}
                </div>
                <div className={`text-[11px] ${surface.textMuted}`}>
                  {activeVerdict === 'Likely Eligible'
                    ? 'Provided values meet baseline government limits.'
                    : activeVerdict === 'Not Eligible Yet'
                      ? 'Shortfalls found below — fix listed items before applying.'
                      : 'Add missing proofs or fix flagged areas to raise approval odds.'}
                </div>
              </div>
              <div className={`p-3.5 app-radius-sm border space-y-1 ${surface.border} ${surface.panelMuted}`}>
                <div className={`text-[10px] font-semibold uppercase tracking-wide ${surface.textMuted}`}>
                  NOC Approval Percentage
                </div>
                <div className={`text-sm font-bold tabular-nums ${pctTextColor}`}>
                  {activePercentage}% — {activeChanceLabel}
                </div>
                <div className={`text-[11px] tabular-nums ${surface.textMuted}`}>
                  {activePotentialPct > activePercentage
                    ? `Up to ${activePotentialPct}% after completing listed improvements`
                    : 'Strong alignment with government baseline'}
                </div>
              </div>
              <div className={`p-3.5 app-radius-sm border space-y-1 ${surface.border} ${surface.panelMuted}`}>
                <div className={`text-[10px] font-semibold uppercase tracking-wide ${surface.textMuted}`}>
                  Selected Authority ({selectedState})
                </div>
                <div className={`text-xs font-semibold leading-snug ${surface.textPrimary}`}>
                  {activeAuthorityGroups.map((g) => g.authority).join(' · ')}
                </div>
                <div className={`text-[11px] ${surface.textMuted}`}>
                  {selectedBoardLabel}
                </div>
              </div>
            </div>

            {/* Percentage Ring Gauge & Scoring Bar */}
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
                  <div className={`text-base font-semibold ${pctTextColor}`}>
                    {activePercentage}% — {activeChanceLabel}
                  </div>
                  {activePotentialPct > activePercentage && (
                    <div className={`text-xs font-medium tabular-nums ${surface.textPrimary}`}>
                      Potential after fixes:{' '}
                      <span className="text-emerald-500 font-bold">up to {activePotentialPct}%</span>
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
                <p className={`text-sm leading-relaxed pt-1 ${surface.textPrimary}`}>
                  {report.verdictExplanation || report.summary}
                </p>
              </div>
            </div>
          </section>

          {/* 2. Reasons Why You May Not Get NOC (Explicit Reasons Panel) */}
          <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="space-y-0.5">
                <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                  {activeVerdict === 'Likely Eligible' && reasonsForNotGettingNoc.length === 0
                    ? 'Why Your Submission Passes Baseline Checks'
                    : 'Reasons for Not Getting or Delaying the NOC'}
                </h3>
                <p className={`text-xs ${surface.textMuted}`}>
                  Clear explanation of every shortfall, non-compliance, or missing proof flagged against official limits.
                </p>
              </div>
              {reasonsForNotGettingNoc.length > 0 && (
                <span className={`text-xs font-semibold tabular-nums ${activeVerdictMeta.text}`}>
                  {reasonsForNotGettingNoc.length} item{reasonsForNotGettingNoc.length > 1 ? 's' : ''} to address
                </span>
              )}
            </div>

            {reasonsForNotGettingNoc.length === 0 ? (
              <div className={`flex items-start gap-3 p-4 app-radius-sm border border-emerald-500/30 ${surface.panelMuted}`}>
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                <p className={`text-sm leading-relaxed ${surface.textPrimary}`}>
                  No limit breaches were detected from the readable data provided. Keep signed
                  architectural drawings, test reports, and on-site equipment ready for final
                  authority inspection.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {reasonsForNotGettingNoc.map((reason, idx) => (
                  <div
                    key={`${reason.title}-${idx}`}
                    className={`p-4 app-radius-sm border space-y-1.5 ${
                      reason.severity === 'High'
                        ? 'border-rose-500/35'
                        : reason.severity === 'Medium'
                          ? 'border-amber-500/35'
                          : surface.border
                    } ${surface.panelMuted}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-semibold uppercase tracking-wide ${
                          reason.severity === 'High'
                            ? 'text-rose-500'
                            : reason.severity === 'Medium'
                              ? 'text-amber-500'
                              : 'text-sky-500'
                        }`}
                      >
                        {reason.severity === 'High'
                          ? 'Rejection Risk'
                          : reason.severity === 'Medium'
                            ? 'Clarification / Delay Risk'
                            : 'Needs Confirmation'}
                      </span>
                      {reason.standard && (
                        <span className={`text-[10px] truncate max-w-[180px] ${surface.textMuted}`}>
                          {reason.standard}
                        </span>
                      )}
                    </div>
                    <div className={`text-sm font-semibold ${surface.textPrimary}`}>
                      {reason.title}
                    </div>
                    <p className={`text-xs leading-relaxed ${surface.textSecondary}`}>
                      {reason.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Selected State & Control Board Verdict(s) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
              <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                {domain === 'all'
                  ? `All Three Departments — ${selectedState}`
                  : `${deptMeta(domain).title} — ${selectedState} Only`}
              </h3>
              <span className={`text-xs ${surface.textMuted}`}>
                Selected State &amp; Control Board Result
              </span>
            </div>
            <div
              className={`grid gap-4 items-stretch ${
                activeDeptKeys.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'
              }`}
            >
              {normalizedScopedVerdicts.map((dv) => {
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
                          <h4 className={`text-sm font-semibold leading-snug ${surface.textPrimary}`}>
                            {dInfo.title}
                          </h4>
                        </div>
                        <span className={`text-base font-bold tabular-nums shrink-0 ${vInfo.text}`}>
                          {deptPct}%
                        </span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-semibold app-radius-sm ${vInfo.badge}`}
                      >
                        {vInfo.icon}
                        <span>{deptYesNo} · {dv.verdict}</span>
                      </span>

                      <div className="h-1.5 w-full overflow-hidden app-radius-sm bg-black/10 dark:bg-white/10">
                        <div
                          className="h-full"
                          style={{ width: `${deptPct}%`, backgroundColor: deptBarColor }}
                        />
                      </div>

                      <div className={`text-[11px] space-y-1 p-2.5 app-radius-sm border ${surface.border} ${surface.panelMuted}`}>
                        <div>
                          <span className={`font-semibold ${surface.textPrimary}`}>
                            {isNationalBaseline ? 'Central Board: ' : `${selectedState} Authority: `}
                          </span>
                          <a
                            href={isNationalBaseline ? authInfo.centralUrl : authInfo.stateUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="accent-text hover:underline"
                          >
                            {isNationalBaseline ? authInfo.centralName : authInfo.stateName}
                          </a>
                        </div>
                        <div className={surface.textMuted}>Norm: {authInfo.norm}</div>
                      </div>

                      <p className={`text-xs leading-relaxed ${surface.textSecondary}`}>{dv.answer}</p>
                    </div>

                    {dv.topImprovement && (
                      <div className={`pt-2.5 border-t text-xs leading-relaxed ${surface.border}`}>
                        <span className="font-semibold accent-text block mb-0.5">
                          Improvement area to get NOC
                        </span>
                        <span className={surface.textPrimary}>{dv.topImprovement}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* 4. Improvement Areas Ranked by Estimated % Lift */}
          {(activeImprovements.length > 0 || improvementGains.length > 0) && (
            <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="space-y-0.5">
                  <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                    What Can Be Improved to Get Your NOC
                  </h3>
                  <p className={`text-xs ${surface.textMuted}`}>
                    Ranked by estimated NOC percentage gain strictly for {selectedState} · {selectedBoardLabel}.
                  </p>
                </div>
                {activePotentialPct > activePercentage && (
                  <span className="text-xs font-semibold tabular-nums text-emerald-500">
                    Current {activePercentage}% → Up to {activePotentialPct}%
                  </span>
                )}
              </div>

              {improvementGains.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className={`border-b ${surface.border} ${surface.textMuted}`}>
                        <th className="py-2 pr-4 font-medium">Improvement Area</th>
                        <th className="py-2 pr-4 font-medium">Current Value</th>
                        <th className="py-2 pr-4 font-medium">Target Standard Limit</th>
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

          {/* 5. All Details Read from Uploaded Files */}
          {report.extractedDetails && report.extractedDetails.length > 0 && (
            <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                    Details Read from Your Uploaded Files &amp; Data
                  </h3>
                  <p className={`text-xs ${surface.textMuted}`}>
                    Every measurement, test value, reference number, and specification detected.
                  </p>
                </div>
                <span className={`text-xs tabular-nums ${surface.textMuted}`}>
                  {report.extractedDetails.length} item{report.extractedDetails.length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {report.extractedDetails.map((detail, idx) => (
                  <div
                    key={`${detail.label}-${idx}`}
                    className={`p-3.5 app-radius-sm border space-y-1 ${surface.border} ${surface.panelMuted}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-[11px] font-medium uppercase tracking-wide ${surface.textMuted}`}>
                        {detail.label}
                      </span>
                      {detail.source && (
                        <span
                          className={`text-[10px] truncate max-w-[120px] ${surface.textMuted}`}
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

          {/* 6. Parameter Comparison Table */}
          {displayedChecks.length > 0 && (
            <section className={`p-6 app-radius space-y-4 ${surface.panel}`}>
              <div className="space-y-0.5">
                <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                  Your Details vs. {selectedState} · {selectedBoardLabel} Limits
                </h3>
                <p className={`text-xs ${surface.textMuted}`}>
                  Direct comparison used to determine eligibility and calculate your NOC percentage.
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
                    {displayedChecks.map((item, idx) => {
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
                            <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${tone.text}`}>
                              {tone.icon}
                              <span>{tone.label}</span>
                            </span>
                          </td>
                          <td className={`py-3 text-xs ${surface.textMuted}`}>{item.reference}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* 7. Checkable Revision Sheet & Pre-Filing Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <section className={`lg:col-span-7 p-6 app-radius space-y-4 ${surface.panel}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                  Suggested Modifications Checklist
                </h3>
                {report.suggestions.length > 0 && (
                  <span className={`text-xs tabular-nums ${surface.textMuted}`}>
                    {appliedFixes.length} / {report.suggestions.length} done
                  </span>
                )}
              </div>
              {report.suggestions.length === 0 ? (
                <p className={`text-sm ${surface.textMuted}`}>
                  No mandatory modifications suggested based on the provided values.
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
                            aria-label={checked ? 'Unmark fix complete' : 'Mark fix complete'}
                            className={`no-print mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                              checked ? 'accent-bg border-transparent' : surface.border
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </button>
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div
                              className={`text-sm font-semibold ${
                                checked ? `line-through ${surface.textMuted}` : surface.textPrimary
                              }`}
                            >
                              {sug.field}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              <div>
                                <span className={`block ${surface.textMuted}`}>Current</span>
                                <span className={`tabular-nums ${surface.textSecondary}`}>{sug.currentValue}</span>
                              </div>
                              <div>
                                <span className="block accent-text font-medium">Recommended</span>
                                <span className={`tabular-nums font-medium ${surface.textPrimary}`}>
                                  {sug.suggestedModification}
                                </span>
                              </div>
                            </div>
                            <p className={`text-xs pt-1 border-t ${surface.border} ${surface.textMuted}`}>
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

            <section className={`lg:col-span-5 p-6 app-radius space-y-3 ${surface.panel}`}>
              <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                Pre-Filing Document Checklist
              </h3>
              <ul className="space-y-2.5 text-sm">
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
          </div>

          {/* 8. Official Government Authority Limits Reference */}
          <section className={`p-6 app-radius space-y-5 ${surface.panel}`}>
            <div className="space-y-0.5">
              <h3 className={`font-display text-lg font-semibold ${surface.textPrimary}`}>
                Official Government Limits &amp; Issuing Authorities ({selectedState})
              </h3>
              <p className={`text-xs ${surface.textMuted}`}>
                Statutory thresholds referenced for this NOC eligibility check and percentage score.
              </p>
            </div>
            <div className="space-y-5">
              {activeAuthorityGroups.map((group) => (
                <div key={group.key} className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {deptMeta(group.key).icon}
                    <span className={`text-sm font-semibold ${surface.textPrimary}`}>
                      {deptMeta(group.key).title}
                    </span>
                    <span className={`text-xs ${surface.textMuted}`}>
                      — {group.authority}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className={`border-b ${surface.border} ${surface.textMuted}`}>
                          <th className="py-2 pr-4 font-medium w-[24%]">Parameter</th>
                          <th className="py-2 pr-4 font-medium w-[52%]">Official Limit</th>
                          <th className="py-2 font-medium w-[24%]">Act / Code</th>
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
                            <td className={`py-2 ${surface.textMuted}`}>{lim.reference}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {strictReportPortals.length > 0 && (
            <section className={`p-5 app-radius space-y-2.5 ${surface.panel}`}>
              <h3 className={`text-xs font-semibold ${surface.textPrimary}`}>
                Official Portal{strictReportPortals.length > 1 ? 's' : ''} ({selectedState} · {selectedBoardLabel})
              </h3>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {strictReportPortals.map((portal) => (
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
