export type ColorMode = 'dark' | 'light';

export type InterfaceStyle = 'frosted' | 'editorial' | 'minimal';

export type LayoutMode = 'dashboard' | 'spotlight' | 'split';

export type FontPairId = 'modern' | 'editorial' | 'clean' | 'condensed';

export type RadiusId = 'sharp' | 'soft' | 'rounded';

export type BackgroundKind = 'wallpaper' | 'gradient' | 'solid' | 'custom';

export type ActiveTab =
  | 'agent'
  | 'checker'
  | 'status'
  | 'drawings'
  | 'portals'
  | 'orders'
  | 'home'
  | 'background'
  | 'interface'
  | 'notes';

export type ClockFormat = '12h' | '24h';

export type NocDomain = 'all' | 'fire' | 'environment' | 'pcb';

export type LanguageCode = 'en' | 'te' | 'hi' | 'ta';

export interface GroundedSource {
  url: string;
  title: string;
  isOfficial?: boolean;
}

export interface OfficialPortalRef {
  authority: string;
  department: 'fire' | 'environment' | 'pcb';
  scope: 'Central' | 'State';
  url: string;
}

export interface NocChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  domain: NocDomain;
  sources?: GroundedSource[];
  officialPortals?: OfficialPortalRef[];
  timestamp: string;
  isError?: boolean;
  outOfScope?: boolean;
  mode?: 'quick' | 'web';
  cached?: boolean;
}

export interface DailyUpdateItem {
  headline: string;
  summary: string;
  action: string;
  authority: string;
}

export interface DailyDepartmentUpdate {
  department: 'fire' | 'environment' | 'pcb';
  title: string;
  items: DailyUpdateItem[];
}

export interface NocUpdatesState {
  briefing: string;
  summary?: string;
  departments?: DailyDepartmentUpdate[];
  sources: GroundedSource[];
  officialPortals?: OfficialPortalRef[];
  domain: NocDomain;
  jurisdiction?: string;
  dateKey?: string;
  dateLabel?: string;
  mode?: 'live-web' | 'advisory';
  cached?: boolean;
  fetchedAt: string;
}

export interface ComplianceCheckItem {
  parameter: string;
  submittedValue: string;
  governmentStandard: string;
  status: 'Compliant' | 'Gap' | 'Missing' | 'Review';
  reference: string;
}

export interface ComplianceFlawItem {
  issue: string;
  severity: 'High' | 'Medium' | 'Low';
  impact: string;
}

export interface ComplianceSuggestionItem {
  field: string;
  currentValue: string;
  suggestedModification: string;
  rationale: string;
}

export type NocVerdictStatus =
  | 'Likely Eligible'
  | 'Needs Improvements'
  | 'Not Eligible Yet'
  | 'Out of Scope';

export interface DepartmentNocVerdict {
  department: 'fire' | 'environment' | 'pcb';
  verdict: 'Likely Eligible' | 'Needs Improvements' | 'Not Eligible Yet' | 'More Details Needed';
  nocPercentage?: number;
  answer: string;
  topImprovement: string;
}

export interface DocumentDetailField {
  label: string;
  value: string;
  source?: string;
}

export interface ComplianceReport {
  scopeStatus: 'IN_SCOPE' | 'OUT_OF_SCOPE';
  domain: 'fire' | 'environment' | 'pcb' | 'mixed' | 'out_of_scope';
  readinessLevel: 'Ready for Filing' | 'Needs Revisions' | 'Major Gaps Found' | 'Out of Scope';
  nocVerdict?: NocVerdictStatus;
  nocPercentage?: number;
  nocChanceLabel?: string;
  potentialPercentageAfterFixes?: number;
  scoreBreakdown?: string;
  verdictHeadline?: string;
  verdictExplanation?: string;
  predictionConfidence?: 'High' | 'Medium' | 'Preliminary';
  authorityLimitsBasis?: string;
  improvementsToGetNoc?: string[];
  departmentVerdicts?: DepartmentNocVerdict[];
  extractedDetails?: DocumentDetailField[];
  summary: string;
  checks: ComplianceCheckItem[];
  flawsAndChanges: ComplianceFlawItem[];
  suggestions: ComplianceSuggestionItem[];
  checklist: string[];
  disclaimer: string;
}

export interface SavedReportEntry {
  id: string;
  projectName: string;
  projectType: string;
  jurisdiction: string;
  domain: NocDomain;
  fileNames?: string[];
  savedAt: string;
  report: ComplianceReport;
  appliedFixes: number[];
}

export type DrawingStateVerdict =
  | 'Compliant with State Limits'
  | 'Modifications Required'
  | 'Major Errors Found'
  | 'More Details Needed'
  | 'Out of Scope';

export interface DrawingDimensionCheck {
  item: string;
  valueRead: string;
  stateLimit: string;
  status: 'Within Limit' | 'Exceeds / Shortfall' | 'Missing / Unreadable' | 'Verify';
  reference: string;
}

export interface DrawingErrorItem {
  severity: 'High' | 'Medium' | 'Low';
  fileName?: string;
  errorTitle: string;
  whereItHappened: string;
  foundValue: string;
  requiredStateLimit: string;
  howToRectify: string;
}

export interface DrawingDetailField {
  label: string;
  value: string;
}

export interface DrawingReviewReport {
  scopeStatus: 'IN_SCOPE' | 'OUT_OF_SCOPE';
  drawingType: string;
  stateComplianceVerdict: DrawingStateVerdict;
  modificationsRequired: boolean;
  verdictHeadline: string;
  verdictSummary: string;
  stateLimitsUsed: string[];
  sheetDetails?: DrawingDetailField[];
  extractedDimensions: DrawingDimensionCheck[];
  errors: DrawingErrorItem[];
  modificationsList: string[];
  disclaimer: string;
}

export interface SavedDrawingReviewEntry {
  id: string;
  fileName: string;
  fileNames?: string[];
  projectType: string;
  jurisdiction: string;
  domain: NocDomain;
  savedAt: string;
  report: DrawingReviewReport;
  fixedErrors: number[];
}

export interface WallpaperOption {
  id: string;
  name: string;
  mood: string;
  src: string;
  recommendedMode: ColorMode;
  fallbackGradient: string;
}

export interface GradientOption {
  id: string;
  name: string;
  mood: string;
  css: string;
  recommendedMode: ColorMode;
}

export interface SolidOption {
  id: string;
  name: string;
  hex: string;
  recommendedMode: ColorMode;
}

export interface AccentOption {
  id: string;
  name: string;
  hex: string;
  hoverHex: string;
  fgHex: string;
}

export interface FontPairOption {
  id: FontPairId;
  name: string;
  description: string;
  display: string;
  body: string;
  sample: string;
}

export interface ThemeConfig {
  displayName: string;
  subtitle: string;
  colorMode: ColorMode;
  interfaceStyle: InterfaceStyle;
  layoutMode: LayoutMode;
  fontPair: FontPairId;
  radius: RadiusId;
  accentId: string;
  backgroundKind: BackgroundKind;
  backgroundId: string;
  customImageDataUrl: string | null;
  customImageUrl: string;
  overlayDim: number; // 0 to 85
  blur: number; // 0 to 24 px
  saturation: number; // 50 to 160 %
  grain: boolean;
  clockFormat: ClockFormat;
  showSeconds: boolean;
}

export interface QuickLink {
  id: string;
  label: string;
  url: string;
  category: string;
}

export interface TaskItem {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
}

export interface SavedPreset {
  id: string;
  name: string;
  savedAt: string;
  config: ThemeConfig;
}

export type FileStatusStage =
  | 'Application Submitted'
  | 'Document Scrutiny'
  | 'Site Inspection'
  | 'Committee / Technical Review'
  | 'Clarification Requested'
  | 'NOC Approved'
  | 'Rejected / Resubmit';

export type NocApplicationType = 'provisional' | 'final';

export interface FileDeskStep {
  desk: string;
  roleTitle: string;
  typicalDays: string;
  action: string;
}

export interface NocStatusRow {
  slNo: number;
  acknowledgementNo: string;
  ownerName: string;
  buildingName: string;
  submissionDate: string;
  appliedFor: string;
  applicationStatus: string;
  paymentStatus: string;
  autoScrutinyPayment: string;
  amountToBePaid: string;
  amountPaid: string;
  inspectorRemarks: string;
  applicantResponse: string;
  certificateStatus: string;
  paymentReceiptStatus: string;
  documentsStatus: string;
}

export interface TrackedNocFile {
  id: string;
  fileNo: string;
  department: 'fire' | 'environment' | 'pcb';
  nocType?: NocApplicationType;
  state: string;
  projectName: string;
  ownerName?: string;
  buildingName?: string;
  paymentStatus?: string;
  autoScrutinyPayment?: string;
  amountToBePaid?: string;
  amountPaid?: string;
  inspectorRemarks?: string;
  applicantResponse?: string;
  currentStage: FileStatusStage;
  currentHolder?: string;
  appliedDate: string;
  notes: string;
  updatedAt: string;
}

export interface FileStatusDepartmentGuidance {
  department: 'fire' | 'environment' | 'pcb';
  title: string;
  nocTypeLabel: string;
  authorityName: string;
  portalUrl: string;
  secondaryPortalUrl?: string;
  secondaryPortalLabel?: string;
  fileNoPatternHint: string;
  matchedInput: boolean;
  typicalTimeline: string;
  officerChain: FileDeskStep[];
  stages: Array<{ title: string; detail: string }>;
  verificationSteps: string[];
  documentsToKeepReady: string[];
}

export interface FileStatusLookupResult {
  fileNo: string;
  jurisdiction: string;
  domain: NocDomain;
  nocType: NocApplicationType;
  lookupStatus: 'Public Record Found' | 'Portal Verification Required';
  statusHeadline: string;
  statusSummary: string;
  verifiedHolder?: string | null;
  verifiedStatus?: string | null;
  verifiedActionPending?: string | null;
  verifiedLastUpdated?: string | null;
  currentLocation?: string;
  authorizerName?: string;
  portalAccessNote?: string;
  statusRow?: NocStatusRow;
  recordDetails: Array<{ label: string; value: string }>;
  searchSources: GroundedSource[];
  checkedPortals: string[];
  searchedAt: string;
  detectedDepartment: 'fire' | 'environment' | 'pcb' | null;
  detectedReason: string | null;
  note: string;
  guidance: FileStatusDepartmentGuidance[];
  officialPortals: OfficialPortalRef[];
}
