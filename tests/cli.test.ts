import { execFile } from 'node:child_process';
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
