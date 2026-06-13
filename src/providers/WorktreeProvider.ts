import * as path from 'node:path';
import * as vscode from 'vscode';
import { computeWorktreeDiff } from '../worktrees/diff';
import { discoverWorktrees, getRepositoryRoot, GitError } from '../worktrees/git';
import { WorktreeDiff } from '../worktrees/model';
import { Icons } from '../ui/icons';
import { FileNode } from './FileNodeProvider';

type MilestoneNode = WorktreeNode | FileNode | MessageNode;

export class WorktreeProvider implements vscode.TreeDataProvider<MilestoneNode> {
  private readonly onDidChangeTreeDataEmitter = new vscode.EventEmitter<MilestoneNode | undefined | null | void>();
  readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;

  private cachedDiffs: WorktreeDiff[] | undefined;
  private loading: Promise<WorktreeDiff[]> | undefined;

  constructor(private readonly workspacePath: string | undefined) {}

  refresh(): void {
    this.cachedDiffs = undefined;
    this.loading = undefined;
    this.onDidChangeTreeDataEmitter.fire();
  }

  getTreeItem(element: MilestoneNode): vscode.TreeItem {
    return element;
  }

  async getChildren(element?: MilestoneNode): Promise<MilestoneNode[]> {
    if (element instanceof WorktreeNode) {
      return element.diff.files.map(file => new FileNode(element.diff, file));
    }

    if (element instanceof MessageNode) {
      return [];
    }

    let diffs: WorktreeDiff[];
    try {
      diffs = await this.getDiffs();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load Loretree milestones.';
      return [new MessageNode(message)];
    }

    if (diffs.length === 0) {
      return [new MessageNode('No Loretree milestones found for this repository.')];
    }

    return diffs.map(diff => new WorktreeNode(diff));
  }

  private async getDiffs(): Promise<WorktreeDiff[]> {
    if (this.cachedDiffs) {
      return this.cachedDiffs;
    }

    this.loading ??= this.loadDiffs();
    this.cachedDiffs = await this.loading;
    return this.cachedDiffs;
  }

  private async loadDiffs(): Promise<WorktreeDiff[]> {
    if (!this.workspacePath) {
      throw new Error('Open a workspace folder to view Loretree milestones.');
    }

    const repositoryRoot = await getRepositoryRoot(this.workspacePath);
    if (!repositoryRoot) {
      throw new Error('The current workspace is not inside a Git repository.');
    }

    const worktrees = await discoverWorktrees(repositoryRoot);
    if (worktrees.length === 0) {
      return [];
    }

    try {
      const diffs = await Promise.all(worktrees.map(worktree => computeWorktreeDiff(worktree)));
      return diffs.filter(diff => !isBaseWorktree(diff));
    } catch (error) {
      if (error instanceof GitError) {
        throw new Error(error.stderr?.trim() || error.message);
      }
      throw error;
    }
  }
}

export class WorktreeNode extends vscode.TreeItem {
  constructor(readonly diff: WorktreeDiff) {
    super(`${path.basename(diff.worktree.path)} (${diff.files.length})`, vscode.TreeItemCollapsibleState.Collapsed);

    this.description = `${diff.worktree.branch} · ${diff.commitDistance} commits from ${diff.baseRef}`;
    this.tooltip = [
      diff.worktree.path,
      `Branch: ${diff.worktree.branch}`,
      `Compared to: ${formatComparisonRefs(diff)}`,
      `${diff.files.length} changed files relative to ${diff.baseRef}`
    ].join('\n');
    this.iconPath = diff.worktree.detached ? Icons.detachedWorktree : Icons.worktree;
    this.contextValue = 'milestone';
  }
}

class MessageNode extends vscode.TreeItem {
  constructor(message: string) {
    super(message, vscode.TreeItemCollapsibleState.None);
    this.iconPath = new vscode.ThemeIcon('info');
    this.contextValue = 'milestoneMessage';
  }
}

function isBaseWorktree(diff: WorktreeDiff): boolean {
  return diff.worktree.branch === diff.baseRef.replace(/^origin\//, '');
}

function formatComparisonRefs(diff: WorktreeDiff): string {
  const refs = [diff.comparisonRefs.local, diff.comparisonRefs.remote].filter(Boolean);
  return refs.length > 0 ? refs.join(' and ') : diff.baseRef;
}
