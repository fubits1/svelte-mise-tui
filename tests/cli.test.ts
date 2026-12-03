import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import manifest from '../package.json' with { type: 'json' };

test('the distribution CLI renders the project picker and quits on q', async () => {
  const executable = fileURLToPath(new URL('../' + manifest.bin['mise-tui'], import.meta.url));
  await promisify(execFile)('expect', ['-c', `
    set timeout 15
    log_user 0
    spawn -noecho $env(MISE_TUI_UNDER_TEST)
    expect {
      -exact "Enter open" { send -- "q" }
      timeout { puts stderr "Project picker did not appear"; exit 1 }
      eof { puts stderr $expect_out(buffer); exit 1 }
    }
    expect {
      eof { exit [lindex [wait] 3] }
      timeout { puts stderr "CLI did not exit on q"; exit 1 }
    }
  `], { env: { ...process.env, MISE_TUI_UNDER_TEST: executable } });
});

test('opening a tools-only project displays its empty Project tab', async t => {
  const root = await mkdtemp(resolve('tests/.cli-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const project = join(root, 'tools-only');
  await mkdir(project);
  await writeFile(join(project, 'mise.toml'), '[tools]\n');
  const executable = fileURLToPath(new URL('../' + manifest.bin['mise-tui'], import.meta.url));
  await promisify(execFile)('expect', ['-c', String.raw`
    set timeout 15
    log_user 1
    spawn -noecho $env(MISE_TUI_UNDER_TEST)
    match_max 100000
    expect {
      -exact "tools-only" { send -- "\r" }
      timeout { puts stderr "Missing project row"; exit 1 }
      eof { puts stderr $expect_out(buffer); exit 1 }
    }
    expect {
      -exact "No Mise tasks defined here yet" { send -- "q" }
      timeout { puts stderr $expect_out(buffer); exit 1 }
      eof { puts stderr $expect_out(buffer); exit 1 }
    }
    expect eof
    exit [lindex [wait] 3]
  `], { env: {
    ...process.env, MISE_TUI_UNDER_TEST: executable, MISE_TUI_ROOT: root,
    MISE_TRUSTED_CONFIG_PATHS: project
  } });
});
