import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Scope the flag to this Metro process on Windows, macOS and Linux.
const cli = fileURLToPath(import.meta.resolve('expo/bin/cli'));
const result = spawnSync(process.execPath, [cli, 'start', '--go', ...process.argv.slice(2)], {
  env: { ...process.env, EXPO_PUBLIC_CROWN_PREVIEW: '1' },
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
