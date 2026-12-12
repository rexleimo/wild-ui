import { build } from 'vite';
import { copyFile } from 'node:fs/promises';

await build({
  configFile: false,
  build: {
    target: 'es2018',
    outDir: 'figma/dist',
    emptyOutDir: false,
    lib: { entry: 'figma/plugin.js', formats: ['iife'], name: 'WildTokens', fileName: () => 'code.js' },
  },
});
await copyFile('figma/ui.html', 'figma/dist/ui.html');
