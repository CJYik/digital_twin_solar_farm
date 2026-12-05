import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyPlatformPatches } from './platform-patches.mjs';

const vendor = fileURLToPath(new URL('../.vendor/solar-farm', import.meta.url));
test('chart patch applies to the pinned platform and is safe to rerun', { skip: !existsSync(join(vendor, '.git')) }, () => {
  const folder = mkdtempSync(join(tmpdir(), 'vsf-patch-'));
  try {
    execFileSync('git', ['clone', '--quiet', '--no-hardlinks', vendor, folder]);
    applyPlatformPatches(folder);
    const service = join(folder, 'virtual-solar-farm/backend/vsf_platform/service.py');
    const patched = readFileSync(service, 'utf8');
    assert.match(patched, /def chart_history/);
    assert.ok(existsSync(join(folder, 'virtual-solar-farm/backend/tests/test_chart_history.py')));
    applyPlatformPatches(folder);
    assert.equal(readFileSync(service, 'utf8'), patched);
  } finally { rmSync(folder, { recursive: true, force: true }); }
});
