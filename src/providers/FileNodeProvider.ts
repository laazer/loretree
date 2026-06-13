import * as path from 'node:path';
import * as vscode from 'vscode';
import { WorktreeDiff } from '../worktrees/model';
import { Icons } from '../ui/icons';

export class FileNode extends vscode.TreeItem {
  readonly fullPath: string;

  constructor(readonly diff: WorktreeDiff, readonly relativePath: string) {
    super(relativePath, vscode.TreeItemCollapsibleState.None);

    this.fullPath = path.join(diff.worktree.path, relativePath);
    this.resourceUri = vscode.Uri.file(this.fullPath);
    this.iconPath = Icons.file;
    this.contextValue = 'milestoneFile';
    this.tooltip = this.fullPath;
    this.command = {
      command: 'loretree.openFile',
      title: 'Open File',
      arguments: [this]
    };
  }
}
