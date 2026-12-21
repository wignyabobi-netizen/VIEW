import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dataHandler from './api/data.js';
import healthHandler from './api/health.js';
import marketStatusHandler from './api/market_status.js';
import pingHandler from './api/ping.js';
import rankingHandler from './api/ranking.js';
import rankingDetailHandler from './api/ranking_detail.js';
import rankingStreamHandler from './api/ranking_stream.js';
import systemStatusHandler from './api/system_status.js';
import internalEventsHandler from './api/internal_events.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

async function startServer() {
  const app = express();

  app.get('/api/ping', (req, res) => pingHandler(req, res));
  app.get('/api/health', (req, res) => healthHandler(req, res));
  app.get('/health', (req, res) => healthHandler(req, res));
  app.get('/api/system/status', (req, res) => systemStatusHandler(req, res));
  app.get('/api/system_status', (req, res) => systemStatusHandler(req, res));
  app.get('/api/market/status', (req, res) => marketStatusHandler(req, res));
  app.get('/api/market_status', (req, res) => marketStatusHandler(req, res));
  app.get('/api/ranking/stream', (req, res) => rankingStreamHandler(req, res));
  app.post('/api/internal/events/ranking-updated', (req, res) => internalEventsHandler(req, res));
  app.get('/api/ranking/:symbol', (req, res) => {
    req.query.symbol = req.params.symbol;
    rankingDetailHandler(req, res);
  });
  app.get('/api/ranking', (req, res) => rankingHandler(req, res));
  app.get('/api/data', (req, res) => dataHandler(req, res));
  app.get('/data.json', (req, res) => dataHandler(req, res));

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, HOST, () => {
    console.log(`VIEW server listening on http://${HOST}:${PORT}`);
  });
}

void startServer();
