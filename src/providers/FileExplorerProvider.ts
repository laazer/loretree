import * as path from 'node:path';
import * as vscode from 'vscode';
import { Icons } from '../ui/icons';

const excludedDirectoryNames = new Set(['.git', 'node_modules']);

type FileExplorerNode = WorkspaceFileNode | WorkspaceFolderNode | FileExplorerMessageNode;

export class FileExplorerProvider implements vscode.TreeDataProvider<FileExplorerNode> {
  private readonly onDidChangeTreeDataEmitter = new vscode.EventEmitter<FileExplorerNode | undefined | null | void>();
  readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;

  constructor(private readonly workspaceFolder: vscode.WorkspaceFolder | undefined) {}

  refresh(): void {
    this.onDidChangeTreeDataEmitter.fire();
  }

  getTreeItem(element: FileExplorerNode): vscode.TreeItem {
    return element;
  }

  async getChildren(element?: FileExplorerNode): Promise<FileExplorerNode[]> {
    if (element instanceof WorkspaceFileNode || element instanceof FileExplorerMessageNode) {
      return [];
    }

    const directoryUri = element?.resourceUri ?? this.workspaceFolder?.uri;
    if (!directoryUri) {
      return [new FileExplorerMessageNode('Open a workspace folder to browse files.')];
    }

    try {
      const entries = await vscode.workspace.fs.readDirectory(directoryUri);
      return entries
        .filter(([name, type]) => !shouldExclude(name, type))
        .sort(sortDirectoriesFirst)
        .map(([name, type]) => {
          const uri = vscode.Uri.joinPath(directoryUri, name);
          return type === vscode.FileType.Directory
            ? new WorkspaceFolderNode(uri, name)
            : new WorkspaceFileNode(uri, name);
        });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to read this folder.';
      return [new FileExplorerMessageNode(message)];
    }
  }
}

export class WorkspaceFolderNode extends vscode.TreeItem {
  constructor(readonly resourceUri: vscode.Uri, label: string) {
    super(label, vscode.TreeItemCollapsibleState.Collapsed);

    this.resourceUri = resourceUri;
    this.contextValue = 'workspaceFolder';
    this.iconPath = new vscode.ThemeIcon('folder');
    this.tooltip = resourceUri.fsPath;
  }
}

export class WorkspaceFileNode extends vscode.TreeItem {
  readonly fullPath: string;

  constructor(readonly resourceUri: vscode.Uri, label: string) {
    super(label, vscode.TreeItemCollapsibleState.None);

    this.fullPath = resourceUri.fsPath;
    this.resourceUri = resourceUri;
    this.contextValue = 'workspaceFile';
    this.iconPath = Icons.file;
    this.tooltip = resourceUri.fsPath;
    this.command = {
      command: 'loretree.openFile',
      title: 'Open File',
      arguments: [resourceUri]
    };
  }
}

class FileExplorerMessageNode extends vscode.TreeItem {
  constructor(message: string) {
    super(message, vscode.TreeItemCollapsibleState.None);
    this.contextValue = 'workspaceMessage';
    this.iconPath = new vscode.ThemeIcon('info');
  }
}

function shouldExclude(name: string, type: vscode.FileType): boolean {
  return type === vscode.FileType.Directory && excludedDirectoryNames.has(name);
}

function sortDirectoriesFirst(
  [leftName, leftType]: [string, vscode.FileType],
  [rightName, rightType]: [string, vscode.FileType]
): number {
  const leftIsDirectory = leftType === vscode.FileType.Directory;
  const rightIsDirectory = rightType === vscode.FileType.Directory;

  if (leftIsDirectory !== rightIsDirectory) {
    return leftIsDirectory ? -1 : 1;
  }

  return path.basename(leftName).localeCompare(path.basename(rightName));
}
