import { describe, expect, it } from 'vitest';
import { validateManifest } from '../../src/manifest/schema';
import type {
  BotContribution,
  ExtensionManifest,
} from '../../src/manifest/types';

function bot(overrides: Partial<BotContribution> = {}): BotContribution {
  return {
    name: 'Robin',
    kind: 'code_fix',
    codeFix: {
      agent: 'robin',
      secretName: 'ROBIN_TOKEN',
      tokenCommand: 'robin setup-token',
    },
    ...overrides,
  };
}

function botManifest(contribution: unknown = bot()) {
  return {
    id: 'robin',
    name: 'Robin',
    description: 'Changes the code when someone tags it in feedback.',
    icon: 'icon.svg',
    category: 'ci_cd',
    sdk: '^2.0.0',
    visibility: 'private',
    installScope: 'project',
    scopes: [
      {
        key: 'review.threads:read',
        justification: 'Read the feedback thread the bot is tagged in.',
      },
    ],
    contributes: { bot: contribution },
  };
}

function issuePaths(manifest: unknown): string[] {
  const result = validateManifest(manifest);
  return result.ok ? [] : result.issues.map(issue => issue.path);
}

describe('bot', () => {
  it('accepts an extension that only adds a bot, with no server', () => {
    expect(issuePaths(botManifest())).toEqual([]);
  });

  it('needs to read the thread it is tagged in', () => {
    const manifest = { ...botManifest(), scopes: [{ key: 'ui:render' }] };

    expect(issuePaths(manifest)).toContain('scopes');
  });

  it('types the bot contribution', () => {
    const contributes: ExtensionManifest['contributes'] = { bot: bot() };

    expect(contributes.bot?.name).toBe('Robin');
  });

  it.each(['Robin]', '[Robin', 'Robin)', '(Robin', ' Robin', 'Robin\n', ''])(
    'refuses the name %j, which a mention could not hold',
    name => {
      expect(issuePaths(botManifest(bot({ name })))).toContain(
        'contributes.bot.name',
      );
    },
  );

  it('refuses a secret name a code host would not store', () => {
    const codeFix = { ...bot().codeFix, secretName: 'robin token' };

    expect(issuePaths(botManifest(bot({ codeFix })))).toEqual([
      'contributes.bot.codeFix.secretName',
    ]);
  });

  it('refuses a token command of more than one line', () => {
    const codeFix = { ...bot().codeFix, tokenCommand: 'robin\nrm -rf .' };

    expect(issuePaths(botManifest(bot({ codeFix })))).toEqual([
      'contributes.bot.codeFix.tokenCommand',
    ]);
  });

  it('refuses a kind Tappify does not run', () => {
    expect(issuePaths(botManifest({ ...bot(), kind: 'chat' }))).toEqual([
      'contributes.bot.kind',
    ]);
  });
});
