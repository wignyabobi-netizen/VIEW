import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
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

// Password validasi: hash SHA-256 dari password 'duapuluhsatu'
// Disimpan di environment variable PASSWORD_HASH untuk keamanan.
// Jangan pernah menyetel PASSWORD_HASH ke nilai mentah di produksi.
const PASSWORD_HASH = process.env.PASSWORD_HASH || crypto
  .createHash('sha256')
  .update('duapuluhsatu')
  .digest('hex');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

async function startServer() {
  const app = express();

// Middleware untuk parsing JSON body
// Wajib ada sebelum endpoint membaca req.body
app.use(express.json());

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

  // Endpoint verifikasi password untuk password overlay
  app.post('/api/auth/verify-password', (req, res) => {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ valid: false, error: 'Password wajib diisi' });
    }
    const providedHash = crypto.createHash('sha256').update(password).digest('hex');
    if (providedHash === PASSWORD_HASH) {
      // Set session cookie valid 24 jam
      res.cookie('session_auth', 'true', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        path: '/',
      });
      return res.json({ valid: true });
    }
    return res.json({ valid: false });
  });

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
