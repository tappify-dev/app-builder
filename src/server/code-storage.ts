/** The provider installation, group or workspace a call is for, as the install stores it. */
export interface CodeStorageInstallation {
  /** The `externalId` your `connection` handler answered for the install, such as a GitHub installation id. */
  externalId: string;
}

/** One repository, as Tappify addresses it. */
export interface CodeStorageRepository {
  /** The provider's own repository id as a string, or `null` until Tappify has learnt it. */
  externalId: string | null;
  /** The full namespace path, such as `acme` or `acme/mobile` on GitLab. */
  owner: string;
  name: string;
  /** The repository's web URL. */
  url: string;
}

/** What every call that needs no repository carries. */
export interface CodeStorageAccountInput {
  installation: CodeStorageInstallation;
}

/** What every repository call carries. */
export interface CodeStorageRepositoryInput {
  installation: CodeStorageInstallation;
  repository: CodeStorageRepository;
}

/** The connected account, as an owner sees it. */
export interface CodeStorageAccount {
  login: string;
  type: 'user' | 'organization';
  /** `null` when the provider has no notion of a repository selection. */
  repositorySelection: 'all' | 'selected' | null;
  /** An https link where the owner manages the connection on the provider. */
  manageUrl: string;
}

/** One repository in a listing. */
export interface CodeStorageRepositorySummary {
  /** The provider's own repository id as a string. */
  externalId: string;
  name: string;
  /** `owner/name`, as the provider shows it. */
  fullName: string;
  ownerLogin: string;
  ownerAvatarUrl: string | null;
  private: boolean;
  url: string;
  defaultBranch: string;
  language: string | null;
  /** An ISO 8601 instant, or `null` when unknown. */
  updatedAt: string | null;
}

/** One branch in a branch search. */
export interface CodeStorageBranch {
  name: string;
  default: boolean;
  sha?: string;
  protected?: boolean;
}

/** A commit with its first message line and author, as a ref resolves to it. */
export interface CodeStorageResolvedCommit {
  sha: string;
  message: string | null;
  author: string | null;
}

/** One commit in a history listing. */
export interface CodeStorageCommitSummary {
  sha: string;
  message: string;
  author: string | null;
  /** An ISO 8601 instant, or `null` when unknown. */
  date: string | null;
}

/** One entry of a directory. */
export interface CodeStorageContentEntry {
  name: string;
  path: string;
  type: 'file' | 'dir';
  /** Bytes, for a file. */
  size?: number;
  sha: string;
}

/** A file's bytes, capped at the `maxBytes` the call asked for. */
export interface CodeStorageReadFileResult {
  path: string;
  /** Base64 of at most `maxBytes` bytes. */
  content: string;
  /** `true` when the file is larger than `maxBytes`. */
  truncated: boolean;
}

/** One file a commit changes. `content: null` deletes it. */
export interface CodeStorageFileChange {
  path: string;
  content: string | null;
  /** The old path, when the change renames the file. */
  renamedFrom?: string;
}

/** One file a comparison lists. */
export interface CodeStorageChangedFile {
  path: string;
  status: string;
  additions: number;
  deletions: number;
}

/** How a pull request is merged. */
export type CodeStorageMergeMethod = 'squash' | 'merge' | 'rebase';

/** A pull request as Tappify reads it. */
export interface CodeStoragePullRequest {
  number: number;
  url: string;
  state: 'open' | 'closed';
  draft: boolean;
  merged: boolean;
  mergeCommitSha: string | null;
  headSha: string;
  baseBranch: string;
  /** An ISO 8601 instant. */
  updatedAt: string;
}

/** What a check on a commit should show. */
export interface CodeStorageCheckState {
  status: 'queued' | 'in_progress' | 'completed';
  conclusion:
    | 'success'
    | 'failure'
    | 'cancelled'
    | 'timed_out'
    | 'neutral'
    | 'action_required'
    | null;
  title: string;
  summary: string;
  detailsUrl: string;
}

/** A workflow run, as the code host's signed identity token names it. */
export interface CodeStorageWorkflowRun {
  /** The provider's own repository id as a string. */
  repositoryId: string;
  runId: string;
  runUrl: string;
  /** The event that started the run, such as `repository_dispatch`. */
  event: string;
  /** The full ref the run is on, such as `refs/heads/main`. */
  ref: string;
  /** The workflow file in the customer's repository. */
  workflowPath: string;
  /** The shared workflow the job runs, with its ref, or `null` when it runs none. */
  calledWorkflow: string | null;
}

/** One file a customer adds to their repository, and a link that opens it filled in. */
export interface CodeStorageWorkflowFile {
  path: string;
  content: string;
  createUrl: string;
}

/** A git username and a short-lived token for one clone or push. */
export interface CodeStorageCloneAuth {
  username: string;
  token: string;
}

/** The repository a creation made, or why it made none. */
export type CodeStorageCreateRepositoryResult =
  | {
      kind: 'created';
      repository: CodeStorageRepositorySummary;
      cloneUrl: string;
    }
  | { kind: 'name_taken' }
  | { kind: 'invalid_name'; rule: string }
  | { kind: 'permission_missing' }
  | { kind: 'account_not_supported' }
  | { kind: 'installation_refused' };

/** Always `true`; answer an error instead when the change was not made. */
export interface CodeStorageDone {
  ok: true;
}

type Account<T = object> = CodeStorageAccountInput & T;
type Repository<T = object> = CodeStorageRepositoryInput & T;

/**
 * Host-to-extension code storage operations, one per
 * `POST /tappify/code-storage/<operation>`.
 *
 * @remarks
 * Only `cloneAccess`, `cloneAuthFor`, `credential` and `pushCredential` answer a
 * token. Every other answer carries none.
 */
export interface CodeStorageOperationMap {
  /** The connected account, or `null` when the connection is gone. */
  account: { input: Account; output: { account: CodeStorageAccount | null } };
  /** How many repositories the connection can reach. */
  repositoryCount: { input: Account; output: { count: number } };
  /** The reachable repositories, at most `limit`, with the full count. */
  listRepositories: {
    input: Account<{ limit: number }>;
    output: { repositories: CodeStorageRepositorySummary[]; total: number };
  };
  /** One repository by owner and name, or `null` when the connection cannot reach it. */
  findRepository: {
    input: Account<{ owner: string; name: string }>;
    output: {
      match: {
        repository: CodeStorageRepositorySummary;
        cloneUrl: string;
      } | null;
    };
  };
  exists: { input: Repository; output: { exists: boolean } };
  /** The provider's repository id, and the merge method it prefers when it has one. */
  repositorySettings: {
    input: Repository;
    output: { externalId: string; mergeMethod: CodeStorageMergeMethod | null };
  };
  defaultBranch: { input: Repository; output: { branch: string } };
  /** One page of branches; `cursor` is whatever your previous page answered. */
  searchBranches: {
    input: Repository<{ query?: string; cursor?: string; limit: number }>;
    output: {
      branches: CodeStorageBranch[];
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
    };
  };
  branchExists: {
    input: Repository<{ branch: string }>;
    output: { exists: boolean };
  };
  /** The branch's head commit, or `null` when there is no such branch. */
  branchTip: {
    input: Repository<{ branch: string }>;
    output: { sha: string | null };
  };
  listTags: {
    input: Repository;
    output: { tags: { name: string; sha: string }[] };
  };
  /** A branch, tag or sha resolved to its commit. */
  resolveCommit: {
    input: Repository<{ ref: string }>;
    output: CodeStorageResolvedCommit;
  };
  resolveBranchHead: {
    input: Repository<{ branch: string }>;
    output: CodeStorageResolvedCommit;
  };
  /** The top-level directories, on the default branch when none is named. */
  listDirectories: {
    input: Repository<{ branch?: string }>;
    output: { directories: string[] };
  };
  /** One directory's entries. */
  contents: {
    input: Repository<{ path: string; ref: string }>;
    output: { entries: CodeStorageContentEntry[] };
  };
  /** A text file's content, or `null` when it is missing or not text. */
  fileText: {
    input: Repository<{ path: string; ref: string }>;
    output: { text: string | null };
  };
  /** A file's bytes; never more than `maxBytes`. */
  readFile: {
    input: Repository<{
      path: string;
      ref: string;
      maxBytes: number;
      inlineOnly?: boolean;
    }>;
    output: CodeStorageReadFileResult;
  };
  /** Every file path at a ref, `truncated` when you stopped early. */
  listTree: {
    input: Repository<{ ref: string; includeAllEntries?: boolean }>;
    output: { paths: string[]; truncated: boolean };
  };
  searchCode: {
    input: Repository<{ query: string }>;
    output: { matches: { path: string; fragments: string[] }[] };
  };
  /** A zip of the tree at a ref, as a short-lived URL your server serves. */
  archive: {
    input: Repository<{ ref: string }>;
    output: { url: string; expiresAt: string };
  };
  listCommits: {
    input: Repository<{ ref: string; limit: number }>;
    output: { commits: CodeStorageCommitSummary[] };
  };
  /** One commit's message and parents. */
  commitOf: {
    input: Repository<{ sha: string }>;
    output: { sha: string; message: string; parents: string[] };
  };
  compareCommits: {
    input: Repository<{ base: string; head: string }>;
    output: {
      aheadBy: number;
      commits: CodeStorageCommitSummary[];
      files: CodeStorageChangedFile[];
      filesTruncated: boolean;
    };
  };
  /** The combined state of every check on a commit. */
  checksOf: {
    input: Repository<{ sha: string }>;
    output: { state: 'none' | 'pending' | 'passing' | 'failing' };
  };
  /** Commits on top of `baseSha` and creates `branch` at the new commit; `conflict` when the branch exists. */
  createCommit: {
    input: Repository<{
      baseSha: string;
      branch: string;
      files: CodeStorageFileChange[];
      message: string;
    }>;
    output: { commitSha: string };
  };
  /** Adds one commit to a branch under `tappify/`; `conflict` when its head is not `expectedSha`. */
  appendCommit: {
    input: Repository<{
      branch: string;
      expectedSha: string;
      files: CodeStorageFileChange[];
      message: string;
    }>;
    output: { commitSha: string };
  };
  /** Creates a branch or tag ref; `created: false` when it already exists. */
  createRef: {
    input: Repository<{ ref: string; sha: string }>;
    output: { created: boolean };
  };
  /** Points a ref under `refs/tappify/` at a commit, creating it when missing. */
  setRef: {
    input: Repository<{ ref: string; sha: string }>;
    output: CodeStorageDone;
  };
  /** Deletes a ref; `deleted: false` when there was none. */
  deleteRef: {
    input: Repository<{ ref: string }>;
    output: { deleted: boolean };
  };
  openPullRequest: {
    input: Repository<{
      head: string;
      base: string;
      title: string;
      body: string;
      draft: boolean;
      headSha: string;
    }>;
    output: {
      number: number;
      url: string;
      headSha: string;
      /** The provider's repository id as a string. */
      repositoryId: string;
    };
  };
  pullRequestOf: {
    input: Repository<{ number: number }>;
    output: CodeStoragePullRequest;
  };
  closePullRequest: {
    input: Repository<{ number: number }>;
    output: CodeStorageDone;
  };
  /** Merges when the head is still `headSha`; a refusal is an answer, not an error. */
  mergePullRequest: {
    input: Repository<{
      number: number;
      headSha: string;
      method: CodeStorageMergeMethod;
    }>;
    output:
      | { merged: true; mergeCommitSha: string }
      | { merged: false; message: string };
  };
  /** Reviewers are provider usernames; skip a name the provider cannot resolve. */
  requestReviewers: {
    input: Repository<{ number: number; reviewers: string[] }>;
    output: CodeStorageDone;
  };
  addLabels: {
    input: Repository<{ number: number; labels: string[] }>;
    output: CodeStorageDone;
  };
  /**
   * Creates or updates the check keyed by `externalRef` on a commit, and
   * answers an id that stays the same for that `externalRef`.
   */
  upsertCheck: {
    input: Repository<{
      commitSha: string;
      name: string;
      externalRef: string;
      checkId: string | null;
      state: CodeStorageCheckState;
    }>;
    output: { checkId: string };
  };
  /** A git URL and, unless the repository is public, a short-lived credential. */
  cloneAccess: {
    input: Repository<{ access: 'read' | 'write' }>;
    output: { cloneUrl: string; auth: CodeStorageCloneAuth | null };
  };
  /** A credential for another git URL, `null` unless it is on your host under the same owner. */
  cloneAuthFor: {
    input: Repository<{ gitUrl: string }>;
    output: { auth: CodeStorageCloneAuth | null };
  };
  /** A short-lived token for a caller that speaks git itself. */
  credential: {
    input: Repository<{ access: 'read' | 'write' }>;
    output: { token: string; expiresAt: string | null };
  };
  /** Whether the account can create a repository with this name, and how an owner does it by hand. */
  creation: {
    input: Account<{ name: string }>;
    output: {
      creation: {
        supportsAccount: boolean;
        createUrl: string;
        command: string;
      } | null;
    };
  };
  createRepository: {
    input: Account<{ name: string }>;
    output: CodeStorageCreateRepositoryResult;
  };
  /** A credential to push the first commit to a repository `createRepository` made. */
  pushCredential: {
    input: Repository;
    output: CodeStorageCloneAuth & { expiresAt: string };
  };
  /** Starts the customer's workflow on the default branch. */
  startWorkflow: {
    input: Repository<{ event: string; payload: { fixId: string } }>;
    output: CodeStorageDone;
  };
  /**
   * The run a workflow's identity token was issued to, or `null` when the
   * token does not verify for `audience`. Keep the token out of logs and errors.
   */
  identifyWorkflowRun: {
    input: Account<{ token: string; audience: string }>;
    output: { run: CodeStorageWorkflowRun | null };
  };
  /**
   * Saves a secret where the repository's workflows read it, replacing any saved
   * under the same name. Keep the value out of logs, errors and storage.
   */
  saveWorkflowSecret: {
    input: Repository<{ name: string; value: string }>;
    output: CodeStorageDone;
  };
  /** The files and secret a customer adds so their workflow can run an agent. */
  workflowSetup: {
    input: Repository<{
      defaultBranch: string;
      agent: string;
      secretName: string;
      runner: 'linux' | 'macos';
      checkScript: string;
    }>;
    output: {
      files: CodeStorageWorkflowFile[];
      /** The command that saves the secret. */
      secretCommand: string;
      /** Where the secret is saved by hand. */
      secretsUrl: string;
    };
  };
}

/**
 * The codes a code storage extension answers with when a call cannot be served.
 *
 * @remarks
 * Throw a `TapServerError` with one of these codes; Tappify reads the code, not
 * the status. Suggested statuses: 404 for `not_found`, 429 for `rate_limited`,
 * 409 for `conflict`, 422 for the rest. Pass `retryAfterSeconds` with
 * `rate_limited`, and the handler adds it to the body and a `Retry-After`
 * header. Any other code is recorded as a failure of your extension.
 */
export const CODE_STORAGE_ERROR_CODES = {
  NOT_FOUND: 'not_found',
  RATE_LIMITED: 'rate_limited',
  AUTH_REQUIRED: 'auth_required',
  PERMISSION_MISSING: 'permission_missing',
  CONFLICT: 'conflict',
  UNSUPPORTED: 'unsupported',
} as const;

/** Any code storage error code, as a union of its values. */
export type CodeStorageErrorCode =
  (typeof CODE_STORAGE_ERROR_CODES)[keyof typeof CODE_STORAGE_ERROR_CODES];
