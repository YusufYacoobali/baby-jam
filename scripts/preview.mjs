import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Scope the flag to this Metro process on Windows, macOS and Linux.
const [mode, ...args] = process.argv.slice(2);
if (mode !== 'crown' && mode !== 'controls') throw new Error('Choose the crown or controls preview.');
const cli = fileURLToPath(import.meta.resolve('expo/bin/cli'));
const result = spawnSync(process.execPath, [cli, 'start', '--go', ...args], {
  env: { ...process.env, EXPO_PUBLIC_BABY_JAM_PREVIEW: mode },
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
