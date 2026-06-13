export interface Worktree {
  path: string;
  branch: string;
  head?: string;
  detached: boolean;
}

export interface WorktreeDiff {
  worktree: Worktree;
  files: string[];
  baseRef: string;
  comparisonRefs: ComparisonRefs;
  commitDistance: number;
}

export interface ComparisonRefs {
  local: string;
  remote: string;
}

export interface GitExecResult {
  stdout: string;
  stderr: string;
}
