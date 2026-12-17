import type {
  AdsChangeKind,
  AdsLevel,
  AdsSharedMetric,
  BotKind,
  ChatDestinationMode,
  CodeStorageEventKind,
  CodeStorageOperation,
  ContributionKind,
  CrashesOperation,
  ExtensionCategory,
  HostChart,
  HostEventName,
  HostPage,
  HostTable,
  KeywordDataOperation,
  KeywordDataPlatform,
  ScopeKey,
  SlotId,
} from './constants';
import type { StandardMetricKey } from './standard-metrics';

export type JsonSchema = Record<string, unknown>;

export type ExtensionVisibility = 'public' | 'unlisted' | 'private';
export type ExtensionInstallScope = 'project' | 'organization';

export interface ScopeEntry {
  key: ScopeKey;
  justification?: string;
}

export interface ProcedureDeclaration {
  input: JsonSchema;
  output: JsonSchema;
  cache?: '1m' | '5m' | '1h';
  kind?: 'read' | 'write';
}

export interface StorageCollection {
  scope: 'user' | 'install' | 'organization' | 'project';
  singleton?: boolean;
  schema: JsonSchema;
}

export interface PageContribution {
  id: string;
  title: string;
  entry: string;
  nav?: boolean;
  mobile?: boolean;
}

export interface TabContribution {
  id: string;
  title: string;
  entry: string;
  page: HostPage;
  mobile?: boolean;
}

export interface WidgetContribution {
  id: string;
  title: string;
  entry: string;
  page: HostPage;
  slot: SlotId;
  size: '1x1' | '2x1' | '2x2';
  expandable?: boolean;
}

export interface SeriesContribution {
  id: string;
  label: string;
  chart: HostChart;
  metric: string;
}

export interface BannerContribution {
  id: string;
  page: HostPage;
  event: string;
}

export interface RowActionContribution {
  id: string;
  title: string;
  table: HostTable;
  entry: string;
}

export interface MarkerContribution {
  id: string;
  label: string;
  chart: HostChart | '*';
  event: string;
  glyph: string;
}

export interface SettingsContribution {
  entry: string;
  schema: JsonSchema;
}

export interface CredentialField {
  name: string;
  label: string;
  type: 'text' | 'password' | 'textarea' | 'file' | 'select';
  required: boolean;
  options?: string[];
  /** A `select` whose choices your server lists at `POST /tappify/fields/options`, asked once the install is connected. */
  source?: 'server';
  /** The earlier fields the owner answers before this one. */
  dependsOn?: string[];
  help?: string;
  /** Puts an optional field under Advanced on the install dialog. */
  advanced?: boolean;
}

export type OAuthTokenRequestEncoding = 'form' | 'json';

export interface ConnectorAuth {
  method: 'none' | 'api_key' | 'oauth';
  provider?: string;
  scopes?: string[];
  fields?: CredentialField[];
  /** A step-by-step page the install dialog links to as "Read the guide". */
  guide?: string;
  oauth?: {
    authorizationUrl: string;
    tokenUrl: string;
    scopes: string[];
    /** The token request body encoding. When omitted, uses form encoding. */
    tokenRequestEncoding?: OAuthTokenRequestEncoding;
  };
}

export interface DimensionDeclaration {
  key: string;
  label: string;
}

export interface MetricDeclaration {
  key: string;
  label: string;
  unit: 'count' | 'ratio' | 'currency' | 'seconds' | 'bytes';
  kind: 'gauge' | 'counter';
  dimensions?: DimensionDeclaration[];
  backfillDays?: number;
  /** The standard metric this one reports. Tappify features read standard metrics without knowing which extension supplied them. */
  standard?: StandardMetricKey;
  /** Keeps this metric out of other extensions' `connected-metrics` reads. */
  private?: boolean;
  /** How many days before the newest stored value Tappify asks for again on each sync, for numbers that settle late. */
  restateDays?: number;
}

export interface ConnectorContribution {
  auth?: ConnectorAuth;
  sync?: '5m' | '15m' | '1h' | '6h' | '24h';
  metrics?: MetricDeclaration[];
}

export interface WebhookContribution {
  event: string;
  as: 'alert' | 'banner' | 'event';
  payload: JsonSchema;
}

export interface ToolDeclaration {
  id: string;
  description: string;
  input: JsonSchema;
  returns: 'comparison' | 'table' | 'series' | 'list' | 'value';
  cost: 'low' | 'medium' | 'high';
  cache?: '1m' | '5m' | '1h';
}

export interface MentionDeclaration {
  id: string;
  label: string;
  list: string;
}

export interface ActionDeclaration {
  id: string;
  description: string;
  input: JsonSchema;
  approval: true;
  reversible: boolean;
  scope: ScopeKey;
  estimatesCost?: boolean;
}

export interface KnowledgeDeclaration {
  id: string;
  category: 'metric_definitions' | 'gotchas' | 'setup';
  file: string;
}

export interface SkillDeclaration {
  id: string;
  name: string;
  description: string;
  file: string;
  tools?: string[];
}

export interface PromptDeclaration {
  id: string;
  title: string;
  template: string;
  surfaces: ('chat_suggestion' | 'widget' | 'page' | 'result_card')[];
  after?: string[];
  input?: JsonSchema;
}

export interface ContextDeclaration {
  id: string;
  description: string;
  when: ('turn_start' | 'mention')[];
  cache?: '1m' | '5m' | '1h';
}

export interface GenerationDeclaration {
  id: string;
  /** What this generation produces, shown to reviewers and install owners. */
  description: string;
  /** Path to the markdown instructions in the bundle, at most 4,000 words. */
  instructions: string;
  input: JsonSchema;
  output: JsonSchema;
}

export interface AiContribution {
  tools?: ToolDeclaration[];
  mentions?: MentionDeclaration[];
  actions?: ActionDeclaration[];
  knowledge?: KnowledgeDeclaration[];
  skills?: SkillDeclaration[];
  prompts?: PromptDeclaration[];
  context?: ContextDeclaration[];
  generations?: GenerationDeclaration[];
}

export type WorkDirection =
  | 'none'
  | 'to_provider'
  | 'from_provider'
  | 'two-way';

export type WorkAuth =
  | { method: 'oauth'; provider: string; scopes: string[] }
  | { method: 'api_key'; fields: CredentialField[]; guide?: string };

export interface AdsLevelDeclaration {
  level: AdsLevel;
  label: string;
  changes?: AdsChangeKind[];
}

export interface AdsSharedMetricDeclaration {
  key: AdsSharedMetric;
  definition: string;
}

export interface AdsExtraMetricDeclaration {
  key: string;
  label: string;
  unit: MetricDeclaration['unit'];
  definition: string;
}

export interface AdsPanelDeclaration {
  id: string;
  level: 'campaign' | 'ad_group';
  entry: string;
}

export interface AdsAcquisition {
  levels: AdsLevelDeclaration[];
  metrics: AdsSharedMetricDeclaration[];
  extraMetrics?: AdsExtraMetricDeclaration[];
  detailPanels?: AdsPanelDeclaration[];
  createPanel?: { id: string; entry: string };
}

export interface AdsContribution {
  auth: WorkAuth;
  sync: '15m' | '1h' | '6h' | '24h';
  backfillDays?: number;
  acquisition: AdsAcquisition;
  /** Not available yet. */
  attribution?: undefined;
  /** Not available yet. */
  monetization?: undefined;
}

export interface KeywordDataContribution {
  supports: KeywordDataOperation[];
  platforms: KeywordDataPlatform[];
}

/** The crash groups, and optionally their details, this extension reads from a crash reporter. */
export interface CrashesContribution {
  /** What your server answers: `groups` always, `details` when it can return one group's stack trace. */
  supports: CrashesOperation[];
}

/** The code storage provider this extension connects, and what its server answers. */
export interface CodeStorageContribution {
  /** The web host repositories live on, such as `github.com`. */
  host: string;
  /** What your server answers: every required operation, and the optional ones it can. */
  supports: CodeStorageOperation[];
  /** The repository events your server posts to Tappify. */
  events: CodeStorageEventKind[];
}

/** How a code host workflow runs the bot's coding agent. */
export interface BotCodeFix {
  /** The agent the workflow runs, such as `claude`. */
  agent: string;
  /** The code host secret that holds the customer's own credential. Tappify never reads it. */
  secretName: string;
  /** The command a customer runs to get that credential. */
  tokenCommand: string;
}

/** Someone a person can tag in feedback. */
export interface BotContribution {
  /** The name people tag and see on its replies. */
  name: string;
  /** What a tag starts: `code_fix` changes the code and opens a pull request. */
  kind: BotKind;
  codeFix: BotCodeFix;
}

/** How an owner connects an account on your own server; the extension is installed only once they have. */
export interface ServerConnect {
  /** Tappify sends the owner to your server, which runs the provider's sign-in or app install and returns the owner. */
  method: 'redirect';
  /** Where the owner is sent, as a path under `server.baseUrl`. */
  installPath: string;
}

/** How owners sign in to the chat tool. Chat extensions sign in with OAuth only. */
export type ChatAuth = Extract<WorkAuth, { method: 'oauth' }>;

/**
 * The chat tool this extension posts project notifications to. A work
 * destination whose `kind` is `'chat'` is different: it sends work items into a
 * chat tool.
 */
export interface ChatContribution {
  auth: ChatAuth;
  /** `from_oauth` when the chat tool's own consent screen asks for the channel, `picked` when Tappify lists the options your server answers. */
  destination: ChatDestinationMode;
}

export interface WorkContribution {
  kind: 'tracker' | 'docs' | 'chat';
  creates: ('issue' | 'page' | 'message')[];
  identity: 'install' | 'user';
  comments:
    | 'two-way'
    | 'none'
    | {
        direction: WorkDirection;
        supportsEdits: false;
        supportsDeletes: false;
      };
  status?: {
    direction: WorkDirection;
    webhook?: string;
    map?: Record<'open' | 'in_progress' | 'done', string[]>;
  };
  attachments: ('image' | 'link')[];
  auth: WorkAuth;
  /** @deprecated resolved dynamically by describe_container */
  container?: { label: string; list: string };
  /** @deprecated resolved dynamically by describe_container */
  fields?: {
    priority?: string[];
    labels?: boolean;
    assignee?: boolean;
    required: string[];
  };
}

/** @deprecated Migrate to WorkContribution during the SDK v2 compatibility window. */
export interface LegacyWorkContribution extends Omit<
  WorkContribution,
  'auth' | 'container' | 'fields' | 'comments' | 'status'
> {
  container: NonNullable<WorkContribution['container']>;
  fields: NonNullable<WorkContribution['fields']>;
  comments: 'two-way' | 'none';
  status?: {
    webhook: string;
    map: Record<'open' | 'in_progress' | 'done', string[]>;
  };
}

export interface ExtensionListing {
  longDescription?: string;
  screenshots?: string[];
  website?: string;
  supportUrl?: string;
  privacyUrl?: string;
}

export interface ExtensionManifest {
  $schema?: string;
  id: string;
  name: string;
  description: string;
  icon: string;
  category: ExtensionCategory;
  sdk: string;
  visibility: ExtensionVisibility;
  installScope: ExtensionInstallScope;
  scopes: ScopeEntry[];
  contributes: {
    pages?: PageContribution[];
    tabs?: TabContribution[];
    widgets?: WidgetContribution[];
    series?: SeriesContribution[];
    banners?: BannerContribution[];
    rowActions?: RowActionContribution[];
    markers?: MarkerContribution[];
    settings?: SettingsContribution;
    storage?: Record<string, StorageCollection>;
    connector?: ConnectorContribution;
    webhooks?: WebhookContribution[];
    ai?: AiContribution;
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- Published v2 manifests retain the legacy contract.
    work?: WorkContribution | LegacyWorkContribution;
    ads?: AdsContribution;
    keywordData?: KeywordDataContribution;
    /** The crash reporter this extension reads crash groups from. Needs the `crashes:write` scope. */
    crashes?: CrashesContribution;
    /** The chat tool this extension posts project notifications to. Needs the `notifications:deliver` scope. */
    chat?: ChatContribution;
    /** The code storage provider this extension connects. Needs the `code:read` scope. */
    codeStorage?: CodeStorageContribution;
    /** Someone people can tag in feedback. Only Tappify's own extensions can add one. Needs the `review.threads:read` scope. */
    bot?: BotContribution;
  };
  server?: {
    baseUrl: string;
    sandboxBaseUrl?: string;
    procedures?: Record<string, ProcedureDeclaration>;
    events?: HostEventName[];
    /** The account an owner connects on your server before the extension is installed. */
    connect?: ServerConnect;
  };
  telemetry?: string[];
  listing?: ExtensionListing;
  pricing?: never;
  score?: never;
}

export type ExposableKind =
  | 'page'
  | 'tab'
  | 'widget'
  | 'rowAction'
  | 'settings'
  | 'adsPanel';

export interface UiContributionRef {
  kind: ExposableKind;
  id: string;
  entry: string;
  expose: string;
}

export interface ManifestIssue {
  path: string;
  message: string;
}

export type ManifestValidation =
  | { ok: true; manifest: ExtensionManifest }
  | { ok: false; issues: ManifestIssue[] };

export type { ContributionKind };
