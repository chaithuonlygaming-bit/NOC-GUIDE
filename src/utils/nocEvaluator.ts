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

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Uploaded';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function decodeBase64ToBytes(dataBase64: string, maxBytes = 1500000): Uint8Array | null {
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
      return decoded.replace(/\u0000/g, '').trim().slice(0, 12000);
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
    // Extract literal strings used in PDF Tj / TJ operators
    const parenRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g;
    let m: RegExpExecArray | null;
    while ((m = parenRegex.exec(latin)) !== null && parts.length < 400) {
      const txt = unescapePdfString(m[1]).trim();
      if (txt.length >= 2 && /[A-Za-z0-9]/.test(txt)) parts.push(txt);
    }
    if (parts.length < 10) {
      // Also pull generic parenthesized PDF text segments
      const genericRegex = /\(([^()\\]{3,140}(?:\\.[^()\\]{0,80})*)\)/g;
      while ((m = genericRegex.exec(latin)) !== null && parts.length < 300) {
        const txt = unescapePdfString(m[1]).trim();
        if (/^[A-Za-z0-9\s.,:;/%()°'"_+\-\u00b0]+$/.test(txt) && /[A-Za-z]{2,}/.test(txt)) {
          parts.push(txt);
        }
      }
    }
    if (parts.length > 0) {
      return Array.from(new Set(parts)).join(' \n').slice(0, 10000);
    }
  }

  // Generic readable ASCII extraction (helpful for DOC/XLS/other metadata)
  const asciiMatches = latin.match(/[A-Za-z0-9][A-Za-z0-9\s.,:;/%()+\-]{6,100}/g) ?? [];
  const filtered = asciiMatches
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => !/^(obj|endobj|stream|endstream|xref|trailer|startxref|Filter|FlateDecode|Length)/i.test(s));
  return Array.from(new Set(filtered)).slice(0, 120).join('\n').slice(0, 6000);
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
  const jurisdiction = input.jurisdiction?.trim() || 'India (National Baseline)';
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
  }

  // Ensure every submitted file is acknowledged and helpful defaults exist when an image/scanned PDF has no readable text layer
  if (checks.length === 0) {
    checks.push(
      {
        parameter: 'Building Height, Setbacks & Exits',
        submittedValue: 'Refer to attached file',
        governmentStandard: '>= 15 m high-rise: 6 m setback, 2 staircases >= 1.5 m, UG tank >= 50,000–1,00,000 L',
        status: 'Missing',
        reference: 'NBC 2016 Part 4',
      },
      {
        parameter: 'Built-Up Area, Green Belt & STP',
        submittedValue: 'Refer to attached file',
        governmentStandard: '>= 20,000 sq.m needs EC; green belt >= 15% (33% industrial); STP >= 100% sewage',
        status: 'Missing',
        reference: 'MoEFCC EIA Notification 2006',
      },
      {
        parameter: 'Effluent & Emission Parameters',
        submittedValue: 'Refer to attached file',
        governmentStandard: 'pH 5.5–9.0, BOD <= 30 mg/L, COD <= 250 mg/L, TSS <= 100 mg/L, Oil & Grease <= 10 mg/L',
        status: 'Missing',
        reference: 'CPCB / EPA 1986 Schedule VI',
      }
    );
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

  const departmentVerdicts: DepartmentNocVerdict[] = [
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
          ? `Against NBC 2016 Part 4 & ${jurisdiction} fire norms: ${fireIssues.join(' ')}`
          : fireOk > 0
            ? 'All readable Fire Safety parameters checked meet baseline NBC 2016 Part 4 limits.'
            : 'Upload or type building height, setbacks, staircase count/width, and fire water tank size for a Fire NOC prediction.',
      topImprovement:
        fireIssues[0] ||
        'Confirm 6 m fire tender setback, 2 staircases >= 1.5 m (for >= 15 m), static fire tank, and sprinklers.',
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
          ? `Against MoEFCC / SEIAA EIA 2006 norms: ${envIssues.join(' ')}`
          : envOk > 0
            ? 'All readable Environment Clearance parameters checked meet baseline MoEFCC/SEIAA norms.'
            : 'Add total built-up area, plot area, green belt %, STP capacity, and rainwater harvesting details for an EC prediction.',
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
          ? `Against CPCB / EPA Schedule VI norms: ${pcbIssues.join(' ')}`
          : pcbOk > 0
            ? 'All readable effluent and emission parameters checked meet baseline CPCB/SPCB discharge limits.'
            : 'Add industry activity, effluent test readings (pH, BOD, COD, TSS, O&G), ETP size, and DG kVA/stack height for a PCB prediction.',
      topImprovement:
        pcbIssues[0] ||
        'Confirm Red/Orange/Green/White category, CTE/CTO filing, and CPCB Schedule VI discharge compliance.',
    },
  ];

  const fileListLabel = input.files.length > 0 ? input.files.map((f) => f.fileName).join(', ') : 'submitted details';

  const verdictHeadline =
    nocVerdict === 'Likely Eligible'
      ? `Likely to get NOC — readable values in ${fileListLabel} meet baseline government limits`
      : nocVerdict === 'Not Eligible Yet'
        ? `Unlikely to get NOC yet — ${totalGaps} government-limit shortfall${totalGaps > 1 ? 's' : ''} found`
        : totalGaps > 0
          ? `Needs ${totalGaps} improvement${totalGaps > 1 ? 's' : ''} before you can expect NOC approval`
          : `Preliminary review ready for ${fileListLabel} — verify key measurements against ${jurisdiction} limits`;

  const verdictExplanation =
    totalGaps > 0
      ? `Based on official government authority baseline limits (${jurisdiction}, NBC 2016 Part 4, MoEFCC EIA 2006, and CPCB EPA 1986 Schedule VI), ${totalGaps} parameter(s) fell short while ${totalOk} passed. Address the flagged gaps below before filing to improve NOC approval chances.`
      : totalOk > 0
        ? `Based on official government authority baseline limits (${jurisdiction}, NBC 2016 Part 4, MoEFCC EIA 2006, and CPCB EPA 1986 Schedule VI), all ${totalOk} measurable parameter(s) found in your submission meet baseline limits.`
        : `Your uploaded file(s) (${fileListLabel}) have been recorded and compared against official ${jurisdiction} and central government baseline limits (NBC 2016 Part 4, MoEFCC EIA 2006, CPCB Schedule VI). If this file is a scanned image without selectable text, add key measurements (height, area, staircases, tank size, STP, or pH/BOD/COD) in the text box for exact numeric pass/fail scoring.`;

  return {
    scopeStatus: 'IN_SCOPE',
    domain: input.domain === 'all' ? 'mixed' : input.domain,
    readinessLevel,
    nocVerdict,
    verdictHeadline,
    verdictExplanation,
    predictionConfidence: totalOk + totalGaps >= 3 ? 'High' : totalOk + totalGaps >= 1 ? 'Medium' : 'Preliminary',
    authorityLimitsBasis: `${jurisdiction} · BIS NBC 2016 Part 4 · MoEFCC EIA 2006 · CPCB EPA Schedule VI`,
    improvementsToGetNoc:
      improvements.length > 0
        ? improvements.slice(0, 6)
        : [
            'Keep all approved architectural drawings, site area table, and setback schedule signed by a licensed architect.',
            'Include Fire water tank capacity, pump rating, staircase widths, and sprinkler coverage details.',
            'Attach latest lab test report for pH, BOD, COD, TSS, and Oil & Grease if applying for PCB CTO/renewal.',
          ],
    departmentVerdicts,
    extractedDetails: extractedDetails.slice(0, 40),
    summary: verdictExplanation,
    checks,
    flawsAndChanges: flaws,
    suggestions,
    checklist: [
      `Signed architectural/site drawings compliant with ${jurisdiction} bye-laws`,
      'Structural stability & land ownership/lease documents',
      'Fire NOC equipment layout (extinguishers, hydrants, sprinklers, alarms) where applicable',
      'Environment EMP, green belt layout, STP & rainwater harvesting calculation (if >= 20,000 sq.m)',
      'PCB CTE/CTO application with process flow, ETP/ZLD plan, and emission/effluent lab reports',
    ],
    disclaimer: `Preliminary eligibility prediction prepared against central and ${jurisdiction} government authority baseline limits. Always confirm final approval conditions on the official department portal.`,
  };
}

export function buildFallbackDrawingReport(input: EvaluatorInput): DrawingReviewReport {
  const stateName = input.jurisdiction?.trim() || 'India (National Baseline)';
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
    for (const d of comp.extractedDetails.slice(0, 20)) {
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

  const errors: DrawingErrorItem[] = comp.suggestions.map((s) => ({
    severity: 'High',
    fileName: input.files[0]?.fileName || 'Uploaded Drawing',
    errorTitle: s.field,
    whereItHappened: `${input.files[0]?.fileName || 'Drawing Sheet'} — check plan schedule / layout`,
    foundValue: s.currentValue,
    requiredStateLimit: `${s.suggestedModification} (${stateName})`,
    howToRectify: s.rationale,
  }));

  const stateComplianceVerdict: DrawingReviewReport['stateComplianceVerdict'] =
    errors.length > 0
      ? 'Modifications Required'
      : comp.nocVerdict === 'Likely Eligible'
        ? 'Compliant with State Limits'
        : 'More Details Needed';

  return {
    scopeStatus: 'IN_SCOPE',
    drawingType: input.projectType || 'Building / Technical Drawing',
    stateComplianceVerdict,
    modificationsRequired: errors.length > 0,
    verdictHeadline: `${stateName} Drawing Audit: ${stateComplianceVerdict}`,
    verdictSummary: comp.verdictExplanation || comp.summary,
    stateLimitsUsed: [
      `${stateName} Building Bye-Laws & Fire Act`,
      'BIS NBC 2016 Part 4 (Fire & Life Safety)',
      'MoEFCC EIA Notification 2006',
      'CPCB / EPA 1986 Schedule VI',
    ],
    sheetDetails,
    extractedDimensions,
    errors,
    modificationsList:
      comp.improvementsToGetNoc && comp.improvementsToGetNoc.length > 0
        ? comp.improvementsToGetNoc
        : [
            `Verify title block, scale, plot area, setbacks, road width, and staircase widths match ${stateName} bye-laws.`,
          ],
    disclaimer: `Preliminary review strictly against ${stateName} baseline limits. Always confirm final stamping and sanction on the official ${stateName} portal.`,
  };
}
