import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequestId, logServerError, sendJson } from './api/_lib/security.js';
import ga4Handler from './api/analytics/ga4.js';
import sourcesHandler from './api/analytics/sources.js';
import windsorHandler from './api/analytics/windsor.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function createServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.all('/api/analytics/windsor', async (req, res) => {
    const requestId = createRequestId();
    try {
      await windsorHandler(req as never, res as never);
    } catch (err) {
      logServerError('/api/analytics/windsor', requestId, err);
      sendJson(res as never, 500, {
        ok: false,
        code: 'INTERNAL_SERVER_ERROR',
        error: 'Live analytics endpoint encountered an internal server error.',
        requestId,
      });
    }
  });

  app.all('/api/analytics/ga4', async (req, res) => {
    const requestId = createRequestId();
    try {
      await ga4Handler(req as never, res as never);
    } catch (err) {
      logServerError('/api/analytics/ga4', requestId, err);
      sendJson(res as never, 500, {
        ok: false,
        code: 'INTERNAL_SERVER_ERROR',
        error: 'GA4 website analytics endpoint encountered an internal server error.',
        requestId,
      });
    }
  });

  app.all('/api/analytics/sources', async (req, res) => {
    const requestId = createRequestId();
    try {
      await sourcesHandler(req as never, res as never);
    } catch (err) {
      logServerError('/api/analytics/sources', requestId, err);
      sendJson(res as never, 500, {
        ok: false,
        code: 'INTERNAL_SERVER_ERROR',
        error: 'Analytics sources endpoint encountered an internal server error.',
        requestId,
      });
    }
  });

  app.all('/api/{*splat}', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).json({ ok: false, code: 'NOT_FOUND', error: 'Analytics API route not found.' });
  });

  if (!isProd) {
    process.env.DISABLE_HMR = process.env.DISABLE_HMR || 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('{*splat}', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`RADAA HQ server listening on port ${port}`);
  });
}

void createServer();
