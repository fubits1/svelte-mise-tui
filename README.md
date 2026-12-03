# Mise task browser

Pick a local mise project and run its tasks from the terminal.

## Install

Requires [mise](https://mise.jdx.dev/) and Node.js 26.4 or newer in the 26.x series.

**From GitHub Releases.** Replace both occurrences of `<version>` with the release number without its leading `v`. [Latest release](https://github.com/fubits1/svelte-mise-tui/releases/latest)

|Package manager|Command|
|---|---|
|pnpm|`pnpm add -g "https://github.com/fubits1/svelte-mise-tui/releases/download/v<version>/svelte-mise-tui-<version>.tgz"`|
|npm|`npm install -g "https://github.com/fubits1/svelte-mise-tui/releases/download/v<version>/svelte-mise-tui-<version>.tgz"`|

Run `mtui` to open the browser.

**From the npm registry.** Once the first npm release is public, install with `npm install --global svelte-mise-tui` or `pnpm add -g svelte-mise-tui`. Until then, use the GitHub tarball above.

## Run a task

Launch `mtui` (also available as `mise-tui`). Type a row number and press **Enter** to open a project. Repeat to open a task family or run a task. **Tab** switches between project, inherited, and global tasks.

The picker looks under `~/Developer` for directories containing their own `mise.toml`. To browse another directory, run `MISE_TUI_ROOT="$HOME/Projects" mtui`.

|Key|Action|
|---|---|
|↑ / ↓ or digits|Select a row|
|Enter|Open the selection or run the task|
|a / Backspace|Add an argument / remove the last argument|
|Esc|Go back or cancel a running task|
|F5|Refresh the list|
|d|Show skipped directories in the project picker|
|q|Quit while browsing|

## Development

Run `pnpm install`, then `pnpm dev` for watch mode. `pnpm validate` runs lint, type checks, Knip, and tests (requires Expect). To build and install your checkout globally, run `mise run install`.

[Maintainer release guide](RELEASING.md)
