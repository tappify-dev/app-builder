import { describe, expectTypeOf, it } from 'vitest';
import type { CodeStorageOperation } from '../../src/manifest/constants';
import type {
  CodeStorageCloneAuth,
  CodeStorageOperationMap,
  CodeStorageReadFileResult,
  CodeStorageRepository,
  CodeStorageWorkflowRun,
  TappifyHandlerOptions,
} from '../../src/server';

type CredentialOperations =
  | 'cloneAccess'
  | 'cloneAuthFor'
  | 'credential'
  | 'pushCredential';

type CarriesToken<T> = T extends { token: string }
  ? true
  : T extends readonly (infer Item)[]
    ? CarriesToken<Item>
    : T extends object
      ? {
          [K in keyof T]-?: CarriesToken<Exclude<T[K], undefined>>;
        }[keyof T] extends false
        ? false
        : true
      : false;

describe('code storage call types', () => {
  it('has one entry per manifest operation', () => {
    expectTypeOf<
      keyof CodeStorageOperationMap
    >().toEqualTypeOf<CodeStorageOperation>();
  });

  it('carries the installation on every other input and the repository on repository calls', () => {
    expectTypeOf<
      CodeStorageOperationMap['account']['input']['installation']
    >().toEqualTypeOf<{ externalId: string }>();
    expectTypeOf<
      CodeStorageOperationMap['readFile']['input']['repository']
    >().toEqualTypeOf<CodeStorageRepository>();
    expectTypeOf<CodeStorageRepository['externalId']>().toEqualTypeOf<
      string | null
    >();
  });

  it('carries bytes as base64 with a truncated flag, and an archive as a URL', () => {
    expectTypeOf<CodeStorageReadFileResult>().toEqualTypeOf<{
      path: string;
      content: string;
      truncated: boolean;
    }>();
    expectTypeOf<CodeStorageOperationMap['archive']['output']>().toEqualTypeOf<{
      url: string;
      expiresAt: string;
    }>();
  });

  it('lets only the credential operations answer a token', () => {
    expectTypeOf<
      CarriesToken<CodeStorageOperationMap['cloneAccess']['output']>
    >().toEqualTypeOf<true>();
    expectTypeOf<
      CarriesToken<CodeStorageOperationMap['cloneAuthFor']['output']>
    >().toEqualTypeOf<true>();
    expectTypeOf<
      CarriesToken<CodeStorageOperationMap['credential']['output']>
    >().toEqualTypeOf<true>();
    expectTypeOf<
      CarriesToken<CodeStorageOperationMap['pushCredential']['output']>
    >().toEqualTypeOf<true>();
    expectTypeOf<
      CarriesToken<
        CodeStorageOperationMap[Exclude<
          CodeStorageOperation,
          CredentialOperations
        >]['output']
      >
    >().toEqualTypeOf<false>();
    expectTypeOf<CodeStorageCloneAuth>().toEqualTypeOf<{
      username: string;
      token: string;
    }>();
  });

  it('starts a workflow with a fix id and nothing else', () => {
    expectTypeOf<
      CodeStorageOperationMap['startWorkflow']['input']['payload']
    >().toEqualTypeOf<{ fixId: string }>();
  });

  it('identifies a run, or answers null for a token that does not verify', () => {
    expectTypeOf<
      CodeStorageOperationMap['identifyWorkflowRun']['output']
    >().toEqualTypeOf<{ run: CodeStorageWorkflowRun | null }>();
  });

  it('types handlers from their inputs and answers', () => {
    const options: TappifyHandlerOptions = {
      extensionId: 'example-git',
      codeStorage: {
        branchTip: request => {
          expectTypeOf(request.input.branch).toEqualTypeOf<string>();
          return { sha: null };
        },
        mergePullRequest: request =>
          request.input.method === 'squash'
            ? { merged: true, mergeCommitSha: request.input.headSha }
            : { merged: false, message: 'Only squash merges are allowed.' },
      },
    };
    expectTypeOf(options.codeStorage).not.toBeUndefined();

    const wrong: TappifyHandlerOptions = {
      extensionId: 'example-git',
      // @ts-expect-error A branch tip answers { sha }, not a bare string.
      codeStorage: { branchTip: () => 'a'.repeat(40) },
    };
    expectTypeOf(wrong).toEqualTypeOf<TappifyHandlerOptions>();
  });
});
