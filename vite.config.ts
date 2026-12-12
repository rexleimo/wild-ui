import { directoryPlugin } from './server/directory';
import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import { workbenchReviewPlugin } from './server/vite-workbench-review.mjs';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', ['OPENAI_', 'WORKBENCH_REVIEW_']);
  const provider = env.WORKBENCH_REVIEW_PROVIDER;
  return {
    base: './',
    esbuild: { jsx: 'automatic' },
    plugins: [directoryPlugin(), workbenchReviewPlugin({
      provider: provider === 'qwen4' || provider === 'openai' ? provider : undefined,
      apiKey: env.OPENAI_API_KEY,
      model: env.OPENAI_REVIEW_MODEL,
      qwenModel: env.WORKBENCH_REVIEW_QWEN_MODEL,
    })],
    test: { environment: 'jsdom', include: ['test/**/*.test.tsx'] },
  };
});
