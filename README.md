# Mise task browser

Browse local mise projects and run a selected task in its project directory. Requires mise, pnpm and Node 26.4 or newer within the 26.x series. The project's `mise.toml` selects Node 26.

```sh
pnpm install
pnpm dev
```

The project list combines existing config files that mise tracks under your home directory with a scan of your home directory, its immediate children, and the full directory tree under `~/Developer`. It recognizes mise TOML configs, configuration fragments, `.tool-versions` files and standard mise task directories. The recursive scan skips VCS metadata, `node_modules`, `.pnpm-store`, `.venv` and directory symlinks.

Use the arrow keys to select a project and Enter to list its tasks. Project tasks appear first. Tab and Shift+Tab switch between Project, Inherited and Global. Each group shows its count. Inherited and global tasks show their source file. The browser asks mise for the effective tasks with `mise tasks ls --include-global --json`, preserving mise's overrides.

|Key|Action|
|---|---|
|↑ / ↓|Select a project or task|
|Enter|Open a project or family, run a selected task, or save an argument while typing|
|a|Add one literal argument to the selected task, preserving spaces|
|Backspace|Remove the last argument|
|r|Run the selected task with the displayed arguments|
|F5|Refresh the current list|
|d|Show or hide skipped directories and their filesystem error codes in the project picker|
|Esc|Cancel argument entry, go up one family, return to projects, or quit from the project list|
|q|Quit while browsing|

Inside each tab, colon-separated task names form nested families. For example, open `backend:*` to browse `backend:start`. A task named `backend` remains independently runnable. At each level, names beginning with `start`, `stop`, `reload` and `setup` appear first in that order. Ties and remaining names sort alphabetically.

The browser compares external definitions with the parent directory's effective tasks to distinguish inherited tasks from shared files included by the project.

Ordinary tasks stream into an embedded terminal that renders ANSI colors from stdout and stderr. The runner requests color from tools that normally disable it when piped, using the outer terminal's color depth. It preserves any existing `NO_COLOR` or `FORCE_COLOR` setting.

The footer shows a spinner while the selected mise task runs, including when its parallel checks are quiet. On completion, the same row shows the exit status. Esc cancels a running task or returns to the task list after completion. Tasks marked interactive or raw in mise take over the terminal for input and return to the browser on completion.

## Development and distribution

`pnpm dev` watches the source, launcher and Svelte config and restarts the process on edits. A restart resets the selected project. Use `pnpm start` for a single launch.

Run `pnpm validate` to lint, type-check, run Knip, build the CLI and smoke-test its project picker. The individual tasks are `pnpm lint`, `pnpm check`, `pnpm knip` and `pnpm test:cli`. The smoke test uses `expect` to open a pseudo-terminal and press `q`. Expect is needed only for development checks.

`pnpm build` compiles the TypeScript entry point and Svelte views into `dist/mise-tui.js` for Node 26. From the repository root, `pnpm pack` runs the build and writes `dist/svelte-mise-tui-0.1.0.tgz`.

On the destination machine, install the tarball from the directory containing it and launch the CLI:

```sh
pnpm add -g ./svelte-mise-tui-0.1.0.tgz
mise-tui
```

The destination needs mise, pnpm and Node 26.4 or newer in the 26.x series. pnpm installs the runtime dependencies, including OpenTUI's platform-specific native package.
