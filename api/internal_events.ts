import type { Request, Response } from 'express';
import { withCORS } from './cors.js';
import fs from 'fs';
import path from 'path';

// Path cache file untuk state yang berkelanjutan antar invocation serverless
// File ini persis di /tmp Vercel antara invocation yang sama
const CACHE_FILE = path.join(process.cwd(), '.cache', 'sse_state.json');

// Pastikan folder cache ada
if (!fs.existsSync(path.join(process.cwd(), '.cache'))) {
  fs.mkdirSync(path.join(process.cwd(), '.cache'), { recursive: true });
}

// Shared SSE clients set between internal events and stream endpoint
// Di shared antara POST /internal/events/ranking-updated dan GET /api/ranking/stream
const sseClients: Set<Response> = new Set();

// State terbaru dari internal events buffer (diload dari cache file)
let cachedState: {
  horizon: string;
  timestamp: string;
  version: string;
  status: 'OK' | 'ERROR';
  ranking_by_period: Record<string, Array<{
    symbol: string;
    rank: number;
    score: number;
    accuracy: number;
    risk_reward: number;
  }>> | null;
} = {
  horizon: '',
  timestamp: '',
  version: '',
  status: 'OK',
  ranking_by_period: null,
};

// Muat state dari cache file jika ada
try {
  const stored = fs.readFileSync(CACHE_FILE, 'utf-8');
  cachedState = JSON.parse(stored);
} catch {
  // Cache kosong, lanjut dengan state default
}

// Internal event buffer: simpan event terbaru (max 10)
// Buffer events dari internal events endpoint (max 10 terbaru)
const internalEventBuffer: Array<{
  horizon: string;
  timestamp: string;
  version: string;
  status: 'OK' | 'ERROR';
  ranking_by_period: Record<string, Array<{
    symbol: string;
    rank: number;
    score: number;
    accuracy: number;
    risk_reward: number;
  }>>;
}> = [];

// Export shared clients for use by stream endpoint
export { sseClients, cachedState };

export function clearInternalEvents() {
  internalEventBuffer.length = 0;
}

// Tambahkan client SSE ke set saat koneksi terbuka
export function addSseClient(client: Response) {
  sseClients.add(client);
}

// Hapus client SSE dari set saat disconnect
export function removeSseClient(client: Response) {
  sseClients.delete(client);
}

// Broadcast event ke semua SSE clients yang terhubung
// Selain broadcast ke klien terhubung, juga simpan state ke cache file
// agar bisa dibaca oleh SSE stream di invocation yang berbeda (Vercel serverless)
export function broadcastInternalEvent(event: {
  horizon: string;
  timestamp: string;
  version: string;
  status: 'OK' | 'ERROR';
  ranking_by_period: Record<string, Array<{
    symbol: string;
    rank: number;
    score: number;
    accuracy: number;
    risk_reward: number;
  }>>;
}) {
  // Add to buffer (keep last 10 events)
  internalEventBuffer.push(event);
  if (internalEventBuffer.length > 10) {
    internalEventBuffer.shift();
  }
  // Broadcast to all SSE clients
  const message = `data: ${JSON.stringify(event)}\n\n`;
  for (const client of sseClients) {
    try {
      (client as any).write(message);
    } catch {
      // Client disconnected, remove from set
      sseClients.delete(client);
    }
  }
  // Simpan state ke cache file untuk persistenza antar invocation serverless
  // Ini memungkinkan SSE stream di invocation lain membaca event terbaru
  try {
    const stateToSave = {
      horizon: event.horizon,
      timestamp: event.timestamp,
      version: event.version,
      status: event.status,
      ranking_by_period: event.ranking_by_period,
    };
    fs.writeFileSync(CACHE_FILE, JSON.stringify(stateToSave));
    cachedState = stateToSave;
  } catch {
    // Jika gagal menulis cache, lanjut tanpa cache
  }
}

// Hapus baris kosong di buffer untuk mencegah duplikasi
function cleanupBuffer() {
  internalEventBuffer.forEach((entry, idx) => {
    if (!entry) {
      internalEventBuffer.splice(idx, 1);
    }
  });
}

// Normalize ranking_by_period from incoming payload
function normalizeRankingByPeriod(
  ranking_by_period: Record<string, unknown>
): Record<string, Array<{
  symbol: string;
  rank: number;
  score: number;
  accuracy: number;
  risk_reward: number;
}>> {
  const periods: Record<string, Array<{
    symbol: string;
    rank: number;
    score: number;
    accuracy: number;
    risk_reward: number;
  }>> = { '1D': [], '1W': [], '1M': [], '1Y': [] };

  if (!ranking_by_period) return periods;

  const allowedPeriods = ['1D', '1W', '1M', '1Y'] as const;
  for (const [key, value] of Object.entries(ranking_by_period)) {
    if (allowedPeriods.includes(key as any)) {
      const arr = value as any[];
      periods[key] = arr.map((item: any) => ({
        symbol: item.symbol || '',
        rank: item.rank ?? 0,
        score: item.score ?? 0,
        accuracy: item.accuracy ?? 0,
        risk_reward: item.risk_reward ?? 0,
      }));
    }
  }
  return periods;
}

export default withCORS(async function handler(req: Request, res: Response) {
  // Only accept POST
  if (req.method && req.method !== 'POST') {
    res.status(405).json({ error: 'Metode tidak didukung' });
    return;
  }

  const origin = req.headers.origin || '';

  // CORS check - allow same origins as main API
  const isAllowedOrigin = ['https://saham-view-phf6.vercel.app', 'https://saham-view.vercel.app', 'http://localhost:5173', 'http://localhost:3000'].some(
    allowed => origin === allowed || origin.startsWith(allowed.replace('*', ''))
  );

  if (isAllowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  try {
    const body = (req.body ?? {}) as Record<string, unknown>;

    // Validate event payload
    const { horizon, timestamp, version, status, ranking_by_period } = body;

    if (!horizon || !timestamp || !version || !status) {
      res.status(400).json({ error: 'Payload event tidak lengkap', received: Object.keys(body) });
      return;
    }

    // Normalize ranking_by_period
    const normalizedRanking = normalizeRankingByPeriod(ranking_by_period as any);

    // Create event object
    const event = {
      horizon: String(horizon),
      timestamp: String(timestamp),
      version: String(version),
      status: String(status) as 'OK' | 'ERROR',
      ranking_by_period: normalizedRanking,
    };

    // Add to buffer and broadcast
    internalEventBuffer.push(event);
    if (internalEventBuffer.length > 10) {
      internalEventBuffer.shift();
    }
    // Broadcast to all SSE clients
    const sseMessage = `data: ${JSON.stringify(event)}\n\n`;
    for (const client of sseClients) {
      try {
        (client as any).write(sseMessage);
      } catch {
        sseClients.delete(client);
      }
    }

    res.status(200).json({
      success: true,
      receivedAt: new Date().toISOString(),
      eventId: `rank_${Date.now()}`,
    });
  } catch (error: any) {
    console.error('Internal event error:', error.message);
    res.status(500).json({ error: 'Internal server error', detail: error.message });
  }
});