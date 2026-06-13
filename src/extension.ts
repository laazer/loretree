import * as vscode from 'vscode';
import { FileExplorerProvider, WorkspaceFileNode, WorkspaceFolderNode } from './providers/FileExplorerProvider';
import { FileNode } from './providers/FileNodeProvider';
import { WorktreeNode, WorktreeProvider } from './providers/WorktreeProvider';

export function activate(context: vscode.ExtensionContext): void {
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  const workspacePath = workspaceFolder?.uri.fsPath;
  const provider = new WorktreeProvider(workspacePath);
  const fileExplorerProvider = new FileExplorerProvider(workspaceFolder);

  const treeView = vscode.window.createTreeView('loretree.milestones', {
    treeDataProvider: provider,
    showCollapseAll: true
  });
  const fileTreeView = vscode.window.createTreeView('loretree.files', {
    treeDataProvider: fileExplorerProvider,
    showCollapseAll: true
  });

  context.subscriptions.push(
    treeView,
    fileTreeView,
    vscode.commands.registerCommand('loretree.refresh', () => {
      provider.refresh();
      fileExplorerProvider.refresh();
    }),
    vscode.commands.registerCommand('loretree.openFile', openFile),
    vscode.commands.registerCommand('loretree.openMilestoneInNewWindow', openWorktreeInNewWindow),
    vscode.commands.registerCommand('loretree.copyPath', copyPath),
    vscode.commands.registerCommand('loretree.copyBranchName', copyBranchName)
  );
}

export function deactivate(): void {
  // Nothing to dispose beyond VS Code subscriptions.
}

async function openFile(node: FileNode | vscode.Uri): Promise<void> {
  const uri = node instanceof vscode.Uri ? node : vscode.Uri.file(node.fullPath);
  const document = await vscode.workspace.openTextDocument(uri);
  await vscode.window.showTextDocument(document);
}

async function openWorktreeInNewWindow(node: WorktreeNode): Promise<void> {
  await vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(node.diff.worktree.path), {
    forceNewWindow: true
  });
}

async function copyPath(node: WorktreeNode | FileNode | WorkspaceFileNode | WorkspaceFolderNode): Promise<void> {
  let value: string;
  if (node instanceof WorktreeNode) {
    value = node.diff.worktree.path;
  } else if (node instanceof FileNode || node instanceof WorkspaceFileNode) {
    value = node.fullPath;
  } else {
    value = node.resourceUri.fsPath;
  }

  await vscode.env.clipboard.writeText(value);
}

async function copyBranchName(node: WorktreeNode): Promise<void> {
  await vscode.env.clipboard.writeText(node.diff.worktree.branch);
}
