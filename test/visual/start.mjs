import { preview } from 'vite';

export default async function start() {
  if (process.env.WILD_VISUAL_URL) return;
  const server = await preview({ build: { outDir: 'site-dist' },
    preview: { host: '127.0.0.1', port: 4179, strictPort: true } });
  return () => server.close();
}
