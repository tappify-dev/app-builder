import { describe, expect, it } from 'vitest';
import {
  ADS_CHANGES,
  ADS_LEVELS,
  ADS_LEVEL_CHANGES,
  ADS_SHARED_METRICS,
  CARD_KEYS,
  CATEGORIES,
  CHARTS,
  CHAT_DESTINATION_MODES,
  CODE_STORAGE_EVENT_KINDS,
  CODE_STORAGE_OPERATIONS,
  CODE_STORAGE_REQUIRED_OPERATIONS,
  CODE_STORAGE_WRITE_OPERATIONS,
  CRASHES_OPERATIONS,
  EVENTS,
  KEYWORD_DATA_OPERATIONS,
  KEYWORD_DATA_PLATFORMS,
  KINDS,
  PAGES,
  QUERY_SCOPES,
  SCOPES,
  SCOPE_KEYS,
  SERVED_SDK_MAJORS,
  SLOTS,
  TABLES,
  findPage,
  findScope,
  findTable,
  slotsForPage,
} from '../../src/manifest/constants';

describe('registry mirror', () => {
  it('mirrors the backend scope keys in order', () => {
    expect(SCOPE_KEYS).toEqual([
      'ui:render',
      'projects:read',
      'analytics:read',
      'store.metadata:read',
      'reviews:read',
      'review.threads:read',
      'crashes:read',
      'builds:read',
      'revenue:read',
      'metrics:write',
      'metrics:read',
      'brand:read',
      'members:read',
      'alerts:write',
      'insights:write',
      'ai:tools',
      'ai:actions',
      'store.metadata:write',
      'autopilot:trigger',
      'work:create',
      'work:sync',
      'storage:write',
      'messaging:send',
      'ai:skills',
      'ai:generate',
      'ads:sync',
      'ads:manage',
      'keywords:write',
      'crashes:write',
      'notifications:deliver',
      'purchases:read',
      'purchases:link',
      'code:read',
      'code:write',
      'code:events',
    ]);
  });

  it('registers the cross-extension scopes', () => {
    expect(findScope('metrics:read')).toMatchObject({
      label: 'Read connected metrics',
      description:
        'Read the metrics your other extensions sync, including custom ones',
      requiresJustification: true,
      requiresSecurityReview: false,
    });
    expect(findScope('brand:read')).toMatchObject({
      label: 'Read the brand kit',
      description: 'Read this project’s colours, fonts and logo',
      requiresJustification: false,
      requiresSecurityReview: false,
    });
    expect(findScope('ai:generate')).toMatchObject({
      label: 'Use AI credits',
      description: 'Use this project’s AI credits',
      requiresJustification: true,
      requiresSecurityReview: true,
    });
  });

  it('maps the new queries to their scopes', () => {
    expect(QUERY_SCOPES['connected-metrics']).toBe('metrics:read');
    expect(QUERY_SCOPES.brand).toBe('brand:read');
    expect(QUERY_SCOPES.members).toBe('members:read');
  });

  it('describes the purchase grants', () => {
    expect(findScope('purchases:read')).toEqual({
      key: 'purchases:read',
      label: 'Read purchase products',
      description: 'Read product identities, names and status for this project',
      requiresSecurityReview: false,
      requiresJustification: false,
    });
    expect(findScope('purchases:link')).toEqual({
      key: 'purchases:link',
      label: 'Link to purchase products',
      description:
        'Link this extension’s own resources to products in this project',
      requiresSecurityReview: false,
      requiresJustification: true,
    });
  });

  it('names the chat destination modes and the notifications:deliver scope', () => {
    expect(CHAT_DESTINATION_MODES).toEqual(['from_oauth', 'picked']);
    expect(findScope('notifications:deliver')).toEqual({
      key: 'notifications:deliver',
      label: 'Deliver notifications to chat',
      description:
        'Post the project notifications owners turn on into the chat channels they connect',
      requiresSecurityReview: false,
      requiresJustification: true,
    });
  });

  it('names the crashes operations and the crashes:write scope', () => {
    expect(CRASHES_OPERATIONS).toEqual(['groups', 'details']);
    expect(findScope('crashes:write')).toEqual({
      key: 'crashes:write',
      label: 'Write crash groups',
      description:
        'Write the crash groups this extension reads from your crash reporter into your project',
      requiresSecurityReview: false,
      requiresJustification: true,
    });
  });

  it('names the code storage operations, events and scopes', () => {
    expect(CODE_STORAGE_OPERATIONS).toHaveLength(46);
    expect(new Set(CODE_STORAGE_OPERATIONS).size).toBe(46);
    expect(CODE_STORAGE_REQUIRED_OPERATIONS).toEqual([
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
    ]);
    expect(CODE_STORAGE_WRITE_OPERATIONS).toEqual([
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
    ]);
    for (const operation of [
      ...CODE_STORAGE_REQUIRED_OPERATIONS,
      ...CODE_STORAGE_WRITE_OPERATIONS,
    ]) {
      expect(CODE_STORAGE_OPERATIONS).toContain(operation);
    }
    expect(CODE_STORAGE_EVENT_KINDS).toEqual([
      'push',
      'pull_request',
      'checks_changed',
      'repository_access_changed',
      'installation_removed',
    ]);
    expect(findScope('code:read')).toEqual({
      key: 'code:read',
      label: 'Read repositories',
      description:
        'Read the repositories, branches, files, commits and pull requests of the code storage account an owner connects',
      requiresSecurityReview: false,
      requiresJustification: true,
    });
    expect(findScope('code:write')).toEqual({
      key: 'code:write',
      label: 'Change repositories',
      description:
        'Create branches, commits, pull requests, checks and repositories in the code storage account an owner connects',
      requiresSecurityReview: true,
      requiresJustification: true,
    });
    expect(findScope('code:events')).toEqual({
      key: 'code:events',
      label: 'Report repository events',
      description:
        'Tell Tappify about pushes, pull requests, checks and access changes in the connected account',
      requiresSecurityReview: false,
      requiresJustification: true,
    });
  });

  it('names the keyword data operations and platforms', () => {
    expect(KEYWORD_DATA_OPERATIONS).toEqual(['metrics', 'suggestions']);
    expect(KEYWORD_DATA_PLATFORMS).toEqual(['ios', 'android']);
    expect(findScope('keywords:write')).toEqual({
      key: 'keywords:write',
      label: 'Supply keyword data',
      description:
        'Supply keyword volume, difficulty and suggestions that Tappify shows in Keywords, credited to this extension',
      requiresSecurityReview: false,
      requiresJustification: true,
    });
  });

  it('names what each ads level can change', () => {
    expect(ADS_LEVELS).toEqual(['campaign', 'ad_group', 'ad', 'keyword']);
    expect(ADS_CHANGES).toEqual(['status', 'name', 'budget', 'bid', 'delete']);
    expect(ADS_SHARED_METRICS).toEqual([
      'impressions',
      'clicks',
      'installs',
      'spend',
    ]);
    expect(ADS_LEVEL_CHANGES).toEqual({
      campaign: ['status', 'name', 'budget', 'delete'],
      ad_group: ['status', 'name', 'budget', 'bid', 'delete'],
      ad: ['status', 'name', 'delete'],
      keyword: ['status', 'bid', 'delete'],
    });
  });

  it('marks exactly the seven scopes that need security review', () => {
    expect(
      SCOPES.filter(scope => scope.requiresSecurityReview).map(
        scope => scope.key,
      ),
    ).toEqual([
      'ai:actions',
      'store.metadata:write',
      'autopilot:trigger',
      'messaging:send',
      'ai:generate',
      'ads:manage',
      'code:write',
    ]);
  });

  it('marks exactly the scopes that need a justification', () => {
    expect(
      SCOPES.filter(scope => scope.requiresJustification).map(
        scope => scope.key,
      ),
    ).toEqual([
      'revenue:read',
      'metrics:read',
      'members:read',
      'alerts:write',
      'insights:write',
      'ai:actions',
      'store.metadata:write',
      'autopilot:trigger',
      'work:create',
      'work:sync',
      'messaging:send',
      'ai:skills',
      'ai:generate',
      'ads:sync',
      'ads:manage',
      'keywords:write',
      'crashes:write',
      'notifications:deliver',
      'purchases:link',
      'code:read',
      'code:write',
      'code:events',
    ]);
  });

  it('mirrors the four host pages with their slots and charts', () => {
    expect(PAGES.map(page => page.key)).toEqual([
      'overview',
      'analytics',
      'deployments',
      'ai_chat',
    ]);
    expect(slotsForPage('analytics')).toEqual([
      'kpi-row',
      'below-chart',
      'sidebar',
    ]);
    expect(slotsForPage('ai_chat')).toEqual([]);
    expect(findPage('overview')?.charts).toEqual([
      'installs-activity',
      'release-cadence',
    ]);
  });

  it('mirrors slots, charts, tables, kinds, categories and events', () => {
    expect(SLOTS).toEqual([
      'kpi-row',
      'insights',
      'sidebar',
      'below-chart',
      'below-list',
    ]);
    expect(CHARTS).toEqual([
      'installs-activity',
      'conversion',
      'release-cadence',
    ]);
    expect(TABLES.map(table => table.key)).toEqual([
      'analytics.keywords',
      'analytics.reviews',
      'deployments.releases',
      'deployments.builds',
      'deployments.runs',
    ]);
    expect(KINDS).toEqual([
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
    ]);
    expect(CATEGORIES).toEqual([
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
    ]);
    expect(EVENTS).toEqual([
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
    ]);
  });

  it('serves SDK major 2', () => {
    expect(SERVED_SDK_MAJORS).toEqual([2]);
  });

  it('maps every data query kind to the scope that unlocks it', () => {
    expect(QUERY_SCOPES).toEqual({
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
    });
  });

  it('looks definitions up by key', () => {
    expect(findScope('storage:write')?.label).toBe('Use hosted storage');
    expect(findScope('nope')).toBeUndefined();
    expect(findTable('analytics.reviews')?.label).toBe('Reviews');
  });

  it('recognizes Review threads separately from store reviews', () => {
    expect(findScope('review.threads:read')).toMatchObject({
      key: 'review.threads:read',
      requiresSecurityReview: false,
      requiresJustification: false,
    });
    expect(findScope('reviews:read')?.label).toBe('Read store reviews');
    expect(QUERY_SCOPES.reviews).toBe('reviews:read');
  });

  it('names the keys every card kind carries', () => {
    expect(CARD_KEYS).toEqual({
      value: ['label', 'value'],
      series: ['label', 'points'],
      table: ['columns', 'rows'],
      list: ['items'],
      comparison: ['label', 'left', 'right'],
    });
  });
});
