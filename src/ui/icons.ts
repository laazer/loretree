import * as vscode from 'vscode';

export const Icons = {
  worktree: new vscode.ThemeIcon('repo'),
  detachedWorktree: new vscode.ThemeIcon('git-commit'),
  file: new vscode.ThemeIcon('file')
} as const;
