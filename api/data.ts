import type { Request, Response } from 'express';
import { withCORS } from './cors.js';
import { setNoStore } from './_lib/http.js';
import { collectRanking } from './_lib/collector.js';
import { buildMarketStatusBody } from './_lib/status.js';

const DEADLINE_MS = 7500;

function combinedPayload(now: Date): Record<string, unknown> {
  return {
    ranking: [],
    ranking_by_period: { '1D': [], '1W': [], '1M': [], '1Y': [] },
    meta: {
      supervisor_status: 'STANDBY',
      runtime_status: 'OK',
      status: 'OK',
      market_status: 'CLOSED',
      data_status: 'UNAVAILABLE',
      source_timestamp: now.toISOString(),
      ranking_updated_at: null,
      active_candidates: 0,
      coverage: null,
    },
    market: buildMarketStatusBody(now),
    revision: now.getTime(),
  };
}

// GET /data.json - combined snapshot endpoint for frontend polling
export default withCORS(async function handler(req: Request, res: Response) {
  setNoStore(res);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Metode tidak didukung' });
    return;
  }

  const now = new Date();

  try {
    const result = await collectRanking({
      limit: 100,
      offset: 0,
      deadlineMs: DEADLINE_MS,
    });

    const { httpStatus, payload: rankingPayload } = result;
    if (httpStatus >= 400 || !Array.isArray(rankingPayload.ranking) || rankingPayload.ranking.length === 0) {
      res.status(200).json(combinedPayload(now));
      return;
    }

    const marketBody = buildMarketStatusBody(now);

    const payload = {
      ...rankingPayload,
      market: marketBody,
      revision: rankingPayload.revision ?? now.getTime(),
    };

    res.status(200).json(payload);
  } catch (error) {
    console.error('[api/data] gagal:', error instanceof Error ? error.message : 'unknown');
    res.status(200).json(combinedPayload(now));
  }
});