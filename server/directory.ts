import type { Plugin, Connect } from 'vite';
import { selectPage } from '../demo/directory';

export function directoryPlugin(): Plugin {
  const handler: Connect.NextHandleFunction = (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const timer = setTimeout(() => {
      res.setHeader('Content-Type','application/json');
      res.setHeader('Cache-Control','no-store');
      res.end(JSON.stringify(selectPage(url.searchParams)));
    }, 220);
    res.once('close', () => clearTimeout(timer));
  };
  return {
    name: 'wild-directory',
    configureServer(server) { server.middlewares.use('/api/wild-directory', handler); },
    configurePreviewServer(server) { server.middlewares.use('/api/wild-directory', handler); },
  };
}
