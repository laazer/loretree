# Loretree

Loretree is a VS Code extension for navigating Git worktrees as milestones.

It is intentionally not a full Git UI. Git is only the data source; the sidebar is organized around the question, "What milestone is this worktree changing?"

## Features

- Shows Git worktrees as milestone containers.
- Displays each milestone by worktree folder name, with branch and commit distance as metadata.
- Lists files changed relative to the repository base branch.
- Supports repositories that use `main`, `origin/main`, `master`, or `origin/master`.
- Opens changed files directly from their worktree path without switching workspaces.
- Provides a secondary file explorer below the milestone view.

## Commands

- `Loretree: Refresh`
- `Loretree: Open File`
- `Loretree: Open Milestone in New Window`
- `Loretree: Copy Path`
- `Loretree: Copy Branch Name`

## Development

Install dependencies:

```sh
npm install
```

Compile:

```sh
npm run compile
```

Run the extension locally:

1. Open this repository in VS Code.
2. Press `F5`.
3. In the Extension Development Host, open a Git repository with worktrees.
4. Open the Loretree activity bar view.

Use `Developer: Reload Window` in the Extension Development Host after code changes.

## Scope

Loretree only visualizes worktrees and changed files. It does not edit commits, manage pull requests, track issues, or replace Git tooling.
