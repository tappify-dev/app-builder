import type { ToolDeclaration } from './types';

export const SCOPES = [
  {
    key: 'ui:render',
    label: 'Render UI',
    description:
      'Render the declared pages, tabs, widgets, row actions and settings panel, and open chat with a visible prompt',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'projects:read',
    label: 'Read the project',
    description: 'Project name, platforms and store identity',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'analytics:read',
    label: 'Read analytics',
    description: 'Downloads, impressions, page views and conversion series',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'store.metadata:read',
    label: 'Read store metadata',
    description: 'Listing metadata, keyword set and keyword positions',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'reviews:read',
    label: 'Read store reviews',
    description: 'Review text, ratings and replies',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'review.threads:read',
    label: 'Read Review threads',
    description:
      'Review threads, comments, screenshot descriptors, build context and safe device context',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'crashes:read',
    label: 'Read crash data',
    description: 'Crash-free rate and issue counts',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'builds:read',
    label: 'Read builds',
    description:
      'Build results: branch, commit, version, build number, duration and failure reason',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'revenue:read',
    label: 'Read revenue',
    description: 'MRR, revenue series and refund counts',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'metrics:write',
    label: 'Write connector metrics',
    description:
      'Write the metrics this extension declares into the metrics store',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'metrics:read',
    label: 'Read connected metrics',
    description:
      'Read the metrics your other extensions sync, including custom ones',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'brand:read',
    label: 'Read the brand kit',
    description: 'Read this project’s colours, fonts and logo',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'members:read',
    label: 'See who is in the workspace',
    description:
      'Read the names and access levels of the people in the workspace, without email addresses',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'alerts:write',
    label: 'Raise alerts and banners',
    description:
      'Turn declared webhooks into alerts and banners, at most three a day per project',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'insights:write',
    label: 'Post insights',
    description: 'Post insights to Home and to chat',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'ai:tools',
    label: 'Add assistant tools',
    description: 'Offer tools and mentions to the assistant',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'ai:actions',
    label: 'Run assistant actions',
    description: 'Run declared actions, each behind the approval card',
    requiresSecurityReview: true,
    requiresJustification: true,
  },
  {
    key: 'store.metadata:write',
    label: 'Propose store metadata changes',
    description: 'Propose listing changes through a Tappify approval',
    requiresSecurityReview: true,
    requiresJustification: true,
  },
  {
    key: 'autopilot:trigger',
    label: 'Trigger automated store actions',
    description: 'Start automated store actions on the owner’s behalf',
    requiresSecurityReview: true,
    requiresJustification: true,
  },
  {
    key: 'work:create',
    label: 'Create work items',
    description: 'Create issues, pages or messages in the vendor’s system',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'work:sync',
    label: 'Sync work items',
    description: 'Sync comments and status on created work items',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'storage:write',
    label: 'Use hosted storage',
    description:
      'Read and write this extension’s own hosted storage collections',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'messaging:send',
    label: 'Send messages to end users',
    description:
      'Send messages or push notifications to the owner’s end users through owner-supplied credentials',
    requiresSecurityReview: true,
    requiresJustification: true,
  },
  {
    key: 'ai:skills',
    label: 'Shape the assistant',
    description:
      'Add skills, prompt templates and context providers that shape the assistant’s behaviour',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'ai:generate',
    label: 'Use AI credits',
    description: 'Use this project’s AI credits',
    requiresSecurityReview: true,
    requiresJustification: true,
  },
  {
    key: 'ads:sync',
    label: 'Sync ads data',
    description:
      'Write campaigns, ad groups, ads, keywords and their daily numbers into the Ads section',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'ads:manage',
    label: 'Change ads',
    description:
      'Pause, rename, re-budget, re-bid and delete ads items on the ad network, each change approved by a person',
    requiresSecurityReview: true,
    requiresJustification: true,
  },
  {
    key: 'keywords:write',
    label: 'Supply keyword data',
    description:
      'Supply keyword volume, difficulty and suggestions that Tappify shows in Keywords, credited to this extension',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'crashes:write',
    label: 'Write crash groups',
    description:
      'Write the crash groups this extension reads from your crash reporter into your project',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'notifications:deliver',
    label: 'Deliver notifications to chat',
    description:
      'Post the project notifications owners turn on into the chat channels they connect',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'purchases:read',
    label: 'Read purchase products',
    description: 'Read product identities, names and status for this project',
    requiresSecurityReview: false,
    requiresJustification: false,
  },
  {
    key: 'purchases:link',
    label: 'Link to purchase products',
    description:
      'Link this extension’s own resources to products in this project',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'code:read',
    label: 'Read repositories',
    description:
      'Read the repositories, branches, files, commits and pull requests of the code storage account an owner connects',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
  {
    key: 'code:write',
    label: 'Change repositories',
    description:
      'Create branches, commits, pull requests, checks and repositories in the code storage account an owner connects',
    requiresSecurityReview: true,
    requiresJustification: true,
  },
  {
    key: 'code:events',
    label: 'Report repository events',
    description:
      'Tell Tappify about pushes, pull requests, checks and access changes in the connected account',
    requiresSecurityReview: false,
    requiresJustification: true,
  },
] as const;

export type ScopeDefinition = (typeof SCOPES)[number];
/** Every scope an extension can ask for under `scopes` in its manifest. */
export type ScopeKey = ScopeDefinition['key'];

export const SCOPE_KEYS: readonly ScopeKey[] = SCOPES.map(scope => scope.key);

export const SLOTS = [
  'kpi-row',
  'insights',
  'sidebar',
  'below-chart',
  'below-list',
] as const;
/** The anchors on a host page a widget can be declared at. */
export type SlotId = (typeof SLOTS)[number];

export const ADS_LEVELS = ['campaign', 'ad_group', 'ad', 'keyword'] as const;
/** The levels of an ad network's structure an extension can declare. */
export type AdsLevel = (typeof ADS_LEVELS)[number];

export const ADS_CHANGES = [
  'status',
  'name',
  'budget',
  'bid',
  'delete',
] as const;
/** The changes Tappify can ask an ad network extension to apply. */
export type AdsChangeKind = (typeof ADS_CHANGES)[number];

export const ADS_SHARED_METRICS = [
  'impressions',
  'clicks',
  'installs',
  'spend',
] as const;
/** The numbers every ad network reports under the same key. */
export type AdsSharedMetric = (typeof ADS_SHARED_METRICS)[number];

export const ADS_LEVEL_CHANGES: Record<AdsLevel, readonly AdsChangeKind[]> = {
  campaign: ['status', 'name', 'budget', 'delete'],
  ad_group: ['status', 'name', 'budget', 'bid', 'delete'],
  ad: ['status', 'name', 'delete'],
  keyword: ['status', 'bid', 'delete'],
};

export const KEYWORD_DATA_OPERATIONS = ['metrics', 'suggestions'] as const;
/** The keyword data an extension can supply to Keywords. */
export type KeywordDataOperation = (typeof KEYWORD_DATA_OPERATIONS)[number];

export const KEYWORD_DATA_PLATFORMS = ['ios', 'android'] as const;
/** The stores an extension can supply keyword data for. */
export type KeywordDataPlatform = (typeof KEYWORD_DATA_PLATFORMS)[number];

export const CRASHES_OPERATIONS = ['groups', 'details'] as const;
/** What a crash reporter extension can answer: crash groups, and one group's details. */
export type CrashesOperation = (typeof CRASHES_OPERATIONS)[number];

export const CODE_STORAGE_OPERATIONS = [
  'account',
  'repositoryCount',
  'listRepositories',
  'findRepository',
  'exists',
  'repositorySettings',
  'defaultBranch',
  'searchBranches',
  'branchExists',
  'branchTip',
  'listTags',
  'resolveCommit',
  'resolveBranchHead',
  'listDirectories',
  'contents',
  'fileText',
  'readFile',
  'listTree',
  'searchCode',
  'archive',
  'listCommits',
  'commitOf',
  'compareCommits',
  'checksOf',
  'createCommit',
  'createRef',
  'setRef',
  'deleteRef',
  'openPullRequest',
  'pullRequestOf',
  'closePullRequest',
  'mergePullRequest',
  'requestReviewers',
  'addLabels',
  'upsertCheck',
  'cloneAccess',
  'cloneAuthFor',
  'credential',
  'creation',
  'createRepository',
  'pushCredential',
  'appendCommit',
  'startWorkflow',
  'identifyWorkflowRun',
  'workflowSetup',
  'saveWorkflowSecret',
] as const;
/** What a code storage extension can answer, one route per operation. */
export type CodeStorageOperation = (typeof CODE_STORAGE_OPERATIONS)[number];

/** The operations every code storage extension answers: what builds need. */
export const CODE_STORAGE_REQUIRED_OPERATIONS: readonly CodeStorageOperation[] =
  [
    'account',
    'repositoryCount',
    'listRepositories',
    'findRepository',
    'exists',
    'repositorySettings',
    'defaultBranch',
    'searchBranches',
    'branchExists',
    'branchTip',
    'listTags',
    'resolveCommit',
    'resolveBranchHead',
    'listDirectories',
    'contents',
    'fileText',
    'readFile',
    'listTree',
    'listCommits',
    'commitOf',
    'compareCommits',
    'checksOf',
    'cloneAccess',
  ];

/** The operations that change a repository, which need the `code:write` scope. */
export const CODE_STORAGE_WRITE_OPERATIONS: readonly CodeStorageOperation[] = [
  'createCommit',
  'appendCommit',
  'createRef',
  'setRef',
  'deleteRef',
  'openPullRequest',
  'closePullRequest',
  'mergePullRequest',
  'requestReviewers',
  'addLabels',
  'upsertCheck',
  'createRepository',
  'pushCredential',
  'startWorkflow',
  'saveWorkflowSecret',
];

export const CODE_STORAGE_EVENT_KINDS = [
  'push',
  'pull_request',
  'checks_changed',
  'repository_access_changed',
  'installation_removed',
] as const;
/** The repository events a code storage extension can post to Tappify. */
export type CodeStorageEventKind = (typeof CODE_STORAGE_EVENT_KINDS)[number];

export const BOT_KINDS = ['code_fix'] as const;
/** What tagging a bot starts. */
export type BotKind = (typeof BOT_KINDS)[number];

export const CHAT_DESTINATION_MODES = ['from_oauth', 'picked'] as const;
/** Where the owner chooses the channel a chat extension posts to. */
export type ChatDestinationMode = (typeof CHAT_DESTINATION_MODES)[number];

export const CHARTS = [
  'installs-activity',
  'conversion',
  'release-cadence',
] as const;
export type HostChart = (typeof CHARTS)[number];

export const PAGES = [
  {
    key: 'overview',
    label: 'Home',
    route: '/projects/:id/overview',
    slots: ['kpi-row', 'insights', 'sidebar'],
    charts: ['installs-activity', 'release-cadence'],
    tabs: true,
    banners: true,
  },
  {
    key: 'analytics',
    label: 'Analytics',
    route: '/projects/:id/analytics',
    slots: ['kpi-row', 'below-chart', 'sidebar'],
    charts: ['installs-activity', 'conversion'],
    tabs: true,
    banners: true,
  },
  {
    key: 'deployments',
    label: 'Builds',
    route: '/projects/:id/builds',
    slots: ['sidebar', 'below-list'],
    charts: [],
    tabs: true,
    banners: false,
  },
  {
    key: 'ai_chat',
    label: 'Assistant',
    route: 'chat',
    slots: [],
    charts: [],
    tabs: false,
    banners: false,
  },
] as const;

export type PageDefinition = (typeof PAGES)[number];
/** The host pages a contribution can attach a tab, widget or banner to. */
export type HostPage = PageDefinition['key'];

export const PAGE_KEYS: readonly HostPage[] = PAGES.map(page => page.key);

export const TABLES = [
  { key: 'analytics.keywords', label: 'Keywords' },
  { key: 'analytics.reviews', label: 'Reviews' },
  { key: 'deployments.releases', label: 'Releases' },
  { key: 'deployments.builds', label: 'TestFlight builds' },
  { key: 'deployments.runs', label: 'Builds' },
] as const;

export type TableDefinition = (typeof TABLES)[number];
export type HostTable = TableDefinition['key'];

export const TABLE_KEYS: readonly HostTable[] = TABLES.map(table => table.key);

export const KINDS = [
  'page',
  'tab',
  'widget',
  'series',
  'banner',
  'rowAction',
  'marker',
  'settings',
  'storage',
  'connector',
  'webhook',
  'tool',
  'mention',
  'action',
  'knowledge',
  'skill',
  'prompt',
  'context',
  'work',
  'ads',
  'keywordData',
  'crashes',
  'chat',
  'codeStorage',
  'bot',
] as const;
export type ContributionKind = (typeof KINDS)[number];

export const CATEGORIES = [
  'market_data',
  'subscriptions',
  'product_analytics',
  'crashes',
  'attribution',
  'experiments',
  'messaging',
  'session_replay',
  'localization',
  'design',
  'ci_cd',
  'trackers',
  'support',
  'chat',
  'ad_monetization',
  'warehouse',
  'compliance',
  'additional_stores',
  'ad_acquisition',
] as const;
export type ExtensionCategory = (typeof CATEGORIES)[number];

export const EVENTS = [
  'release.shipped',
  'metadata.changed',
  'keyword.set_changed',
  'screenshots.updated',
  'price.changed',
  'build.succeeded',
  'build.failed',
  'build.uploaded',
  'featuring.started',
  'score.changed',
  'incident.opened',
  'incident.resolved',
  'playbook.step_approved',
  'review.thread_opened',
  'review.thread_resolved',
  'approval.requested',
  'digest.sent',
  'install.created',
  'install.paused',
  'install.resumed',
  'install.revoked',
  'install.token_rotated',
  'scopes.changed',
  'settings.changed',
] as const;
/** Every event Tappify emits, which a mount or a server can subscribe to. */
export type HostEventName = (typeof EVENTS)[number];

/** Declaration and payload limits for host-run AI generations. */
export const GENERATION_LIMITS = {
  perExtension: 5,
  inputBytes: 64 * 1024,
  outputBytes: 32 * 1024,
} as const;

export const SERVED_SDK_MAJORS: readonly number[] = [2];

/** The `kind` of every read `tap.data.query` accepts, one per scope it needs. */
export type DataQueryKind =
  | 'project'
  | 'series'
  | 'keywords'
  | 'listing'
  | 'reviews'
  | 'crashes'
  | 'revenue'
  | 'purchases'
  | 'metrics'
  | 'connected-metrics'
  | 'brand'
  | 'members';

export const QUERY_SCOPES: Record<DataQueryKind, ScopeKey> = {
  project: 'projects:read',
  series: 'analytics:read',
  keywords: 'store.metadata:read',
  listing: 'store.metadata:read',
  reviews: 'reviews:read',
  crashes: 'crashes:read',
  revenue: 'revenue:read',
  purchases: 'purchases:read',
  metrics: 'metrics:write',
  'connected-metrics': 'metrics:read',
  brand: 'brand:read',
  members: 'members:read',
};

/**
 * The keys a tool's answer carries for each `returns` kind it may declare.
 * `validateToolResponse`, `tappify extension doctor` and the host all read
 * this one table, so a wrong body fails the same way wherever it is checked.
 */
export const CARD_KEYS: Record<ToolDeclaration['returns'], string[]> = {
  value: ['label', 'value'],
  series: ['label', 'points'],
  table: ['columns', 'rows'],
  list: ['items'],
  comparison: ['label', 'left', 'right'],
};

export const findScope = (key: string): ScopeDefinition | undefined =>
  SCOPES.find(scope => scope.key === key);

export const findPage = (key: string): PageDefinition | undefined =>
  PAGES.find(page => page.key === key);

export const findTable = (key: string): TableDefinition | undefined =>
  TABLES.find(table => table.key === key);

export const slotsForPage = (page: string): readonly SlotId[] =>
  findPage(page)?.slots ?? [];
