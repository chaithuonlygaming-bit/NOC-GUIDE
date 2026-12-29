import {
  DEFAULT_CONFIG,
  DEFAULT_LINKS,
  DEFAULT_NOTES,
  DEFAULT_TASKS,
} from '../data/presets';
import {
  QuickLink,
  SavedPreset,
  SavedReportEntry,
  TaskItem,
  ThemeConfig,
  TrackedNocFile,
  NocChatMessage,
} from '../types';

const KEYS = {
  config: 'chaithu_theme_config_v3',
  legacyConfig: 'chaithu_theme_config_v2',
  oldestConfig: 'chaithu_theme_config_v1',
  links: 'chaithu_quick_links_v1',
  tasks: 'chaithu_tasks_v1',
  notes: 'chaithu_notes_v1',
  presets: 'chaithu_saved_presets_v1',
  chat: 'chaithu_noc_chat_v1',
  reports: 'chaithu_saved_reports_v1',
  trackedFiles: 'chaithu_tracked_noc_files_v1',
};

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function loadConfig(): ThemeConfig {
  try {
    const raw = localStorage.getItem(KEYS.config);
    if (!raw) {
      // Preserve custom display name from legacy config while upgrading to Executive Navy
      const legacyRaw =
        localStorage.getItem(KEYS.legacyConfig) || localStorage.getItem(KEYS.oldestConfig);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as Record<string, unknown>;
        if (legacy && typeof legacy.displayName === 'string' && legacy.displayName.trim()) {
          return { ...DEFAULT_CONFIG, displayName: legacy.displayName.trim() };
        }
      }
      return DEFAULT_CONFIG;
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_CONFIG;

    const colorMode = parsed.colorMode === 'light' || parsed.colorMode === 'dark' ? parsed.colorMode : DEFAULT_CONFIG.colorMode;
    const interfaceStyle =
      parsed.interfaceStyle === 'frosted' ||
      parsed.interfaceStyle === 'editorial' ||
      parsed.interfaceStyle === 'minimal'
        ? parsed.interfaceStyle
        : DEFAULT_CONFIG.interfaceStyle;
    const layoutMode =
      parsed.layoutMode === 'dashboard' ||
      parsed.layoutMode === 'spotlight' ||
      parsed.layoutMode === 'split'
        ? parsed.layoutMode
        : DEFAULT_CONFIG.layoutMode;
    const fontPair =
      parsed.fontPair === 'modern' ||
      parsed.fontPair === 'editorial' ||
      parsed.fontPair === 'clean' ||
      parsed.fontPair === 'condensed'
        ? parsed.fontPair
        : DEFAULT_CONFIG.fontPair;
    const radius =
      parsed.radius === 'sharp' || parsed.radius === 'soft' || parsed.radius === 'rounded'
        ? parsed.radius
        : DEFAULT_CONFIG.radius;
    const backgroundKind =
      parsed.backgroundKind === 'wallpaper' ||
      parsed.backgroundKind === 'gradient' ||
      parsed.backgroundKind === 'solid' ||
      parsed.backgroundKind === 'custom'
        ? parsed.backgroundKind
        : DEFAULT_CONFIG.backgroundKind;
    const clockFormat = parsed.clockFormat === '24h' ? '24h' : '12h';

    return {
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName : DEFAULT_CONFIG.displayName,
      subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : DEFAULT_CONFIG.subtitle,
      colorMode,
      interfaceStyle,
      layoutMode,
      fontPair,
      radius,
      accentId: typeof parsed.accentId === 'string' ? parsed.accentId : DEFAULT_CONFIG.accentId,
      backgroundKind,
      backgroundId: typeof parsed.backgroundId === 'string' ? parsed.backgroundId : DEFAULT_CONFIG.backgroundId,
      customImageDataUrl: typeof parsed.customImageDataUrl === 'string' ? parsed.customImageDataUrl : null,
      customImageUrl: typeof parsed.customImageUrl === 'string' ? parsed.customImageUrl : '',
      overlayDim: clampNumber(parsed.overlayDim, 0, 80, DEFAULT_CONFIG.overlayDim),
      blur: clampNumber(parsed.blur, 0, 24, DEFAULT_CONFIG.blur),
      saturation: clampNumber(parsed.saturation, 40, 160, DEFAULT_CONFIG.saturation),
      grain: typeof parsed.grain === 'boolean' ? parsed.grain : DEFAULT_CONFIG.grain,
      clockFormat,
      showSeconds: typeof parsed.showSeconds === 'boolean' ? parsed.showSeconds : DEFAULT_CONFIG.showSeconds,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveConfig(config: ThemeConfig): boolean {
  try {
    localStorage.setItem(KEYS.config, JSON.stringify(config));
    return true;
  } catch {
    // Fallback if custom uploaded image exceeds storage quota
    try {
      const stripped: ThemeConfig = { ...config, customImageDataUrl: null };
      localStorage.setItem(KEYS.config, JSON.stringify(stripped));
    } catch {
      // Ignore storage failures
    }
    return false;
  }
}

export function loadLinks(): QuickLink[] {
  try {
    const raw = localStorage.getItem(KEYS.links);
    if (!raw) return DEFAULT_LINKS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_LINKS;
    return parsed.filter(
      (item): item is QuickLink =>
        !!item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.label === 'string' &&
        typeof item.url === 'string' &&
        typeof item.category === 'string'
    );
  } catch {
    return DEFAULT_LINKS;
  }
}

export function saveLinks(links: QuickLink[]): void {
  try {
    localStorage.setItem(KEYS.links, JSON.stringify(links));
  } catch {
    // Ignore storage errors
  }
}

export function loadTasks(): TaskItem[] {
  try {
    const raw = localStorage.getItem(KEYS.tasks);
    if (!raw) return DEFAULT_TASKS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_TASKS;
    return parsed.filter(
      (item): item is TaskItem =>
        !!item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.done === 'boolean'
    );
  } catch {
    return DEFAULT_TASKS;
  }
}

export function saveTasks(tasks: TaskItem[]): void {
  try {
    localStorage.setItem(KEYS.tasks, JSON.stringify(tasks));
  } catch {
    // Ignore storage errors
  }
}

export function loadNotes(): string {
  try {
    const raw = localStorage.getItem(KEYS.notes);
    return raw !== null ? raw : DEFAULT_NOTES;
  } catch {
    return DEFAULT_NOTES;
  }
}

export function saveNotes(notes: string): void {
  try {
    localStorage.setItem(KEYS.notes, notes);
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(KEYS.presets);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedPreset =>
        !!item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        !!item.config &&
        typeof item.config === 'object'
    );
  } catch {
    return [];
  }
}

export function saveSavedPresets(presets: SavedPreset[]): void {
  try {
    localStorage.setItem(KEYS.presets, JSON.stringify(presets));
  } catch {
    // Ignore storage errors
  }
}

export function loadChatMessages(): NocChatMessage[] {
  try {
    const raw = localStorage.getItem(KEYS.chat);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is NocChatMessage =>
        !!item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.text === 'string'
    );
  } catch {
    return [];
  }
}

export function saveChatMessages(messages: NocChatMessage[]): void {
  try {
    localStorage.setItem(KEYS.chat, JSON.stringify(messages.slice(-120)));
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedReports(): SavedReportEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.reports);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedReportEntry =>
          !!item &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          typeof item.projectName === 'string' &&
          !!item.report &&
          typeof item.report === 'object'
      )
      .map((entry) => ({
        ...entry,
        appliedFixes: Array.isArray(entry.appliedFixes) ? entry.appliedFixes : [],
        report: {
          ...entry.report,
          checks: Array.isArray(entry.report.checks) ? entry.report.checks : [],
          flawsAndChanges: Array.isArray(entry.report.flawsAndChanges)
            ? entry.report.flawsAndChanges
            : [],
          suggestions: Array.isArray(entry.report.suggestions) ? entry.report.suggestions : [],
          checklist: Array.isArray(entry.report.checklist) ? entry.report.checklist : [],
        },
      }));
  } catch {
    return [];
  }
}

export function saveSavedReports(reports: SavedReportEntry[]): void {
  try {
    localStorage.setItem(KEYS.reports, JSON.stringify(reports.slice(0, 30)));
  } catch {
    // Ignore storage errors
  }
}

const VALID_FILE_STAGES = new Set([
  'Application Submitted',
  'Document Scrutiny',
  'Site Inspection',
  'Committee / Technical Review',
  'Clarification Requested',
  'NOC Approved',
  'Rejected / Resubmit',
]);

export function loadTrackedFiles(): TrackedNocFile[] {
  try {
    const raw = localStorage.getItem(KEYS.trackedFiles);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is TrackedNocFile =>
          !!item &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          typeof item.fileNo === 'string' &&
          (item.department === 'fire' ||
            item.department === 'environment' ||
            item.department === 'pcb') &&
          typeof item.state === 'string'
      )
      .map((entry) => ({
        ...entry,
        nocType:
          entry.nocType === 'final' || entry.nocType === 'provisional'
            ? entry.nocType
            : 'provisional',
        projectName: typeof entry.projectName === 'string' ? entry.projectName : '',
        ownerName: typeof entry.ownerName === 'string' ? entry.ownerName : '',
        buildingName: typeof entry.buildingName === 'string' ? entry.buildingName : '',
        paymentStatus: typeof entry.paymentStatus === 'string' ? entry.paymentStatus : '',
        autoScrutinyPayment:
          typeof entry.autoScrutinyPayment === 'string' ? entry.autoScrutinyPayment : '',
        amountToBePaid: typeof entry.amountToBePaid === 'string' ? entry.amountToBePaid : '',
        amountPaid: typeof entry.amountPaid === 'string' ? entry.amountPaid : '',
        inspectorRemarks: typeof entry.inspectorRemarks === 'string' ? entry.inspectorRemarks : '',
        applicantResponse:
          typeof entry.applicantResponse === 'string' ? entry.applicantResponse : '',
        currentStage: VALID_FILE_STAGES.has(entry.currentStage)
          ? entry.currentStage
          : 'Application Submitted',
        currentHolder: typeof entry.currentHolder === 'string' ? entry.currentHolder : '',
        appliedDate: typeof entry.appliedDate === 'string' ? entry.appliedDate : '',
        notes: typeof entry.notes === 'string' ? entry.notes : '',
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : '',
      }));
  } catch {
    return [];
  }
}

export function saveTrackedFiles(files: TrackedNocFile[]): void {
  try {
    localStorage.setItem(KEYS.trackedFiles, JSON.stringify(files.slice(0, 60)));
  } catch {
    // Ignore storage errors
  }
}

export interface FriendlyErrorInfo {
  message: string;
  reason: string;
  howToFix: string;
  status?: number;
}

export class ApiRequestError extends Error {
  reason: string;
  howToFix: string;
  status?: number;

  constructor(info: FriendlyErrorInfo) {
    super(info.message);
    this.name = 'ApiRequestError';
    this.reason = info.reason;
    this.howToFix = info.howToFix;
    this.status = info.status;
  }
}

export function toFriendlyError(err: unknown, context: 'checker' | 'drawing' = 'checker'): FriendlyErrorInfo {
  if (err instanceof ApiRequestError) {
    return {
      message: err.message,
      reason: err.reason,
      howToFix: err.howToFix,
      status: err.status,
    };
  }
  const msg = err instanceof Error ? err.message : '';
  const lower = msg.toLowerCase();
  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed')) {
    return {
      message: 'Could not reach the checking service.',
      reason: 'Your internet connection dropped briefly, or the server was restarting while uploading the file.',
      howToFix: 'Check your internet connection, wait a few seconds, and click the button again (or try a smaller file if uploading multiple large PDFs).',
    };
  }
  if (err instanceof DOMException && err.name === 'AbortError') {
    return {
      message: 'Reading your files took longer than expected.',
      reason: 'Large PDFs, high-resolution images, or multiple files uploaded together take more time to scan.',
      howToFix:
        context === 'drawing'
          ? 'Upload 1–2 sheets at a time, compress the PDF/image below 8–10 MB, or export clearer JPG/PNG pages and retry.'
          : 'Try checking fewer files at once (1–2 files), reduce PDF size below 8–10 MB, or paste key numbers in the text box and retry.',
    };
  }
  return {
    message: msg || 'Could not complete the check this time.',
    reason: 'An unexpected interruption happened while reading your submitted data or file.',
    howToFix:
      'Wait a moment and retry. If uploading a PDF, confirm it is not password-protected or corrupted, or try uploading it as a JPG/PNG image.',
  };
}

export async function safeFetchJson<T>(
  url: string,
  body: Record<string, unknown>,
  timeoutMs = 95000
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const payload = isJson ? ((await response.json().catch(() => ({}))) as Record<string, unknown>) : {};

    if (!response.ok) {
      const serverMsg =
        typeof payload.error === 'string' && payload.error.trim()
          ? payload.error.trim()
          : `Request could not be completed (status ${response.status}).`;
      const reason =
        typeof payload.reason === 'string' && payload.reason.trim()
          ? payload.reason.trim()
          : response.status === 413
            ? 'The combined upload size exceeded the server limit.'
            : response.status === 429
              ? 'Too many checks were sent in a short time and the service quota is temporarily full.'
              : response.status >= 500
                ? 'The checking service experienced a temporary delay or incomplete reading.'
                : 'One of the submitted fields or uploaded files did not match the accepted format.';
      const howToFix =
        typeof payload.howToFix === 'string' && payload.howToFix.trim()
          ? payload.howToFix.trim()
          : response.status === 413
            ? 'Keep each file under 15 MB (max 5 files) or compress large scanned PDFs before uploading again.'
            : response.status === 429
              ? 'Wait about 30 seconds and click retry.'
              : response.status >= 500
                ? 'Click retry in a few seconds. If using a large/scanned PDF, try splitting it or uploading a clear JPG/PNG screenshot.'
                : 'Check that files are unlocked PDF, JPG, PNG, or WebP under 15 MB each and try again.';
      throw new ApiRequestError({
        message: serverMsg,
        reason,
        howToFix,
        status: response.status,
      });
    }

    if (!isJson) {
      throw new ApiRequestError({
        message: 'The service returned an unexpected response.',
        reason: 'The server may have been restarting or returned a non-JSON gateway page.',
        howToFix: 'Wait 5 seconds and click retry. Your entered data and attached files are still here.',
      });
    }

    return payload as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiRequestError({
        message: 'Checking your files took longer than expected.',
        reason: 'Large PDFs, multi-page scans, or uploading several files at once took longer than the request limit.',
        howToFix: 'Try uploading 1–2 files at a time, compress files below 8–10 MB, or retry after a moment.',
      });
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export interface StreamNocAskCallbacks {
  onMeta?: (meta: {
    mode: 'quick' | 'web';
    cached: boolean;
    officialPortals?: Array<{
      authority: string;
      department: 'fire' | 'environment' | 'pcb';
      scope: 'Central' | 'State';
      url: string;
    }>;
  }) => void;
  onDelta: (chunk: string) => void;
  onSources?: (sources: Array<{ url: string; title: string; isOfficial?: boolean }>) => void;
  onDone?: (info: {
    domain: string;
    outOfScope: boolean;
    message?: string;
    latencyMs?: number;
    officialPortals?: Array<{
      authority: string;
      department: 'fire' | 'environment' | 'pcb';
      scope: 'Central' | 'State';
      url: string;
    }>;
  }) => void;
}

export async function streamNocAsk(
  body: Record<string, unknown>,
  callbacks: StreamNocAskCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const response = await fetch('/api/noc/ask-stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      const msg =
        typeof payload.error === 'string' && payload.error.trim()
          ? payload.error.trim()
          : `Could not answer your question right now (status ${response.status}).`;
      const reason =
        typeof payload.reason === 'string' && payload.reason.trim()
          ? payload.reason.trim()
          : response.status === 429
            ? 'Too many requests were sent in a short time and the service quota is temporarily full.'
            : response.status >= 500
              ? 'The answer service experienced a temporary delay while handling your question.'
              : 'One of the submitted fields did not match the expected format.';
      const howToFix =
        typeof payload.howToFix === 'string' && payload.howToFix.trim()
          ? payload.howToFix.trim()
          : response.status === 429
            ? 'Wait about 30 seconds and click Retry.'
            : response.status >= 500
              ? 'Wait a few seconds and click Retry. Turning off Official Portal Search gives a faster reply.'
              : 'Check your question text and try submitting again.';
      throw new ApiRequestError({
        message: msg,
        reason,
        howToFix,
        status: response.status,
      });
    }
    throw new ApiRequestError({
      message: `Could not reach the answer service (status ${response.status}).`,
      reason: 'The server returned an unexpected non-JSON response or was briefly restarting.',
      howToFix: 'Wait a few seconds and click Retry.',
      status: response.status,
    });
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new ApiRequestError({
      message: 'Live streaming response is unavailable in this browser.',
      reason: 'This browser session does not support readable streaming responses.',
      howToFix: 'Refresh the page or try a modern browser like Chrome, Edge, or Safari.',
    });
  }

  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';

      for (const block of blocks) {
        const line = block
          .split('\n')
          .find((l) => l.startsWith('data:'));
        if (!line) continue;

        const rawJson = line.slice(5).trim();
        if (!rawJson) continue;

        let event: Record<string, unknown>;
        try {
          event = JSON.parse(rawJson) as Record<string, unknown>;
        } catch {
          continue;
        }

        if (event.type === 'meta' && callbacks.onMeta) {
          callbacks.onMeta({
            mode: event.mode === 'web' ? 'web' : 'quick',
            cached: Boolean(event.cached),
            officialPortals: Array.isArray(event.officialPortals)
              ? (event.officialPortals as Array<{
                  authority: string;
                  department: 'fire' | 'environment' | 'pcb';
                  scope: 'Central' | 'State';
                  url: string;
                }>)
              : undefined,
          });
        } else if (event.type === 'delta' && typeof event.text === 'string' && event.text) {
          callbacks.onDelta(event.text);
        } else if (event.type === 'sources' && Array.isArray(event.sources) && callbacks.onSources) {
          callbacks.onSources(
            event.sources as Array<{ url: string; title: string; isOfficial?: boolean }>
          );
        } else if (event.type === 'done' && callbacks.onDone) {
          callbacks.onDone({
            domain: typeof event.domain === 'string' ? event.domain : 'all',
            outOfScope: Boolean(event.outOfScope),
            message: typeof event.message === 'string' ? event.message : undefined,
            latencyMs: typeof event.latencyMs === 'number' ? event.latencyMs : undefined,
            officialPortals: Array.isArray(event.officialPortals)
              ? (event.officialPortals as Array<{
                  authority: string;
                  department: 'fire' | 'environment' | 'pcb';
                  scope: 'Central' | 'State';
                  url: string;
                }>)
              : undefined,
          });
        } else if (event.type === 'error') {
          throw new ApiRequestError({
            message:
              typeof event.error === 'string' && event.error.trim()
                ? event.error.trim()
                : 'Unable to complete your request right now.',
            reason:
              typeof event.reason === 'string' && event.reason.trim()
                ? event.reason.trim()
                : 'The answer service was temporarily interrupted while responding to your doubt.',
            howToFix:
              typeof event.howToFix === 'string' && event.howToFix.trim()
                ? event.howToFix.trim()
                : 'Wait a few seconds and click Retry (or switch to Quick Mode for a faster answer).',
          });
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export function compressImageFile(file: File, maxWidth = 1920, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Invalid image file data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const targetW = Math.round(img.width * scale);
        const targetH = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function getSurfaceClasses(config: ThemeConfig): {
  panel: string;
  panelMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textMutedHover: string;
  input: string;
  headerBg: string;
} {
  const isDark = config.colorMode === 'dark';

  if (config.interfaceStyle === 'frosted') {
    return {
      panel: isDark
        ? 'bg-zinc-950/60 backdrop-blur-xl border border-white/12 shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
        : 'bg-white/75 backdrop-blur-xl border border-black/10 shadow-[0_1px_3px_rgba(15,23,42,0.06)]',
      panelMuted: isDark
        ? 'bg-white/6 hover:bg-white/10 border border-white/10'
        : 'bg-black/4 hover:bg-black/7 border border-black/8',
      border: isDark ? 'border-white/12' : 'border-black/10',
      textPrimary: isDark ? 'text-zinc-50' : 'text-zinc-950',
      textSecondary: isDark ? 'text-zinc-300' : 'text-zinc-700',
      textMuted: isDark ? 'text-zinc-400' : 'text-zinc-500',
      textMutedHover: isDark
        ? 'text-zinc-400 hover:text-zinc-50'
        : 'text-zinc-500 hover:text-zinc-950',
      input: isDark
        ? 'bg-black/35 border border-white/15 text-zinc-50 placeholder:text-zinc-400 focus:border-white/40'
        : 'bg-white/85 border border-black/12 text-zinc-950 placeholder:text-zinc-500 focus:border-black/35',
      headerBg: isDark
        ? 'bg-zinc-950/55 backdrop-blur-xl border-b border-white/10'
        : 'bg-white/70 backdrop-blur-xl border-b border-black/10',
    };
  }

  if (config.interfaceStyle === 'editorial') {
    return {
      panel: isDark
        ? 'bg-[#0f2238]/90 backdrop-blur-sm border border-slate-600/40 shadow-[0_10px_28px_-14px_rgba(0,0,0,0.55)]'
        : 'bg-white border border-slate-200 shadow-[0_1px_3px_rgba(15,23,42,0.05)]',
      panelMuted: isDark
        ? 'bg-[#152d47]/80 hover:bg-[#1b3857] border border-slate-500/35'
        : 'bg-slate-50 hover:bg-slate-100 border border-slate-200',
      border: isDark ? 'border-slate-500/35' : 'border-slate-200',
      textPrimary: isDark ? 'text-slate-50' : 'text-slate-950',
      textSecondary: isDark ? 'text-slate-200' : 'text-slate-700',
      textMuted: isDark ? 'text-slate-400' : 'text-slate-500',
      textMutedHover: isDark
        ? 'text-slate-300 hover:text-white'
        : 'text-slate-500 hover:text-slate-950',
      input: isDark
        ? 'bg-[#091524]/85 border border-slate-500/45 text-slate-50 placeholder:text-slate-400 focus:border-blue-400'
        : 'bg-slate-50 border border-slate-300 text-slate-950 placeholder:text-slate-500 focus:border-blue-500',
      headerBg: isDark
        ? 'bg-[#0b192c]/90 backdrop-blur-md border-b border-slate-500/30'
        : 'bg-white/95 backdrop-blur-md border-b border-slate-200',
    };
  }

  // Minimal: open canvas with subtle hairlines
  return {
    panel: isDark
      ? 'bg-zinc-950/25 border-t border-white/15'
      : 'bg-white/30 border-t border-black/15',
    panelMuted: isDark
      ? 'bg-white/5 hover:bg-white/10 border border-white/10'
      : 'bg-black/5 hover:bg-black/9 border border-black/10',
    border: isDark ? 'border-white/15' : 'border-black/15',
    textPrimary: isDark ? 'text-white' : 'text-zinc-950',
    textSecondary: isDark ? 'text-zinc-200' : 'text-zinc-800',
    textMuted: isDark ? 'text-zinc-300' : 'text-zinc-600',
    textMutedHover: isDark
      ? 'text-zinc-300 hover:text-white'
      : 'text-zinc-600 hover:text-zinc-950',
    input: isDark
      ? 'bg-black/25 border border-white/20 text-white placeholder:text-zinc-300 focus:border-white/50'
      : 'bg-white/60 border border-black/18 text-zinc-950 placeholder:text-zinc-600 focus:border-black/45',
    headerBg: isDark
      ? 'bg-transparent border-b border-white/10'
      : 'bg-transparent border-b border-black/10',
  };
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '#';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function getDomainLabel(url: string): string {
  try {
    const u = new URL(normalizeUrl(url));
    return u.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
