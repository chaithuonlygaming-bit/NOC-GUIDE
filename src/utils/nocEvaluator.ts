import type {
  ComplianceCheckItem,
  ComplianceFlawItem,
  ComplianceReport,
  ComplianceSuggestionItem,
  DepartmentNocVerdict,
  DocumentDetailField,
  DrawingDetailField,
  DrawingDimensionCheck,
  DrawingErrorItem,
  DrawingReviewReport,
  NocDomain,
} from '../types.ts';

export interface EvaluatorFileInfo {
  fileName: string;
  mimeType: string;
  sizeBytes?: number;
  textSnippet?: string;
  dimensions?: string;
  pageCount?: number | null;
}

export interface EvaluatorInput {
  domain: NocDomain;
  jurisdiction: string;
  projectName?: string;
  projectType?: string;
  submittedData?: string;
  files: EvaluatorFileInfo[];
}

export interface NocScoreResult {
  nocPercentage: number;
  nocChanceLabel: string;
  potentialPercentageAfterFixes: number;
  scoreBreakdown: string;
  departmentPercentages: Record<'fire' | 'environment' | 'pcb', number | undefined>;
}

function classifyCheckDepartment(check: ComplianceCheckItem): 'fire' | 'environment' | 'pcb' | null {
  const hay = `${check.parameter} ${check.reference}`.toLowerCase();
  if (
    /nbc|fire|stair|setback|driveway|sprinkler|hydrant|pump|terrace\s*tank|ug\s*tank|underground.*tank|corridor|approach\s*road|exit|smoke|alarm/.test(
      hay
    )
  ) {
    return 'fire';
  }
  if (
    /eia|moefcc|seiaa|parivesh|green\s*belt|landscape|stp\b|sewage|rainwater|rwh|built[\s\-]*up|solid\s*waste|owc|solar|ecbc|item\s*8/.test(
      hay
    )
  ) {
    return 'environment';
  }
  if (
    /pcb|cpcb|spcb|epa\s*1986|schedule\s*vi|\bph\b|\bbod\b|\bcod\b|\btss\b|\btds\b|oil\s*(?:&|and)\s*grease|etp\b|zld\b|stack|dg\s*set|acoustic|noise|pm\s*10|pm\s*2\.5|hazardous|naaqs|category|cte|cto|effluent|emission/.test(
      hay
    )
  ) {
    return 'pcb';
  }
  return null;
}

function scoreChecksList(
  list: ComplianceCheckItem[],
  highFlawPenalty = 0
): { pct: number; passed: number; gaps: number; review: number; missing: number } {
  let weightedSum = 0;
  let totalWeight = 0;
  let passed = 0;
  let gaps = 0;
  let review = 0;
  let missing = 0;

  for (const item of list) {
    if (item.status === 'Compliant') {
      weightedSum += 100 * 1.0;
      totalWeight += 1.0;
      passed++;
    } else if (item.status === 'Review') {
      weightedSum += 60 * 0.85;
      totalWeight += 0.85;
      review++;
    } else if (item.status === 'Missing') {
      weightedSum += 32 * 0.65;
      totalWeight += 0.65;
      missing++;
    } else {
      // Gap against official government authority limit
      weightedSum += 0 * 1.25;
      totalWeight += 1.25;
      gaps++;
    }
  }

  if (totalWeight <= 0) {
    return { pct: 35, passed: 0, gaps: 0, review: 0, missing: 0 };
  }

  const raw = weightedSum / totalWeight - highFlawPenalty;
  // Keep within realistic bounds: 5% minimum to 96% maximum (final approval depends on physical inspection)
  const clamped = Math.round(Math.max(5, Math.min(96, raw)));
  return { pct: clamped, passed, gaps, review, missing };
}

/**
 * Calculates a mathematically consistent NOC approval percentage (5%–96%)
 * directly from government authority limit checks and high-priority flaws.
 */
export function computeNocPredictionScore(
  checks: ComplianceCheckItem[],
  departmentVerdicts: DepartmentNocVerdict[] = [],
  flaws: ComplianceFlawItem[] = [],
  fallbackVerdict?: ComplianceReport['nocVerdict']
): NocScoreResult {
  const highFlaws = flaws.filter((f) => f.severity === 'High').length;
  // Mild penalty only when extra high flaws exist beyond already-counted gap rows
  const gapCount = checks.filter((c) => c.status === 'Gap').length;
  const extraHighFlaws = Math.max(0, highFlaws - gapCount);
  const flawPenalty = Math.min(18, extraHighFlaws * 6);

  let overallPct: number;
  let passed = 0;
  let gaps = 0;
  let review = 0;
  let missing = 0;

  if (checks.length > 0) {
    const scored = scoreChecksList(checks, flawPenalty);
    overallPct = scored.pct;
    passed = scored.passed;
    gaps = scored.gaps;
    review = scored.review;
    missing = scored.missing;
  } else {
    overallPct =
      fallbackVerdict === 'Likely Eligible'
        ? 86
        : fallbackVerdict === 'Not Eligible Yet'
          ? 24
          : 48;
  }

  // Slight alignment with explicit verdict so text & percentage never contradict each other
  if (fallbackVerdict === 'Likely Eligible' && gaps === 0 && overallPct < 78) {
    overallPct = 82;
  } else if (fallbackVerdict === 'Not Eligible Yet' && overallPct > 45) {
    overallPct = 42;
  } else if (fallbackVerdict === 'Needs Improvements' && gaps > 0 && overallPct > 78) {
    overallPct = 74;
  }

  const nocChanceLabel =
    overallPct >= 80
      ? 'Very High Chance'
      : overallPct >= 60
        ? 'Moderate-High Chance'
        : overallPct >= 40
          ? 'Conditional Chance'
          : 'Low Chance — Fix Gaps First';

  // Estimate achievable NOC percentage if flagged gaps are fixed (remaining Review/Missing still capped realistically)
  const potentialAfter =
    gaps > 0 || missing > 0
      ? Math.round(
          Math.min(
            96,
            Math.max(
              overallPct,
              scoreChecksList(
                checks.map((c) =>
                  c.status === 'Gap' || c.status === 'Missing'
                    ? { ...c, status: 'Compliant' as const }
                    : c
                ),
                0
              ).pct
            )
          )
        )
      : overallPct;

  const scoreBreakdown =
    checks.length > 0
      ? `Based on ${checks.length} government limit check${checks.length > 1 ? 's' : ''}: ${passed} Passed (100% wt), ${review} Review (60% wt), ${missing} Missing (32% wt), ${gaps} Gap${gaps !== 1 ? 's' : ''} (0% wt)`
      : 'Preliminary estimate based on uploaded file details against baseline government limits.';

  const deptBuckets: Record<'fire' | 'environment' | 'pcb', ComplianceCheckItem[]> = {
    fire: [],
    environment: [],
    pcb: [],
  };
  for (const c of checks) {
    const dept = classifyCheckDepartment(c);
    if (dept) deptBuckets[dept].push(c);
  }

  const departmentPercentages: Record<'fire' | 'environment' | 'pcb', number | undefined> = {
    fire: undefined,
    environment: undefined,
    pcb: undefined,
  };

  for (const dept of ['fire', 'environment', 'pcb'] as const) {
    const bucket = deptBuckets[dept];
    const dv = departmentVerdicts.find((d) => d.department === dept);
    if (bucket.length > 0) {
      let dp = scoreChecksList(bucket, 0).pct;
      if (dv?.verdict === 'Likely Eligible' && bucket.every((b) => b.status !== 'Gap') && dp < 78) {
        dp = 84;
      } else if (dv?.verdict === 'Not Eligible Yet' && dp > 45) {
        dp = 40;
      }
      departmentPercentages[dept] = dp;
    } else if (dv) {
      departmentPercentages[dept] =
        dv.verdict === 'Likely Eligible'
          ? 84
          : dv.verdict === 'Not Eligible Yet'
            ? 28
            : dv.verdict === 'Needs Improvements'
              ? 54
              : 32;
    }
  }

  return {
    nocPercentage: overallPct,
    nocChanceLabel,
    potentialPercentageAfterFixes: potentialAfter,
    scoreBreakdown,
    departmentPercentages,
  };
}

/**
 * Estimates the exact overall NOC percentage gain if a single flagged check is upgraded to Compliant.
 */
export function calculateCheckGainPct(
  checks: ComplianceCheckItem[],
  checkIndex: number,
  flaws: ComplianceFlawItem[] = [],
  departmentVerdicts: DepartmentNocVerdict[] = [],
  fallbackVerdict?: ComplianceReport['nocVerdict']
): number {
  const target = checks[checkIndex];
  if (!target || target.status === 'Compliant') return 0;
  const current = computeNocPredictionScore(checks, departmentVerdicts, flaws, fallbackVerdict).nocPercentage;
  const upgraded = checks.map((c, idx) =>
    idx === checkIndex ? { ...c, status: 'Compliant' as const } : c
  );
  const next = computeNocPredictionScore(upgraded, departmentVerdicts, flaws, fallbackVerdict).nocPercentage;
  return Math.max(0, next - current);
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Uploaded';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function decodeBase64ToBytes(dataBase64: string, maxBytes = 5 * 1024 * 1024): Uint8Array | null {
  try {
    const clean = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    const sample = clean.slice(0, Math.ceil((maxBytes * 4) / 3));
    const binStr = globalThis.atob(sample);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) {
      bytes[i] = binStr.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function unescapePdfString(raw: string): string {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, ' ')
    .replace(/\\t/g, ' ')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}

/**
 * Safely extracts readable text from PDF streams, plain text, CSV, JSON, SVG, DXF, or binary strings.
 * Works identically in both browser and Node.js without external libraries.
 */
export function extractReadableTextFromBase64(dataBase64: string, mimeType: string, fileName = ''): string {
  if (!dataBase64) return '';
  const bytes = decodeBase64ToBytes(dataBase64);
  if (!bytes || bytes.length === 0) return '';

  const lowerName = fileName.toLowerCase();
  const isTextLike =
    mimeType.startsWith('text/') ||
    mimeType === 'application/json' ||
    mimeType === 'application/xml' ||
    mimeType === 'image/svg+xml' ||
    /\.(txt|csv|tsv|json|xml|md|log|dxf|svg|html|htm|ini|cfg)$/.test(lowerName);

  if (isTextLike) {
    try {
      const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      return decoded.replace(/\u0000/g, '').trim().slice(0, 60000);
    } catch {
      // Fall through to latin1 scan
    }
  }

  let latin = '';
  try {
    latin = new TextDecoder('latin1').decode(bytes);
  } catch {
    return '';
  }

  const parts: string[] = [];
  if (mimeType === 'application/pdf' || lowerName.endsWith('.pdf')) {
    // Extract literal strings used in PDF Tj operators
    const parenRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g;
    let m: RegExpExecArray | null;
    while ((m = parenRegex.exec(latin)) !== null && parts.length < 3000) {
      const txt = unescapePdfString(m[1]).trim();
      if (txt.length >= 2 && /[A-Za-z0-9]/.test(txt)) parts.push(txt);
    }
    // Extract literal strings inside PDF TJ array operators: [(Hello) -20 (World)] TJ
    const tjArrayRegex = /\[((?:[^\]\\]|\\.)*)\]\s*TJ/g;
    while ((m = tjArrayRegex.exec(latin)) !== null && parts.length < 3500) {
      const inner = m[1];
      const strRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
      let sm: RegExpExecArray | null;
      const chunks: string[] = [];
      while ((sm = strRe.exec(inner)) !== null) {
        const chunk = unescapePdfString(sm[1]);
        if (chunk) chunks.push(chunk);
      }
      const joined = chunks.join('').replace(/\s+/g, ' ').trim();
      if (joined.length >= 2 && /[A-Za-z0-9]/.test(joined)) parts.push(joined);
    }
    if (parts.length < 10) {
      // Also pull generic parenthesized PDF text segments
      const genericRegex = /\(([^()\\]{3,140}(?:\\.[^()\\]{0,80})*)\)/g;
      while ((m = genericRegex.exec(latin)) !== null && parts.length < 1500) {
        const txt = unescapePdfString(m[1]).trim();
        if (/^[A-Za-z0-9\s.,:;/%()°'"_+\-\u00b0]+$/.test(txt) && /[A-Za-z]{2,}/.test(txt)) {
          parts.push(txt);
        }
      }
    }
    if (parts.length > 0) {
      return Array.from(new Set(parts)).join(' \n').slice(0, 60000);
    }
  }

  // Generic readable ASCII extraction (helpful for DOC/XLS/other metadata)
  const asciiMatches = latin.match(/[A-Za-z0-9][A-Za-z0-9\s.,:;/%()+\-]{6,100}/g) ?? [];
  const filtered = asciiMatches
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => !/^(obj|endobj|stream|endstream|xref|trailer|startxref|Filter|FlateDecode|Length)/i.test(s));
  return Array.from(new Set(filtered)).slice(0, 600).join('\n').slice(0, 20000);
}

function parseNumber(text: string, patterns: RegExp[]): number | null {
  for (const re of patterns) {
    const match = text.match(re);
    if (match && match[1]) {
      const cleaned = match[1].replace(/,/g, '').trim();
      const val = Number.parseFloat(cleaned);
      if (Number.isFinite(val)) return val;
    }
  }
  return null;
}

function extractKeyValuePairs(text: string, source: string): DocumentDetailField[] {
  const details: DocumentDetailField[] = [];
  const seen = new Set<string>();
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 3 && l.length <= 220);

  for (const line of lines) {
    const idx = line.indexOf(':');
    if (idx > 1 && idx < 50) {
      const label = line.slice(0, idx).replace(/^[-•*\d.)\s]+/, '').trim();
      const value = line.slice(idx + 1).trim();
      if (label.length >= 2 && value.length >= 1) {
        const key = `${label.toLowerCase()}|${value.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          details.push({ label, value, source });
        }
      }
    }
    if (details.length >= 30) break;
  }
  return details;
}

interface ParsedMetrics {
  heightM: number | null;
  builtUpSqm: number | null;
  plotSqm: number | null;
  floorAreaSqm: number | null;
  stairCount: number | null;
  stairWidthM: number | null;
  frontSetbackM: number | null;
  sideSetbackM: number | null;
  rearSetbackM: number | null;
  ugTankL: number | null;
  terraceTankL: number | null;
  hasSprinklers: boolean | null;
  hasStandbyPump: boolean | null;
  greenBeltPct: number | null;
  stpKld: number | null;
  wastewaterKld: number | null;
  rwhPits: number | null;
  ph: number | null;
  bod: number | null;
  cod: number | null;
  tss: number | null;
  oilGrease: number | null;
  etpKld: number | null;
  dgKva: number | null;
  stackHeightM: number | null;
  hasAcoustic: boolean | null;
  openHazWaste: boolean;
  roadWidthM: number | null;
  corridorWidthM: number | null;
  tds: number | null;
  noiseDb: number | null;
  pm10: number | null;
  pm25: number | null;
  processWastewaterKld: number | null;
  industryCategory: string | null;
  mentionsFire: boolean;
  mentionsEnv: boolean;
  mentionsPcb: boolean;
}

function parseMetrics(text: string): ParsedMetrics {
  const lower = text.toLowerCase();
  const heightM = parseNumber(text, [
    /building\s*height\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:m|meter|metre|mtrs?)/i,
    /height\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:m|meter|metre|mtrs?)/i,
  ]);
  const builtUpSqm = parseNumber(text, [
    /(?:total\s*)?built[\s\-]*up\s*area\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)\s*(?:sq\.?\s*m|sqm|m2|m²)?/i,
    /bua\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)\s*(?:sq\.?\s*m|sqm|m2|m²)?/i,
  ]);
  const plotSqm = parseNumber(text, [
    /plot\s*area\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)\s*(?:sq\.?\s*m|sqm|m2|m²)?/i,
    /site\s*area\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)\s*(?:sq\.?\s*m|sqm|m2|m²)?/i,
  ]);
  const floorAreaSqm = parseNumber(text, [
    /floor\s*area(?:\s*per\s*floor)?\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)/i,
  ]);
  const stairCount = parseNumber(text, [
    /staircases?\s*[:=\-]?\s*(\d+)\s*(?:staircase|stair|no\.?|nos?\.?|\()/i,
    /(\d+)\s*staircases?/i,
  ]);
  const stairWidthM = parseNumber(text, [
    /stair(?:case)?\s*(?:width|of)?[^.\n]{0,25}?(\d+(?:\.\d+)?)\s*(?:m|meter|metre|mtrs?)\s*(?:width|wide)?/i,
    /width[^.\n]{0,15}?(\d+(?:\.\d+)?)\s*m/i,
  ]);
  const frontSetbackM = parseNumber(text, [/front\s*(?:setback)?\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*m/i]);
  const sideSetbackM = parseNumber(text, [/sides?\s*(?:setback)?\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*m/i]);
  const rearSetbackM = parseNumber(text, [/rear\s*(?:setback)?\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*m/i]);
  const ugTankL = parseNumber(text, [
    /(?:underground|ug|static)\s*(?:fire\s*)?(?:water\s*)?tank\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)\s*(?:l|liters?|litres?)/i,
    /fire\s*water\s*tank\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)\s*(?:l|liters?|litres?)/i,
  ]);
  const terraceTankL = parseNumber(text, [
    /(?:overhead|terrace)\s*(?:fire\s*)?(?:water\s*)?tank\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)\s*(?:l|liters?|litres?)/i,
  ]);

  let hasSprinklers: boolean | null = null;
  if (/no\s+(?:automatic\s+)?sprinkler|sprinklers?\s*[:=\-]?\s*no\b|not\s+provided.*sprinkler/i.test(text)) {
    hasSprinklers = false;
  } else if (/sprinklers?\s*[:=\-]?\s*yes\b|automatic\s+sprinklers?\s+(?:provided|installed)/i.test(text)) {
    hasSprinklers = true;
  }

  let hasStandbyPump: boolean | null = null;
  if (/no\s+standby\s+diesel|standby.*not\s+(?:mentioned|provided)/i.test(text)) {
    hasStandbyPump = false;
  } else if (/standby\s+diesel\s+pump\s*(?:provided|installed|:?\s*yes)/i.test(text)) {
    hasStandbyPump = true;
  }

  const greenBeltPct = parseNumber(text, [
    /green\s*belt[^.\n]{0,40}?(\d+(?:\.\d+)?)\s*%/i,
    /landscape[^.\n]{0,40}?(\d+(?:\.\d+)?)\s*%/i,
  ]);
  const stpKld = parseNumber(text, [/stp\s*(?:capacity)?(?:\s*proposed)?\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)\s*kld/i]);
  const wastewaterKld = parseNumber(text, [
    /(?:wastewater|sewage)\s*(?:generation|effluent)?\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)\s*kld/i,
  ]);
  const rwhPits = parseNumber(text, [
    /rainwater\s*harvesting\s*[:=\-]?\s*(\d+)\s*(?:recharge\s*)?pits?/i,
    /(\d+)\s*recharge\s*pits?/i,
  ]);

  const ph = parseNumber(text, [/\bpH\s*[:=\-]?\s*(\d+(?:\.\d+)?)/i]);
  const bod = parseNumber(text, [/\bBOD\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:mg\/l)?/i]);
  const cod = parseNumber(text, [/\bCOD\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:mg\/l)?/i]);
  const tss = parseNumber(text, [/\bTSS\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:mg\/l)?/i]);
  const oilGrease = parseNumber(text, [
    /oil\s*(?:&|and)\s*grease\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:mg\/l)?/i,
  ]);
  const etpKld = parseNumber(text, [/etp\s*(?:capacity)?\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)\s*kld/i]);
  const dgKva = parseNumber(text, [/(?:dg\s*set|diesel\s*generator)[^.\n]{0,25}?([\d,]+(?:\.\d+)?)\s*kva/i]);
  const stackHeightM = parseNumber(text, [/stack\s*height\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*m/i]);

  let hasAcoustic: boolean | null = null;
  if (/acoustic\s+enclosure[^.\n]{0,25}(?:not\s+installed|no\b|missing)/i.test(text)) {
    hasAcoustic = false;
  } else if (/with\s+acoustic\s+enclosure|acoustic\s+enclosure[^.\n]{0,20}(?:installed|provided|yes)/i.test(text)) {
    hasAcoustic = true;
  }

  const openHazWaste = /open\s+drums|hazardous\s+waste[^.\n]{0,30}open/i.test(text);
  const roadWidthM = parseNumber(text, [
    /(?:approach\s*)?road\s*width\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:m|meter|metre|mtrs?)/i,
    /abutting\s*road\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*m/i,
  ]);
  const corridorWidthM = parseNumber(text, [
    /corridor\s*(?:width)?\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:m|meter|metre|mtrs?)/i,
    /exit\s*passage\s*(?:width)?\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*m/i,
  ]);
  const tds = parseNumber(text, [/\bTDS\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)\s*(?:mg\/l|ppm)?/i]);
  const noiseDb = parseNumber(text, [/\bnoise(?:\s*level)?\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*dB/i]);
  const pm10 = parseNumber(text, [/\bPM\s*10\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:µg|ug|mg)/i]);
  const pm25 = parseNumber(text, [/\bPM\s*2\.5\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:µg|ug|mg)/i]);
  const processWastewaterKld = parseNumber(text, [
    /process\s*(?:wastewater|effluent)\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)\s*kld/i,
  ]);
  const catMatch = text.match(/\b(red|orange|green|white)\s*category\b/i);
  const industryCategory = catMatch ? catMatch[1][0].toUpperCase() + catMatch[1].slice(1).toLowerCase() : null;

  return {
    heightM,
    builtUpSqm,
    plotSqm,
    floorAreaSqm,
    stairCount,
    stairWidthM,
    frontSetbackM,
    sideSetbackM,
    rearSetbackM,
    ugTankL,
    terraceTankL,
    hasSprinklers,
    hasStandbyPump,
    greenBeltPct,
    stpKld,
    wastewaterKld,
    rwhPits,
    ph,
    bod,
    cod,
    tss,
    oilGrease,
    etpKld,
    dgKva,
    stackHeightM,
    hasAcoustic,
    openHazWaste,
    roadWidthM,
    corridorWidthM,
    tds,
    noiseDb,
    pm10,
    pm25,
    processWastewaterKld,
    industryCategory,
    mentionsFire:
      heightM !== null ||
      stairCount !== null ||
      stairWidthM !== null ||
      ugTankL !== null ||
      terraceTankL !== null ||
      /fire|staircase|hydrant|sprinkler|setback|noc/i.test(lower),
    mentionsEnv:
      builtUpSqm !== null ||
      greenBeltPct !== null ||
      stpKld !== null ||
      rwhPits !== null ||
      /environment|eia|seiaa|parivesh|green\s*belt|stp|rainwater|solid\s*waste|township/i.test(lower),
    mentionsPcb:
      ph !== null ||
      bod !== null ||
      cod !== null ||
      tss !== null ||
      oilGrease !== null ||
      etpKld !== null ||
      dgKva !== null ||
      /pcb|cpcb|spcb|effluent|etp|zld|bod|cod|tss|electroplating|dyeing|emission|stack|cte|cto|pollution|hazardous/i.test(lower),
  };
}

export function buildFallbackComplianceReport(input: EvaluatorInput): ComplianceReport {
  const jurisdiction = input.jurisdiction?.trim() || 'Telangana';
  const submittedText = (input.submittedData || '').trim();
  const combinedTextParts: string[] = [];
  if (input.projectName) combinedTextParts.push(`Project Name: ${input.projectName}`);
  if (input.projectType) combinedTextParts.push(`Project Type: ${input.projectType}`);
  if (submittedText) combinedTextParts.push(submittedText);
  for (const f of input.files) {
    if (f.textSnippet) combinedTextParts.push(f.textSnippet);
  }
  const combinedText = combinedTextParts.join('\n');
  const metrics = parseMetrics(combinedText);

  const extractedDetails: DocumentDetailField[] = [];
  if (input.projectName) {
    extractedDetails.push({ label: 'Project Name', value: input.projectName, source: 'Form Input' });
  }
  if (input.projectType) {
    extractedDetails.push({ label: 'Building / Industry Type', value: input.projectType, source: 'Form Input' });
  }
  for (const f of input.files) {
    extractedDetails.push({
      label: `Attached File`,
      value: `${f.fileName} (${formatFileSize(f.sizeBytes)}${f.pageCount ? `, ${f.pageCount} page${f.pageCount > 1 ? 's' : ''}` : ''}${f.dimensions ? `, ${f.dimensions}` : ''})`,
      source: f.fileName,
    });
    if (f.textSnippet) {
      extractedDetails.push(...extractKeyValuePairs(f.textSnippet, f.fileName));
    }
  }
  if (submittedText) {
    extractedDetails.push(...extractKeyValuePairs(submittedText, 'Submitted Text'));
  }

  const checks: ComplianceCheckItem[] = [];
  const flaws: ComplianceFlawItem[] = [];
  const suggestions: ComplianceSuggestionItem[] = [];
  const improvements: string[] = [];

  const fireIssues: string[] = [];
  const envIssues: string[] = [];
  const pcbIssues: string[] = [];

  let fireGaps = 0;
  let fireOk = 0;
  let envGaps = 0;
  let envOk = 0;
  let pcbGaps = 0;
  let pcbOk = 0;

  const isHighRise = metrics.heightM !== null && metrics.heightM >= 15;
  const checkFire = input.domain === 'fire' || input.domain === 'all' || metrics.mentionsFire;
  const checkEnv = input.domain === 'environment' || input.domain === 'all' || metrics.mentionsEnv;
  const checkPcb = input.domain === 'pcb' || input.domain === 'all' || metrics.mentionsPcb;

  // --- FIRE SAFETY CHECKS (NBC 2016 Part 4) ---
  if (checkFire) {
    if (metrics.heightM !== null) {
      checks.push({
        parameter: 'Building Height (Fire NOC Trigger)',
        submittedValue: `${metrics.heightM} m`,
        governmentStandard: 'High-rise >= 15 m requires mandatory Fire NOC systems',
        status: isHighRise ? 'Review' : 'Compliant',
        reference: `NBC 2016 Part 4 / ${jurisdiction} Fire Act`,
      });
      if (!isHighRise) fireOk++;
    }

    if (metrics.stairCount !== null) {
      const ok = !isHighRise || metrics.stairCount >= 2;
      checks.push({
        parameter: 'Number of Staircases',
        submittedValue: `${metrics.stairCount}`,
        governmentStandard: isHighRise ? 'Minimum 2 enclosed staircases' : 'Minimum 1–2 based on floor area',
        status: ok ? 'Compliant' : 'Gap',
        reference: 'NBC 2016 Part 4, Clause 4.4.2',
      });
      if (ok) {
        fireOk++;
      } else {
        fireGaps++;
        fireIssues.push(`Only ${metrics.stairCount} staircase found for ${metrics.heightM} m height (need >= 2).`);
        flaws.push({
          issue: 'Insufficient staircases for high-rise building',
          severity: 'High',
          impact: 'Fire Department rejects NOC filing when buildings >= 15 m lack 2 independent enclosed exits.',
        });
        suggestions.push({
          field: 'Staircase Count',
          currentValue: `${metrics.stairCount}`,
          suggestedModification: 'Add a 2nd independent enclosed fire staircase (min 1.5 m wide)',
          rationale: 'Required under NBC 2016 Part 4 Clause 4.4.2 for buildings >= 15 m.',
        });
        improvements.push('Provide at least 2 enclosed fire-rated staircases (minimum 1.5 m wide each) for high-rise egress.');
      }
    }

    if (metrics.stairWidthM !== null) {
      const reqWidth = /hospital|institutional|assembly/i.test(combinedText) ? 2.0 : isHighRise ? 1.5 : 1.25;
      const ok = metrics.stairWidthM >= reqWidth;
      checks.push({
        parameter: 'Staircase Width',
        submittedValue: `${metrics.stairWidthM} m`,
        governmentStandard: `Minimum ${reqWidth} m clear width`,
        status: ok ? 'Compliant' : 'Gap',
        reference: 'NBC 2016 Part 4, Table 3',
      });
      if (ok) {
        fireOk++;
      } else {
        fireGaps++;
        fireIssues.push(`Staircase width ${metrics.stairWidthM} m is below ${reqWidth} m minimum.`);
        flaws.push({
          issue: `Staircase width (${metrics.stairWidthM} m) below government minimum (${reqWidth} m)`,
          severity: 'High',
          impact: 'Non-compliant exit width fails life-safety scrutiny.',
        });
        suggestions.push({
          field: 'Staircase Width',
          currentValue: `${metrics.stairWidthM} m`,
          suggestedModification: `Increase to >= ${reqWidth} m clear width`,
          rationale: `NBC Part 4 requires >= ${reqWidth} m clear exit width for this building class.`,
        });
        improvements.push(`Widen staircase flights/landings from ${metrics.stairWidthM} m to at least ${reqWidth} m.`);
      }
    }

    if (metrics.frontSetbackM !== null || metrics.sideSetbackM !== null || metrics.rearSetbackM !== null) {
      const minSetback = Math.min(
        ...[metrics.frontSetbackM, metrics.sideSetbackM, metrics.rearSetbackM].filter((v): v is number => v !== null)
      );
      const req = isHighRise ? 6.0 : 3.0;
      const ok = minSetback >= req;
      checks.push({
        parameter: 'Open Setback / Fire Tender Driveway',
        submittedValue: `Min ${minSetback} m (F:${metrics.frontSetbackM ?? '—'}m, S:${metrics.sideSetbackM ?? '—'}m, R:${metrics.rearSetbackM ?? '—'}m)`,
        governmentStandard: `Minimum ${req.toFixed(1)} m clear motorable driveway`,
        status: ok ? 'Compliant' : 'Gap',
        reference: `NBC 2016 Part 4, Clause 4.6 / ${jurisdiction}`,
      });
      if (ok) {
        fireOk++;
      } else {
        fireGaps++;
        fireIssues.push(`Minimum setback ${minSetback} m is less than ${req} m fire tender clearance.`);
        flaws.push({
          issue: `Fire tender setback shortfall (${minSetback} m vs ${req} m)`,
          severity: 'High',
          impact: 'Fire tender cannot maneuver around the building during an emergency.',
        });
        suggestions.push({
          field: 'Setbacks / Driveway',
          currentValue: `${minSetback} m`,
          suggestedModification: `Maintain >= ${req} m unobstructed peripheral driveway`,
          rationale: 'NBC Part 4 Clause 4.6 mandates clear fire tender movement around high-rise buildings.',
        });
        improvements.push(`Increase peripheral clear setback/driveway to at least ${req} m on all sides.`);
      }
    }

    if (metrics.ugTankL !== null) {
      const req = isHighRise ? 50000 : 25000;
      const ok = metrics.ugTankL >= req;
      checks.push({
        parameter: 'Underground Fire Water Tank',
        submittedValue: `${metrics.ugTankL.toLocaleString()} L`,
        governmentStandard: `>= ${req.toLocaleString()} L (typically 50,000–1,00,000 L for high-rise)`,
        status: ok ? 'Compliant' : 'Gap',
        reference: 'NBC 2016 Part 4, Table 7',
      });
      if (ok) {
        fireOk++;
      } else {
        fireGaps++;
        fireIssues.push(`Underground fire tank ${metrics.ugTankL.toLocaleString()} L is below ${req.toLocaleString()} L.`);
        suggestions.push({
          field: 'Underground Fire Water Tank',
          currentValue: `${metrics.ugTankL.toLocaleString()} L`,
          suggestedModification: 'Upgrade to >= 50,000–1,00,000 L dedicated static tank',
          rationale: 'NBC Table 7 minimum fire-fighting reserve.',
        });
        improvements.push(`Increase underground static fire water tank capacity from ${metrics.ugTankL.toLocaleString()} L to at least 50,000–1,00,000 L.`);
      }
    }

    if (metrics.hasSprinklers === false && isHighRise) {
      fireGaps++;
      checks.push({
        parameter: 'Automatic Sprinkler System',
        submittedValue: 'Not provided',
        governmentStandard: 'Mandatory for high-rise buildings >= 15 m & basements > 200 sq.m',
        status: 'Gap',
        reference: 'NBC 2016 Part 4, Table 7 / IS 15105',
      });
      fireIssues.push('Automatic sprinkler system is missing.');
      improvements.push('Install automatic sprinkler system across all floors/basements as per IS 15105.');
    } else if (metrics.hasSprinklers === true) {
      fireOk++;
      checks.push({
        parameter: 'Automatic Sprinkler System',
        submittedValue: 'Provided',
        governmentStandard: 'Mandatory for high-rise >= 15 m',
        status: 'Compliant',
        reference: 'NBC 2016 Part 4 / IS 15105',
      });
    }

    if (metrics.terraceTankL !== null) {
      const req = isHighRise ? 10000 : 5000;
      const ok = metrics.terraceTankL >= req;
      checks.push({
        parameter: 'Overhead Terrace Fire Tank',
        submittedValue: `${metrics.terraceTankL.toLocaleString()} L`,
        governmentStandard: `Minimum ${req.toLocaleString()} L dedicated terrace tank`,
        status: ok ? 'Compliant' : 'Gap',
        reference: 'NBC 2016 Part 4, Table 7',
      });
      if (ok) {
        fireOk++;
      } else {
        fireGaps++;
        fireIssues.push(`Terrace fire tank ${metrics.terraceTankL.toLocaleString()} L is below ${req.toLocaleString()} L.`);
        suggestions.push({
          field: 'Overhead Terrace Fire Tank',
          currentValue: `${metrics.terraceTankL.toLocaleString()} L`,
          suggestedModification: `Upgrade to >= ${req.toLocaleString()} L (10,000–25,000 L for high-rise)`,
          rationale: 'NBC 2016 Part 4 Table 7 requires adequate dedicated down-comer/wet-riser reserve.',
        });
        improvements.push(`Increase overhead terrace fire tank from ${metrics.terraceTankL.toLocaleString()} L to at least ${req.toLocaleString()} L.`);
      }
    }

    if (metrics.corridorWidthM !== null) {
      const req = /hospital|institutional|assembly/i.test(combinedText) ? 2.0 : isHighRise ? 1.5 : 1.25;
      const ok = metrics.corridorWidthM >= req;
      checks.push({
        parameter: 'Corridor / Exit Passage Width',
        submittedValue: `${metrics.corridorWidthM} m`,
        governmentStandard: `Minimum ${req} m clear width`,
        status: ok ? 'Compliant' : 'Gap',
        reference: 'NBC 2016 Part 4, Clause 4.4',
      });
      if (ok) fireOk++;
      else {
        fireGaps++;
        fireIssues.push(`Corridor width ${metrics.corridorWidthM} m is below ${req} m minimum.`);
        improvements.push(`Widen main exit corridor from ${metrics.corridorWidthM} m to at least ${req} m.`);
      }
    }

    if (metrics.roadWidthM !== null) {
      const req = isHighRise ? 12 : 9;
      const ok = metrics.roadWidthM >= req;
      checks.push({
        parameter: 'Approach Road Width',
        submittedValue: `${metrics.roadWidthM} m`,
        governmentStandard: `Typically >= ${req} m for high-rise/commercial access`,
        status: ok ? 'Compliant' : 'Gap',
        reference: `${jurisdiction} Building Bye-Laws / NBC Part 4`,
      });
      if (ok) fireOk++;
      else {
        fireGaps++;
        fireIssues.push(`Approach road width ${metrics.roadWidthM} m is below typical ${req} m requirement.`);
        improvements.push(`Verify permissible building height/FSI against the ${metrics.roadWidthM} m approach road under ${jurisdiction} bye-laws.`);
      }
    }

    if (metrics.hasStandbyPump === false) {
      fireGaps++;
      checks.push({
        parameter: 'Standby Diesel Fire Pump',
        submittedValue: 'Not mentioned',
        governmentStandard: '1 electric main + 1 standby diesel + 1 jockey pump',
        status: 'Gap',
        reference: 'NBC 2016 Part 4, Table 7 / IS 12469',
      });
      fireIssues.push('Standby diesel fire pump missing.');
      improvements.push('Add a standby diesel engine fire pump matching main pump capacity plus jockey pump.');
    }
  }

  // --- ENVIRONMENT CLEARANCE CHECKS (MoEFCC EIA 2006) ---
  if (checkEnv) {
    if (metrics.builtUpSqm !== null) {
      const needsEc = metrics.builtUpSqm >= 20000;
      checks.push({
        parameter: 'Prior EC Built-Up Area Threshold',
        submittedValue: `${metrics.builtUpSqm.toLocaleString()} sq.m`,
        governmentStandard: '>= 20,000 sq.m requires prior Environment Clearance (Item 8a)',
        status: needsEc ? 'Review' : 'Compliant',
        reference: 'MoEFCC EIA Notification 2006',
      });
      if (!needsEc) envOk++;
    }

    if (metrics.greenBeltPct !== null) {
      const req = /industrial|factory|unit|workshop/i.test(combinedText) ? 33 : 15;
      const ok = metrics.greenBeltPct >= req;
      checks.push({
        parameter: 'Green Belt / Landscape Area',
        submittedValue: `${metrics.greenBeltPct}%`,
        governmentStandard: `Minimum ${req}% of total plot area`,
        status: ok ? 'Compliant' : 'Gap',
        reference: 'MoEFCC / SEIAA Standard EC Conditions',
      });
      if (ok) {
        envOk++;
      } else {
        envGaps++;
        envIssues.push(`Green belt ${metrics.greenBeltPct}% is below ${req}% minimum.`);
        flaws.push({
          issue: `Green belt shortfall (${metrics.greenBeltPct}% vs ${req}%)`,
          severity: 'Medium',
          impact: 'SEIAA typically defers EC approval until minimum green belt area is committed.',
        });
        suggestions.push({
          field: 'Green Belt Area',
          currentValue: `${metrics.greenBeltPct}%`,
          suggestedModification: `Increase landscape/green belt to >= ${req}% of plot area`,
          rationale: 'Meets standard MoEFCC/SEIAA green cover condition.',
        });
        improvements.push(`Increase dedicated green belt/landscape area from ${metrics.greenBeltPct}% to at least ${req}%.`);
      }
    }

    if (metrics.stpKld !== null && metrics.wastewaterKld !== null) {
      const ok = metrics.stpKld >= metrics.wastewaterKld;
      checks.push({
        parameter: 'STP Capacity vs. Wastewater Generation',
        submittedValue: `${metrics.stpKld} KLD STP / ${metrics.wastewaterKld} KLD wastewater`,
        governmentStandard: 'STP capacity >= 100% of estimated sewage generation',
        status: ok ? 'Compliant' : 'Gap',
        reference: 'MoEFCC / CPCB EC Guidelines',
      });
      if (ok) {
        envOk++;
      } else {
        envGaps++;
        envIssues.push(`STP capacity (${metrics.stpKld} KLD) is smaller than wastewater (${metrics.wastewaterKld} KLD).`);
        suggestions.push({
          field: 'STP Capacity',
          currentValue: `${metrics.stpKld} KLD`,
          suggestedModification: `Upgrade to >= ${Math.ceil(metrics.wastewaterKld * 1.1)} KLD`,
          rationale: 'Must handle 100% of sewage generation with peak buffer.',
        });
        improvements.push(`Increase proposed STP capacity from ${metrics.stpKld} KLD to at least ${Math.ceil(metrics.wastewaterKld * 1.1)} KLD.`);
      }
    }

    if (metrics.rwhPits !== null) {
      const req = metrics.plotSqm ? Math.max(2, Math.ceil(metrics.plotSqm / 500)) : 2;
      const ok = metrics.rwhPits >= req;
      checks.push({
        parameter: 'Rainwater Harvesting Recharge Pits',
        submittedValue: `${metrics.rwhPits} pit${metrics.rwhPits > 1 ? 's' : ''}`,
        governmentStandard: `Typically >= ${req} pits (~1 per 500 sq.m plot/roof area)`,
        status: ok ? 'Compliant' : 'Gap',
        reference: 'MoEFCC / Model Building Bye-Laws 2016',
      });
      if (ok) envOk++;
      else {
        envGaps++;
        envIssues.push(`Only ${metrics.rwhPits} RWH pit(s) listed (recommended >= ${req}).`);
        improvements.push(`Add rainwater harvesting recharge pits (at least ${req} pits sized to runoff).`);
      }
    }
  }

  // --- PCB CHECKS (CPCB / EPA 1986 Schedule VI) ---
  if (checkPcb) {
    if (metrics.ph !== null) {
      const ok = metrics.ph >= 5.5 && metrics.ph <= 9.0;
      checks.push({
        parameter: 'Effluent pH',
        submittedValue: `${metrics.ph}`,
        governmentStandard: '5.5 to 9.0',
        status: ok ? 'Compliant' : 'Gap',
        reference: 'EPA 1986 Schedule VI / CPCB',
      });
      if (ok) pcbOk++;
      else {
        pcbGaps++;
        pcbIssues.push(`pH ${metrics.ph} is outside the 5.5–9.0 discharge limit.`);
        improvements.push(`Neutralize effluent pH from ${metrics.ph} to within 5.5–9.0 before discharge.`);
      }
    }

    if (metrics.bod !== null) {
      const ok = metrics.bod <= 30;
      checks.push({
        parameter: 'Effluent BOD (3d at 27°C)',
        submittedValue: `${metrics.bod} mg/L`,
        governmentStandard: '<= 30 mg/L (inland surface water)',
        status: ok ? 'Compliant' : 'Gap',
        reference: 'EPA 1986 Schedule VI / CPCB',
      });
      if (ok) pcbOk++;
      else {
        pcbGaps++;
        pcbIssues.push(`BOD ${metrics.bod} mg/L exceeds 30 mg/L limit.`);
        improvements.push(`Upgrade biological treatment to bring BOD from ${metrics.bod} mg/L down to <= 30 mg/L.`);
      }
    }

    if (metrics.cod !== null) {
      const ok = metrics.cod <= 250;
      checks.push({
        parameter: 'Effluent COD',
        submittedValue: `${metrics.cod} mg/L`,
        governmentStandard: '<= 250 mg/L',
        status: ok ? 'Compliant' : 'Gap',
        reference: 'EPA 1986 Schedule VI / CPCB',
      });
      if (ok) pcbOk++;
      else {
        pcbGaps++;
        pcbIssues.push(`COD ${metrics.cod} mg/L exceeds 250 mg/L limit.`);
        improvements.push(`Add advanced treatment to reduce COD from ${metrics.cod} mg/L to <= 250 mg/L.`);
      }
    }

    if (metrics.tss !== null) {
      const ok = metrics.tss <= 100;
      checks.push({
        parameter: 'Effluent TSS',
        submittedValue: `${metrics.tss} mg/L`,
        governmentStandard: '<= 100 mg/L (inland surface water)',
        status: ok ? 'Compliant' : 'Gap',
        reference: 'EPA 1986 Schedule VI / CPCB',
      });
      if (ok) pcbOk++;
      else {
        pcbGaps++;
        pcbIssues.push(`TSS ${metrics.tss} mg/L exceeds 100 mg/L limit.`);
        improvements.push(`Add settling/filtration stage to lower TSS from ${metrics.tss} mg/L to <= 100 mg/L.`);
      }
    }

    if (metrics.oilGrease !== null) {
      const ok = metrics.oilGrease <= 10;
      checks.push({
        parameter: 'Oil & Grease',
        submittedValue: `${metrics.oilGrease} mg/L`,
        governmentStandard: '<= 10 mg/L',
        status: ok ? 'Compliant' : 'Gap',
        reference: 'EPA 1986 Schedule VI / CPCB',
      });
      if (ok) pcbOk++;
      else {
        pcbGaps++;
        pcbIssues.push(`Oil & Grease ${metrics.oilGrease} mg/L exceeds 10 mg/L limit.`);
        improvements.push(`Install oil-water separator to bring Oil & Grease from ${metrics.oilGrease} mg/L to <= 10 mg/L.`);
      }
    }

    if (metrics.dgKva !== null && metrics.stackHeightM !== null) {
      const requiredAddM = Number((0.2 * Math.sqrt(metrics.dgKva)).toFixed(2));
      const ok = metrics.stackHeightM >= requiredAddM;
      checks.push({
        parameter: `DG Set Stack Height (${metrics.dgKva} kVA)`,
        submittedValue: `${metrics.stackHeightM} m above roof`,
        governmentStandard: `H = roof + 0.2×√(${metrics.dgKva}) = roof + ${requiredAddM} m`,
        status: ok ? 'Compliant' : 'Gap',
        reference: 'EPA 1986 / CPCB DG Set Norms',
      });
      if (ok) pcbOk++;
      else {
        pcbGaps++;
        pcbIssues.push(`DG stack height (${metrics.stackHeightM} m) is below ${requiredAddM} m above roof.`);
        improvements.push(`Raise DG set exhaust stack from ${metrics.stackHeightM} m to at least ${requiredAddM} m above building roof.`);
      }
    }

    if (metrics.hasAcoustic === false) {
      pcbGaps++;
      checks.push({
        parameter: 'DG Set Acoustic Enclosure',
        submittedValue: 'Not installed',
        governmentStandard: 'Mandatory (>= 25 dB(A) insertion loss / <= 75 dB(A) at 1 m)',
        status: 'Gap',
        reference: 'Noise Pollution Rules, 2000 / CPCB',
      });
      pcbIssues.push('DG set lacks mandatory acoustic enclosure.');
      improvements.push('Install CPCB-compliant acoustic enclosure on the DG set.');
    }

    if (metrics.openHazWaste) {
      pcbGaps++;
      checks.push({
        parameter: 'Hazardous Waste Storage',
        submittedValue: 'Open drums reported',
        governmentStandard: 'Covered impervious shed with bunding & TSDF manifest',
        status: 'Gap',
        reference: 'Hazardous & Other Wastes Rules, 2016',
      });
      pcbIssues.push('Hazardous waste stored in open drums instead of covered bunded shed.');
      improvements.push('Move hazardous waste into a covered, labeled, impervious bunded shed with authorized TSDF disposal agreement.');
    }

    if (metrics.tds !== null) {
      const ok = metrics.tds <= 2100;
      checks.push({
        parameter: 'Effluent TDS',
        submittedValue: `${metrics.tds.toLocaleString()} mg/L`,
        governmentStandard: '<= 2,100 mg/L (general discharge baseline)',
        status: ok ? 'Compliant' : 'Gap',
        reference: 'EPA 1986 / CPCB Standards',
      });
      if (ok) pcbOk++;
      else {
        pcbGaps++;
        pcbIssues.push(`TDS ${metrics.tds.toLocaleString()} mg/L exceeds 2,100 mg/L limit.`);
        improvements.push(`Install RO/MEE or ZLD treatment to bring TDS from ${metrics.tds.toLocaleString()} mg/L down to <= 2,100 mg/L.`);
      }
    }

    if (metrics.etpKld !== null && metrics.processWastewaterKld !== null) {
      const ok = metrics.etpKld >= metrics.processWastewaterKld;
      checks.push({
        parameter: 'ETP Capacity vs. Process Wastewater',
        submittedValue: `${metrics.etpKld} KLD ETP / ${metrics.processWastewaterKld} KLD effluent`,
        governmentStandard: 'ETP capacity >= 100% of daily process wastewater',
        status: ok ? 'Compliant' : 'Gap',
        reference: 'CPCB / SPCB CTE & CTO Guidelines',
      });
      if (ok) pcbOk++;
      else {
        pcbGaps++;
        pcbIssues.push(`ETP capacity (${metrics.etpKld} KLD) is below process wastewater (${metrics.processWastewaterKld} KLD).`);
        improvements.push(`Expand ETP capacity from ${metrics.etpKld} KLD to at least ${Math.ceil(metrics.processWastewaterKld * 1.15)} KLD.`);
      }
    }

    if (metrics.noiseDb !== null) {
      const isResidential = /residential|housing|apartment/i.test(combinedText);
      const isCommercial = /commercial|office|mall|arcade/i.test(combinedText);
      const req = isResidential ? 55 : isCommercial ? 65 : 75;
      const ok = metrics.noiseDb <= req;
      checks.push({
        parameter: 'Ambient / DG Noise Level',
        submittedValue: `${metrics.noiseDb} dB(A)`,
        governmentStandard: `<= ${req} dB(A) daytime limit`,
        status: ok ? 'Compliant' : 'Gap',
        reference: 'Noise Pollution Rules, 2000',
      });
      if (ok) pcbOk++;
      else {
        pcbGaps++;
        pcbIssues.push(`Noise level ${metrics.noiseDb} dB(A) exceeds ${req} dB(A) daytime limit.`);
        improvements.push(`Reduce equipment noise from ${metrics.noiseDb} dB(A) to <= ${req} dB(A) using acoustic enclosures/silencers.`);
      }
    }

    if (metrics.pm10 !== null) {
      const ok = metrics.pm10 <= 100;
      checks.push({
        parameter: 'Ambient PM10',
        submittedValue: `${metrics.pm10} µg/m³`,
        governmentStandard: '<= 100 µg/m³ (24-hr NAAQS)',
        status: ok ? 'Compliant' : 'Gap',
        reference: 'CPCB NAAQS 2009',
      });
      if (ok) pcbOk++;
      else {
        pcbGaps++;
        pcbIssues.push(`PM10 (${metrics.pm10} µg/m³) exceeds 100 µg/m³ NAAQS limit.`);
        improvements.push('Add dust suppression, bag filters, or cyclone collectors to bring PM10 <= 100 µg/m³.');
      }
    }

    if (metrics.pm25 !== null) {
      const ok = metrics.pm25 <= 60;
      checks.push({
        parameter: 'Ambient PM2.5',
        submittedValue: `${metrics.pm25} µg/m³`,
        governmentStandard: '<= 60 µg/m³ (24-hr NAAQS)',
        status: ok ? 'Compliant' : 'Gap',
        reference: 'CPCB NAAQS 2009',
      });
      if (ok) pcbOk++;
      else {
        pcbGaps++;
        pcbIssues.push(`PM2.5 (${metrics.pm25} µg/m³) exceeds 60 µg/m³ NAAQS limit.`);
        improvements.push('Upgrade particulate filtration and fugitive dust control to bring PM2.5 <= 60 µg/m³.');
      }
    }

    if (metrics.industryCategory) {
      const isWhite = metrics.industryCategory === 'White';
      checks.push({
        parameter: 'CPCB Industry Category',
        submittedValue: `${metrics.industryCategory} Category`,
        governmentStandard: isWhite
          ? 'White category needs intimation only (exempt from CTE/CTO)'
          : 'Red/Orange/Green require CTE before construction & CTO before operation',
        status: isWhite ? 'Compliant' : 'Review',
        reference: 'CPCB Modified Categorization',
      });
      if (isWhite) pcbOk++;
    }
  }

  // Ensure every submitted file is acknowledged and helpful defaults exist strictly for selected board(s)
  if (checks.length === 0) {
    if (input.domain === 'all' || input.domain === 'fire') {
      checks.push({
        parameter: 'Building Height, Setbacks & Exits',
        submittedValue: 'Provided in submission',
        governmentStandard: '>= 15 m high-rise: 6 m setback, 2 staircases >= 1.5 m, UG tank >= 50,000–1,00,000 L',
        status: 'Missing',
        reference: `${jurisdiction} Fire & Emergency Services · NBC 2016 Part 4`,
      });
    }
    if (input.domain === 'all' || input.domain === 'environment') {
      checks.push({
        parameter: 'Built-Up Area, Green Belt & STP',
        submittedValue: 'Provided in submission',
        governmentStandard: '>= 20,000 sq.m needs EC; green belt >= 15% (33% industrial); STP >= 100% sewage',
        status: 'Missing',
        reference: `SEIAA ${jurisdiction} / MoEFCC · EIA Notification 2006`,
      });
    }
    if (input.domain === 'all' || input.domain === 'pcb') {
      checks.push({
        parameter: 'Effluent & Emission Parameters',
        submittedValue: 'Provided in submission',
        governmentStandard: 'pH 5.5–9.0, BOD <= 30 mg/L, COD <= 250 mg/L, TSS <= 100 mg/L, Oil & Grease <= 10 mg/L',
        status: 'Missing',
        reference: `${jurisdiction} PCB / CPCB · EPA 1986 Schedule VI`,
      });
    }
  }

  const totalGaps = fireGaps + envGaps + pcbGaps;
  const totalOk = fireOk + envOk + pcbOk;

  const nocVerdict: ComplianceReport['nocVerdict'] =
    totalGaps >= 3
      ? 'Not Eligible Yet'
      : totalGaps > 0
        ? 'Needs Improvements'
        : totalOk > 0
          ? 'Likely Eligible'
          : 'Needs Improvements';

  const readinessLevel: ComplianceReport['readinessLevel'] =
    nocVerdict === 'Likely Eligible'
      ? 'Ready for Filing'
      : nocVerdict === 'Not Eligible Yet'
        ? 'Major Gaps Found'
        : 'Needs Revisions';

  const allDepartmentVerdicts: DepartmentNocVerdict[] = [
    {
      department: 'fire',
      verdict:
        fireGaps >= 2
          ? 'Not Eligible Yet'
          : fireGaps > 0
            ? 'Needs Improvements'
            : fireOk > 0
              ? 'Likely Eligible'
              : 'More Details Needed',
      answer:
        fireGaps > 0
          ? `Against ${jurisdiction} Fire Services limits: ${fireIssues.join(' ')}`
          : fireOk > 0
            ? `All readable Fire Safety parameters meet baseline ${jurisdiction} Fire Services limits.`
            : `Add building height, setbacks, staircase count/width, and fire water tank size for a precise ${jurisdiction} Fire NOC score.`,
      topImprovement:
        fireIssues[0] ||
        'Confirm 6 m fire tender setback, 2 staircases >= 1.5 m (for >= 15 m), static fire tank, and automatic sprinklers.',
    },
    {
      department: 'environment',
      verdict:
        envGaps >= 2
          ? 'Not Eligible Yet'
          : envGaps > 0
            ? 'Needs Improvements'
            : envOk > 0
              ? 'Likely Eligible'
              : 'More Details Needed',
      answer:
        envGaps > 0
          ? `Against ${jurisdiction} SEIAA/SEAC limits: ${envIssues.join(' ')}`
          : envOk > 0
            ? `All readable Environment parameters meet baseline ${jurisdiction} SEIAA norms.`
            : `Add built-up area, plot area, green belt %, STP capacity, and RWH pits for a precise ${jurisdiction} EC score.`,
      topImprovement:
        envIssues[0] ||
        'Verify Item 8(a) 20,000 sq.m EC threshold, green belt ratio (>= 15% urban / 33% industrial), and full-capacity STP.',
    },
    {
      department: 'pcb',
      verdict:
        pcbGaps >= 2
          ? 'Not Eligible Yet'
          : pcbGaps > 0
            ? 'Needs Improvements'
            : pcbOk > 0
              ? 'Likely Eligible'
              : 'More Details Needed',
      answer:
        pcbGaps > 0
          ? `Against ${jurisdiction} PCB/SPCB limits: ${pcbIssues.join(' ')}`
          : pcbOk > 0
            ? `All readable effluent/emission parameters meet baseline ${jurisdiction} PCB discharge limits.`
            : `Add industry category, effluent readings (pH, BOD, COD, TSS, O&G), ETP size, and DG stack height for a precise ${jurisdiction} PCB score.`,
      topImprovement:
        pcbIssues[0] ||
        'Confirm Red/Orange/Green/White category, CTE/CTO filing, and discharge compliance.',
    },
  ];
  const departmentVerdicts: DepartmentNocVerdict[] =
    input.domain === 'all'
      ? allDepartmentVerdicts
      : allDepartmentVerdicts.filter((d) => d.department === input.domain);

  const score = computeNocPredictionScore(checks, departmentVerdicts, flaws, nocVerdict);
  const scoredDepartmentVerdicts: DepartmentNocVerdict[] = departmentVerdicts.map((dv) => ({
    ...dv,
    nocPercentage: score.departmentPercentages[dv.department],
  }));

  const fileListLabel = input.files.length > 0 ? input.files.map((f) => f.fileName).join(', ') : 'submitted details';
  const boardBasisLabel =
    input.domain === 'fire'
      ? `${jurisdiction} Fire & Emergency Services`
      : input.domain === 'environment'
        ? `SEIAA ${jurisdiction} (Environment Clearance)`
        : input.domain === 'pcb'
          ? `${jurisdiction} Pollution Control Board (PCB)`
          : `${jurisdiction} Fire Services · SEIAA ${jurisdiction} · ${jurisdiction} PCB`;

  const verdictHeadline =
    nocVerdict === 'Likely Eligible'
      ? `${score.nocPercentage}% NOC Approval Chance — Likely to get ${input.domain === 'all' ? 'NOC' : input.domain.toUpperCase() + ' NOC'} in ${jurisdiction}`
      : nocVerdict === 'Not Eligible Yet'
        ? `${score.nocPercentage}% NOC Approval Chance — ${totalGaps} ${jurisdiction} limit shortfall${totalGaps > 1 ? 's' : ''} found`
        : totalGaps > 0
          ? `${score.nocPercentage}% NOC Approval Chance — Fix ${totalGaps} improvement${totalGaps > 1 ? 's' : ''} to reach ~${score.potentialPercentageAfterFixes}%`
          : `${score.nocPercentage}% Preliminary NOC Readiness for ${jurisdiction}`;

  const verdictExplanation =
    totalGaps > 0
      ? `Based strictly on ${boardBasisLabel} limits, your current predicted approval chance is ${score.nocPercentage}% (${score.nocChanceLabel}) with ${totalGaps} shortfall(s) and ${totalOk} passed parameter(s). Resolving the flagged gaps raises your estimated score to up to ${score.potentialPercentageAfterFixes}%.`
      : totalOk > 0
        ? `Based strictly on ${boardBasisLabel} limits, all ${totalOk} measurable parameter(s) passed — giving an estimated ${score.nocPercentage}% (${score.nocChanceLabel}) chance of NOC approval.`
        : `Your uploaded file(s) (${fileListLabel}) have been evaluated strictly against ${boardBasisLabel} limits, showing a preliminary ${score.nocPercentage}% readiness score. Add key measurements for a sharper exact percentage.`;

  const scopedDefaultImprovements: string[] = [];
  if (input.domain === 'all' || input.domain === 'fire') {
    scopedDefaultImprovements.push(
      `Include ${jurisdiction} Fire water tank capacity, pump rating, staircase widths, and sprinkler coverage details.`
    );
  }
  if (input.domain === 'all' || input.domain === 'environment') {
    scopedDefaultImprovements.push(
      `Attach built-up area statement, green belt layout, STP capacity, and rainwater harvesting details for SEIAA ${jurisdiction}.`
    );
  }
  if (input.domain === 'all' || input.domain === 'pcb') {
    scopedDefaultImprovements.push(
      `Attach latest lab test report for pH, BOD, COD, TSS, and Oil & Grease for ${jurisdiction} PCB filing.`
    );
  }
  scopedDefaultImprovements.push(
    `Keep all approved architectural drawings and site schedules signed by a licensed architect per ${jurisdiction} rules.`
  );

  const scopedChecklist: string[] = [
    `Signed architectural/site drawings compliant with ${jurisdiction} bye-laws`,
    'Structural stability & land ownership/lease documents',
  ];
  if (input.domain === 'all' || input.domain === 'fire') {
    scopedChecklist.push(`${jurisdiction} Fire NOC equipment layout (extinguishers, hydrants, sprinklers, alarms)`);
  }
  if (input.domain === 'all' || input.domain === 'environment') {
    scopedChecklist.push(`SEIAA ${jurisdiction} EMP, green belt layout, STP & rainwater harvesting calculation`);
  }
  if (input.domain === 'all' || input.domain === 'pcb') {
    scopedChecklist.push(`${jurisdiction} PCB CTE/CTO application with process flow, ETP/ZLD plan, and lab reports`);
  }

  return {
    scopeStatus: 'IN_SCOPE',
    domain: input.domain === 'all' ? 'mixed' : input.domain,
    readinessLevel,
    nocVerdict,
    nocPercentage: score.nocPercentage,
    nocChanceLabel: score.nocChanceLabel,
    potentialPercentageAfterFixes: score.potentialPercentageAfterFixes,
    scoreBreakdown: score.scoreBreakdown,
    verdictHeadline,
    verdictExplanation,
    predictionConfidence: totalOk + totalGaps >= 3 ? 'High' : totalOk + totalGaps >= 1 ? 'Medium' : 'Preliminary',
    authorityLimitsBasis: boardBasisLabel,
    improvementsToGetNoc:
      improvements.length > 0 ? improvements.slice(0, 6) : scopedDefaultImprovements,
    departmentVerdicts: scoredDepartmentVerdicts,
    extractedDetails: extractedDetails.slice(0, 40),
    summary: verdictExplanation,
    checks,
    flawsAndChanges: flaws,
    suggestions,
    checklist: scopedChecklist,
    disclaimer: `Preliminary eligibility prediction prepared strictly against ${boardBasisLabel} limits. Always confirm final approval conditions on the official ${jurisdiction} portal.`,
  };
}

function resolveDrawingLocation(
  label: string,
  primaryFileName: string,
  fileNames: string[]
): string {
  const lower = label.toLowerCase();
  const findSheet = (re: RegExp) => fileNames.find((name) => re.test(name.toLowerCase())) || primaryFileName;

  if (/road|approach|access|entry|gate|frontage/.test(lower)) {
    return `${findSheet(/site|key|layout|plot/)} — Site Plan / Key Plan: Front approach road & main entry gate width`;
  }
  if (/setback|open space|margin|driveway|tender|turning/.test(lower)) {
    return `${findSheet(/site|ground|layout|setback/)} — Site Plan & Ground Floor Plan: Perimeter setbacks (front, rear, left & right margins)`;
  }
  if (/stair|exit|corridor|egress|travel|escape|ramp/.test(lower)) {
    return `${findSheet(/floor|plan|stair|section|fire/)} — Typical Floor Plan & Staircase Section: Staircase core, flight width, landings & exit corridors`;
  }
  if (/height|floor|storey|story|high.?rise|parapet/.test(lower)) {
    return `${findSheet(/elev|section|cross/)} — Elevation & Section Drawing: Finished ground level to top habitable terrace / parapet`;
  }
  if (/tank|sump|overhead|oht|ugt|water|pump/.test(lower)) {
    return `${findSheet(/fire|terrace|sump|plumb|service/)} — Fire Layout, Terrace Plan & Sump Detail: Fire water tank, sump & pump room`;
  }
  if (/sprinkler|hydrant|riser|hose|alarm|smoke|detector|extinguish|fire/.test(lower)) {
    return `${findSheet(/fire|mep|service|floor/)} — Fire Protection Layout: Floor-wise sprinkler grid, wet riser shaft, hydrants & detector points`;
  }
  if (/refuge/.test(lower)) {
    return `${findSheet(/floor|refuge|high/)} — Upper Floor Plans (refuge level): Dedicated refuge area & access lobby`;
  }
  if (/green|belt|landscape|tree|plantation|open area/.test(lower)) {
    return `${findSheet(/site|land|green|layout/)} — Site / Landscape Plan: Perimeter green belt strip & open area schedule`;
  }
  if (/built.?up|plot|fsi|far|coverage|area statement/.test(lower)) {
    return `${findSheet(/site|title|area|statement/)} — Title Block & Area Statement Table: Plot area, ground coverage & total built-up area`;
  }
  if (/stp|sewage|sullage|grey.?water|recycl/.test(lower)) {
    return `${findSheet(/stp|util|service|drain|basement/)} — Utility / Services Plan: STP location, capacity label & treated water recycling line`;
  }
  if (/rwh|rain.?water|recharge|pit|harvest/.test(lower)) {
    return `${findSheet(/drain|site|rwh|util/)} — Site Drainage Plan: Rainwater harvesting recharge pits along boundary line`;
  }
  if (/etp|effluent|zld|discharge|outlet|bod|cod|tss|ph\b|oil|grease/.test(lower)) {
    return `${findSheet(/etp|pcb|util|process/)} — Process / ETP-ZLD Layout & Outlet Sampling Point: Treatment units & discharge parameters`;
  }
  if (/stack|chimney|dg\b|generator|exhaust|noise|acoustic|emission|boiler/.test(lower)) {
    return `${findSheet(/elev|util|dg|mep|service/)} — Site Services Plan & Elevation: DG yard, acoustic enclosure & exhaust stack height above roof`;
  }
  if (/parking|ev\b|charging|basement|stilt/.test(lower)) {
    return `${findSheet(/base|stilt|park|ground/)} — Stilt / Basement Floor Plan: Parking bay dimensions, drive aisle & ramp slope`;
  }
  if (/title|scale|north|sign|architect|license|north arrow/.test(lower)) {
    return `${primaryFileName} — Title Block (bottom-right corner): Scale, North arrow, project details & licensed architect signature`;
  }
  return `${primaryFileName} — Plan Schedule / Area Statement & corresponding technical layout sheet`;
}

export function buildFallbackDrawingReport(input: EvaluatorInput): DrawingReviewReport {
  const stateName = input.jurisdiction?.trim() || 'Telangana';
  const fileNames = input.files.map((f) => f.fileName).filter(Boolean);
  const primaryFileName = fileNames[0] || 'Uploaded Drawing';

  const combinedText = [
    input.projectType || '',
    input.submittedData || '',
    ...input.files.map((f) => f.textSnippet || ''),
  ]
    .filter(Boolean)
    .join('\n');

  const comp = buildFallbackComplianceReport({
    ...input,
    submittedData: combinedText,
  });

  const sheetDetails: DrawingDetailField[] = input.files.map((f, idx) => ({
    label: `Sheet ${idx + 1}`,
    value: `${f.fileName} · ${formatFileSize(f.sizeBytes)}${f.pageCount ? ` · ${f.pageCount} page(s)` : ''}${f.dimensions ? ` · ${f.dimensions}` : ''}`,
  }));
  if (comp.extractedDetails) {
    for (const d of comp.extractedDetails.slice(0, 24)) {
      if (d.label !== 'Attached File') {
        sheetDetails.push({ label: d.label, value: d.value });
      }
    }
  }

  const extractedDimensions: DrawingDimensionCheck[] = comp.checks.map((c) => ({
    item: c.parameter,
    valueRead: c.submittedValue,
    stateLimit: c.governmentStandard,
    status:
      c.status === 'Compliant'
        ? 'Within Limit'
        : c.status === 'Gap'
          ? 'Exceeds / Shortfall'
          : c.status === 'Missing'
            ? 'Missing / Unreadable'
            : 'Verify',
    reference: c.reference,
  }));

  const errors: DrawingErrorItem[] = [];
  const seenErrorKeys = new Set<string>();

  for (const s of comp.suggestions) {
    const key = s.field.toLowerCase().trim();
    if (seenErrorKeys.has(key)) continue;
    seenErrorKeys.add(key);
    errors.push({
      severity: 'High',
      fileName: primaryFileName,
      errorTitle: s.field,
      whereItHappened: resolveDrawingLocation(s.field, primaryFileName, fileNames),
      foundValue: s.currentValue,
      requiredStateLimit: `${s.suggestedModification} (${stateName} & Govt Standard)`,
      howToRectify: s.rationale,
    });
  }

  // Ensure every Gap or Missing dimension check also produces a clear, located correction item
  for (const c of comp.checks) {
    if (c.status !== 'Gap' && c.status !== 'Missing') continue;
    const key = c.parameter.toLowerCase().trim();
    if (seenErrorKeys.has(key)) continue;
    seenErrorKeys.add(key);
    errors.push({
      severity: c.status === 'Gap' ? 'High' : 'Medium',
      fileName: primaryFileName,
      errorTitle:
        c.status === 'Gap'
          ? `${c.parameter} — Wrong / Below Standard`
          : `${c.parameter} — Missing on Drawing`,
      whereItHappened: resolveDrawingLocation(c.parameter, primaryFileName, fileNames),
      foundValue: c.submittedValue,
      requiredStateLimit: `${c.governmentStandard} (${c.reference})`,
      howToRectify:
        c.status === 'Gap'
          ? `Revise ${c.parameter} at this place on the drawing from "${c.submittedValue}" to meet "${c.governmentStandard}" as per ${stateName} & central government norms, and update the dimension label/schedule.`
          : `Clearly add and dimension ${c.parameter} ("${c.governmentStandard}") at this place on the drawing and list it in the title/area schedule before submitting to ${stateName}.`,
    });
  }

  const wrongCount = extractedDimensions.filter((d) => d.status === 'Exceeds / Shortfall').length;
  const correctCount = extractedDimensions.filter((d) => d.status === 'Within Limit').length;
  const missingCount = extractedDimensions.filter((d) => d.status === 'Missing / Unreadable').length;

  const stateComplianceVerdict: DrawingReviewReport['stateComplianceVerdict'] =
    wrongCount >= 2 || errors.some((e) => e.severity === 'High' && /wrong|shortfall/i.test(e.errorTitle))
      ? wrongCount >= 3
        ? 'Major Errors Found'
        : 'Modifications Required'
      : errors.length > 0
        ? 'Modifications Required'
        : correctCount > 0 && missingCount === 0
          ? 'Compliant with State Limits'
          : 'More Details Needed';

  const boardLimitsUsed: string[] = [`${stateName} Municipal Building Bye-Laws & State Authority Rules`];
  if (input.domain === 'all' || input.domain === 'fire') {
    boardLimitsUsed.push(`${stateName} Fire Services Act & NBC 2016 Part 4 (Fire & Life Safety)`);
  }
  if (input.domain === 'all' || input.domain === 'environment') {
    boardLimitsUsed.push(`SEIAA ${stateName} & MoEFCC EIA Notification 2006`);
  }
  if (input.domain === 'all' || input.domain === 'pcb') {
    boardLimitsUsed.push(`${stateName} Pollution Control Board (SPCB) & CPCB / EPA 1986 Schedule VI`);
  }

  const modificationsList =
    errors.length > 0
      ? errors.map((e) => `[${e.whereItHappened}] ${e.errorTitle}: ${e.howToRectify}`)
      : comp.improvementsToGetNoc && comp.improvementsToGetNoc.length > 0
        ? comp.improvementsToGetNoc
        : [
            `Verify title block, scale, plot area, setbacks, road width, and staircase widths match ${stateName} & government bye-laws.`,
          ];

  const verdictSummary =
    errors.length > 0
      ? `Checked against ${stateName} authority data and central government standards: ${correctCount} item(s) correct, ${wrongCount} wrong / below limit, and ${missingCount} missing or unreadable. Review the exact places and corrections listed below before filing.`
      : correctCount > 0
        ? `Checked against ${stateName} authority data and central government standards: ${correctCount} readable item(s) appear correct and within permitted limits.`
        : `Attached drawing(s) were read against ${stateName} authority data and central government standards. Add clearly labeled dimensions (height, setbacks, road width, staircases, fire tank, STP/ETP) for a complete pass/fail check.`;

  return {
    scopeStatus: 'IN_SCOPE',
    drawingType: input.projectType || 'Building / Technical Drawing',
    stateComplianceVerdict,
    modificationsRequired: errors.length > 0,
    verdictHeadline: `${stateName} & Govt Check: ${stateComplianceVerdict} (${correctCount} Correct · ${errors.length} Correction${errors.length === 1 ? '' : 's'})`,
    verdictSummary,
    stateLimitsUsed: boardLimitsUsed,
    sheetDetails,
    extractedDimensions,
    errors,
    modificationsList,
    disclaimer: `Preliminary review strictly against ${stateName} authority rules and central government standards. Always confirm final stamping and sanction on the official ${stateName} portal.`,
  };
}
