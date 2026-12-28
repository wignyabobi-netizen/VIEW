import express, { type Request, type Response } from 'express';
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
import {
  buildMonitorResponse,
  deleteIngested,
  INGEST_SCHEMA_DOC,
  normalizePeriodInput,
  parseFlexibleTextRows,
  updateActivities,
  updateMeta,
  upsertRows,
} from './api/_lib/ingestStore.js';
import { setNoStore } from './api/_lib/http.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const monitorClients = new Set<Response>();

function broadcastMonitorUpdate(snapshot = buildMonitorResponse()): void {
  if (monitorClients.size === 0) return;
  const payload = `event: update\ndata: ${JSON.stringify(snapshot)}\n\n`;
  for (const client of monitorClients) {
    try {
      if (client.writableEnded || client.destroyed) {
        monitorClients.delete(client);
        continue;
      }
      client.write(payload);
    } catch {
      monitorClients.delete(client);
    }
  }
}

function handleIngest(req: Request, res: Response): void {
  setNoStore(res);
  const body = req.body;

  let accepted = 0;
  let rejected = 0;

  const queryPeriod =
    typeof req.query.period === 'string'
      ? normalizePeriodInput(req.query.period) ?? undefined
      : undefined;

  if (typeof body === 'string') {
    let trimmed = body.trim();
    if (trimmed.startsWith('```')) {
      trimmed = trimmed
        .replace(/^```[a-zA-Z0-9_-]*\s*\r?\n?/, '')
        .replace(/\r?\n?```\s*$/, '')
        .trim();
    }
    if (!trimmed) {
      res.status(400).json({ ok: false, error: 'Body kosong.' });
      return;
    }
    let parsedJson: unknown = null;
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        parsedJson = JSON.parse(trimmed);
      } catch {
        parsedJson = null;
      }
    }
    if (parsedJson !== null) {
      req.body = parsedJson;
      handleIngest(req, res);
      return;
    }
    const textRows = parseFlexibleTextRows(trimmed);
    if (textRows.length > 0) {
      const result = upsertRows(textRows, {
        replace: req.query.replace === 'true',
        defaultPeriod: queryPeriod,
      });
      accepted = result.accepted;
      rejected = result.rejected;
    } else {
      updateActivities(trimmed);
    }
  } else if (Array.isArray(body)) {
    const result = upsertRows(body, {
      replace: req.query.replace === 'true',
      defaultPeriod: queryPeriod,
    });
    accepted = result.accepted;
    rejected = result.rejected;
  } else if (body && typeof body === 'object') {
    const rec = body as Record<string, unknown>;
    const replace = rec.replace === true || rec.mode === 'replace' || req.query.replace === 'true';
    const bodyPeriod =
      normalizePeriodInput(rec.period ?? rec.periode ?? rec.prediksi) ?? queryPeriod;

    // Support period-grouped payloads like { "1D": [...], "1W": [...], "1M": [...], "1Y": [...] }
    const groupedRows: unknown[] = [];
    let hasGroupedPeriods = false;
    for (const [k, v] of Object.entries(rec)) {
      const mappedPeriod = normalizePeriodInput(k);
      if (mappedPeriod && Array.isArray(v)) {
        hasGroupedPeriods = true;
        for (const item of v) {
          if (item && typeof item === 'object' && !Array.isArray(item)) {
            groupedRows.push({ period: mappedPeriod, ...(item as Record<string, unknown>) });
          } else {
            groupedRows.push(item);
          }
        }
      }
    }

    let rowsInput: unknown[] | null = null;
    if (hasGroupedPeriods) rowsInput = groupedRows;
    else if (Array.isArray(rec.rows)) rowsInput = rec.rows;
    else if (Array.isArray(rec.ranking)) rowsInput = rec.ranking;
    else if (Array.isArray(rec.items)) rowsInput = rec.items;
    else if (Array.isArray(rec.data)) rowsInput = rec.data;
    else if (typeof rec.text === 'string') rowsInput = parseFlexibleTextRows(rec.text);
    else if (typeof rec.markdown === 'string') rowsInput = parseFlexibleTextRows(rec.markdown);
    else if (typeof rec.csv === 'string') rowsInput = parseFlexibleTextRows(rec.csv);
    else if (Object.keys(rec).some((k) => !['activity', 'activities', 'aktivitas', 'meta', 'replace', 'mode', 'replace_activities', 'period', 'periode', 'prediksi'].includes(k.toLowerCase()))) {
      rowsInput = [rec];
    }

    if (rowsInput) {
      const result = upsertRows(rowsInput, { replace, defaultPeriod: bodyPeriod });
      accepted = result.accepted;
      rejected = result.rejected;
    }

    if ('activity' in rec || 'activities' in rec || 'aktivitas' in rec) {
      const actInput = rec.activities ?? rec.activity ?? rec.aktivitas;
      updateActivities(actInput, { replace: rec.replace_activities === true });
    }

    if (rec.meta && typeof rec.meta === 'object') {
      updateMeta(rec.meta);
    }
  } else {
    res.status(400).json({ ok: false, error: 'Kirim JSON object, array, CSV, atau tabel Markdown.' });
    return;
  }

  const snapshot = buildMonitorResponse();
  broadcastMonitorUpdate(snapshot);
  res.status(200).json({
    ok: true,
    accepted,
    rejected,
    ...snapshot,
  });
}

async function startServer() {
  const app = express();

  // Support JSON, form-urlencoded, and plain text / CSV / Markdown from Claude Code
  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: true, limit: '256kb' }));
  app.use(express.text({ type: ['text/plain', 'text/csv', 'text/markdown'], limit: '256kb' }));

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

  // Effortless Claude Code ingestion endpoints (JSON, CSV, Markdown table, or plain text)
  app.get('/api/monitor', (_req, res) => {
    setNoStore(res);
    res.json(buildMonitorResponse());
  });

  app.get('/api/monitor/stream', (req, res) => {
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const initial = buildMonitorResponse();
    res.write(`event: update\ndata: ${JSON.stringify(initial)}\n\n`);
    monitorClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        if (res.writableEnded || res.destroyed) {
          clearInterval(heartbeat);
          monitorClients.delete(res);
          return;
        }
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        monitorClients.delete(res);
      }
    }, 20_000);

    const cleanup = () => {
      clearInterval(heartbeat);
      monitorClients.delete(res);
    };
    req.on('close', cleanup);
    req.on('error', cleanup);
  });

  app.get('/api/ingest', (_req, res) => {
    setNoStore(res);
    res.json({
      ...buildMonitorResponse(),
      schema: INGEST_SCHEMA_DOC,
    });
  });

  app.post('/api/ingest', handleIngest);
  app.post('/api/rows', handleIngest);
  app.post('/api/table', handleIngest);

  app.delete('/api/ingest', (req, res) => {
    setNoStore(res);
    const ticker = typeof req.query.ticker === 'string' ? req.query.ticker : undefined;
    const period = typeof req.query.period === 'string' ? req.query.period : undefined;
    deleteIngested(ticker, period);
    const snapshot = buildMonitorResponse();
    broadcastMonitorUpdate(snapshot);
    res.json({ ok: true, ...snapshot });
  });

  app.post('/api/clear', (_req, res) => {
    setNoStore(res);
    deleteIngested();
    const snapshot = buildMonitorResponse();
    broadcastMonitorUpdate(snapshot);
    res.json({ ok: true, ...snapshot });
  });

  app.post('/api/activity', (req, res) => {
    setNoStore(res);
    if (typeof req.body === 'string') {
      const cleaned = req.body.trim();
      if (!cleaned) {
        res.status(400).json({ ok: false, error: 'Judul aktivitas kosong.' });
        return;
      }
      updateActivities(cleaned, { replace: req.query.replace === 'true' });
      const snapshot = buildMonitorResponse();
      broadcastMonitorUpdate(snapshot);
      res.json({ ok: true, ...snapshot });
      return;
    }
    const body = req.body as Record<string, unknown> | undefined;
    const input = body?.titles ?? body?.activities ?? body?.title ?? body?.activity ?? body?.aktivitas;
    if (input === undefined) {
      res.status(400).json({ ok: false, error: 'Kirim field "title", "titles", atau text/plain.' });
      return;
    }
    updateActivities(input, { replace: body?.replace === true });
    const snapshot = buildMonitorResponse();
    broadcastMonitorUpdate(snapshot);
    res.json({ ok: true, ...snapshot });
  });

  app.delete('/api/activity', (_req, res) => {
    setNoStore(res);
    updateActivities([], { replace: true });
    const snapshot = buildMonitorResponse();
    broadcastMonitorUpdate(snapshot);
    res.json({ ok: true, ...snapshot });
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
