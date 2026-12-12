import { spawnSync } from 'node:child_process';

const pnpm = process.env.npm_execpath;
if (!pnpm || !process.env.npm_config_user_agent?.startsWith('pnpm/')) {
  throw new Error('Run through pnpm run check.');
}

// Reuse the selected pnpm even if a different global version is on PATH.
for (const task of ['typecheck', 'test', 'build', 'size', 'build:figma', 'build:demo']) {
  const result = spawnSync(process.execPath, [pnpm, 'run', task], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
