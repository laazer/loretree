import { Worktree, WorktreeDiff } from './model';
import { resolveBaseRef, resolveComparisonRefs, runGit } from './git';

export async function computeWorktreeDiff(worktree: Worktree): Promise<WorktreeDiff> {
  const baseRef = await resolveBaseRef(worktree.path);
  const comparisonRefs = await resolveComparisonRefs(worktree.path, baseRef.replace(/^origin\//, ''));
  const [{ stdout: filesOutput }, commitDistance] = await Promise.all([
    runGit(['diff', '--name-only', `${baseRef}...HEAD`], worktree.path),
    getCommitDistance(worktree.path, baseRef)
  ]);

  return {
    worktree,
    files: filesOutput.split(/\r?\n/).map(file => file.trim()).filter(Boolean),
    baseRef,
    comparisonRefs,
    commitDistance
  };
}

async function getCommitDistance(worktreePath: string, baseRef: string): Promise<number> {
  const { stdout } = await runGit(['rev-list', '--count', `${baseRef}...HEAD`], worktreePath);
  const parsed = Number.parseInt(stdout.trim(), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}
