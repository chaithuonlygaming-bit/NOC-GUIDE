import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  buildFallbackComplianceReport,
  buildFallbackDrawingReport,
  computeNocPredictionScore,
  extractReadableTextFromBase64,
} from './src/utils/nocEvaluator.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const distDir = path.resolve(__dirname, 'dist');
const distIndexFile = path.join(distDir, 'index.html');

interface OfficialPortalRef {
  authority: string;
  department: 'fire' | 'environment' | 'pcb';
  scope: 'Central' | 'State';
  url: string;
}

interface DirectoryPortalEntry {
  id: string;
  state: string;
  authority: string;
  department: 'fire' | 'environment' | 'pcb';
  categoryHint: string;
  portalMode?: string;
  summary?: string;
  description: string;
  keyServices?: string[];
  applicableNorms?: string[];
  filingProcess?: string[];
  requiredDocuments?: string[];
  renewalCycle?: string;
  url: string;
  secondaryUrl?: string;
  secondaryLabel?: string;
}

interface LanguageDataEntry {
  code: string;
  label: string;
  instruction: string;
}

interface PortalsDataset {
  states: string[];
  languages: LanguageDataEntry[];
  centralPortals: OfficialPortalRef[];
  statePortals: Record<string, OfficialPortalRef[]>;
  portalDirectory: DirectoryPortalEntry[];
}

interface ComplianceRulesDataset {
  allowedDomains: string[];
  allowedMimeTypes: string[];
  limits: {
    maxQuestionLength: number;
    maxDataLength: number;
    maxHistoryTurns: number;
    maxHistoryItemLength: number;
    maxJurisdictionLength: number;
    maxBase64Length: number;
    maxCacheEntries: number;
    maxUpdatesCacheEntries: number;
    quickCacheTtlMs: number;
    webCacheTtlMs: number;
    dailyCacheTtlMs: number;
    liveSearchCooldownMs: number;
    liveSearchAttemptTimeoutMs: number;
    searchTimeoutMs: number;
    updatesTimeoutMs: number;
    checkerTimeoutMs: number;
    drawingTimeoutMs?: number;
  };
  models: {
    quickSearch: string;
    webSearch: string;
    updates: string;
    dailyUpdates: string;
    dataChecker: string;
  };
  officialHostAllowlist: string[];
  strictDomainInstruction: string;
  checkerResponseSchema: Record<string, unknown>;
  dailyUpdatesResponseSchema: Record<string, unknown>;
  drawingReviewResponseSchema?: Record<string, unknown>;
}

const loadJsonFile = <T>(relativePath: string): T => {
  const fullPath = path.resolve(__dirname, relativePath);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8')) as T;
};

interface GovtOrderRepository {
  id: string;
  name: string;
  description: string;
  url: string;
}

interface GovtOrderEntry {
  id: string;
  department: 'fire' | 'environment' | 'pcb';
  scope: 'Central' | 'State';
  state: string;
  orderType: string;
  reference: string;
  year: string;
  title: string;
  authority: string;
  summary: string;
  details: string;
  keyProvisions: string[];
  applicability: string;
  url: string;
}

interface GovtOrdersDataset {
  repositories: GovtOrderRepository[];
  orders: GovtOrderEntry[];
}

interface GovtLimitEntry {
  id: string;
  parameter: string;
  limitText: string;
  reference: string;
}

interface GovtLimitsDataset {
  version: string;
  description: string;
  departments: Record<
    'fire' | 'environment' | 'pcb',
    { authority: string; limits: GovtLimitEntry[] }
  >;
}

const PORTALS_DATA = loadJsonFile<PortalsDataset>('backend/data/officialPortals.json');
const RULES_DATA = loadJsonFile<ComplianceRulesDataset>('backend/data/complianceRules.json');
const ORDERS_DATA = loadJsonFile<GovtOrdersDataset>('backend/data/governmentOrders.json');
const LIMITS_DATA = loadJsonFile<GovtLimitsDataset>('backend/data/governmentLimits.json');

function formatGovernmentLimitsPrompt(domain: string, jurisdiction: string): string {
  const keys: Array<'fire' | 'environment' | 'pcb'> =
    domain === 'fire' || domain === 'environment' || domain === 'pcb'
      ? [domain]
      : ['fire', 'environment', 'pcb'];
  const lines: string[] = [
    `OFFICIAL GOVERNMENT AUTHORITY LIMITS DATABASE (${jurisdiction} + Central Baseline v${LIMITS_DATA.version}):`,
    'Compare every extracted number/detail against these exact government authority limits to predict whether the project will get an NOC:',
  ];
  for (const key of keys) {
    const dept = LIMITS_DATA.departments[key];
    if (!dept) continue;
    lines.push(`\n[${key.toUpperCase()} — ${dept.authority}]`);
    for (const lim of dept.limits) {
      lines.push(`- ${lim.parameter}: ${lim.limitText} (${lim.reference})`);
    }
  }
  const target = jurisdiction.trim().toLowerCase();
  const isNational = !target || target === 'india (national baseline)';
  const matchingOrders = ORDERS_DATA.orders.filter((o) =>
    (isNational ? o.scope === 'Central' : o.state.trim().toLowerCase() === target) &&
    (domain === 'all' || o.department === domain)
  );
  if (matchingOrders.length > 0) {
    lines.push(`\n[Official ${jurisdiction} Orders & Bye-Laws on file]`);
    for (const o of matchingOrders.slice(0, 6)) {
      lines.push(`- [${o.department.toUpperCase()}] ${o.title} (${o.reference}): ${o.summary}`);
    }
  }
  return lines.join('\n');
}

// Global guards to log unexpected errors clearly without silently hiding bind failures
process.on('unhandledRejection', (reason) => {
  console.error(`[${new Date().toISOString()}] Unhandled promise rejection:`, reason);
});

process.on('uncaughtException', (err) => {
  console.error(`[${new Date().toISOString()}] Uncaught exception:`, err);
});

// Shared Gemini client initialized strictly on the server
function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const ALLOWED_DOMAINS = new Set(RULES_DATA.allowedDomains);
const ALLOWED_MIME_TYPES = new Set(RULES_DATA.allowedMimeTypes);
const OFFICIAL_HOST_ALLOWLIST = new Set(RULES_DATA.officialHostAllowlist);

const LANGUAGE_INSTRUCTIONS: Record<string, string> = {};
for (const lang of PORTALS_DATA.languages) {
  LANGUAGE_INSTRUCTIONS[lang.code.toLowerCase()] = lang.instruction;
}

function getLanguageInstruction(raw: unknown): string {
  const code = typeof raw === 'string' ? raw.toLowerCase() : 'en';
  return LANGUAGE_INSTRUCTIONS[code] ?? LANGUAGE_INSTRUCTIONS.en ?? 'Respond in clear plain English.';
}

const {
  maxQuestionLength: MAX_QUESTION_LENGTH,
  maxDataLength: MAX_DATA_LENGTH,
  maxHistoryTurns: MAX_HISTORY_TURNS,
  maxHistoryItemLength: MAX_HISTORY_ITEM_LENGTH,
  maxJurisdictionLength: MAX_JURISDICTION_LENGTH,
  maxBase64Length: MAX_BASE64_LENGTH,
  maxCacheEntries: MAX_CACHE_ENTRIES,
  maxUpdatesCacheEntries: MAX_UPDATES_CACHE_ENTRIES,
  quickCacheTtlMs: QUICK_CACHE_TTL_MS,
  webCacheTtlMs: WEB_CACHE_TTL_MS,
  dailyCacheTtlMs: DAILY_CACHE_TTL_MS,
  liveSearchCooldownMs: LIVE_SEARCH_COOLDOWN_MS,
  liveSearchAttemptTimeoutMs: LIVE_SEARCH_ATTEMPT_TIMEOUT_MS,
  searchTimeoutMs: SEARCH_TIMEOUT_MS,
  updatesTimeoutMs: UPDATES_TIMEOUT_MS,
  checkerTimeoutMs: CHECKER_TIMEOUT_MS,
} = RULES_DATA.limits;

function extractErrorStatus(err: unknown): number {
  if (!err || typeof err !== 'object') return 0;
  const e = err as { status?: unknown; statusCode?: unknown; cause?: { status?: unknown; statusCode?: unknown } };
  if (typeof e.status === 'number') return e.status;
  if (typeof e.statusCode === 'number') return e.statusCode;
  if (typeof e.cause?.status === 'number') return e.cause.status;
  if (typeof e.cause?.statusCode === 'number') return e.cause.statusCode;
  return 0;
}

async function callWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = extractErrorStatus(err);
      const anyErr = err as { message?: string };
      const rawMsg = typeof anyErr?.message === 'string' ? anyErr.message.toLowerCase() : '';
      // Never blindly hammer 429 quota limits; only retry transient server/network errors
      const isTransient =
        status === 500 ||
        status === 502 ||
        status === 503 ||
        status === 504 ||
        rawMsg.includes('econnreset') ||
        rawMsg.includes('etimedout') ||
        rawMsg.includes('fetch failed') ||
        rawMsg.includes('overloaded');

      if (!isTransient || attempt === retries) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 200);
      const delayMs = 600 * Math.pow(2, attempt) + jitter;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

const STRICT_DOMAIN_INSTRUCTION = RULES_DATA.strictDomainInstruction;
const CHECKER_RESPONSE_SCHEMA = RULES_DATA.checkerResponseSchema;
const DAILY_UPDATES_RESPONSE_SCHEMA = RULES_DATA.dailyUpdatesResponseSchema;
const DRAWING_REVIEW_RESPONSE_SCHEMA = RULES_DATA.drawingReviewResponseSchema;
const DRAWING_TIMEOUT_MS = RULES_DATA.limits.drawingTimeoutMs ?? 30000;

interface DailyUpdateItem {
  headline: string;
  summary: string;
  action: string;
  authority: string;
}

interface DailyDepartmentUpdate {
  department: 'fire' | 'environment' | 'pcb';
  title: string;
  items: DailyUpdateItem[];
}

const DEPARTMENT_ORDER: Array<'fire' | 'environment' | 'pcb'> = ['fire', 'environment', 'pcb'];
const DEPARTMENT_TITLES: Record<'fire' | 'environment' | 'pcb', string> = {
  fire: 'Fire Safety & Fire NOC',
  environment: 'Environment Clearance',
  pcb: 'Pollution Control Board (PCB)',
};

function getTodayIstDate(): { dateKey: string; dateLabel: string } {
  const now = new Date();
  const dateKey = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const dateLabel = now.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return { dateKey, dateLabel };
}

function normalizeDailyUpdates(raw: Record<string, unknown>): {
  summary: string;
  departments: DailyDepartmentUpdate[];
} {
  const summary =
    typeof raw.summary === 'string' && raw.summary.trim()
      ? raw.summary.trim().slice(0, 500)
      : 'Daily compliance priorities across Fire Safety & Fire NOC, Environment Clearance, and Pollution Control Board (PCB).';

  const rawDepts = Array.isArray(raw.departments) ? raw.departments : [];
  const byDept = new Map<'fire' | 'environment' | 'pcb', DailyDepartmentUpdate>();

  for (const entry of rawDepts) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const deptKey = typeof obj.department === 'string' ? obj.department.toLowerCase() : '';
    if (deptKey !== 'fire' && deptKey !== 'environment' && deptKey !== 'pcb') continue;
    const itemsRaw = Array.isArray(obj.items) ? obj.items : [];
    const items: DailyUpdateItem[] = [];
    for (const item of itemsRaw.slice(0, 3)) {
      if (!item || typeof item !== 'object') continue;
      const it = item as Record<string, unknown>;
      const headline = typeof it.headline === 'string' ? it.headline.trim().slice(0, 140) : '';
      const itemSummary = typeof it.summary === 'string' ? it.summary.trim().slice(0, 360) : '';
      const action = typeof it.action === 'string' ? it.action.trim().slice(0, 260) : '';
      const authority =
        typeof it.authority === 'string' && it.authority.trim()
          ? it.authority.trim().slice(0, 120)
          : DEPARTMENT_TITLES[deptKey];
      if (!headline || !itemSummary) continue;
      items.push({
        headline,
        summary: itemSummary,
        action: action || 'Verify against the official department portal before filing.',
        authority,
      });
    }
    if (items.length > 0 && !byDept.has(deptKey)) {
      byDept.set(deptKey, {
        department: deptKey,
        title: DEPARTMENT_TITLES[deptKey],
        items,
      });
    }
  }

  const fallbackByDept: Record<'fire' | 'environment' | 'pcb', DailyUpdateItem> = {
    fire: {
      headline: 'Pre-filing NBC Part 4 & access check',
      summary: 'Confirm staircase widths, exit travel distances, setbacks, fire water tank capacity, and hydrant/sprinkler layout match current state fire rules.',
      action: 'Cross-check drawings against your State Fire Services portal checklist before submission.',
      authority: 'State Fire Services / NBC Part 4',
    },
    environment: {
      headline: 'PARIVESH screening & EMP verification',
      summary: 'Review project category thresholds (Category A/B1/B2), green belt coverage, rainwater harvesting, STP sizing, and solid waste plans.',
      action: 'Verify current screening forms and EC conditions on the MoEFCC PARIVESH portal.',
      authority: 'MoEFCC / SEIAA / PARIVESH',
    },
    pcb: {
      headline: 'CTE/CTO category & emission limit review',
      summary: 'Confirm Red/Orange/Green/White industry classification plus applicable BOD, COD, TSS, pH, stack PM/SO2/NOx, and hazardous waste norms.',
      action: 'Check your State Pollution Control Board portal for active consent renewal and monitoring norms.',
      authority: 'CPCB / State PCB',
    },
  };

  const departments: DailyDepartmentUpdate[] = DEPARTMENT_ORDER.map((deptKey) => {
    const found = byDept.get(deptKey);
    if (found) return found;
    return {
      department: deptKey,
      title: DEPARTMENT_TITLES[deptKey],
      items: [fallbackByDept[deptKey]],
    };
  });

  return { summary, departments };
}

function buildDailyBriefingText(summary: string, departments: DailyDepartmentUpdate[]): string {
  const sections = departments.map((dept) => {
    const lines = dept.items.map(
      (item) => `- ${item.headline}: ${item.summary} Action: ${item.action} (${item.authority})`
    );
    return `${dept.title}\n${lines.join('\n')}`;
  });
  return [summary, ...sections].join('\n\n');
}

function sanitizeHttpUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function extractAllModelText(interaction: unknown): string {
  if (!interaction || typeof interaction !== 'object') return '';
  const obj = interaction as {
    output_text?: unknown;
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; text?: string }>;
    }>;
  };

  if (typeof obj.output_text === 'string' && obj.output_text.trim()) {
    return obj.output_text.trim();
  }

  if (Array.isArray(obj.steps)) {
    const parts: string[] = [];
    for (const step of obj.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
            parts.push(block.text.trim());
          }
        }
      }
    }
    return parts.join('\n\n').trim();
  }

  return '';
}

function resolveOfficialPortals(jurisdiction: string, domain: string): OfficialPortalRef[] {
  const key = jurisdiction.trim().toLowerCase();
  const isNational = !key || key === 'india (national baseline)';
  const stateMatches = isNational ? [] : (PORTALS_DATA.statePortals[key] ?? []);
  const sourcePool = stateMatches.length > 0 ? stateMatches : PORTALS_DATA.centralPortals;
  const filtered =
    domain === 'all' ? sourcePool : sourcePool.filter((p) => p.department === domain);

  const seenUrls = new Set<string>();
  const deduped: OfficialPortalRef[] = [];
  for (const portal of filtered) {
    const dedupeKey = `${portal.authority}|${portal.url}`;
    if (!seenUrls.has(dedupeKey)) {
      seenUrls.add(dedupeKey);
      deduped.push(portal);
    }
  }
  return deduped.slice(0, 6);
}

function formatOfficialPortalsPrompt(portals: OfficialPortalRef[]): string {
  if (portals.length === 0) return '';
  return [
    'Authoritative central and state government board portals to prioritize:',
    ...portals.map((p) => `- [${p.scope} · ${p.department.toUpperCase()}] ${p.authority}: ${p.url}`),
  ].join('\n');
}

function isOfficialGovUrl(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host.endsWith('.gov.in') || host.endsWith('.nic.in') || OFFICIAL_HOST_ALLOWLIST.has(host);
  } catch {
    return false;
  }
}

function extractGroundedSources(steps: unknown): Array<{ url: string; title: string; isOfficial?: boolean }> {
  const seen = new Map<string, string>();
  if (!Array.isArray(steps)) return [];

  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const s = step as {
      type?: string;
      content?: Array<{
        type?: string;
        annotations?: Array<{ type?: string; url?: string; title?: string }>;
      }>;
    };
    if (s.type === 'model_output' && Array.isArray(s.content)) {
      for (const block of s.content) {
        if (block?.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations) {
            if (ann?.type === 'url_citation' && ann.url) {
              const safeUrl = sanitizeHttpUrl(ann.url);
              if (safeUrl && !seen.has(safeUrl)) {
                seen.set(safeUrl, (ann.title || safeUrl).slice(0, 120));
              }
            }
          }
        }
      }
    }
  }

  return Array.from(seen.entries())
    .map(([url, title]) => ({ url, title, isOfficial: isOfficialGovUrl(url) }))
    .sort((a, b) => Number(Boolean(b.isOfficial)) - Number(Boolean(a.isOfficial)))
    .slice(0, 8);
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('EMPTY_JSON_RESPONSE');
  }
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced && fenced[1]) {
      return JSON.parse(fenced[1].trim()) as Record<string, unknown>;
    }
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new SyntaxError('No valid JSON object found in model output.');
  }
}

function normalizeComplianceReport(raw: Record<string, unknown>) {
  const allowedScope = raw.scopeStatus === 'OUT_OF_SCOPE' ? 'OUT_OF_SCOPE' : 'IN_SCOPE';
  const allowedDomains = new Set(['fire', 'environment', 'pcb', 'mixed', 'out_of_scope']);
  const domain =
    typeof raw.domain === 'string' && allowedDomains.has(raw.domain) ? raw.domain : 'mixed';

  const allowedReadiness = new Set([
    'Ready for Filing',
    'Needs Revisions',
    'Major Gaps Found',
    'Out of Scope',
  ]);
  const readinessLevel =
    typeof raw.readinessLevel === 'string' && allowedReadiness.has(raw.readinessLevel)
      ? raw.readinessLevel
      : allowedScope === 'OUT_OF_SCOPE'
        ? 'Out of Scope'
        : 'Needs Revisions';

  const str = (v: unknown, fallback = ''): string =>
    typeof v === 'string' ? v.trim() || fallback : fallback;

  const allowedStatus = new Set(['Compliant', 'Gap', 'Missing', 'Review']);
  const checks = Array.isArray(raw.checks)
    ? raw.checks
        .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
        .map((c) => ({
          parameter: str(c.parameter, 'Parameter'),
          submittedValue: str(c.submittedValue, 'Not specified'),
          governmentStandard: str(c.governmentStandard, 'Refer to local authority'),
          status:
            typeof c.status === 'string' && allowedStatus.has(c.status) ? c.status : 'Review',
          reference: str(c.reference, 'Official NOC guideline'),
        }))
    : [];

  const allowedSeverity = new Set(['High', 'Medium', 'Low']);
  const flawsAndChanges = Array.isArray(raw.flawsAndChanges)
    ? raw.flawsAndChanges
        .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
        .map((f) => ({
          issue: str(f.issue, 'Review required'),
          severity:
            typeof f.severity === 'string' && allowedSeverity.has(f.severity)
              ? f.severity
              : 'Medium',
          impact: str(f.impact, 'Verify against current department norms.'),
        }))
    : [];

  const suggestions = Array.isArray(raw.suggestions)
    ? raw.suggestions
        .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
        .map((s) => ({
          field: str(s.field, 'Submission Item'),
          currentValue: str(s.currentValue, 'Not provided'),
          suggestedModification: str(s.suggestedModification, 'Update per applicable code'),
          rationale: str(s.rationale, 'Aligns submission with government standards.'),
        }))
    : [];

  const allowedVerdicts = new Set([
    'Likely Eligible',
    'Needs Improvements',
    'Not Eligible Yet',
    'Out of Scope',
  ]);
  const fallbackVerdict =
    allowedScope === 'OUT_OF_SCOPE'
      ? 'Out of Scope'
      : readinessLevel === 'Ready for Filing'
        ? 'Likely Eligible'
        : readinessLevel === 'Major Gaps Found'
          ? 'Not Eligible Yet'
          : 'Needs Improvements';
  const nocVerdict =
    typeof raw.nocVerdict === 'string' && allowedVerdicts.has(raw.nocVerdict)
      ? raw.nocVerdict
      : fallbackVerdict;

  const allowedDeptVerdicts = new Set([
    'Likely Eligible',
    'Needs Improvements',
    'Not Eligible Yet',
    'More Details Needed',
  ]);
  const rawDeptVerdicts = Array.isArray(raw.departmentVerdicts) ? raw.departmentVerdicts : [];
  const deptMap = new Map<
    'fire' | 'environment' | 'pcb',
    {
      department: 'fire' | 'environment' | 'pcb';
      verdict: string;
      answer: string;
      topImprovement: string;
    }
  >();
  for (const item of rawDeptVerdicts) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const key = typeof obj.department === 'string' ? obj.department.toLowerCase() : '';
    if (key !== 'fire' && key !== 'environment' && key !== 'pcb') continue;
    if (deptMap.has(key)) continue;
    deptMap.set(key, {
      department: key,
      verdict:
        typeof obj.verdict === 'string' && allowedDeptVerdicts.has(obj.verdict)
          ? obj.verdict
          : 'More Details Needed',
      answer: str(obj.answer, 'Submit details for this department to check NOC eligibility.'),
      topImprovement: str(
        obj.topImprovement,
        'Provide required measurements and documents for verification.'
      ),
    });
  }
  const departmentVerdicts =
    allowedScope === 'OUT_OF_SCOPE'
      ? []
      : (['fire', 'environment', 'pcb'] as const).map((key) => {
          const existing = deptMap.get(key);
          if (existing) return existing;
          return {
            department: key,
            verdict: 'More Details Needed',
            answer:
              key === 'fire'
                ? 'Add building height, setbacks, staircase width, water tank, and hydrant/sprinkler specs to assess Fire NOC.'
                : key === 'environment'
                  ? 'Add built-up area, plot area, green belt %, STP capacity, and rainwater/waste plans to assess Environment Clearance.'
                  : 'Add industry activity, water/effluent parameters (pH, BOD, COD, TSS), ETP, stack height, and waste handling to assess PCB NOC.',
            topImprovement: 'Provide key specs for this department to receive a clear eligibility result.',
          };
        });

  const improvementsToGetNoc = Array.isArray(raw.improvementsToGetNoc)
    ? raw.improvementsToGetNoc
        .filter((item): item is string => typeof item === 'string' && !!item.trim())
        .slice(0, 8)
    : [];

  const rawDetails = Array.isArray(raw.extractedDetails) ? raw.extractedDetails : [];
  const extractedDetails =
    allowedScope === 'OUT_OF_SCOPE'
      ? []
      : rawDetails
          .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
          .map((d) => ({
            label: str(d.label, 'Detail'),
            value: str(d.value, 'Not readable'),
            source: str(d.source, 'Submission'),
          }))
          .slice(0, 40);

  const checklist = Array.isArray(raw.checklist)
    ? raw.checklist.filter((item): item is string => typeof item === 'string' && !!item.trim())
    : [];

  const measuredCount = checks.filter(
    (c) => c.status === 'Compliant' || c.status === 'Gap'
  ).length;
  const predictionConfidence: 'High' | 'Medium' | 'Preliminary' =
    measuredCount >= 3 ? 'High' : measuredCount >= 1 ? 'Medium' : 'Preliminary';

  const typedChecks = checks as Array<{
    parameter: string;
    submittedValue: string;
    governmentStandard: string;
    status: 'Compliant' | 'Gap' | 'Missing' | 'Review';
    reference: string;
  }>;
  const typedFlaws = flawsAndChanges as Array<{
    issue: string;
    severity: 'High' | 'Medium' | 'Low';
    impact: string;
  }>;
  const typedDeptVerdicts = departmentVerdicts as Array<{
    department: 'fire' | 'environment' | 'pcb';
    verdict: 'Likely Eligible' | 'Needs Improvements' | 'Not Eligible Yet' | 'More Details Needed';
    nocPercentage?: number;
    answer: string;
    topImprovement: string;
  }>;
  const typedVerdict = nocVerdict as
    | 'Likely Eligible'
    | 'Needs Improvements'
    | 'Not Eligible Yet'
    | 'Out of Scope';
  const score = computeNocPredictionScore(
    typedChecks,
    typedDeptVerdicts,
    typedFlaws,
    typedVerdict
  );
  const scoredDeptVerdicts = typedDeptVerdicts.map((dv) => ({
    ...dv,
    nocPercentage: score.departmentPercentages[dv.department],
  }));

  return {
    scopeStatus: allowedScope,
    domain,
    readinessLevel,
    nocVerdict,
    nocPercentage: score.nocPercentage,
    nocChanceLabel: score.nocChanceLabel,
    potentialPercentageAfterFixes: score.potentialPercentageAfterFixes,
    scoreBreakdown: score.scoreBreakdown,
    verdictHeadline: str(
      raw.verdictHeadline,
      nocVerdict === 'Likely Eligible'
        ? `${score.nocPercentage}% NOC Approval Chance — Likely to get NOC based on government limits`
        : nocVerdict === 'Not Eligible Yet'
          ? `${score.nocPercentage}% NOC Approval Chance — Major gaps against government limits`
          : nocVerdict === 'Out of Scope'
            ? 'Coming soon'
            : `${score.nocPercentage}% NOC Approval Chance — Improvements needed before filing`
    ),
    verdictExplanation: str(raw.verdictExplanation, str(raw.summary, 'Compliance review completed.')),
    predictionConfidence,
    authorityLimitsBasis: str(
      raw.authorityLimitsBasis,
      'BIS NBC 2016 Part 4 · MoEFCC EIA 2006 · CPCB EPA Schedule VI'
    ),
    improvementsToGetNoc,
    departmentVerdicts: scoredDeptVerdicts,
    extractedDetails,
    summary: str(raw.summary, 'Compliance review completed.'),
    checks,
    flawsAndChanges,
    suggestions,
    checklist,
    disclaimer: str(
      raw.disclaimer,
      'This advisory prediction is based on central and state government authority limits. Always verify final thresholds, fees, and approval rules on the official department portal before filing.'
    ),
  };
}

function inferMimeType(rawMime: string, fileName: string): string {
  const mime = rawMime.trim().toLowerCase();
  if (ALLOWED_MIME_TYPES.has(mime)) return mime;
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return mime;
}

/**
 * Node-side PDF text recovery that also inflates /FlateDecode streams using built-in zlib.
 * Falls back cleanly to extractReadableTextFromBase64 for uncompressed PDFs and non-PDF files.
 */
function extractFileTextDeep(dataBase64: string, mimeType: string, fileName: string): string {
  const baseText = extractReadableTextFromBase64(dataBase64, mimeType, fileName);
  const isPdf = mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');
  if (!isPdf || !dataBase64) return baseText;

  try {
    const clean = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    // Cap decoded bytes to 16 MB for fast, bounded stream inflation
    if (clean.length > 22000000) return baseText;
    const buf = Buffer.from(clean, 'base64');
    const latin = buf.toString('latin1');
    const collected: string[] = baseText ? [baseText] : [];

    const streamRe = /stream\r?\n/g;
    let match: RegExpExecArray | null;
    let inflatedCount = 0;
    while ((match = streamRe.exec(latin)) !== null && inflatedCount < 60) {
      const start = match.index + match[0].length;
      const end = latin.indexOf('endstream', start);
      if (end <= start || end - start > 512000) continue;

      const header = latin.slice(Math.max(0, match.index - 220), match.index);
      if (!/\/FlateDecode/i.test(header)) continue;

      const rawSlice = buf.subarray(start, end);
      let decoded: Buffer | null = null;
      try {
        decoded = zlib.inflateSync(rawSlice, { maxOutputLength: 512000 });
      } catch {
        // Trim trailing CR/LF before endstream and retry once
        try {
          const trimmedEnd = rawSlice.length > 0 && (rawSlice[rawSlice.length - 1] === 10 || rawSlice[rawSlice.length - 1] === 13)
            ? rawSlice.subarray(0, rawSlice.length - 1)
            : rawSlice;
          decoded = zlib.inflateSync(trimmedEnd, { maxOutputLength: 512000 });
        } catch {
          decoded = null;
        }
      }
      if (!decoded) continue;
      inflatedCount++;

      const txt = decoded.toString('latin1');
      const parts: string[] = [];
      const tjRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g;
      let tm: RegExpExecArray | null;
      while ((tm = tjRe.exec(txt)) !== null && parts.length < 2000) {
        const s = tm[1]
          .replace(/\\n/g, ' ')
          .replace(/\\r/g, ' ')
          .replace(/\\t/g, ' ')
          .replace(/\\\(/g, '(')
          .replace(/\\\)/g, ')')
          .replace(/\\\\/g, '\\')
          .trim();
        if (s.length >= 2 && /[A-Za-z0-9]/.test(s)) parts.push(s);
      }
      const tjArrRe = /\[((?:[^\]\\]|\\.)*)\]\s*TJ/g;
      while ((tm = tjArrRe.exec(txt)) !== null && parts.length < 2500) {
        const inner = tm[1];
        const strRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
        let sm: RegExpExecArray | null;
        const chunks: string[] = [];
        while ((sm = strRe.exec(inner)) !== null) {
          chunks.push(
            sm[1]
              .replace(/\\\(/g, '(')
              .replace(/\\\)/g, ')')
              .replace(/\\\\/g, '\\')
          );
        }
        const joined = chunks.join('').replace(/\s+/g, ' ').trim();
        if (joined.length >= 2 && /[A-Za-z0-9]/.test(joined)) parts.push(joined);
      }
      if (parts.length > 0) {
        collected.push(parts.join('\n'));
      }
    }

    const merged = Array.from(new Set(collected.join('\n').split('\n').map((l) => l.trim()).filter(Boolean))).join('\n');
    return merged.slice(0, 60000);
  } catch {
    return baseText;
  }
}

function formatGeminiError(err: unknown): {
  status: number;
  message: string;
  reason: string;
  howToFix: string;
} {
  if (err instanceof Error && err.message === 'MISSING_API_KEY') {
    return {
      status: 500,
      message: 'The AI service key is not configured yet.',
      reason: 'GEMINI_API_KEY is missing from the server configuration.',
      howToFix: 'Check GEMINI_API_KEY in Settings > Secrets, then retry.',
    };
  }

  const anyErr = err as { message?: string };
  const status = extractErrorStatus(err) || 500;
  const rawMessage = typeof anyErr?.message === 'string' ? anyErr.message : '';
  const lower = rawMessage.toLowerCase();

  if (
    status === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid')
  ) {
    return {
      status: 403,
      message: 'The AI service key was rejected or is missing permissions.',
      reason: 'The configured API key is invalid, expired, or restricted from calling this model.',
      howToFix: 'Verify your GEMINI_API_KEY and billing/model access in Settings > Secrets, then retry.',
    };
  }

  if (
    status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('too_many_requests') ||
    lower.includes('exceeded your current quota')
  ) {
    return {
      status: 429,
      message: 'The checking service is temporarily busy (rate limit reached).',
      reason: 'Too many requests or large document scans were sent in a short window, filling the current quota.',
      howToFix: 'Wait about 30 seconds and click Retry. Uploading fewer pages/files at once also helps avoid rate limits.',
    };
  }

  if (
    status === 400 ||
    lower.includes('invalid_argument') ||
    lower.includes('unable to process') ||
    lower.includes('corrupt') ||
    lower.includes('password') ||
    lower.includes('unsupported')
  ) {
    return {
      status: 400,
      message: 'The uploaded PDF or image could not be read cleanly.',
      reason: 'The file may be password-protected, corrupted, saved in an unsupported encoding, or have unreadable content.',
      howToFix: 'Open the file on your device to verify it loads, remove any PDF password, re-export it as a standard PDF or JPG/PNG photo, and upload it again.',
    };
  }

  if (status === 404 || lower.includes('not_found')) {
    return {
      status: 502,
      message: 'The checking model endpoint could not be reached right now.',
      reason: 'The configured model name or endpoint is temporarily unavailable.',
      howToFix: 'Wait a moment and click Retry. If it continues, check your app settings and model configuration.',
    };
  }

  if (status === 503 || lower.includes('overloaded') || lower.includes('unavailable')) {
    return {
      status: 503,
      message: 'The checking service is temporarily overloaded.',
      reason: 'High traffic on the AI backend caused a brief interruption while processing your files.',
      howToFix: 'Wait 10–15 seconds and click Retry. Your attached files and entered data remain safe.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 502,
    message: rawMessage || 'Unable to complete the check right now.',
    reason: 'An unexpected interruption happened while reading your submitted data or files.',
    howToFix: 'Click Retry in a few seconds. If using a large/scanned PDF, try compressing it under 10 MB or uploading clear JPG/PNG pages.',
  };
}

function domainLabel(domain: string): string {
  switch (domain) {
    case 'fire':
      return 'Fire Safety & Fire NOC';
    case 'environment':
      return 'Environment Clearance & Standards';
    case 'pcb':
      return 'Pollution Control Board (PCB) NOC';
    default:
      return 'Fire Safety, Environment Clearance, and Pollution Control Board (PCB) NOC';
  }
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '160mb' }));

  // Basic security headers compatible with AI Studio iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Structured API request logger (excludes query strings, bodies, and secrets)
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api/')) {
      next();
      return;
    }
    const start = Date.now();
    res.on('finish', () => {
      console.log(
        `[${new Date().toISOString()}] ${req.method} ${req.path} ${res.statusCode} ${Date.now() - start}ms`
      );
    });
    next();
  });

  // Public health endpoint confirming server + connected backend data
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      mode: fs.existsSync(distIndexFile) ? 'static-ready' : 'dev',
      dataConnected: true,
      statesCount: PORTALS_DATA.states.length,
      portalsCount: PORTALS_DATA.portalDirectory.length,
      ordersCount: ORDERS_DATA.orders.length,
    });
  });

  // Helper to resolve public site origin safely for SEO files
  const resolvePublicOrigin = (req: Request): string => {
    const envUrl = process.env.APP_URL;
    if (typeof envUrl === 'string' && envUrl.trim()) {
      const safe = sanitizeHttpUrl(envUrl.trim());
      if (safe) return safe.replace(/\/+$/, '');
    }
    const protoHeader = req.get('x-forwarded-proto');
    const proto = protoHeader ? protoHeader.split(',')[0].trim() : req.protocol;
    const host = req.get('host');
    if (host && /^[a-zA-Z0-9.:-]+$/.test(host)) {
      return `${proto === 'http' ? 'http' : 'https'}://${host}`;
    }
    return '';
  };

  const escapeXml = (str: string): string =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  app.get('/favicon.ico', (_req: Request, res: Response) => {
    const svgPath = fs.existsSync(path.join(distDir, 'favicon.svg'))
      ? path.join(distDir, 'favicon.svg')
      : path.resolve(__dirname, 'public', 'favicon.svg');
    if (fs.existsSync(svgPath)) {
      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.sendFile(svgPath);
      return;
    }
    res.status(204).end();
  });

  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = resolvePublicOrigin(req);
    const lines = ['User-agent: *', 'Allow: /', 'Disallow: /api/'];
    if (origin) {
      lines.push('', `Sitemap: ${origin}/sitemap.xml`);
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(lines.join('\n') + '\n');
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const origin = resolvePublicOrigin(req) || 'http://localhost:3000';
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeXml(origin)}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  });

  const isOutOfScopeAnswer = (text: string): boolean => {
    const normalized = text
      .trim()
      .toLowerCase()
      .replace(/^["'`*_#\s]+|["'`*_#.\s!]+$/g, '')
      .replace(/\s+/g, ' ');
    return (
      normalized === 'coming soon' ||
      (normalized.startsWith('coming soon') && normalized.length <= 40)
    );
  };

  // Lightweight bounded in-memory TTL cache for public repeat questions & briefings
  interface CachedAnswer {
    answer: string;
    sources: Array<{ url: string; title: string; isOfficial?: boolean }>;
    domain: string;
    mode: 'quick' | 'web';
    outOfScope: boolean;
    expiresAt: number;
  }
  interface CachedUpdate {
    briefing: string;
    summary: string;
    departments: DailyDepartmentUpdate[];
    sources: Array<{ url: string; title: string; isOfficial?: boolean }>;
    domain: string;
    jurisdiction: string;
    dateKey: string;
    dateLabel: string;
    mode: 'live-web' | 'advisory';
    fetchedAt: string;
    expiresAt: number;
  }

  const answerCache = new Map<string, CachedAnswer>();
  const updatesCache = new Map<string, CachedUpdate>();
  let liveSearchCooldownUntil = 0;

  const getCachedAnswer = (key: string): CachedAnswer | null => {
    const entry = answerCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      answerCache.delete(key);
      return null;
    }
    return entry;
  };

  const setCachedAnswer = (key: string, value: CachedAnswer): void => {
    if (answerCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = answerCache.keys().next().value;
      if (oldestKey) answerCache.delete(oldestKey);
    }
    answerCache.set(key, value);
  };

  const getCachedUpdate = (key: string): CachedUpdate | null => {
    const entry = updatesCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      updatesCache.delete(key);
      return null;
    }
    return entry;
  };

  const setCachedUpdate = (key: string, value: CachedUpdate): void => {
    if (updatesCache.size >= MAX_UPDATES_CACHE_ENTRIES) {
      const oldestKey = updatesCache.keys().next().value;
      if (oldestKey) updatesCache.delete(oldestKey);
    }
    updatesCache.set(key, value);
  };

  const parseAskBody = (rawBody: unknown) => {
    const body = rawBody && typeof rawBody === 'object' ? (rawBody as Record<string, unknown>) : {};
    const questionRaw =
      typeof body.question === 'string'
        ? body.question
        : typeof body.query === 'string'
          ? body.query
          : '';
    const question = questionRaw.trim();
    const rawDomain = typeof body.domain === 'string' ? body.domain.toLowerCase() : 'all';
    const domain = ALLOWED_DOMAINS.has(rawDomain) ? rawDomain : 'all';
    const jurisdiction =
      typeof body.jurisdiction === 'string' && body.jurisdiction.trim()
        ? body.jurisdiction.trim().slice(0, MAX_JURISDICTION_LENGTH)
        : 'Telangana';
    const language = typeof body.language === 'string' ? body.language.toLowerCase() : 'en';
    const useWebSearch = Boolean(body.useWebSearch);

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const historyLines: string[] = [];
    for (const item of rawHistory.slice(-MAX_HISTORY_TURNS)) {
      if (!item || typeof item !== 'object') continue;
      const h = item as { role?: unknown; text?: unknown };
      if ((h.role === 'user' || h.role === 'assistant') && typeof h.text === 'string') {
        const text = h.text.trim().slice(0, MAX_HISTORY_ITEM_LENGTH);
        if (text) {
          historyLines.push(`${h.role === 'user' ? 'User' : 'Agent'}: ${text}`);
        }
      }
    }

    return { question, domain, jurisdiction, language, useWebSearch, historyLines };
  };

  const buildAskCacheKey = (
    domain: string,
    jurisdiction: string,
    language: string,
    useWebSearch: boolean,
    question: string
  ): string =>
    `${domain}|${jurisdiction.toLowerCase()}|${language}|${useWebSearch ? 'w' : 'q'}|${question
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim()}`;

  // Expose resolved official Central & State Board portals for any jurisdiction/domain
  app.get('/api/noc/official-portals', (req: Request, res: Response) => {
    const rawState = typeof req.query.state === 'string' && req.query.state.trim() ? req.query.state.slice(0, MAX_JURISDICTION_LENGTH) : 'Telangana';
    const rawDomain = typeof req.query.domain === 'string' ? req.query.domain.toLowerCase() : 'all';
    const domain = ALLOWED_DOMAINS.has(rawDomain) ? rawDomain : 'all';
    res.json({ portals: resolveOfficialPortals(rawState, domain) });
  });

  // Expose full connected portal directory dataset
  app.get('/api/noc/portals-directory', (req: Request, res: Response) => {
    const rawState = typeof req.query.state === 'string' ? req.query.state.trim().toLowerCase() : '';
    const rawDomain = typeof req.query.domain === 'string' ? req.query.domain.toLowerCase() : 'all';
    const domain = ALLOWED_DOMAINS.has(rawDomain) ? rawDomain : 'all';
    const portals = PORTALS_DATA.portalDirectory.filter((entry) => {
      const stateMatch = !rawState || entry.state.toLowerCase() === rawState;
      const domainMatch = domain === 'all' || entry.department === domain;
      return stateMatch && domainMatch;
    });
    res.json({
      states: PORTALS_DATA.states,
      languages: PORTALS_DATA.languages.map(({ code, label }) => ({ code, label })),
      portals,
    });
  });

  // Expose Government Orders, Acts, Rules & Notifications for Fire, Environment & PCB
  app.get('/api/noc/orders', (req: Request, res: Response) => {
    const rawDept = typeof req.query.department === 'string' ? req.query.department.toLowerCase() : 'all';
    const department = ALLOWED_DOMAINS.has(rawDept) ? rawDept : 'all';
    const rawScope = typeof req.query.scope === 'string' ? req.query.scope.toLowerCase() : 'all';
    const rawState = typeof req.query.state === 'string' ? req.query.state.trim().toLowerCase() : '';
    const rawQ = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const orders = ORDERS_DATA.orders.filter((order) => {
      if (department !== 'all' && order.department !== department) return false;
      if (rawScope === 'central' && order.scope !== 'Central') return false;
      if (rawScope === 'state' && order.scope !== 'State') return false;
      if (rawState && rawState !== 'all' && order.state.toLowerCase() !== rawState) return false;
      if (!rawQ) return true;
      const haystack = [
        order.title,
        order.reference,
        order.authority,
        order.summary,
        order.details,
        order.applicability,
        order.orderType,
        order.state,
        ...order.keyProvisions,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(rawQ);
    });

    res.json({
      repositories: ORDERS_DATA.repositories,
      orders,
    });
  });

  const getAskScopeRule = (domain: string): string => {
    switch (domain) {
      case 'fire':
        return '- STRICT BOX SCOPE (Fire NOC ONLY): You are inside the dedicated Fire NOC doubts box. ONLY answer questions about Fire Safety & Fire Department NOC (NBC Part 4, exits, staircases, fire setbacks, hydrants, sprinklers, alarms, fire water tanks, fire pumps, Provisional/Final Fire NOC, renewals, fire audits). If the question is about Environment Clearance, Pollution Control Board (PCB), or general non-fire building/construction (e.g., FSI/FAR, concrete curing, plumbing, general site work), DO NOT answer it—reply ONLY with this exact message: "This box only answers Fire Safety & Fire NOC doubts. Please switch to the Environment, PCB, or All & Construction section for this question." Only if the topic is completely unrelated to compliance or buildings (e.g., recipes, movies, sports, gaming, coding), reply ONLY with exact text: Coming soon';
      case 'environment':
        return '- STRICT BOX SCOPE (Environment Clearance ONLY): You are inside the dedicated Environment Clearance doubts box. ONLY answer questions about Environment Clearance & Standards (MoEFCC, PARIVESH, EIA Notification 2006, SEIAA/SEAC, Category A/B1/B2 screening, green belt ratios, rainwater harvesting for EC, STP/solid waste EC conditions, EMP). If the question is about Fire Safety/NOC, PCB-only industrial consents/effluent/stack limits, or general non-environment building/construction (e.g., FSI/FAR, concrete curing, staircases), DO NOT answer it—reply ONLY with this exact message: "This box only answers Environment Clearance doubts. Please switch to the Fire NOC, PCB, or All & Construction section for this question." Only if the topic is completely unrelated to compliance or buildings (e.g., recipes, movies, sports, gaming, coding), reply ONLY with exact text: Coming soon';
      case 'pcb':
        return '- STRICT BOX SCOPE (PCB ONLY): You are inside the dedicated Pollution Control Board (PCB) doubts box. ONLY answer questions about CPCB / State PCB / PCC (Red/Orange/Green/White industry categories, Consent to Establish / CTE, Consent to Operate / CTO, effluent discharge limits pH/BOD/COD/TSS, ETP/ZLD, DG set/boiler stack emissions PM/SO2/NOx, noise norms, hazardous/e-waste/plastic/biomedical waste). If the question is about Fire Safety/NOC, Environment Clearance/EIA/SEIAA, or general non-PCB building/construction (e.g., FSI/FAR, concrete curing, staircases), DO NOT answer it—reply ONLY with this exact message: "This box only answers Pollution Control Board (PCB) doubts. Please switch to the Fire NOC, Environment, or All & Construction section for this question." Only if the topic is completely unrelated to compliance or buildings (e.g., recipes, movies, sports, gaming, coding), reply ONLY with exact text: Coming soon';
      default:
        return '- FULL SCOPE (All & Construction): Answer ALL doubts according to the user\'s question across Fire Safety / Fire NOC, Environment Clearance / Standards, Pollution Control Board (PCB) NOC / Standards, AND any general question relating to these topics, buildings, or construction (permissions, setbacks, FSI/FAR, Occupancy/Completion Certificate, concrete/structural/MEP safety, drainage, C&D waste, dust/noise control, green building, renovation, etc.). Only if completely unrelated (e.g., recipes, movies, sports, gaming, coding), reply ONLY with exact text: Coming soon';
    }
  };

  const buildAskPrompt = (params: {
    domain: string;
    jurisdiction: string;
    language: string;
    historyLines: string[];
    question: string;
    useWebSearch: boolean;
    officialPortals: OfficialPortalRef[];
  }): string =>
    [
      `Focus area: ${domainLabel(params.domain)}.`,
      `Jurisdiction: ${params.jurisdiction}.`,
      `Language: ${getLanguageInstruction(params.language)}`,
      params.domain === 'all' ? formatOfficialPortalsPrompt(params.officialPortals) : formatOfficialPortalsPrompt(params.officialPortals.filter((p) => p.department === params.domain)),
      params.historyLines.length > 0
        ? `\nRecent conversation:\n${params.historyLines.join('\n')}`
        : '',
      `\nUser question or doubt: ${params.question}`,
      '',
      'Instructions:',
      getAskScopeRule(params.domain),
      '- Never ignore the STRICT BOX SCOPE above. For a specific department box (Fire NOC, Environment, or PCB), refuse questions belonging to another department or general construction.',
      '- For in-scope questions, give the direct answer in the very first 1-2 sentences. Do NOT dump unrelated checklists or generic boilerplate.',
      params.useWebSearch
        ? '- Search across ALL reputable websites related to the active focus area—including official central/state board portals (.gov.in / .nic.in) as well as trusted technical guides, NBC references, compliance articles, and industry sites. Prioritize official rules where numbers conflict and cite the links used.'
        : '- Draw on authoritative standards (NBC 2016, Model Building Bye-Laws, CPCB/MoEFCC/State norms) and widely recognized engineering/compliance references matching the active focus area.',
      '- Follow with 3-4 short, scannable plain-text bullets directly relevant to the question: applicable standard/limit, key flaw or pitfall to watch, and how to modify or prepare the data if applicable.',
      params.useWebSearch
        ? '- Keep the full reply crisp (under ~180 words unless detailed breakdown is explicitly requested). If a state-specific detail varies, note it clearly.'
        : '- Respond quickly and concisely (under ~140 words unless detailed breakdown is explicitly requested).',
    ]
      .filter(Boolean)
      .join('\n');

  const writeSseEvent = (res: Response, payload: Record<string, unknown>): void => {
    if (res.writableEnded || res.destroyed) return;
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  const withTimeout = async <T>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => reject(new Error(label)), ms);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  // 1A. Fast Streaming Public Search & NOC Agent Q&A (SSE)
  app.post('/api/noc/ask-stream', async (req: Request, res: Response) => {
    const startedAt = Date.now();
    const parsed = parseAskBody(req.body);
    if (!parsed.question) {
      res.status(400).json({ error: 'Please enter a question or doubt about Fire, Environment, or PCB NOC.' });
      return;
    }
    if (parsed.question.length > MAX_QUESTION_LENGTH) {
      res
        .status(400)
        .json({ error: `Please keep your question under ${MAX_QUESTION_LENGTH} characters.` });
      return;
    }

    const cacheKey =
      parsed.historyLines.length === 0
        ? buildAskCacheKey(
            parsed.domain,
            parsed.jurisdiction,
            parsed.language,
            parsed.useWebSearch,
            parsed.question
          )
        : '';

    const mode: 'quick' | 'web' = parsed.useWebSearch ? 'web' : 'quick';

    // Set SSE headers immediately for instant streaming
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    // CRITICAL: Listen on `res` close (not `req` close) because Express JSON middleware
    // closes `req` immediately after reading the POST body before streaming begins.
    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    const officialPortals = resolveOfficialPortals(parsed.jurisdiction, parsed.domain);

    // Serve instant cached answer for repeat first-turn questions
    if (cacheKey) {
      const cached = getCachedAnswer(cacheKey);
      if (cached) {
        writeSseEvent(res, {
          type: 'meta',
          mode: cached.mode,
          cached: true,
        });
        writeSseEvent(res, {
          type: 'delta',
          text: cached.outOfScope ? 'Coming soon' : cached.answer,
        });
        if (!cached.outOfScope && cached.sources.length > 0) {
          writeSseEvent(res, { type: 'sources', sources: cached.sources });
        }
        writeSseEvent(res, {
          type: 'done',
          domain: cached.domain,
          outOfScope: cached.outOfScope,
          officialPortals: cached.outOfScope ? [] : officialPortals,
          latencyMs: Date.now() - startedAt,
        });
        res.end();
        return;
      }
    }

    try {
      const ai = getAiClient();
      const prompt = buildAskPrompt({ ...parsed, officialPortals });

      writeSseEvent(res, { type: 'meta', mode, cached: false });

      const stream = await withTimeout(
        callWithRetry(() =>
          ai.interactions.create({
            model: parsed.useWebSearch ? RULES_DATA.models.webSearch : RULES_DATA.models.quickSearch,
            input: prompt,
            system_instruction: STRICT_DOMAIN_INSTRUCTION,
            generation_config: {
              thinking_level: parsed.useWebSearch ? 'low' : 'minimal',
            },
            ...(parsed.useWebSearch
              ? { tools: [{ type: 'google_search' as const }] }
              : {}),
            stream: true,
            store: false,
          })
        ),
        SEARCH_TIMEOUT_MS,
        'SEARCH_TIMEOUT'
      );

      let fullText = '';
      const collectedSources = new Map<string, { url: string; title: string; isOfficial?: boolean }>();

      const mergeSources = (found: Array<{ url: string; title: string; isOfficial?: boolean }>) => {
        for (const item of found) {
          if (!collectedSources.has(item.url)) {
            collectedSources.set(item.url, item);
          }
        }
      };

      for await (const event of stream) {
        if (clientClosed) break;

        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          fullText += event.delta.text;
          writeSseEvent(res, { type: 'delta', text: event.delta.text });
        } else if (event.event_type === 'step.stop') {
          const stepObj = (event as { step?: unknown }).step;
          if (stepObj) {
            mergeSources(extractGroundedSources([stepObj]));
          }
        } else if (event.event_type === 'interaction.completed') {
          const interactionObj = (event as { interaction?: { steps?: unknown } }).interaction;
          if (interactionObj?.steps) {
            mergeSources(extractGroundedSources(interactionObj.steps));
          }
        }
      }

      if (clientClosed) {
        if (!res.writableEnded) res.end();
        return;
      }

      const rawAnswer = fullText.trim();
      const outOfScope = isOutOfScopeAnswer(rawAnswer);
      const sources = outOfScope
        ? []
        : Array.from(collectedSources.values())
            .sort((a, b) => Number(Boolean(b.isOfficial)) - Number(Boolean(a.isOfficial)))
            .slice(0, 8);
      const latencyMs = Date.now() - startedAt;

      if (!rawAnswer) {
        const fallbackMsg =
          'No matching regulatory guidance was returned for this query. Please rephrase with specific Fire, Environment, or PCB details.';
        writeSseEvent(res, { type: 'delta', text: fallbackMsg });
        writeSseEvent(res, {
          type: 'done',
          domain: parsed.domain,
          outOfScope: false,
          officialPortals,
          latencyMs,
        });
      } else {
        const normalizedAnswer = outOfScope ? 'Coming soon' : rawAnswer;
        if (!outOfScope && sources.length > 0) {
          writeSseEvent(res, { type: 'sources', sources });
        }
        if (cacheKey) {
          setCachedAnswer(cacheKey, {
            answer: normalizedAnswer,
            sources,
            domain: parsed.domain,
            mode,
            outOfScope,
            expiresAt: Date.now() + (parsed.useWebSearch ? WEB_CACHE_TTL_MS : QUICK_CACHE_TTL_MS),
          });
        }
        writeSseEvent(res, {
          type: 'done',
          domain: parsed.domain,
          outOfScope,
          message: outOfScope ? 'Coming soon' : undefined,
          officialPortals: outOfScope ? [] : officialPortals,
          latencyMs,
        });
      }
      if (!res.writableEnded) res.end();
    } catch (err) {
      if (!clientClosed) {
        if (err instanceof Error && err.message === 'SEARCH_TIMEOUT') {
          writeSseEvent(res, {
            type: 'error',
            error: parsed.useWebSearch
              ? 'Official portal web search took too long to respond.'
              : 'Your question took too long to answer this time.',
            reason: parsed.useWebSearch
              ? 'Live web search across Fire, Environment, and PCB portals responded slowly.'
              : 'The answer service experienced a temporary delay while preparing your response.',
            howToFix: parsed.useWebSearch
              ? 'Turn off Official Portal Search for a fast 2–3 second answer, then click Retry.'
              : 'Wait a moment and click Retry to submit your doubt again.',
          });
        } else {
          const { message, reason, howToFix } = formatGeminiError(err);
          writeSseEvent(res, { type: 'error', error: message, reason, howToFix });
        }
      }
      if (!res.writableEnded) res.end();
    }
  });

  // 1B. Standard JSON Public Search & NOC Agent Q&A (shared with POST/GET /api/search)
  const executeJsonSearch = async (rawInput: unknown, res: Response) => {
    const startedAt = Date.now();
    try {
      const parsed = parseAskBody(rawInput);
      if (!parsed.question) {
        res.status(400).json({
          error: 'Please enter a question about Fire, Environment, or PCB NOC.',
          reason: 'The question box was empty when the request was sent.',
          howToFix: 'Type your Fire, Environment, Pollution (PCB), or construction doubt and click Get Answer.',
        });
        return;
      }
      if (parsed.question.length > MAX_QUESTION_LENGTH) {
        res
          .status(400)
          .json({ error: `Please keep your question under ${MAX_QUESTION_LENGTH} characters.` });
        return;
      }

      const cacheKey =
        parsed.historyLines.length === 0
          ? buildAskCacheKey(
              parsed.domain,
              parsed.jurisdiction,
              parsed.language,
              parsed.useWebSearch,
              parsed.question
            )
          : '';
      const officialPortals = resolveOfficialPortals(parsed.jurisdiction, parsed.domain);

      if (cacheKey) {
        const cached = getCachedAnswer(cacheKey);
        if (cached) {
          res.json({
            answer: cached.outOfScope ? 'Coming soon' : cached.answer,
            sources: cached.outOfScope ? [] : cached.sources,
            officialPortals: cached.outOfScope ? [] : officialPortals,
            domain: cached.domain,
            mode: cached.mode,
            cached: true,
            outOfScope: cached.outOfScope,
            ...(cached.outOfScope ? { message: 'Coming soon' } : {}),
            latencyMs: Date.now() - startedAt,
          });
          return;
        }
      }

      const ai = getAiClient();
      const prompt = buildAskPrompt({ ...parsed, officialPortals });

      const interaction = await withTimeout(
        callWithRetry(() =>
          ai.interactions.create({
            model: parsed.useWebSearch ? RULES_DATA.models.webSearch : RULES_DATA.models.quickSearch,
            input: prompt,
            system_instruction: STRICT_DOMAIN_INSTRUCTION,
            generation_config: {
              thinking_level: parsed.useWebSearch ? 'low' : 'minimal',
            },
            ...(parsed.useWebSearch
              ? { tools: [{ type: 'google_search' as const }] }
              : {}),
            store: false,
          })
        ),
        SEARCH_TIMEOUT_MS,
        'SEARCH_TIMEOUT'
      );

      const rawAnswer =
        extractAllModelText(interaction) ||
        'No matching regulatory guidance was returned for this query. Please rephrase with specific Fire, Environment, or PCB details.';
      const outOfScope = isOutOfScopeAnswer(rawAnswer);
      const answer = outOfScope ? 'Coming soon' : rawAnswer;
      const sources = outOfScope ? [] : extractGroundedSources(interaction.steps);
      const mode: 'quick' | 'web' = parsed.useWebSearch ? 'web' : 'quick';
      const latencyMs = Date.now() - startedAt;

      if (cacheKey && answer) {
        setCachedAnswer(cacheKey, {
          answer,
          sources,
          domain: parsed.domain,
          mode,
          outOfScope,
          expiresAt: Date.now() + (parsed.useWebSearch ? WEB_CACHE_TTL_MS : QUICK_CACHE_TTL_MS),
        });
      }

      if (!res.headersSent) {
        res.json({
          answer,
          sources,
          officialPortals: outOfScope ? [] : officialPortals,
          domain: parsed.domain,
          mode,
          cached: false,
          outOfScope,
          ...(outOfScope ? { message: 'Coming soon' } : {}),
          latencyMs,
        });
      }
    } catch (err) {
      if (!res.headersSent) {
        if (err instanceof Error && err.message === 'SEARCH_TIMEOUT') {
          res.status(504).json({
            error: 'The search took too long to respond.',
            reason: 'The answer service or live web search took longer than the allowed time.',
            howToFix: 'Switch to Quick Mode for a faster answer and click Retry.',
          });
          return;
        }
        const { status, message, reason, howToFix } = formatGeminiError(err);
        res.status(status).json({ error: message, reason, howToFix });
      }
    }
  };

  app.post('/api/noc/ask', (req: Request, res: Response) => executeJsonSearch(req.body, res));
  app.post('/api/search', (req: Request, res: Response) => executeJsonSearch(req.body, res));
  app.get('/api/search', (req: Request, res: Response) =>
    executeJsonSearch(
      {
        query: req.query.q ?? req.query.query ?? '',
        domain: req.query.domain,
        jurisdiction: req.query.state ?? req.query.jurisdiction,
        language: req.query.lang ?? req.query.language,
        useWebSearch: req.query.web === 'true' || req.query.web === '1',
      },
      res
    )
  );

  // 2. Daily Regulatory Standards & Updates for ALL THREE Departments (Fire, Environment, PCB)
  const handleDailyUpdates = async (rawBody: Record<string, unknown>, res: Response) => {
    try {
      const jurisdiction =
        typeof rawBody.jurisdiction === 'string' && rawBody.jurisdiction.trim()
          ? rawBody.jurisdiction.trim().slice(0, MAX_JURISDICTION_LENGTH)
          : 'Telangana';
      const language = typeof rawBody.language === 'string' ? rawBody.language.toLowerCase() : 'en';
      const forceRefresh =
        rawBody.forceRefresh === true || rawBody.forceRefresh === 'true' || rawBody.forceRefresh === '1';

      const { dateKey, dateLabel } = getTodayIstDate();
      const cacheKey = `daily|${dateKey}|${jurisdiction.toLowerCase()}|${language}`;
      const officialPortals = resolveOfficialPortals(jurisdiction, 'all');

      if (!forceRefresh) {
        const cached = getCachedUpdate(cacheKey);
        if (cached) {
          res.json({
            briefing: cached.briefing,
            summary: cached.summary,
            departments: cached.departments,
            sources: cached.sources,
            officialPortals,
            domain: 'all',
            jurisdiction: cached.jurisdiction,
            dateKey: cached.dateKey,
            dateLabel: cached.dateLabel,
            mode: cached.mode,
            fetchedAt: cached.fetchedAt,
            cached: true,
          });
          return;
        }
      }

      const ai = getAiClient();
      const portalContext = formatOfficialPortalsPrompt(officialPortals);
      const langRule = getLanguageInstruction(language);

      let mode: 'live-web' | 'advisory' = 'advisory';
      let sources: Array<{ url: string; title: string; isOfficial?: boolean }> = [];
      let normalized: { summary: string; departments: DailyDepartmentUpdate[] } | null = null;

      // Attempt live web search only when not in cooldown after quota/timeout
      if (Date.now() >= liveSearchCooldownUntil) {
        const livePrompt = [
          `Today's date (India / IST): ${dateLabel} (${dateKey}).`,
          `Jurisdiction: ${jurisdiction}.`,
          `Language requirement: ${langRule}`,
          portalContext,
          'Search official central/state government portals (.gov.in, .nic.in) and reputable compliance sources for the latest genuine public updates across ALL THREE departments:',
          '1. "fire": Fire Safety & Fire NOC (NBC Part 4, State Fire Services).',
          '2. "environment": Environment Clearance (MoEFCC, PARIVESH, EIA, SEIAA/SEAC).',
          '3. "pcb": Pollution Control Board (CPCB/SPCB, CTE/CTO, emissions, effluent, waste).',
          'Return a strict JSON object with summary and departments containing ALL THREE keys: "fire", "environment", "pcb", with 2 concise items per department.',
          'Never invent fake circular numbers, fake notification dates, or fake breaking news. If no new gazette circular appeared today, highlight active compliance priorities and portal checks to verify today.',
        ]
          .filter(Boolean)
          .join('\n');

        try {
          const liveInteraction = await withTimeout(
            ai.interactions.create({
              model: RULES_DATA.models.updates,
              input: livePrompt,
              system_instruction: STRICT_DOMAIN_INSTRUCTION,
              generation_config: { thinking_level: 'low' },
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: DAILY_UPDATES_RESPONSE_SCHEMA,
              },
              tools: [{ type: 'google_search' }],
              store: false,
            }),
            LIVE_SEARCH_ATTEMPT_TIMEOUT_MS,
            'LIVE_TIMEOUT'
          );

          const liveRaw = extractAllModelText(liveInteraction);
          const liveParsed = extractJsonObject(liveRaw);
          normalized = normalizeDailyUpdates(liveParsed);
          sources = extractGroundedSources(liveInteraction.steps);
          mode = 'live-web';
        } catch (liveErr) {
          const status = extractErrorStatus(liveErr);
          const msg = liveErr instanceof Error ? liveErr.message.toLowerCase() : '';
          if (status === 429 || msg.includes('quota') || msg.includes('rate') || msg.includes('live_timeout')) {
            liveSearchCooldownUntil = Date.now() + LIVE_SEARCH_COOLDOWN_MS;
          }
          console.warn(
            `[${new Date().toISOString()}] Live daily updates skipped (${status || msg || 'error'}); using official standards brief.`
          );
        }
      }

      // Fast structured daily standards brief across all three departments
      if (!normalized) {
        const advisoryPrompt = [
          `Today's date (India / IST): ${dateLabel} (${dateKey}).`,
          `Prepare today's concise daily compliance briefing for ${jurisdiction} covering ALL THREE departments:`,
          '1. "fire": Fire Safety & Fire Department NOC (NBC Part 4, exits, staircases, setbacks, hydrants, sprinklers, alarms, renewal checks).',
          '2. "environment": Environment Clearance & Standards (MoEFCC, PARIVESH, EIA screening, SEIAA/SEAC, green belt, rainwater harvesting, STP, solid waste).',
          '3. "pcb": Pollution Control Board NOC & Standards (CPCB/SPCB Red/Orange/Green/White categories, CTE/CTO, BOD/COD/TSS/pH, stack emissions, noise, hazardous & e-waste).',
          `Language requirement: ${langRule}`,
          portalContext,
          'Return JSON with "summary" and "departments" containing ALL THREE department entries ("fire", "environment", "pcb"), each with 2 crisp, practical, non-repetitive items covering current standards, active enforcement checks, or pre-filing verification steps for today.',
          'CRITICAL HONESTY RULE: Do NOT invent fake notification numbers, fake circular IDs, fake gazette dates, or fake breaking news announcements. Clearly focus on current official standards and practical checks applicants should confirm on the official board portals.',
        ]
          .filter(Boolean)
          .join('\n');

        const advisoryInteraction = await withTimeout(
          callWithRetry(() =>
            ai.interactions.create({
              model: RULES_DATA.models.dailyUpdates,
              input: advisoryPrompt,
              system_instruction: STRICT_DOMAIN_INSTRUCTION,
              generation_config: { thinking_level: 'minimal' },
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: DAILY_UPDATES_RESPONSE_SCHEMA,
              },
              store: false,
            })
          ),
          UPDATES_TIMEOUT_MS,
          'UPDATES_TIMEOUT'
        );

        const advisoryRaw = extractAllModelText(advisoryInteraction);
        const advisoryParsed = extractJsonObject(advisoryRaw);
        normalized = normalizeDailyUpdates(advisoryParsed);
        sources = [];
        mode = 'advisory';
      }

      const briefing = buildDailyBriefingText(normalized.summary, normalized.departments);
      const fetchedAt = new Date().toISOString();

      setCachedUpdate(cacheKey, {
        briefing,
        summary: normalized.summary,
        departments: normalized.departments,
        sources,
        domain: 'all',
        jurisdiction,
        dateKey,
        dateLabel,
        mode,
        fetchedAt,
        expiresAt: Date.now() + DAILY_CACHE_TTL_MS,
      });

      if (!res.headersSent) {
        res.json({
          briefing,
          summary: normalized.summary,
          departments: normalized.departments,
          sources,
          officialPortals,
          domain: 'all',
          jurisdiction,
          dateKey,
          dateLabel,
          mode,
          fetchedAt,
          cached: false,
        });
      }
    } catch (err) {
      if (!res.headersSent) {
        if (err instanceof Error && err.message === 'UPDATES_TIMEOUT') {
          res.status(504).json({
            error: 'Daily standards briefing took too long to load.',
            reason: 'Fetching fresh Fire, Environment, and PCB updates exceeded the response time limit.',
            howToFix: 'Wait a few seconds and click Try again to reload today’s department updates.',
          });
          return;
        }
        const { status, message, reason, howToFix } = formatGeminiError(err);
        res.status(status).json({ error: message, reason, howToFix });
      }
    }
  };

  app.post('/api/noc/updates', (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    void handleDailyUpdates(body, res);
  });

  app.get('/api/noc/updates', (req: Request, res: Response) => {
    void handleDailyUpdates(
      {
        jurisdiction: req.query.state ?? req.query.jurisdiction,
        language: req.query.lang ?? req.query.language,
        forceRefresh: req.query.refresh ?? req.query.forceRefresh,
      },
      res
    );
  });

  // 2b. NOC File Status Lookup & Live Authority Portal Search (Provisional & Final NOC)
  app.post('/api/noc/file-status', async (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawFile = typeof body.fileNo === 'string' ? body.fileNo.trim() : '';
    const rawAck = typeof body.acknowledgmentNo === 'string' ? body.acknowledgmentNo.trim() : '';
    const fileNo = (rawFile || rawAck).slice(0, 120);
    const rawDomain = typeof body.domain === 'string' ? body.domain.toLowerCase() : 'all';
    const domain = (ALLOWED_DOMAINS.has(rawDomain) ? rawDomain : 'all') as
      | 'all'
      | 'fire'
      | 'environment'
      | 'pcb';
    const nocType: 'provisional' | 'final' =
      typeof body.nocType === 'string' && body.nocType.toLowerCase() === 'final'
        ? 'final'
        : 'provisional';
    const jurisdiction =
      typeof body.jurisdiction === 'string' && body.jurisdiction.trim()
        ? body.jurisdiction.trim().slice(0, MAX_JURISDICTION_LENGTH)
        : 'Telangana';

    const nocTypeLabel = nocType === 'final' ? 'Final NOC' : 'Provisional NOC';
    const upper = fileNo.toUpperCase();
    let detectedDepartment: 'fire' | 'environment' | 'pcb' | null = null;
    let detectedReason: string | null = null;

    if (/(^|[\s\/_-])(SIA|EC|PARIVESH|EIA|ENV|MOEF|SEIAA|TOR|SW)([\s\/_-]|$)/.test(upper)) {
      detectedDepartment = 'environment';
      detectedReason = 'Matches PARIVESH / SEIAA Environmental Clearance proposal numbering.';
    } else if (/(^|[\s\/_-])(PCB|TGPCB|TSPCB|APPCB|MPCB|KSPCB|TNPCB|OCMMS|CTE|CTO|CFE|CFO|SPCB|CPCB|HWM|BMW)([\s\/_-]|$)/.test(upper)) {
      detectedDepartment = 'pcb';
      detectedReason = 'Matches Pollution Control Board (CTE / CTO / OCMMS) consent numbering.';
    } else if (/(^|[\s\/_-])(FIRE|FS|FR|NOC-F|TSF|TSDRFS|TGFS|KSFES|MFS|DFS|TNFRS)([\s\/_-]|$)/.test(upper)) {
      detectedDepartment = 'fire';
      detectedReason = 'Matches Fire Services Provisional / Final Fire NOC application numbering.';
    }

    const officialPortals = resolveOfficialPortals(jurisdiction, domain);
    const targetDepts: Array<'fire' | 'environment' | 'pcb'> =
      domain === 'all' ? ['fire', 'environment', 'pcb'] : [domain];

    const stateKey = jurisdiction.trim().toLowerCase();
    const isNational = !stateKey || stateKey === 'india (national baseline)';

    const isFinal = nocType === 'final';

    const deptMeta: Record<
      'fire' | 'environment' | 'pcb',
      {
        title: string;
        nocTypeLabel: string;
        fileNoPatternHint: string;
        typicalTimeline: string;
        officerChain: Array<{ desk: string; roleTitle: string; typicalDays: string; action: string }>;
        stages: Array<{ title: string; detail: string }>;
        verificationSteps: string[];
        defaultDocs: string[];
      }
    > = {
      fire: {
        title: 'Fire Safety & Fire NOC',
        nocTypeLabel: isFinal ? 'Final Fire NOC / Occupancy' : 'Provisional Fire NOC (Plan)',
        fileNoPatternHint: isFinal
          ? 'Final NOC formats: TSF / FR / Occupancy NOC / Final Fire Safety Certificate ID'
          : 'Provisional NOC formats: TSF / FIRE / Ack No / Plan Scrutiny Application ID',
        typicalTimeline: isFinal
          ? 'Typically 15–30 working days after fire system installation and site inspection.'
          : 'Typically 15–21 working days after plan upload and statutory fee payment.',
        officerChain: isFinal
          ? [
              { desk: 'Desk 1', roleTitle: 'Online Intake / Assistant Fire Officer (AFO)', typicalDays: '1–2 days', action: 'Verifies fee payment, Provisional NOC copy, and completion documents.' },
              { desk: 'Desk 2', roleTitle: 'Station Fire Officer (SFO) / Inspecting Officer', typicalDays: '5–10 days', action: 'Conducts on-site inspection of hydrants, sprinklers, pumps, alarms, and exits.' },
              { desk: 'Desk 3', roleTitle: 'District Fire Officer (DFO)', typicalDays: '3–5 days', action: 'Reviews inspection report, pressure tests, and shortfall compliance.' },
              { desk: 'Desk 4', roleTitle: 'Regional Fire Officer (RFO)', typicalDays: '3–5 days', action: 'Endorses compliance for high-rise / special occupancy buildings.' },
              { desk: 'Desk 5', roleTitle: `Director General (DG) — ${jurisdiction} Fire Services`, typicalDays: '3–7 days', action: 'Approves and digitally signs Final Fire Safety Certificate / NOC.' },
            ]
          : [
              { desk: 'Desk 1', roleTitle: 'Online Intake / Scrutiny Clerk', typicalDays: '1–2 days', action: 'Checks portal fee receipt, ownership proof, and plan upload completeness.' },
              { desk: 'Desk 2', roleTitle: 'Station / Assistant Fire Officer (SFO / AFO)', typicalDays: '3–5 days', action: 'Performs initial NBC Part 4 drawing check (setbacks, road width, exits).' },
              { desk: 'Desk 3', roleTitle: 'District Fire Officer (DFO)', typicalDays: '4–6 days', action: 'Verifies tank capacity, pump rating, hydrant/sprinkler layout, or raises shortfall.' },
              { desk: 'Desk 4', roleTitle: 'Regional Fire Officer (RFO)', typicalDays: '3–4 days', action: 'Scrutinizes high-rise / major commercial building proposals.' },
              { desk: 'Desk 5', roleTitle: `Director General (DG) — ${jurisdiction} Fire Services`, typicalDays: '3–5 days', action: 'Issues signed Provisional Fire NOC for building permission.' },
            ],
        stages: isFinal
          ? [
              { title: 'Final Application & Completion Upload', detail: 'Acknowledgment generated with installed firefighting compliance report.' },
              { title: 'Document & Provisional Link Check', detail: 'Officer matches Final NOC request against approved Provisional Fire NOC plans.' },
              { title: 'On-Site Fire Safety Inspection', detail: 'Physical test of hydrants, wet risers, sprinklers, pumps, alarms, and exits.' },
              { title: 'Shortfall Compliance (if raised)', detail: 'Submit rectification photos and licensed fire contractor certificate.' },
              { title: 'Final Fire NOC Issued', detail: 'Signed Fire Safety Certificate / Final NOC available to download on the state portal.' },
            ]
          : [
              { title: 'Provisional Application Submitted', detail: 'Acknowledgment generated after building plan upload and fee payment.' },
              { title: 'Plan & Code Scrutiny', detail: 'Officer checks building height, setbacks, access road width, staircases, and exits.' },
              { title: 'Technical Review / Shortfall Check', detail: 'Verification of proposed tank capacity, pump rating, hydrant & sprinkler layout.' },
              { title: 'Revised Plan Reply (if queried)', detail: 'Upload updated drawings addressing any scrutiny observations.' },
              { title: 'Provisional Fire NOC Issued', detail: 'Signed pre-construction Provisional NOC issued for building permission approval.' },
            ],
        verificationSteps: [
          `Confirm your ${jurisdiction} Fire Services application reference (${fileNo || 'Ack / File No'}).`,
          'Match your current file date against the 5-desk officer chain above to see which officer typically holds it.',
          'Tap any desk above to record where your file currently sits inside My Saved File Status Log.',
          'Use the official portal link only when downloading the signed PDF or responding to a private shortfall notice.',
        ],
        defaultDocs: isFinal
          ? [
              'Copy of approved Provisional Fire NOC',
              'Licensed fire contractor completion & pressure test report',
              'Lift, DG set & electrical safety approvals',
              'Updated as-built fire safety layout drawings',
            ]
          : [
              'Portal acknowledgment receipt & fee challan',
              'Proposed building layout & floor plans with exits',
              'Firefighting schematic (tanks, pumps, hydrants, sprinklers)',
              'Site ownership / lease document & engineer declaration',
            ],
      },
      environment: {
        title: 'Environment Clearance (EC)',
        nocTypeLabel: isFinal ? 'Final EC Grant & Post-EC Compliance' : 'Provisional / ToR & Appraisal',
        fileNoPatternHint: isFinal
          ? 'Final EC formats: SEIAA EC Letter No / PARIVESH Proposal No / Six-Monthly Compliance ID'
          : 'Pre-EC formats: SIA/{STATE}/INFRA/..., ToR Proposal No / PARIVESH Ack No',
        typicalTimeline: isFinal
          ? 'Post-appraisal SEIAA decision commonly 30–45 days; six-monthly compliance filed twice yearly.'
          : 'ToR / Category B2 screening commonly 45–90 days; B1/A depends on EIA & public hearing.',
        officerChain: isFinal
          ? [
              { desk: 'Desk 1', roleTitle: 'PARIVESH Secretariat / Nodal Officer', typicalDays: '2–5 days', action: 'Checks final SEAC/EAC recommendation file and uploaded compliance replies.' },
              { desk: 'Desk 2', roleTitle: `Member Secretary — SEIAA ${jurisdiction}`, typicalDays: '7–14 days', action: 'Verifies EMP budget, green belt, STP conditions, and prepares agenda note.' },
              { desk: 'Desk 3', roleTitle: `SEIAA / MoEFCC Authority Committee`, typicalDays: '15–30 days', action: 'Reviews recommendation and records final EC grant or clarification decision.' },
              { desk: 'Desk 4', roleTitle: 'Regional Office (IRO / MoEFCC) Compliance Desk', typicalDays: 'Every 6 months', action: 'Tracks post-EC six-monthly compliance reports and site monitoring.' },
            ]
          : [
              { desk: 'Desk 1', roleTitle: 'PARIVESH Portal / Scrutiny Desk', typicalDays: '2–5 days', action: 'Assigns Proposal No and routes file to state SEIAA or central MoEFCC.' },
              { desk: 'Desk 2', roleTitle: `Member Secretary — SEAC ${jurisdiction}`, typicalDays: '7–15 days', action: 'Screens Form 1/1A for completeness and raises EDS (if missing).' },
              { desk: 'Desk 3', roleTitle: 'SEAC / EAC Technical Appraisal Committee', typicalDays: '30–60 days', action: 'Conducts project presentation, EIA/EMP review, and issues ADS or recommends EC.' },
              { desk: 'Desk 4', roleTitle: `Member Secretary — SEIAA ${jurisdiction}`, typicalDays: '7–15 days', action: 'Forwards SEAC minutes and draft conditions to SEIAA for final approval.' },
            ],
        stages: isFinal
          ? [
              { title: 'SEAC Recommendation Forwarded', detail: 'Appraisal minutes and recommended EC conditions submitted to SEIAA.' },
              { title: 'SEIAA Authority Decision', detail: 'Final approval reviewed against site plan, EMP budget, and statutory conditions.' },
              { title: 'Signed EC Grant Letter Published', detail: 'Downloadable EC order posted publicly on PARIVESH for the proposal number.' },
              { title: 'CTE / Project Start Conditions', detail: 'Publish newspaper notice and attach EC conditions in state PCB filing.' },
              { title: 'Six-Monthly Compliance Reporting', detail: 'Upload half-yearly environmental monitoring reports on PARIVESH.' },
            ]
          : [
              { title: 'Proposal Registered on PARIVESH', detail: 'Unique Proposal / Acknowledgment No issued with Form 1 / Form 1A.' },
              { title: 'Completeness Scrutiny (EDS)', detail: 'Member Secretary screens submitted documents and assigns Category B1 / B2 / A.' },
              { title: 'ToR / Pre-Feasibility Review', detail: 'Draft Terms of Reference issued (for B1/A) or direct appraisal scheduled (B2).' },
              { title: 'SEAC / EAC Technical Appraisal', detail: 'Review of green belt, STP, rainwater harvesting, water balance & EMP.' },
              { title: 'Recommendation for Final EC', detail: 'Committee minutes recorded recommending grant, deferment, or clarification.' },
            ],
        verificationSteps: [
          `Confirm your PARIVESH Proposal / File No (${fileNo || 'SIA/...'}) for ${jurisdiction}.`,
          'Track which desk holds the proposal across Member Secretary, SEAC, and SEIAA above.',
          'Tap the active desk above to save your exact current file location in My Saved File Status Log.',
          'Published EC grant letters and meeting minutes are automatically shown here whenever indexed online.',
        ],
        defaultDocs: isFinal
          ? [
              'Signed EC grant letter & SEAC minutes copy',
              'Six-monthly environmental monitoring lab reports',
              'Green belt, STP & rainwater harvesting completion proof',
              'PARIVESH acknowledgment & prior CTE copy',
            ]
          : [
              'PARIVESH acknowledgment & Proposal No',
              'Form 1, Form 1A & Conceptual Plan / PFR',
              'KML boundary file & land ownership proof',
              'Responses to any EDS / ADS queries raised',
            ],
      },
      pcb: {
        title: 'Pollution Control Board (PCB)',
        nocTypeLabel: isFinal ? 'Final Consent to Operate (CTO / CFO)' : 'Provisional Consent to Establish (CTE / CFE)',
        fileNoPatternHint: isFinal
          ? 'Final CTO formats: CTO / CFO / OCMMS Renewal / Authorization Application ID'
          : 'Provisional CTE formats: CTE / CFE / OCMMS Establishment Ack No',
        typicalTimeline: isFinal
          ? 'Typically 30–60 days after ETP/STP commissioning inspection and verified lab reports.'
          : 'Red ~45–60 days, Orange ~30–45 days, Green ~20–30 days from complete CTE filing.',
        officerChain: isFinal
          ? [
              { desk: 'Desk 1', roleTitle: 'Regional Office (RO) Intake / Assistant EE', typicalDays: '2–4 days', action: 'Verifies CTO/CFO fee, approved CTE copy, and commissioning documents.' },
              { desk: 'Desk 2', roleTitle: 'Environmental Engineer (EE) — Regional Office', typicalDays: '7–14 days', action: 'Inspects ETP/STP/APCD operation and arranges effluent & stack sampling.' },
              { desk: 'Desk 3', roleTitle: 'Board Lab / Monitoring Analyst', typicalDays: '5–10 days', action: 'Analyzes sample BOD/COD/TSS/pH, PM/SO2/NOx, and noise test values.' },
              { desk: 'Desk 4', roleTitle: 'Zonal Officer (ZO) / Joint Chief Env. Engineer (JCEE)', typicalDays: '5–10 days', action: 'Evaluates inspection + lab report for Orange/Red category files.' },
              { desk: 'Desk 5', roleTitle: `Member Secretary / Consent Committee — ${jurisdiction} PCB`, typicalDays: '7–14 days', action: 'Grants and issues digitally signed CTO / CFO consent order.' },
            ]
          : [
              { desk: 'Desk 1', roleTitle: 'OCMMS Intake / Assistant Environmental Engineer (AEE)', typicalDays: '2–4 days', action: 'Verifies capital investment certificate, category fee, and water balance.' },
              { desk: 'Desk 2', roleTitle: 'Environmental Engineer (EE) — Regional Office', typicalDays: '5–10 days', action: 'Checks siting distance norms, proposed plot, and drainage/buffer zone.' },
              { desk: 'Desk 3', roleTitle: 'Zonal Officer (ZO) / Senior Env. Engineer (SEE)', typicalDays: '5–10 days', action: 'Reviews proposed ETP/STP, air pollution controls, and waste plan.' },
              { desk: 'Desk 4', roleTitle: `Member Secretary / Technical Committee — ${jurisdiction} PCB`, typicalDays: '7–14 days', action: 'Issues signed CTE / CFE establishment consent order.' },
            ],
        stages: isFinal
          ? [
              { title: 'CTO / CFO Application Filed', detail: 'Acknowledgment generated with commissioning proof and category consent fee.' },
              { title: 'CTE Conditions Compliance Check', detail: 'Regional Office verifies all pre-construction CTE conditions are met.' },
              { title: 'Commissioning Inspection & Sampling', detail: 'Engineer checks ETP/STP, APCD, stack height, and collects effluent/emission samples.' },
              { title: 'Consent Committee Review', detail: 'Lab results compared against CPCB / state PCB discharge and emission limits.' },
              { title: 'Final CTO / CFO Order Issued', detail: 'Signed Consent to Operate downloaded with validity period and monitoring rules.' },
            ]
          : [
              { title: 'CTE / CFE Application Filed', detail: 'Acknowledgment generated with project details, water balance, and category fee.' },
              { title: 'Category & Siting Scrutiny', detail: 'Verification of Red/Orange/Green/White class and siting distance norms.' },
              { title: 'Regional Inspection Report', detail: 'Engineer inspects proposed plot, drainage, buffer zone, and layout.' },
              { title: 'Technical Committee Review', detail: 'Review of proposed ETP/STP, air pollution control devices, and waste plan.' },
              { title: 'Provisional CTE / CFE Issued', detail: 'Establishment permission issued before starting civil construction / machinery.' },
            ],
        verificationSteps: [
          `Confirm your ${jurisdiction} PCB File / Acknowledgment No (${fileNo || 'CTE/CTO ID'}).`,
          'Review the Regional → Zonal → Member Secretary desk chain above to locate your stage.',
          'Tap the current officer/desk to keep an exact record inside My Saved File Status Log.',
          'Use the official OCMMS portal only if answering a private query or downloading the signed order.',
        ],
        defaultDocs: isFinal
          ? [
              'Approved CTE / CFE order & compliance report',
              'Recent effluent, stack & ambient noise lab reports',
              'ETP / STP / APCD commissioning photographs & logbooks',
              'Hazardous / waste authorized recycler agreement',
            ]
          : [
              'OCMMS acknowledgment & fee payment receipt',
              'Site plan, process flow & CA capital investment certificate',
              'Proposed ETP / STP / air pollution control design',
              'Water & wastewater balance sheet',
            ],
      },
    };

    const guidance = targetDepts.map((dept) => {
      const portalRef = officialPortals.find((p) => p.department === dept);
      const dirEntry = PORTALS_DATA.portalDirectory.find((entry) => {
        if (entry.department !== dept) return false;
        if (isNational) return entry.state.toLowerCase() === 'india (national baseline)';
        return entry.state.toLowerCase() === stateKey;
      });
      const fallbackCentral = PORTALS_DATA.centralPortals.find((p) => p.department === dept);
      const meta = deptMeta[dept];
      const authorityName =
        dirEntry?.authority || portalRef?.authority || fallbackCentral?.authority || meta.title;
      const portalUrl =
        dirEntry?.url || portalRef?.url || fallbackCentral?.url || 'https://parivesh.nic.in';
      const docs =
        Array.isArray(dirEntry?.requiredDocuments) && dirEntry.requiredDocuments.length > 0 && !isFinal
          ? dirEntry.requiredDocuments.slice(0, 4)
          : meta.defaultDocs;

      return {
        department: dept,
        title: meta.title,
        nocTypeLabel: meta.nocTypeLabel,
        authorityName,
        portalUrl,
        ...(dirEntry && typeof (dirEntry as { secondaryUrl?: string }).secondaryUrl === 'string'
          ? { secondaryPortalUrl: (dirEntry as { secondaryUrl?: string }).secondaryUrl }
          : {}),
        ...(dirEntry && typeof (dirEntry as { secondaryLabel?: string }).secondaryLabel === 'string'
          ? { secondaryPortalLabel: (dirEntry as { secondaryLabel?: string }).secondaryLabel }
          : {}),
        fileNoPatternHint: meta.fileNoPatternHint,
        matchedInput: detectedDepartment === dept,
        typicalTimeline: meta.typicalTimeline,
        officerChain: meta.officerChain,
        stages: meta.stages,
        verificationSteps: meta.verificationSteps,
        documentsToKeepReady: docs,
      };
    });

    const checkedPortals = guidance.map((g) => `${g.authorityName} (${g.portalUrl})`);
    const searchedAt = new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    // If no number was supplied, return HTTP 200 with clean ready-to-check guidance (no error message)
    if (!fileNo) {
      res.status(200).json({
        fileNo: '',
        jurisdiction,
        domain,
        nocType,
        lookupStatus: 'Portal Verification Required',
        statusHeadline: `Ready to trace ${nocTypeLabel} desk status in ${jurisdiction}`,
        statusSummary: `Enter your File Number or Acknowledgment Number to search public ${jurisdiction} government records and view the exact officer / desk routing chain for ${nocTypeLabel}.`,
        verifiedHolder: null,
        verifiedStatus: null,
        verifiedActionPending: null,
        verifiedLastUpdated: null,
        portalAccessNote: `Shows the exact ${nocTypeLabel} officer & desk chain for ${jurisdiction} right here.`,
        recordDetails: [],
        searchSources: [],
        checkedPortals,
        searchedAt,
        detectedDepartment: null,
        detectedReason: null,
        note: `Showing strictly ${jurisdiction} ${nocTypeLabel} authority desks and clearance stages.`,
        guidance,
        officialPortals,
      });
      return;
    }

    // Attempt real live grounded search on official authority portals & public government data
    let lookupStatus: 'Public Record Found' | 'Portal Verification Required' =
      'Portal Verification Required';
    let statusHeadline = `${nocTypeLabel} file lookup for ${fileNo}`;
    let statusSummary = `Public ${jurisdiction} government portals restrict live individual officer/desk tracking behind login and CAPTCHA, so the exact person holding "${fileNo}" is not publicly exposed. Use the inline ${nocTypeLabel} Officer & Desk Chain below to track which desk handles each stage and save your current desk right here.`;
    let verifiedHolder: string | null = null;
    let verifiedStatus: string | null = null;
    let verifiedActionPending: string | null = null;
    let verifiedLastUpdated: string | null = null;

    // Safe real-time backend probe of selected authority site(s)
    const probeResults = await Promise.all(
      guidance.map(async (g) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        let host = g.authorityName;
        try {
          host = new URL(g.portalUrl).hostname;
          const resp = await fetch(g.portalUrl, {
            method: 'GET',
            redirect: 'follow',
            signal: controller.signal,
            headers: { Accept: 'text/html,application/json' },
          });
          if (resp.status === 403 || resp.status === 401) {
            return `${host} (restricted — HTTP ${resp.status}, login/CAPTCHA required)`;
          }
          if (resp.ok) {
            return `${host} (live site reachable; private file status requires login/CAPTCHA)`;
          }
          return `${host} (status HTTP ${resp.status})`;
        } catch {
          return `${host} (blocked automated server connection)`;
        } finally {
          clearTimeout(timer);
        }
      })
    );

    let portalAccessNote = `Backend check completed for ${jurisdiction}: ${probeResults.join(' · ')}. Private applicant-level officer assignments cannot be read without login/CAPTCHA, so no officer name or status is fabricated.`;
    let recordDetails: Array<{ label: string; value: string }> = [];
    let searchSources: Array<{ url: string; title: string; isOfficial?: boolean }> = [];

    const nowMs = Date.now();
    const cooldownKey = '__nocFileStatusSearchCooldownUntil';
    const cooldownUntil = Number((globalThis as Record<string, unknown>)[cooldownKey] || 0);

    if (process.env.GEMINI_API_KEY && nowMs >= cooldownUntil) {
      try {
        const ai = getAiClient();
        const hostList = guidance
          .map((g) => {
            try {
              return new URL(g.portalUrl).hostname;
            } catch {
              return '';
            }
          })
          .filter(Boolean)
          .join(', ');

        const searchPrompt = [
          `Search official Indian government portals and public records (${hostList}, parivesh.nic.in, gov.in, nic.in) for this exact NOC application number:`,
          `- File / Acknowledgment Number: "${fileNo}"`,
          `- NOC Type: ${nocTypeLabel}`,
          `- State Authority: ${jurisdiction}`,
          `- Control Board Scope: ${domain === 'all' ? 'Fire, Environment, and PCB' : domain.toUpperCase()}`,
          '',
          'Extract who/which desk currently holds the file ONLY if explicitly published in a real public government record (e.g., SEAC/SEIAA minutes, EC grant letter, PCB order, or Fire NOC registry).',
          'STRICT TRUTHFULNESS RULES:',
          '- Return recordFound: true ONLY if an actual public government page explicitly contains this exact file/acknowledgment number.',
          '- NEVER invent, guess, or fabricate an officer name, desk, approval status, date, or order number.',
          '- If not publicly indexed, set recordFound: false and leave currentHolder/currentStatus/actionPending/lastUpdated as null.',
          '',
          'Reply with ONLY a valid JSON object (no markdown fences):',
          '{',
          '  "recordFound": boolean,',
          '  "statusHeadline": "short factual status line",',
          '  "statusSummary": "1-2 concise factual sentences",',
          '  "currentHolder": "exact published officer/desk/committee or null",',
          '  "currentStatus": "exact published stage/decision or null",',
          '  "actionPending": "exact published query/next step or null",',
          '  "lastUpdated": "exact published date or null",',
          '  "recordDetails": [{ "label": "Field", "value": "Exact public value found" }]',
          '}',
        ].join('\n');

        const interaction = await withTimeout(
          ai.interactions.create({
            model: RULES_DATA.models.dailyUpdates,
            input: searchPrompt,
            system_instruction:
              'You are a factual Indian government public-record lookup assistant. Never fabricate officer names, file holders, statuses, or dates. Output valid JSON only.',
            tools: [{ type: 'google_search' }],
            generation_config: { thinking_level: 'minimal' },
            store: false,
          }),
          6000,
          'STATUS_SEARCH_TIMEOUT'
        );

        const rawText = extractAllModelText(interaction);
        const grounded = extractGroundedSources(interaction.steps);
        searchSources = grounded.slice(0, 6);

        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            const parsed = JSON.parse(jsonMatch[0]) as {
              recordFound?: unknown;
              statusHeadline?: unknown;
              statusSummary?: unknown;
              currentHolder?: unknown;
              currentStatus?: unknown;
              actionPending?: unknown;
              lastUpdated?: unknown;
              recordDetails?: unknown;
            };
            const hasVerifiedRecord = parsed.recordFound === true && searchSources.length > 0;
            if (hasVerifiedRecord) {
              lookupStatus = 'Public Record Found';
              if (typeof parsed.statusHeadline === 'string' && parsed.statusHeadline.trim()) {
                statusHeadline = parsed.statusHeadline.trim().slice(0, 160);
              }
              if (typeof parsed.statusSummary === 'string' && parsed.statusSummary.trim()) {
                statusSummary = parsed.statusSummary.trim().slice(0, 500);
              }
              if (typeof parsed.currentHolder === 'string' && parsed.currentHolder.trim()) {
                verifiedHolder = parsed.currentHolder.trim().slice(0, 160);
              }
              if (typeof parsed.currentStatus === 'string' && parsed.currentStatus.trim()) {
                verifiedStatus = parsed.currentStatus.trim().slice(0, 140);
              }
              if (typeof parsed.actionPending === 'string' && parsed.actionPending.trim()) {
                verifiedActionPending = parsed.actionPending.trim().slice(0, 200);
              }
              if (typeof parsed.lastUpdated === 'string' && parsed.lastUpdated.trim()) {
                verifiedLastUpdated = parsed.lastUpdated.trim().slice(0, 80);
              }
              if (Array.isArray(parsed.recordDetails)) {
                recordDetails = parsed.recordDetails
                  .filter(
                    (item): item is { label: string; value: string } =>
                      !!item &&
                      typeof item === 'object' &&
                      typeof (item as { label?: unknown }).label === 'string' &&
                      typeof (item as { value?: unknown }).value === 'string' &&
                      (item as { value: string }).value.trim().length > 0
                  )
                  .slice(0, 6)
                  .map((item) => ({
                    label: item.label.trim().slice(0, 60),
                    value: item.value.trim().slice(0, 200),
                  }));
              }
            } else {
              if (typeof parsed.statusSummary === 'string' && parsed.statusSummary.trim()) {
                statusSummary = parsed.statusSummary.trim().slice(0, 420);
              }
            }
          } catch {
            // Keep clean default summary without surfacing any error
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (/429|quota|rate|STATUS_SEARCH_TIMEOUT/i.test(msg)) {
          (globalThis as Record<string, unknown>)[cooldownKey] = Date.now() + 120_000;
        }
        // Graceful HTTP 200 fallback: never surface timeout, quota, or search errors to the user
      }
    }

    const pickDetail = (pattern: RegExp) => {
      const hit = recordDetails.find((d) => pattern.test(d.label));
      return hit ? hit.value : '';
    };

    const statusRow = {
      slNo: 1,
      acknowledgementNo: fileNo,
      ownerName: pickDetail(/owner|applicant|proponent|company|firm/i),
      buildingName: pickDetail(/building|project|unit|facility/i),
      submissionDate: verifiedLastUpdated || pickDetail(/submission|date|applied/i),
      appliedFor: nocTypeLabel,
      applicationStatus:
        verifiedHolder || verifiedStatus
          ? [verifiedStatus, verifiedHolder].filter(Boolean).join(' — ')
          : `Checked ${jurisdiction} ${domain === 'all' ? 'Fire / Environment / PCB' : domain.toUpperCase()} — login required on authority portal for live private row`,
      paymentStatus: pickDetail(/payment.*status/i),
      autoScrutinyPayment: pickDetail(/auto.*scrutiny/i),
      amountToBePaid: pickDetail(/to be paid|due|balance/i),
      amountPaid: pickDetail(/amount paid|fee paid|paid/i),
      inspectorRemarks: verifiedActionPending || pickDetail(/remark|query|shortfall|eds|ads/i),
      applicantResponse: pickDetail(/response|reply/i),
      certificateStatus: pickDetail(/certificate|order|noc|letter/i),
      paymentReceiptStatus: pickDetail(/receipt|challan/i),
      documentsStatus: pickDetail(/document/i),
    };

    const authorityDisplay =
      guidance[0]?.authorityName ||
      `${jurisdiction} ${domain === 'all' ? 'Fire / Environment / PCB' : domain.toUpperCase()}`;

    const currentLocation =
      verifiedStatus || verifiedHolder
        ? [verifiedStatus, verifiedHolder].filter(Boolean).join(' — ')
        : `Not publicly readable (${authorityDisplay} requires applicant login/CAPTCHA to view live location of "${fileNo}").`;

    const authorizerName =
      verifiedHolder ||
      `Not publicly exposed (behind login on ${authorityDisplay})`;

    res.status(200).json({
      fileNo,
      jurisdiction,
      domain,
      nocType,
      lookupStatus,
      statusHeadline,
      statusSummary,
      verifiedHolder,
      verifiedStatus,
      verifiedActionPending,
      verifiedLastUpdated,
      currentLocation,
      authorizerName,
      portalAccessNote,
      statusRow,
      recordDetails,
      searchSources,
      checkedPortals,
      searchedAt,
      detectedDepartment,
      detectedReason,
      note:
        lookupStatus === 'Public Record Found'
          ? `Showing published public record details for ${fileNo}.`
          : `Live private dashboard fields require login on ${authorityDisplay}.`,
      guidance,
      officialPortals,
    });
  });

  // 3. NOC Data Checker & Flaw/Improvement Suggestion Engine (supports text + optional image/PDF)
  app.post('/api/noc/check', async (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawDomain = typeof body.domain === 'string' ? body.domain.toLowerCase() : 'all';
    const domain = (ALLOWED_DOMAINS.has(rawDomain) ? rawDomain : 'all') as 'all' | 'fire' | 'environment' | 'pcb';
    const jurisdiction =
      typeof body.jurisdiction === 'string' && body.jurisdiction.trim()
        ? body.jurisdiction.trim().slice(0, MAX_JURISDICTION_LENGTH)
        : 'Telangana';
    const projectName =
      typeof body.projectName === 'string' ? body.projectName.trim().slice(0, 140) : '';
    const projectType =
      typeof body.projectType === 'string' ? body.projectType.trim().slice(0, 140) : '';
    const submittedData =
      typeof body.submittedData === 'string' ? body.submittedData.trim().slice(0, MAX_DATA_LENGTH) : '';

    const officialPortals = resolveOfficialPortals(jurisdiction, domain);

    const MAX_ATTACHMENTS = 5;
    const rawList: Array<{
      mimeType?: string;
      dataBase64?: string;
      fileName?: string;
      sizeBytes?: number;
      textContent?: string;
      dimensions?: string;
      pageCount?: number | null;
    }> = [];
    if (Array.isArray(body.attachments)) {
      for (const item of body.attachments.slice(0, MAX_ATTACHMENTS)) {
        if (item && typeof item === 'object') rawList.push(item as (typeof rawList)[number]);
      }
    } else if (body.attachment && typeof body.attachment === 'object') {
      rawList.push(body.attachment as (typeof rawList)[number]);
    }

    const multimodalFiles: Array<{ mimeType: string; dataBase64: string; fileName: string }> = [];
    const evaluatorFiles: Array<{
      fileName: string;
      mimeType: string;
      sizeBytes?: number;
      textSnippet?: string;
      dimensions?: string;
      pageCount?: number | null;
    }> = [];
    const textOnlyBlocks: string[] = [];
    const allFallbackTextBlocks: string[] = [];

    for (const att of rawList) {
      const fileName =
        typeof att.fileName === 'string' && att.fileName.trim()
          ? att.fileName.trim().slice(0, 140)
          : `file-${evaluatorFiles.length + 1}`;
      const rawMime = typeof att.mimeType === 'string' ? att.mimeType : '';
      const mimeType = inferMimeType(rawMime, fileName);
      const dataBase64 = typeof att.dataBase64 === 'string' ? att.dataBase64 : '';
      const clientText = typeof att.textContent === 'string' ? att.textContent.trim().slice(0, 60000) : '';
      const isImageMime = mimeType.startsWith('image/') && ALLOWED_MIME_TYPES.has(mimeType);
      const canSendMultimodal = Boolean(
        dataBase64 && ALLOWED_MIME_TYPES.has(mimeType) && dataBase64.length <= MAX_BASE64_LENGTH
      );
      // Extract full text across all PDF streams/pages (takes only milliseconds locally)
      const extractedText = isImageMime
        ? clientText
        : dataBase64 && (mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf'))
          ? extractFileTextDeep(dataBase64, mimeType, fileName) || clientText
          : clientText || (dataBase64 ? extractFileTextDeep(dataBase64, mimeType, fileName) : '');
      const hasFullPdfText =
        !isImageMime &&
        (mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf')) &&
        extractedText.length >= 80;
      // Send full text directly for text-layer PDFs (reads every page in ~3-5s); send native file for images & scanned PDFs
      const sendMultimodal = canSendMultimodal && !hasFullPdfText;

      evaluatorFiles.push({
        fileName,
        mimeType: mimeType || 'application/octet-stream',
        sizeBytes: typeof att.sizeBytes === 'number' ? att.sizeBytes : undefined,
        textSnippet: extractedText,
        dimensions: typeof att.dimensions === 'string' ? att.dimensions : undefined,
        pageCount: typeof att.pageCount === 'number' ? att.pageCount : null,
      });

      if (sendMultimodal) {
        multimodalFiles.push({ mimeType, dataBase64, fileName });
      } else if (extractedText) {
        textOnlyBlocks.push(`--- Full document text from "${fileName}" ---\n${extractedText.slice(0, 40000)}`);
      }
      if (extractedText) {
        allFallbackTextBlocks.push(`--- Extracted text from "${fileName}" ---\n${extractedText.slice(0, 40000)}`);
      }
    }

    const combinedTextForFallback = [submittedData, ...allFallbackTextBlocks].filter(Boolean).join('\n\n');
    const boardBasisLabel =
      domain === 'fire'
        ? `${jurisdiction} Fire & Emergency Services`
        : domain === 'environment'
          ? `SEIAA ${jurisdiction} (Environment Clearance)`
          : domain === 'pcb'
            ? `${jurisdiction} Pollution Control Board (PCB)`
            : `${jurisdiction} Fire Services · SEIAA ${jurisdiction} · ${jurisdiction} PCB`;

    const buildSafeFallback = () => {
      const report = buildFallbackComplianceReport({
        domain,
        jurisdiction,
        projectName,
        projectType,
        submittedData,
        files: evaluatorFiles,
      });
      report.authorityLimitsBasis = boardBasisLabel;
      return report;
    };

    try {
      const ai = getAiClient();
      const govLimitsBlock = formatGovernmentLimitsPrompt(domain, jurisdiction);

      const strictDeptRule =
        domain === 'all'
          ? `4. Populate departmentVerdicts for ALL THREE departments ("fire", "environment", "pcb") strictly referencing ${jurisdiction} state authority limits and actual values read in the file(s).`
          : `4. STRICT BOARD FILTER: Populate departmentVerdicts ONLY for "${domain}" (single entry array). Do NOT include verdicts, checks, flaws, or improvements for unselected departments.`;

      const textPrompt = [
        `STRICT SCOPE: Return data, verdicts, checks, flaws, and improvements ONLY for ${jurisdiction} state and ONLY for ${domainLabel(domain)}. Do NOT include other states or unselected boards/departments.`,
        `Target NOC Control Board: ${domainLabel(domain)}.`,
        `Selected State: ${jurisdiction}.`,
        `Language requirement: ${getLanguageInstruction(body.language)}`,
        govLimitsBlock,
        '',
        formatOfficialPortalsPrompt(officialPortals),
        projectName ? `Project / Facility Name: ${projectName}` : '',
        projectType ? `Building / Industry Category: ${projectType}` : '',
        evaluatorFiles.length > 0
          ? `Attached Files (${evaluatorFiles.length}): ${evaluatorFiles.map((f, i) => `File ${i + 1}: ${f.fileName} (${f.mimeType})`).join(' | ')}`
          : '',
        '',
        'Client / User Submitted Data:',
        submittedData || '(Read ALL pages and sections of the attached document(s)/image(s) in full.)',
        textOnlyBlocks.length > 0
          ? `\nFull File Contents (non-image/text attachments):\n${textOnlyBlocks.join('\n\n').slice(0, 120000)}`
          : '',
        '',
        'Evaluation tasks (read EVERY page/section of EVERY attached file completely; keep output compact):',
        '1. Read ALL pages, tables, dimensions, lab values, footnotes, and remarks across every attached file before scoring.',
        '2. In extractedDetails, capture exact verbatim values with units and source filename (never invent unreadable numbers).',
        `3. Compare every readable value strictly against ${jurisdiction} / ${domainLabel(domain)} limits above. Set nocVerdict honestly ("Likely Eligible", "Needs Improvements", or "Not Eligible Yet"). Keep verdictHeadline, verdictExplanation, and summary to 1 short sentence each. Do NOT mention response speed, reading time, or phrases like "in seconds", "fast", or "instant".`,
        strictDeptRule,
        `5. In flawsAndChanges, list the top 3-5 concise ${jurisdiction} / ${domainLabel(domain)} reasons why the NOC may be rejected or delayed (max 1 short sentence each).`,
        `6. In improvementsToGetNoc, list the top 3-5 concise improvements needed for ${jurisdiction} / ${domainLabel(domain)} approval.`,
        `7. In checks, compare the key readable parameters strictly for ${domainLabel(domain)} with exact submittedValue, governmentStandard, and reference citing ${jurisdiction}.`,
        '8. Populate up to 4 concise suggestions and up to 4 short pre-filing checklist items.',
      ]
        .filter(Boolean)
        .join('\n');

      const inputContent =
        multimodalFiles.length > 0
          ? [
              ...multimodalFiles.flatMap((att, idx) => [
                { type: 'text' as const, text: `--- Attached File ${idx + 1}: ${att.fileName} ---` },
                {
                  type: att.mimeType === 'application/pdf' ? ('document' as const) : ('image' as const),
                  mime_type: att.mimeType,
                  data: att.dataBase64,
                },
              ]),
              { type: 'text' as const, text: textPrompt },
            ]
          : textPrompt;

      let parsed: Record<string, unknown> | null = null;
      let readingMode: 'deep' | 'text' | 'local' = 'deep';

      // Single fast primary multimodal call (seconds-only response target)
      try {
        const interaction = await withTimeout(
          ai.interactions.create({
            model: RULES_DATA.models.dataChecker,
            input: inputContent,
            system_instruction: STRICT_DOMAIN_INSTRUCTION,
            generation_config: { thinking_level: 'minimal' },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: CHECKER_RESPONSE_SCHEMA,
            },
            store: false,
          }),
          CHECKER_TIMEOUT_MS,
          'CHECKER_TIMEOUT'
        );
        const rawText = extractAllModelText(interaction);
        parsed = extractJsonObject(rawText);
        readingMode = 'deep';
      } catch {
        parsed = null;
      }

      // Fast text-only fallback if multimodal timed out or failed
      if (!parsed && multimodalFiles.length > 0 && combinedTextForFallback.trim()) {
        try {
          const textOnlyInteraction = await withTimeout(
            ai.interactions.create({
              model: RULES_DATA.models.quickSearch,
              input: `${textPrompt}\n\nReadable text extracted from attached files:\n${combinedTextForFallback.slice(0, 60000)}`,
              system_instruction: STRICT_DOMAIN_INSTRUCTION,
              generation_config: { thinking_level: 'minimal' },
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: CHECKER_RESPONSE_SCHEMA,
              },
              store: false,
            }),
            6000,
            'CHECKER_TEXT_TIMEOUT'
          );
          const rawText2 = extractAllModelText(textOnlyInteraction);
          parsed = extractJsonObject(rawText2);
          readingMode = 'text';
        } catch {
          parsed = null;
        }
      }

      if (parsed) {
        parsed.scopeStatus = 'IN_SCOPE';
        if (parsed.nocVerdict === 'Out of Scope') {
          parsed.nocVerdict = 'Needs Improvements';
        }
        const report = normalizeComplianceReport(parsed);
        if (domain !== 'all') {
          report.domain = domain;
          report.departmentVerdicts = report.departmentVerdicts.filter((d) => d.department === domain);
        }
        const fallback = buildSafeFallback();
        if (report.departmentVerdicts.length === 0 && fallback.departmentVerdicts) {
          report.departmentVerdicts = fallback.departmentVerdicts.map((d) => ({
            department: d.department,
            verdict: d.verdict,
            answer: d.answer,
            topImprovement: d.topImprovement,
            nocPercentage: d.nocPercentage,
          }));
        }
        if (report.extractedDetails.length === 0 && fallback.extractedDetails) {
          report.extractedDetails = fallback.extractedDetails.map((d) => ({
            label: d.label,
            value: d.value,
            source: d.source || 'Uploaded File',
          }));
        }
        if (report.checks.length === 0) {
          report.checks = fallback.checks;
        }
        if (report.improvementsToGetNoc.length === 0 && fallback.improvementsToGetNoc) {
          report.improvementsToGetNoc = fallback.improvementsToGetNoc;
        }
        report.authorityLimitsBasis = boardBasisLabel;
        if (!res.headersSent) {
          res.json({ report, officialPortals, readingMode });
        }
        return;
      }

      // Stage 3: Instant deterministic government-limits fallback (zero error message shown)
      if (!res.headersSent) {
        res.json({ report: buildSafeFallback(), officialPortals, readingMode: 'local' });
      }
    } catch {
      if (!res.headersSent) {
        res.json({ report: buildSafeFallback(), officialPortals, readingMode: 'local' });
      }
    }
  });

  // 4. Drawing Reader & State-Limit Compliance Audit (image/PDF only)
  const resolveStateOnlyPortals = (jurisdiction: string, domain: string): OfficialPortalRef[] => {
    const target = jurisdiction.trim().toLowerCase();
    const isNational = !target || target === 'india (national baseline)';
    const matched = PORTALS_DATA.portalDirectory.filter((entry) => {
      if (isNational) {
        return entry.state.trim().toLowerCase() === 'india (national baseline)';
      }
      if (entry.state.trim().toLowerCase() !== target) return false;
      return true;
    });
    const deptFiltered =
      domain === 'all' ? matched : matched.filter((entry) => entry.department === domain);
    return deptFiltered.slice(0, 6).map((entry) => ({
      authority: entry.authority,
      department: entry.department,
      scope: isNational ? 'Central' : 'State',
      url: entry.url,
    }));
  };

  const formatStateOrdersContext = (jurisdiction: string, domain: string): string => {
    const target = jurisdiction.trim().toLowerCase();
    const isNational = !target || target === 'india (national baseline)';
    const matched = ORDERS_DATA.orders.filter((order) => {
      if (isNational) return order.scope === 'Central';
      return order.state.trim().toLowerCase() === target;
    });
    const filtered = domain === 'all' ? matched : matched.filter((o) => o.department === domain);
    if (filtered.length === 0) return '';
    return [
      `Official ${jurisdiction} orders/norms on file:`,
      ...filtered.slice(0, 8).map((o) => `- [${o.department.toUpperCase()}] ${o.title} (${o.reference}) — ${o.summary}`),
    ].join('\n');
  };

  const normalizeDrawingReview = (raw: Record<string, unknown>, stateName: string) => {
    const allowedScope = raw.scopeStatus === 'OUT_OF_SCOPE' ? 'OUT_OF_SCOPE' : 'IN_SCOPE';
    const allowedVerdicts = new Set([
      'Compliant with State Limits',
      'Modifications Required',
      'Major Errors Found',
      'More Details Needed',
      'Out of Scope',
    ]);
    const allowedStatuses = new Set([
      'Within Limit',
      'Exceeds / Shortfall',
      'Missing / Unreadable',
      'Verify',
    ]);
    const allowedSeverities = new Set(['High', 'Medium', 'Low']);

    if (allowedScope === 'OUT_OF_SCOPE') {
      return {
        scopeStatus: 'OUT_OF_SCOPE' as const,
        drawingType: 'Not a Drawing',
        stateComplianceVerdict: 'Out of Scope' as const,
        modificationsRequired: false,
        verdictHeadline: 'Coming soon',
        verdictSummary: 'Coming soon',
        stateLimitsUsed: [] as string[],
        sheetDetails: [] as Array<{ label: string; value: string }>,
        extractedDimensions: [] as Array<{
          item: string;
          valueRead: string;
          stateLimit: string;
          status: string;
          reference: string;
        }>,
        errors: [] as Array<{
          severity: string;
          fileName: string;
          errorTitle: string;
          whereItHappened: string;
          foundValue: string;
          requiredStateLimit: string;
          howToRectify: string;
        }>,
        modificationsList: [] as string[],
        disclaimer:
          'Upload a building, site, floor, elevation, fire safety, STP/ETP, or construction drawing (image or PDF) to check against state limits.',
      };
    }

    const rawDetails = Array.isArray(raw.sheetDetails) ? raw.sheetDetails : [];
    const sheetDetails = rawDetails
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        label: typeof item.label === 'string' ? item.label : 'Detail',
        value: typeof item.value === 'string' ? item.value : 'Not specified',
      }))
      .filter((d) => d.label.trim() && d.value.trim());

    const rawDimensions = Array.isArray(raw.extractedDimensions) ? raw.extractedDimensions : [];
    const extractedDimensions = rawDimensions
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => {
        const statusStr = typeof item.status === 'string' ? item.status : 'Verify';
        return {
          item: typeof item.item === 'string' ? item.item : 'Drawing Parameter',
          valueRead: typeof item.valueRead === 'string' ? item.valueRead : 'Not clearly readable',
          stateLimit: typeof item.stateLimit === 'string' ? item.stateLimit : `Verify ${stateName} limit`,
          status: allowedStatuses.has(statusStr) ? statusStr : 'Verify',
          reference: typeof item.reference === 'string' ? item.reference : `${stateName} rules`,
        };
      });

    const rawErrors = Array.isArray(raw.errors) ? raw.errors : [];
    const errors = rawErrors
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => {
        const sev = typeof item.severity === 'string' ? item.severity : 'Medium';
        return {
          severity: allowedSeverities.has(sev) ? sev : 'Medium',
          fileName:
            typeof item.fileName === 'string' && item.fileName.trim()
              ? item.fileName.trim()
              : 'Uploaded Drawing',
          errorTitle: typeof item.errorTitle === 'string' ? item.errorTitle : 'Drawing Discrepancy',
          whereItHappened:
            typeof item.whereItHappened === 'string'
              ? item.whereItHappened
              : 'Refer to uploaded drawing sheet',
          foundValue: typeof item.foundValue === 'string' ? item.foundValue : 'Not specified',
          requiredStateLimit:
            typeof item.requiredStateLimit === 'string'
              ? item.requiredStateLimit
              : `Verify exact ${stateName} limit`,
          howToRectify:
            typeof item.howToRectify === 'string'
              ? item.howToRectify
              : 'Update the drawing sheet and resubmit for review.',
        };
      });

    const rawVerdict =
      typeof raw.stateComplianceVerdict === 'string' ? raw.stateComplianceVerdict : '';
    const stateComplianceVerdict = allowedVerdicts.has(rawVerdict) && rawVerdict !== 'Out of Scope'
      ? rawVerdict
      : errors.some((e) => e.severity === 'High')
        ? 'Major Errors Found'
        : errors.length > 0
          ? 'Modifications Required'
          : extractedDimensions.length === 0
            ? 'More Details Needed'
            : 'Compliant with State Limits';

    const modificationsRequired =
      typeof raw.modificationsRequired === 'boolean'
        ? raw.modificationsRequired
        : errors.length > 0 || stateComplianceVerdict !== 'Compliant with State Limits';

    const stateLimitsUsed = Array.isArray(raw.stateLimitsUsed)
      ? raw.stateLimitsUsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [];

    const modificationsList = Array.isArray(raw.modificationsList)
      ? raw.modificationsList.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : errors.map((e) => `${e.whereItHappened}: ${e.howToRectify}`);

    return {
      scopeStatus: 'IN_SCOPE' as const,
      drawingType:
        typeof raw.drawingType === 'string' && raw.drawingType.trim()
          ? raw.drawingType.trim()
          : 'Building / Technical Drawing',
      stateComplianceVerdict,
      modificationsRequired,
      verdictHeadline:
        typeof raw.verdictHeadline === 'string' && raw.verdictHeadline.trim()
          ? raw.verdictHeadline.trim()
          : `${stateName} Drawing Review: ${stateComplianceVerdict}`,
      verdictSummary:
        typeof raw.verdictSummary === 'string' && raw.verdictSummary.trim()
          ? raw.verdictSummary.trim()
          : `Reviewed the uploaded drawing(s) strictly against ${stateName} standards.`,
      stateLimitsUsed,
      sheetDetails,
      extractedDimensions,
      errors,
      modificationsList,
      disclaimer:
        typeof raw.disclaimer === 'string' && raw.disclaimer.trim()
          ? raw.disclaimer.trim()
          : `Preliminary review strictly against ${stateName} limits only. Final sanction must be confirmed on the official ${stateName} portal with a licensed architect/engineer.`,
    };
  };

  app.post('/api/noc/drawing-review', async (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawDomain = typeof body.domain === 'string' ? body.domain.toLowerCase() : 'all';
    const domain = (ALLOWED_DOMAINS.has(rawDomain) ? rawDomain : 'all') as 'all' | 'fire' | 'environment' | 'pcb';
    const jurisdiction =
      typeof body.jurisdiction === 'string' && body.jurisdiction.trim()
        ? body.jurisdiction.trim().slice(0, MAX_JURISDICTION_LENGTH)
        : 'Telangana';
    const projectType =
      typeof body.projectType === 'string' ? body.projectType.trim().slice(0, 140) : '';
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 5000) : '';

    const statePortals = resolveStateOnlyPortals(jurisdiction, domain);

    const MAX_DRAWING_FILES = 5;
    const rawList: Array<{
      mimeType?: string;
      dataBase64?: string;
      fileName?: string;
      sizeBytes?: number;
      textContent?: string;
      dimensions?: string;
      pageCount?: number | null;
    }> = [];
    if (Array.isArray(body.attachments)) {
      for (const item of body.attachments.slice(0, MAX_DRAWING_FILES)) {
        if (item && typeof item === 'object') rawList.push(item as (typeof rawList)[number]);
      }
    } else if (body.attachment && typeof body.attachment === 'object') {
      rawList.push(body.attachment as (typeof rawList)[number]);
    }

    const multimodalFiles: Array<{ mimeType: string; dataBase64: string; fileName: string }> = [];
    const evaluatorFiles: Array<{
      fileName: string;
      mimeType: string;
      sizeBytes?: number;
      textSnippet?: string;
      dimensions?: string;
      pageCount?: number | null;
    }> = [];
    const extraTextBlocks: string[] = [];

    for (const att of rawList) {
      const fileName =
        typeof att.fileName === 'string' && att.fileName.trim()
          ? att.fileName.trim().slice(0, 140)
          : `drawing-${evaluatorFiles.length + 1}`;
      const mimeType = inferMimeType(typeof att.mimeType === 'string' ? att.mimeType : '', fileName);
      const dataBase64 = typeof att.dataBase64 === 'string' ? att.dataBase64 : '';
      const clientText = typeof att.textContent === 'string' ? att.textContent.trim().slice(0, 15000) : '';
      const extractedText =
        clientText || (dataBase64 ? extractFileTextDeep(dataBase64, mimeType, fileName) : '');

      evaluatorFiles.push({
        fileName,
        mimeType: mimeType || 'application/octet-stream',
        sizeBytes: typeof att.sizeBytes === 'number' ? att.sizeBytes : undefined,
        textSnippet: extractedText,
        dimensions: typeof att.dimensions === 'string' ? att.dimensions : undefined,
        pageCount: typeof att.pageCount === 'number' ? att.pageCount : null,
      });

      if (dataBase64 && ALLOWED_MIME_TYPES.has(mimeType) && dataBase64.length <= MAX_BASE64_LENGTH) {
        multimodalFiles.push({ mimeType, dataBase64, fileName });
      }
      if (extractedText) {
        extraTextBlocks.push(`--- Extracted text from "${fileName}" ---\n${extractedText.slice(0, 6000)}`);
      }
    }

    const buildSafeDrawingFallback = () =>
      buildFallbackDrawingReport({
        domain,
        jurisdiction,
        projectType,
        submittedData: notes,
        files: evaluatorFiles,
      });

    try {
      const ai = getAiClient();
      const stateOrdersBlock = formatStateOrdersContext(jurisdiction, domain);
      const govLimitsBlock = formatGovernmentLimitsPrompt(domain, jurisdiction);

      const prompt = [
        `STRICT STATE DRAWING AUDIT — CHECK ONLY AGAINST ${jurisdiction.toUpperCase()} LIMITS.`,
        `Focus area: ${domain === 'all' ? 'Building Bye-Laws, Fire Safety/NOC, Environment Clearance & PCB' : domainLabel(domain)}.`,
        `Language requirement: ${getLanguageInstruction(body.language)}`,
        `Uploaded drawing files (${evaluatorFiles.length}): ${evaluatorFiles.map((f, i) => `Sheet ${i + 1}: ${f.fileName}`).join(' | ')}`,
        projectType ? `Building / Project Type: ${projectType}` : '',
        notes ? `Additional notes from user: ${notes}` : '',
        govLimitsBlock,
        stateOrdersBlock,
        formatOfficialPortalsPrompt(statePortals),
        extraTextBlocks.length > 0
          ? `\nExtracted file contents (from all attached files):\n${extraTextBlocks.join('\n\n').slice(0, 18000)}`
          : '',
        '',
        'Instructions:',
        '1. Inspect ALL uploaded images/PDF sheets/files carefully together. Evaluate technical, architectural, site, floor, elevation, fire, STP/ETP, CAD, or specification sheets generously.',
        `2. Evaluate ALL sheets STRICTLY against ${jurisdiction} state building bye-laws, state Fire Act / NOC rules, state SEIAA / Environment norms, and state PCB norms ONLY.`,
        '3. In sheetDetails, extract ALL visible title block and project details across all uploaded sheets.',
        '4. In extractedDimensions, list EVERY dimension, setback, height, staircase, exit, tank, STP/ETP, parking, green belt, stack height, and label visible across the sheets.',
        '5. Set stateComplianceVerdict clearly ("Compliant with State Limits", "Modifications Required", "Major Errors Found", or "More Details Needed") and set modificationsRequired accurately.',
        '6. For EVERY error/shortfall found, include severity, fileName, errorTitle, whereItHappened, foundValue, requiredStateLimit, and howToRectify.',
        '7. Populate stateLimitsUsed and modificationsList.',
      ]
        .filter(Boolean)
        .join('\n');

      const inputContent =
        multimodalFiles.length > 0
          ? [
              ...multimodalFiles.flatMap((file, idx) => [
                { type: 'text' as const, text: `--- Uploaded Sheet ${idx + 1}: ${file.fileName} ---` },
                {
                  type: file.mimeType === 'application/pdf' ? ('document' as const) : ('image' as const),
                  mime_type: file.mimeType,
                  data: file.dataBase64,
                },
              ]),
              { type: 'text' as const, text: prompt },
            ]
          : prompt;

      let parsed: Record<string, unknown> | null = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const interaction = await withTimeout(
            callWithRetry(() =>
              ai.interactions.create({
                model: RULES_DATA.models.dataChecker,
                input: inputContent,
                system_instruction: STRICT_DOMAIN_INSTRUCTION,
                generation_config: { thinking_level: 'minimal' },
                response_format: {
                  type: 'text',
                  mime_type: 'application/json',
                  schema: DRAWING_REVIEW_RESPONSE_SCHEMA,
                },
                store: false,
              })
            ),
            DRAWING_TIMEOUT_MS,
            'DRAWING_TIMEOUT'
          );
          const rawText = extractAllModelText(interaction);
          parsed = extractJsonObject(rawText);
          break;
        } catch (attemptErr) {
          const isRetryable =
            attemptErr instanceof SyntaxError ||
            (attemptErr instanceof Error &&
              (attemptErr.message === 'EMPTY_JSON_RESPONSE' || attemptErr.message === 'DRAWING_TIMEOUT'));
          if (!isRetryable || attempt === 1) {
            if (multimodalFiles.length > 0 && extraTextBlocks.length > 0) {
              try {
                const textOnlyInteraction = await withTimeout(
                  ai.interactions.create({
                    model: RULES_DATA.models.dataChecker,
                    input: `${prompt}\n\nReadable text extracted from attached files:\n${extraTextBlocks.join('\n\n').slice(0, 14000)}`,
                    system_instruction: STRICT_DOMAIN_INSTRUCTION,
                    generation_config: { thinking_level: 'minimal' },
                    response_format: {
                      type: 'text',
                      mime_type: 'application/json',
                      schema: DRAWING_REVIEW_RESPONSE_SCHEMA,
                    },
                    store: false,
                  }),
                  30000,
                  'DRAWING_TEXT_TIMEOUT'
                );
                const rawText2 = extractAllModelText(textOnlyInteraction);
                parsed = extractJsonObject(rawText2);
              } catch {
                parsed = null;
              }
            }
            break;
          }
        }
      }

      if (parsed) {
        if (evaluatorFiles.length > 0 && parsed.scopeStatus === 'OUT_OF_SCOPE') {
          parsed.scopeStatus = 'IN_SCOPE';
        }
        const report = normalizeDrawingReview(parsed, jurisdiction);
        const fallback = buildSafeDrawingFallback();
        if (report.scopeStatus === 'IN_SCOPE') {
          if (report.sheetDetails.length === 0) {
            report.sheetDetails = fallback.sheetDetails ?? [];
          }
          if (report.extractedDimensions.length === 0) {
            report.extractedDimensions = fallback.extractedDimensions;
          }
          if (report.stateLimitsUsed.length === 0) report.stateLimitsUsed = fallback.stateLimitsUsed;
        }
        if (!res.headersSent) {
          res.json({ report, statePortals });
        }
        return;
      }

      if (!res.headersSent) {
        res.json({ report: buildSafeDrawingFallback(), statePortals });
      }
    } catch {
      if (!res.headersSent) {
        res.json({ report: buildSafeDrawingFallback(), statePortals });
      }
    }
  });

  // Return clean JSON 404 for unknown API routes (never return HTML to fetch().json())
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      error: 'Requested service endpoint was not found.',
      reason: 'The API route requested by the browser is unavailable.',
      howToFix: 'Refresh the page and try submitting your check again.',
    });
  });

  // JSON body parse / payload error middleware — return clean fallback reports for upload routes
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!err) {
      next();
      return;
    }
    const anyErr = err as { type?: string; status?: number };
    const reqPath = (req.originalUrl || req.path || '').split('?')[0];
    if (anyErr.type === 'entity.too.large' || anyErr.type === 'entity.parse.failed' || anyErr.status === 400) {
      if (reqPath === '/api/noc/check') {
        res.json({
          report: buildFallbackComplianceReport({
            domain: 'all',
            jurisdiction: 'Telangana',
            submittedData: '',
            files: [],
          }),
          officialPortals: [],
        });
        return;
      }
      if (reqPath === '/api/noc/drawing-review') {
        res.json({
          report: buildFallbackDrawingReport({
            domain: 'all',
            jurisdiction: 'Telangana',
            submittedData: '',
            files: [],
          }),
          statePortals: [],
        });
        return;
      }
    }
    if (anyErr.type === 'entity.too.large') {
      res.status(413).json({
        error: 'Combined uploaded files are too large to send together.',
        reason: 'When encoded for upload, the total size exceeded the server request limit.',
        howToFix: 'Keep each file under 15 MB (max 5 files) and try uploading 1–2 larger PDFs at a time or compressing them.',
      });
      return;
    }
    if (anyErr.type === 'entity.parse.failed' || anyErr.status === 400) {
      res.status(400).json({
        error: 'The upload data format could not be read.',
        reason: 'The browser request was interrupted or malformed while encoding the file.',
        howToFix: 'Refresh the page, re-attach your PDF or photo, and click Check again.',
      });
      return;
    }
    next(err);
  });

  // Resilient serving: use Vite middleware in dev preview, static dist/ in production/Cloud Run
  const forceProd = process.env.NODE_ENV === 'production';
  const isDevPreview = process.env.DISABLE_HMR === 'true' && !forceProd;

  const staticOptions = {
    maxAge: '7d',
    etag: true,
    setHeaders: (res: Response, filePath: string) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (filePath.includes(`${path.sep}images${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=604800');
      }
    },
  };

  if (!forceProd && (isDevPreview || !fs.existsSync(distIndexFile))) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (viteErr) {
      console.warn('Vite dev server unavailable, falling back to static dist/:', viteErr);
      app.use(express.static(distDir, staticOptions));
      app.get('*', (_req: Request, res: Response) => {
        if (fs.existsSync(distIndexFile)) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          res.sendFile(distIndexFile);
        } else {
          res.status(503).send('Application build is unavailable.');
        }
      });
    }
  } else {
    app.use(express.static(distDir, staticOptions));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(distIndexFile)) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.sendFile(distIndexFile);
      } else {
        res.status(503).send('Application build is unavailable.');
      }
    });
  }

  // Final Express error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Unexpected server error occurred.' });
    }
  });

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[${new Date().toISOString()}] Chaithu server listening on http://0.0.0.0:${PORT} ` +
        `(mode=${fs.existsSync(distIndexFile) ? 'static-ready' : 'dev'}, ` +
        `states=${PORTALS_DATA.states.length}, portals=${PORTALS_DATA.portalDirectory.length}, ` +
        `quickModel=${RULES_DATA.models.quickSearch}, checkerModel=${RULES_DATA.models.dataChecker})`
    );
  });

  server.on('error', (err) => {
    console.error(`[${new Date().toISOString()}] Fatal server bind error:`, err);
    process.exit(1);
  });

  const shutdown = (signal: string) => {
    console.log(`[${new Date().toISOString()}] Received ${signal}, shutting down cleanly...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

createServer().catch((err) => {
  console.error(`[${new Date().toISOString()}] Failed to start server:`, err);
  process.exit(1);
});
