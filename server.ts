import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const distDir = path.resolve(__dirname, 'dist');
const distIndexFile = path.join(distDir, 'index.html');

// Global guards to prevent unhandled rejections from killing the live process
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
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

const ALLOWED_DOMAINS = new Set(['all', 'fire', 'environment', 'pcb']);
const LANGUAGE_INSTRUCTIONS: Record<string, string> = {
  en: 'Respond in clear plain English.',
  te: 'Respond clearly in Telugu (తెలుగు), keeping official technical acronyms, units (sq.m, KLD, mg/L, LPM), and code references (like NBC Part 4, CTE, CTO, BOD, COD, pH) readable.',
  hi: 'Respond clearly in Hindi (हिन्दी), keeping official technical acronyms, units (sq.m, KLD, mg/L, LPM), and code references (like NBC Part 4, CTE, CTO, BOD, COD, pH) readable.',
  ta: 'Respond clearly in Tamil (தமிழ்), keeping official technical acronyms, units (sq.m, KLD, mg/L, LPM), and code references (like NBC Part 4, CTE, CTO, BOD, COD, pH) readable.',
};

function getLanguageInstruction(raw: unknown): string {
  const code = typeof raw === 'string' ? raw.toLowerCase() : 'en';
  return LANGUAGE_INSTRUCTIONS[code] ?? LANGUAGE_INSTRUCTIONS.en;
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const MAX_QUESTION_LENGTH = 20000;
const MAX_DATA_LENGTH = 50000;
const MAX_HISTORY_TURNS = 10;
const MAX_HISTORY_ITEM_LENGTH = 4000;
const MAX_JURISDICTION_LENGTH = 120;
const MAX_BASE64_LENGTH = 6_000_000; // ~4.5 MB raw file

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

const STRICT_DOMAIN_INSTRUCTION = `You are the Chaithu Public Compliance & NOC Advisory Agent.
You are strictly available for public guidance ONLY on these three regulatory domains:
1. Fire Safety & Fire Department NOC (building fire norms, NBC Part 4 Fire & Life Safety, exits, staircases, setbacks, hydrants, sprinklers, alarms, fire NOC applications & renewals).
2. Environment Clearance & Standards (MoEFCC, EIA notifications, SEIAA/SEAC, Category A/B1/B2 screening, green belt ratios, rainwater harvesting, STP, solid waste, environmental management plans).
3. Pollution Control Board (PCB) NOC & Standards (CPCB/SPCB Red/Orange/Green/White categories, Consent to Establish / CTE, Consent to Operate / CTO, effluent discharge limits BOD/COD/TSS/pH, stack emissions PM/SO2/NOx, noise limits, hazardous & e-waste compliance).

STRICT SCOPE & SOURCE RULES:
- If the user asks about ANY topic outside these three domains (e.g., general coding, entertainment, gaming, sports, cooking, shopping, personal finance, medical advice, politics, unrelated legal issues, or casual chit-chat), reply ONLY with the exact text: Coming soon
  Do not add explanations, greetings, or extra sentences before or after "Coming soon".
- For in-scope topics (Fire Safety/NOC, Environment Clearance, and PCB NOC/Standards), draw answers from BOTH official government/board portals (CPCB, MoEFCC/PARIVESH, BIS NBC Part 4, State Fire Services, SEIAA, SPCB) AND any reputable, topic-related websites, engineering guides, technical handbooks, legal/compliance explainers, and industry references. Prioritize official government limits when sources differ, and clearly note when a rule varies by state or should be confirmed on the official board portal.
- Never invent fake government notification numbers, dates, or fake approval guarantees.
- Keep responses fast, clear, practical, structured in plain text (avoid excessive markdown symbols like ### or ** spam), and actionable.
- Always recommend how to modify or fix missing/weak submission data so the client can meet standards before applying for an NOC.`;

const CHECKER_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    scopeStatus: {
      type: 'string',
      enum: ['IN_SCOPE', 'OUT_OF_SCOPE'],
    },
    domain: {
      type: 'string',
      enum: ['fire', 'environment', 'pcb', 'mixed', 'out_of_scope'],
    },
    readinessLevel: {
      type: 'string',
      enum: ['Ready for Filing', 'Needs Revisions', 'Major Gaps Found', 'Out of Scope'],
    },
    summary: { type: 'string' },
    checks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          parameter: { type: 'string' },
          submittedValue: { type: 'string' },
          governmentStandard: { type: 'string' },
          status: {
            type: 'string',
            enum: ['Compliant', 'Gap', 'Missing', 'Review'],
          },
          reference: { type: 'string' },
        },
        required: ['parameter', 'submittedValue', 'governmentStandard', 'status', 'reference'],
      },
    },
    flawsAndChanges: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          issue: { type: 'string' },
          severity: {
            type: 'string',
            enum: ['High', 'Medium', 'Low'],
          },
          impact: { type: 'string' },
        },
        required: ['issue', 'severity', 'impact'],
      },
    },
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          field: { type: 'string' },
          currentValue: { type: 'string' },
          suggestedModification: { type: 'string' },
          rationale: { type: 'string' },
        },
        required: ['field', 'currentValue', 'suggestedModification', 'rationale'],
      },
    },
    checklist: {
      type: 'array',
      items: { type: 'string' },
    },
    disclaimer: { type: 'string' },
  },
  required: [
    'scopeStatus',
    'domain',
    'readinessLevel',
    'summary',
    'checks',
    'flawsAndChanges',
    'suggestions',
    'checklist',
    'disclaimer',
  ],
};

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

interface OfficialPortalRef {
  authority: string;
  department: 'fire' | 'environment' | 'pcb';
  scope: 'Central' | 'State';
  url: string;
}

const CENTRAL_OFFICIAL_PORTALS: OfficialPortalRef[] = [
  {
    authority: 'MoEFCC PARIVESH Portal (Environment Clearance)',
    department: 'environment',
    scope: 'Central',
    url: 'https://parivesh.nic.in',
  },
  {
    authority: 'Central Pollution Control Board (CPCB)',
    department: 'pcb',
    scope: 'Central',
    url: 'https://cpcb.nic.in',
  },
  {
    authority: 'Bureau of Indian Standards (NBC Part 4 Fire Safety)',
    department: 'fire',
    scope: 'Central',
    url: 'https://www.bis.gov.in',
  },
  {
    authority: 'Ministry of Environment, Forest & Climate Change (MoEFCC)',
    department: 'environment',
    scope: 'Central',
    url: 'https://moef.gov.in',
  },
];

const STATE_OFFICIAL_PORTALS: Record<string, OfficialPortalRef[]> = {
  telangana: [
    { authority: 'Telangana State Disaster Response & Fire Services', department: 'fire', scope: 'State', url: 'https://fire.telangana.gov.in' },
    { authority: 'Telangana Pollution Control Board (TGPCB)', department: 'pcb', scope: 'State', url: 'https://tgpcb.cgg.gov.in' },
    { authority: 'SEIAA Telangana (via PARIVESH)', department: 'environment', scope: 'State', url: 'https://parivesh.nic.in' },
  ],
  'andhra pradesh': [
    { authority: 'AP State Disaster Response & Fire Services', department: 'fire', scope: 'State', url: 'https://fire.ap.gov.in' },
    { authority: 'Andhra Pradesh Pollution Control Board (APPCB)', department: 'pcb', scope: 'State', url: 'https://pcb.ap.gov.in' },
    { authority: 'SEIAA Andhra Pradesh (via PARIVESH)', department: 'environment', scope: 'State', url: 'https://parivesh.nic.in' },
  ],
  maharashtra: [
    { authority: 'Maharashtra Pollution Control Board (MPCB)', department: 'pcb', scope: 'State', url: 'https://www.mpcb.gov.in' },
    { authority: 'Maharashtra Fire Services', department: 'fire', scope: 'State', url: 'https://www.mahafireservice.gov.in' },
    { authority: 'SEIAA Maharashtra (via PARIVESH)', department: 'environment', scope: 'State', url: 'https://parivesh.nic.in' },
  ],
  karnataka: [
    { authority: 'Karnataka State Pollution Control Board (KSPCB)', department: 'pcb', scope: 'State', url: 'https://kspcb.karnataka.gov.in' },
    { authority: 'Karnataka State Fire & Emergency Services', department: 'fire', scope: 'State', url: 'https://ksfesonline.karnataka.gov.in' },
    { authority: 'SEIAA Karnataka (via PARIVESH)', department: 'environment', scope: 'State', url: 'https://parivesh.nic.in' },
  ],
  'tamil nadu': [
    { authority: 'Tamil Nadu Pollution Control Board (TNPCB)', department: 'pcb', scope: 'State', url: 'https://tnpcb.gov.in' },
    { authority: 'Tamil Nadu Fire & Rescue Services', department: 'fire', scope: 'State', url: 'https://tnfrs.tn.gov.in' },
    { authority: 'SEIAA Tamil Nadu (via PARIVESH)', department: 'environment', scope: 'State', url: 'https://parivesh.nic.in' },
  ],
  gujarat: [
    { authority: 'Gujarat Pollution Control Board (GPCB)', department: 'pcb', scope: 'State', url: 'https://gpcb.gujarat.gov.in' },
    { authority: 'SEIAA Gujarat (via PARIVESH)', department: 'environment', scope: 'State', url: 'https://parivesh.nic.in' },
  ],
  'delhi (nct)': [
    { authority: 'Delhi Pollution Control Committee (DPCC)', department: 'pcb', scope: 'State', url: 'https://www.dpcc.delhigovt.nic.in' },
    { authority: 'Delhi Fire Service', department: 'fire', scope: 'State', url: 'https://dfs.delhi.gov.in' },
    { authority: 'SEIAA Delhi (via PARIVESH)', department: 'environment', scope: 'State', url: 'https://parivesh.nic.in' },
  ],
  kerala: [
    { authority: 'Kerala State Pollution Control Board (KSPCB)', department: 'pcb', scope: 'State', url: 'https://keralapcb.nic.in' },
    { authority: 'SEIAA Kerala (via PARIVESH)', department: 'environment', scope: 'State', url: 'https://parivesh.nic.in' },
  ],
  'uttar pradesh': [
    { authority: 'Uttar Pradesh Pollution Control Board (UPPCB)', department: 'pcb', scope: 'State', url: 'https://www.uppcb.com' },
    { authority: 'SEIAA Uttar Pradesh (via PARIVESH)', department: 'environment', scope: 'State', url: 'https://parivesh.nic.in' },
  ],
  'west bengal': [
    { authority: 'West Bengal Pollution Control Board (WBPCB)', department: 'pcb', scope: 'State', url: 'https://www.wbpcb.gov.in' },
    { authority: 'SEIAA West Bengal (via PARIVESH)', department: 'environment', scope: 'State', url: 'https://parivesh.nic.in' },
  ],
  rajasthan: [
    { authority: 'Rajasthan State Pollution Control Board (RSPCB)', department: 'pcb', scope: 'State', url: 'https://environment.rajasthan.gov.in' },
    { authority: 'SEIAA Rajasthan (via PARIVESH)', department: 'environment', scope: 'State', url: 'https://parivesh.nic.in' },
  ],
  odisha: [
    { authority: 'Odisha State Pollution Control Board (OSPCB)', department: 'pcb', scope: 'State', url: 'https://ospcboard.org' },
    { authority: 'SEIAA Odisha (via PARIVESH)', department: 'environment', scope: 'State', url: 'https://parivesh.nic.in' },
  ],
  punjab: [
    { authority: 'Punjab Pollution Control Board (PPCB)', department: 'pcb', scope: 'State', url: 'https://ppcb.punjab.gov.in' },
  ],
  haryana: [
    { authority: 'Haryana State Pollution Control Board (HSPCB)', department: 'pcb', scope: 'State', url: 'https://hspcb.org.in' },
  ],
  'madhya pradesh': [
    { authority: 'Madhya Pradesh Pollution Control Board (MPPCB)', department: 'pcb', scope: 'State', url: 'https://mppcb.mp.gov.in' },
  ],
};

function resolveOfficialPortals(jurisdiction: string, domain: string): OfficialPortalRef[] {
  const key = jurisdiction.trim().toLowerCase();
  const stateMatches = STATE_OFFICIAL_PORTALS[key] ?? [];
  const combined = [...stateMatches, ...CENTRAL_OFFICIAL_PORTALS];
  const filtered =
    domain === 'all' ? combined : combined.filter((p) => p.department === domain);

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
    return (
      host.endsWith('.gov.in') ||
      host.endsWith('.nic.in') ||
      host === 'uppcb.com' ||
      host === 'www.uppcb.com' ||
      host === 'ospcboard.org' ||
      host === 'hspcb.org.in'
    );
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

  const checklist = Array.isArray(raw.checklist)
    ? raw.checklist.filter((item): item is string => typeof item === 'string' && !!item.trim())
    : [];

  return {
    scopeStatus: allowedScope,
    domain,
    readinessLevel,
    summary: str(raw.summary, 'Compliance review completed.'),
    checks,
    flawsAndChanges,
    suggestions,
    checklist,
    disclaimer: str(
      raw.disclaimer,
      'This advisory review is for guidance only. Always verify final thresholds, fees, and approval rules with your official State Fire Department, MoEFCC/SEIAA, or SPCB portal before filing.'
    ),
  };
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof Error && err.message === 'MISSING_API_KEY') {
    return {
      status: 500,
      message:
        'The AI service key is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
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
      message:
        'The AI service key was rejected or is missing permissions. Please verify your key in Settings > Secrets.',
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
      message:
        'The AI service quota is temporarily full. Please wait about 30 seconds before sending another question (or upgrade your API key quota in Settings > Secrets).',
    };
  }

  if (status === 404 || lower.includes('not_found')) {
    return {
      status: 502,
      message: 'The AI model endpoint could not be reached right now.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 502,
    message: rawMessage || 'Unable to process your request right now.',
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
  app.use(express.json({ limit: '8mb' }));

  // Basic security headers compatible with AI Studio iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, mode: fs.existsSync(distIndexFile) ? 'static-ready' : 'dev' });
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
    sources: Array<{ url: string; title: string }>;
    domain: string;
    fetchedAt: string;
    expiresAt: number;
  }

  const MAX_CACHE_ENTRIES = 200;
  const QUICK_CACHE_TTL_MS = 30 * 60 * 1000;
  const WEB_CACHE_TTL_MS = 15 * 60 * 1000;
  const answerCache = new Map<string, CachedAnswer>();
  const updatesCache = new Map<string, CachedUpdate>();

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
    if (updatesCache.size >= 60) {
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
        : 'India (National Baseline)';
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
    const rawState = typeof req.query.state === 'string' ? req.query.state.slice(0, MAX_JURISDICTION_LENGTH) : 'India (National Baseline)';
    const rawDomain = typeof req.query.domain === 'string' ? req.query.domain.toLowerCase() : 'all';
    const domain = ALLOWED_DOMAINS.has(rawDomain) ? rawDomain : 'all';
    res.json({ portals: resolveOfficialPortals(rawState, domain) });
  });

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
      formatOfficialPortalsPrompt(params.officialPortals),
      params.historyLines.length > 0
        ? `\nRecent conversation:\n${params.historyLines.join('\n')}`
        : '',
      `\nUser question or doubt: ${params.question}`,
      '',
      'Instructions:',
      '- FIRST check scope: only answer Fire Safety / Fire NOC, Environment Clearance / Standards, or Pollution Control Board (PCB) NOC / Standards. If the question is outside these three topics, reply ONLY with exact text: Coming soon',
      '- For in-scope questions, give the direct answer in the very first 1-2 sentences. Do NOT dump unrelated checklists or generic boilerplate.',
      params.useWebSearch
        ? '- Search across ALL reputable websites related to Fire Safety/NOC, Environment Clearance, or PCB compliance—including official central/state board portals (.gov.in / .nic.in) as well as trusted technical guides, compliance articles, industry standards sites, and legal explainers. Prioritize official board rules where numbers conflict and cite the links used.'
        : '- Draw on authoritative standards and widely recognized technical/compliance references related to Fire Safety/NOC, Environment Clearance, and PCB (not only official government board portals, though prioritize official limits when they differ).',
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
            model: parsed.useWebSearch ? 'gemini-helium' : 'gemini-3.5-flash-lite',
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
        12000,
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
              ? 'Live web search took too long to respond. Turn off Official Portal Search for a fast 2–3 second answer.'
              : 'The search took too long to respond. Please try submitting your question again.',
          });
        } else {
          const { message } = formatGeminiError(err);
          writeSseEvent(res, { type: 'error', error: message });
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
        res.status(400).json({ error: 'Please enter a question about Fire, Environment, or PCB NOC.' });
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
            model: parsed.useWebSearch ? 'gemini-helium' : 'gemini-3.5-flash-lite',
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
        12000,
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
            error: 'The search took too long to respond. Please try again in Quick Mode for a fast answer.',
          });
          return;
        }
        const { status, message } = formatGeminiError(err);
        res.status(status).json({ error: message });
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

  // 2. Live Government Regulatory Updates for Fire, Environment, and PCB (with 15-min TTL cache)
  app.post('/api/noc/updates', async (req: Request, res: Response) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const rawDomain = typeof body.domain === 'string' ? body.domain.toLowerCase() : 'all';
      const domain = ALLOWED_DOMAINS.has(rawDomain) ? rawDomain : 'all';
      const jurisdiction =
        typeof body.jurisdiction === 'string' && body.jurisdiction.trim()
          ? body.jurisdiction.trim().slice(0, MAX_JURISDICTION_LENGTH)
          : 'India (National Baseline)';
      const language = typeof body.language === 'string' ? body.language.toLowerCase() : 'en';
      const cacheKey = `${domain}|${jurisdiction.toLowerCase()}|${language}`;

      const officialPortals = resolveOfficialPortals(jurisdiction, domain);

      const cached = getCachedUpdate(cacheKey);
      if (cached) {
        res.json({
          briefing: cached.briefing,
          sources: cached.sources,
          officialPortals,
          domain: cached.domain,
          fetchedAt: cached.fetchedAt,
          cached: true,
        });
        return;
      }

      const ai = getAiClient();

      const prompt = [
        `Find the latest official public updates, standard revisions, portal rules, and compliance reminders for: ${domainLabel(domain)} in ${jurisdiction}.`,
        `Language requirement: ${getLanguageInstruction(language)}`,
        formatOfficialPortalsPrompt(officialPortals),
        'Search both official central/state government board portals (.gov.in and .nic.in) and reputable industry/compliance news and technical websites focused strictly on Fire Safety/NOC, Environment Clearance, and PCB norms.',
        'Focus strictly on Fire Department NOC norms, MoEFCC/SEIAA Environment Clearance rules, and CPCB/SPCB Pollution Control Board standards.',
        'Provide a clean, concise public briefing with plain-text bullets under each category: what changed, who is affected, and what applicants should update in their NOC data before filing.',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await withTimeout(
        callWithRetry(() =>
          ai.interactions.create({
            model: 'gemini-helium',
            input: prompt,
            system_instruction: STRICT_DOMAIN_INSTRUCTION,
            generation_config: { thinking_level: 'low' },
            tools: [{ type: 'google_search' }],
            store: false,
          })
        ),
        18000,
        'UPDATES_TIMEOUT'
      );

      const briefing =
        extractAllModelText(interaction) ||
        'No new notifications were returned for this selection.';
      const sources = extractGroundedSources(interaction.steps);
      const fetchedAt = new Date().toISOString();

      setCachedUpdate(cacheKey, {
        briefing,
        sources,
        domain,
        fetchedAt,
        expiresAt: Date.now() + WEB_CACHE_TTL_MS,
      });

      if (!res.headersSent) {
        res.json({
          briefing,
          sources,
          officialPortals,
          domain,
          fetchedAt,
          cached: false,
        });
      }
    } catch (err) {
      if (!res.headersSent) {
        if (err instanceof Error && err.message === 'UPDATES_TIMEOUT') {
          res.status(504).json({
            error: 'Live regulatory updates took too long to respond. Please try refreshing again shortly.',
          });
          return;
        }
        const { status, message } = formatGeminiError(err);
        res.status(status).json({ error: message });
      }
    }
  });

  // 3. NOC Data Checker & Flaw/Improvement Suggestion Engine (supports text + optional image/PDF)
  app.post('/api/noc/check', async (req: Request, res: Response) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const rawDomain = typeof body.domain === 'string' ? body.domain.toLowerCase() : 'all';
      const domain = ALLOWED_DOMAINS.has(rawDomain) ? rawDomain : 'all';
      const jurisdiction =
        typeof body.jurisdiction === 'string'
          ? body.jurisdiction.trim().slice(0, MAX_JURISDICTION_LENGTH)
          : 'India (National Baseline)';
      const projectName =
        typeof body.projectName === 'string' ? body.projectName.trim().slice(0, 140) : '';
      const projectType =
        typeof body.projectType === 'string' ? body.projectType.trim().slice(0, 140) : '';
      const submittedData =
        typeof body.submittedData === 'string' ? body.submittedData.trim() : '';

      const attachment = body.attachment as
        | { mimeType?: string; dataBase64?: string; fileName?: string }
        | undefined;

      let validatedAttachment: { mimeType: string; dataBase64: string; fileName: string } | null =
        null;
      if (attachment && attachment.dataBase64) {
        const mimeType = typeof attachment.mimeType === 'string' ? attachment.mimeType : '';
        const dataBase64 = typeof attachment.dataBase64 === 'string' ? attachment.dataBase64 : '';
        const fileName =
          typeof attachment.fileName === 'string' ? attachment.fileName.slice(0, 120) : 'attachment';

        if (!ALLOWED_MIME_TYPES.has(mimeType)) {
          res.status(400).json({
            error: 'Unsupported file type. Upload a JPG, PNG, WebP image, or PDF document.',
          });
          return;
        }
        if (dataBase64.length > MAX_BASE64_LENGTH) {
          res.status(400).json({
            error: 'Uploaded file is too large. Please keep attachments under 4 MB.',
          });
          return;
        }
        validatedAttachment = { mimeType, dataBase64, fileName };
      }

      if (!submittedData && !validatedAttachment) {
        res.status(400).json({
          error:
            'Please enter your project/client data or attach a Fire, Environment, or PCB document to check.',
        });
        return;
      }

      if (submittedData.length > MAX_DATA_LENGTH) {
        res.status(400).json({
          error: `Submitted data is too long. Please keep it under ${MAX_DATA_LENGTH} characters.`,
        });
        return;
      }

      const ai = getAiClient();

      const officialPortals = resolveOfficialPortals(jurisdiction, domain);

      const textPrompt = [
        `Target NOC Domain: ${domainLabel(domain)}.`,
        `Jurisdiction: ${jurisdiction || 'India (National Baseline)'}.`,
        `Language requirement: ${getLanguageInstruction(body.language)}`,
        formatOfficialPortalsPrompt(officialPortals),
        projectName ? `Project / Facility Name: ${projectName}` : '',
        projectType ? `Building / Industry Category: ${projectType}` : '',
        '',
        'Client / User Submitted Data:',
        submittedData || '(Refer to attached document/image.)',
        '',
        'Tasks:',
        '1. Confirm the submitted data relates to Fire Safety/NOC, Environment Clearance, or Pollution Control Board (PCB) NOC. If completely unrelated, set scopeStatus to "OUT_OF_SCOPE", domain to "out_of_scope", readinessLevel to "Out of Scope", and set summary strictly to "Coming soon".',
        '2. Compare every available parameter against applicable central/state government standards and reputable technical/compliance references (e.g., BIS NBC Part 4 Fire & Life Safety, MoEFCC/PARIVESH EIA norms, CPCB/SPCB effluent/emission/category norms, and recognized engineering guidelines).',
        '3. Mark each parameter as Compliant, Gap, Missing, or Review.',
        '4. Identify flaws, missing critical measurements, outdated limits, or inconsistencies in flawsAndChanges.',
        '5. Give specific, practical data modification suggestions in suggestions explaining how the user or client should update their submitted values, design specs, or records to improve NOC approval readiness.',
        '6. Provide a concise final filing checklist.',
      ]
        .filter(Boolean)
        .join('\n');

      const inputContent = validatedAttachment
        ? [
            {
              type:
                validatedAttachment.mimeType === 'application/pdf'
                  ? ('document' as const)
                  : ('image' as const),
              mime_type: validatedAttachment.mimeType,
              data: validatedAttachment.dataBase64,
            },
            {
              type: 'text' as const,
              text: textPrompt,
            },
          ]
        : textPrompt;

      const interaction = await withTimeout(
        callWithRetry(() =>
          ai.interactions.create({
            model: 'gemini-3.5-flash-lite',
            input: inputContent,
            system_instruction: STRICT_DOMAIN_INSTRUCTION,
            generation_config: { thinking_level: 'minimal' },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: CHECKER_RESPONSE_SCHEMA,
            },
            store: false,
          })
        ),
        20000,
        'CHECKER_TIMEOUT'
      );

      const rawText = extractAllModelText(interaction);
      const parsed = extractJsonObject(rawText);
      const report = normalizeComplianceReport(parsed);

      if (!res.headersSent) {
        res.json({ report, officialPortals });
      }
    } catch (err) {
      if (!res.headersSent) {
        if (err instanceof Error && err.message === 'CHECKER_TIMEOUT') {
          res.status(504).json({
            error: 'The compliance check took too long to respond. Please submit again.',
          });
          return;
        }
        if (
          err instanceof SyntaxError ||
          (err instanceof Error && err.message === 'EMPTY_JSON_RESPONSE')
        ) {
          res.status(502).json({
            error: 'The compliance report response was incomplete. Please submit the check again.',
          });
          return;
        }
        const { status, message } = formatGeminiError(err);
        res.status(status).json({ error: message });
      }
    }
  });

  // Return clean JSON 404 for unknown API routes (never return HTML to fetch().json())
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Requested service endpoint was not found.' });
  });

  // JSON body parse / payload error middleware
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (!err) {
      next();
      return;
    }
    const anyErr = err as { type?: string; status?: number };
    if (anyErr.type === 'entity.too.large') {
      res.status(413).json({ error: 'Submitted payload is too large. Keep attachments under 4 MB.' });
      return;
    }
    if (anyErr.type === 'entity.parse.failed' || anyErr.status === 400) {
      res.status(400).json({ error: 'Invalid request format sent to server.' });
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
        res.setHeader('Cache-Control', 'no-cache');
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
          res.setHeader('Cache-Control', 'no-cache');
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
        res.setHeader('Cache-Control', 'no-cache');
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chaithu server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
