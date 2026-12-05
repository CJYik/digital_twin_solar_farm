import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const patch = fileURLToPath(new URL('./patches/platform-chart-history.patch', import.meta.url));

export function applyPlatformPatches(vendor) {
  const git = args => spawnSync('git', ['-C', vendor, 'apply', ...args, patch], { encoding: 'utf8' });
  if (git(['--reverse', '--check']).status === 0) return;
  const check = git(['--check']);
  if (check.status !== 0) throw new Error(`Cannot apply chart-history platform patch: ${check.stderr}`);
  const result = git([]);
  if (result.status !== 0) throw new Error(`Cannot apply chart-history platform patch: ${result.stderr}`);
}
