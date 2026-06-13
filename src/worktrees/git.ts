import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ComparisonRefs, Worktree, GitExecResult } from './model';

const execFileAsync = promisify(execFile);
const baseRefFamilies = ['main', 'master'] as const;

export class GitError extends Error {
  constructor(message: string, readonly stderr?: string) {
    super(message);
  }
}

export async function runGit(args: string[], cwd: string): Promise<GitExecResult> {
  try {
    const { stdout, stderr } = await execFileAsync('git', args, {
      cwd,
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024
    });

    return { stdout, stderr };
  } catch (error) {
    const err = error as NodeJS.ErrnoException & { stderr?: string };
    throw new GitError(`git ${args.join(' ')} failed`, err.stderr);
  }
}

export async function getRepositoryRoot(workspacePath: string): Promise<string | undefined> {
  try {
    const { stdout } = await runGit(['rev-parse', '--show-toplevel'], workspacePath);
    return stdout.trim() || undefined;
  } catch {
    return undefined;
  }
}

export async function discoverWorktrees(repositoryRoot: string): Promise<Worktree[]> {
  const { stdout } = await runGit(['worktree', 'list', '--porcelain'], repositoryRoot);
  return parseWorktreeList(stdout);
}

export function parseWorktreeList(output: string): Worktree[] {
  const records = output
    .split(/\r?\n\r?\n/)
    .map(record => record.trim())
    .filter(Boolean);

  return records.map(record => {
    const worktree: Partial<Worktree> = { detached: false };

    for (const line of record.split(/\r?\n/)) {
      const [key, ...rest] = line.split(' ');
      const value = rest.join(' ');

      if (key === 'worktree') {
        worktree.path = value;
      } else if (key === 'HEAD') {
        worktree.head = value;
      } else if (key === 'branch') {
        worktree.branch = value.replace(/^refs\/heads\//, '');
      } else if (key === 'detached') {
        worktree.detached = true;
      }
    }

    if (!worktree.path) {
      throw new GitError('Unable to parse git worktree list output: missing worktree path');
    }

    if (!worktree.branch) {
      worktree.branch = worktree.detached
        ? `detached (${shortSha(worktree.head)})`
        : '(unknown)';
    }

    return worktree as Worktree;
  });
}

export async function resolveBaseRef(worktreePath: string): Promise<string> {
  for (const branch of baseRefFamilies) {
    const comparisonRefs = await resolveComparisonRefs(worktreePath, branch);
    if (comparisonRefs.local) {
      return comparisonRefs.local;
    }

    if (comparisonRefs.remote) {
      return comparisonRefs.remote;
    }
  }

  throw new GitError('None of main, origin/main, master, or origin/master exists for this repository');
}

export async function resolveComparisonRefs(worktreePath: string, preferredBranch?: string): Promise<ComparisonRefs> {
  const branches = preferredBranch ? [preferredBranch] : [...baseRefFamilies];

  for (const branch of branches) {
    const local = await refExists(worktreePath, branch);
    const remoteRef = `origin/${branch}`;
    const remote = await refExists(worktreePath, remoteRef);

    if (local || remote) {
      return {
        local: local ? branch : '',
        remote: remote ? remoteRef : ''
      };
    }
  }

  return { local: '', remote: '' };
}

async function refExists(worktreePath: string, ref: string): Promise<boolean> {
  try {
    await runGit(['rev-parse', '--verify', '--quiet', ref], worktreePath);
    return true;
  } catch {
    return false;
  }
}

function shortSha(value: string | undefined): string {
  return value ? value.slice(0, 7) : 'unknown';
}
