# Mise task browser

Browse local mise projects and run a selected task in its project directory. Requires mise, pnpm and Node 26.4 or newer within the 26.x series. The project's `mise.toml` selects Node 26.

```sh
pnpm install
pnpm dev
```

The project picker starts at `~/Developer` and lists directories containing their own `mise.toml`, including the root itself when it qualifies. Both the recursive scan and mise's tracked configs are scoped to that root. Set `MISE_TUI_ROOT` to change it, for example `MISE_TUI_ROOT="$HOME/Projects" pnpm dev` or `MISE_TUI_ROOT="$HOME/Projects" mise-tui`. The scan skips directory symlinks.

Discovery applies the bundled `src/lib/.ignore` to both the directory scan and mise's tracked configs. Each line names a directory or directory path. A leading slash anchors it to your home directory. For example, `/Library` excludes `~/Library`, while `.claude/worktrees` matches at any depth.

Use the arrow keys or type a row number to select a project and press Enter to list its tasks. Project tasks appear first. Tab and Shift+Tab switch between Project, Inherited and Global. Each group shows its count. Inherited and global tasks show their source file. The browser asks mise for the effective tasks with `mise tasks ls --include-global --json`, preserving mise's overrides.

|Key|Action|
|---|---|
|↑ / ↓|Select a project or task|
|0–9|Type a row number (for example, `12`) to highlight it. Press Enter to open or run it. Numbering starts at 1 in each list.|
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

Run `pnpm validate` to lint, type-check, run Knip, test project discovery, build the CLI and smoke-test its project picker. The individual tasks are `pnpm lint`, `pnpm check`, `pnpm knip`, `pnpm test:projects` and `pnpm test:cli`. The smoke test uses `expect` to open a pseudo-terminal and press `q`. Expect is needed only for development checks.

`pnpm build` compiles the TypeScript entry point and Svelte views into `dist/mise-tui.js` for Node 26. From the repository root, `pnpm pack` runs the build and writes `dist/svelte-mise-tui-0.1.0.tgz`.

From this checkout, run `mise run install` to pack and install the current version globally. Launch the TUI with `mtui` or `mise-tui`.

To release on GitHub, push a tag matching the version in `package.json` (for example, `v0.1.0`). CI validates the tagged checkout, builds the tarball, and attaches it to the GitHub Release.

On another machine, download the `.tgz` from the release's **Assets**, then install it from the download directory and launch the CLI:

```sh
pnpm add -g ./svelte-mise-tui-0.1.0.tgz
mise-tui
```

The destination needs mise, pnpm and Node 26.4 or newer in the 26.x series. pnpm installs the runtime dependencies, including OpenTUI's platform-specific native package.
