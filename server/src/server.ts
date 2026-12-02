import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApiApp } from './app.js';
import { environment } from './config/environment.js';

export async function startFullStackServer() {
  const app = await createApiApp();
  const rootDir = process.cwd();
  const distDir = path.resolve(rootDir, 'dist');

  if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = environment.port;
  return app.listen(port, '0.0.0.0', () => {
    console.info(`[Pantalones Studio] Servidor activo en http://localhost:${port}`);
  });
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('server/src/server.ts')) {
  startFullStackServer().catch((err) => {
    console.error('[Startup Error]', err);
    process.exit(1);
  });
}
