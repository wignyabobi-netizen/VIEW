import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CandidateRow,
  PeriodRankingsMap,
  PeriodRankingStats,
  PredictionPeriod,
  StatusMeta,
} from '../types/ranking';
import { PERIOD_ORDER, createEmptyPeriodRankings, createEmptyPeriodStatsMap } from '../data/periods';

export interface IngestRowDTO {
  ticker: string;
  companyName?: string;
  period: PredictionPeriod;
  buyPrice?: string | number | null;
  sellPrice?: string | number | null;
  score?: number | null;
  evidenceStrength?: string | null;
  status?: string | null;
  accuracy?: string | null;
  reason?: string | null;
  source?: string | null;
  updatedAt: string;
}

export interface MonitorMetaDTO {
  supervisorStatus?: string | null;
  streamStatus?: string | null;
  marketStatus?: string | null;
  dataStatus?: string | null;
  mode?: string | null;
}

export interface MonitorPayload {
  rows: IngestRowDTO[];
  ranking_by_period: Record<PredictionPeriod, IngestRowDTO[]>;
  activities: string[];
  meta: MonitorMetaDTO;
  revision: number;
  updated_at: string | null;
}

const FALLBACK_POLL_MS = 4000;
const SSE_RECONNECT_MS = 2500;
const ID_NUM = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

function formatDisplayPrice(val: string | number | null | undefined): string {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'number' && Number.isFinite(val)) {
    return ID_NUM.format(val);
  }
  return String(val);
}

function toCandidateRow(item: IngestRowDTO, index: number): CandidateRow {
  const buyRaw = typeof item.buyPrice === 'number' && Number.isFinite(item.buyPrice) ? item.buyPrice : null;
  const sellRaw = typeof item.sellPrice === 'number' && Number.isFinite(item.sellPrice) ? item.sellPrice : null;
  const scoreRaw = typeof item.score === 'number' && Number.isFinite(item.score) ? item.score : null;
  const accuracyMeasured = Boolean(item.accuracy && item.accuracy.trim());

  return {
    rank: index + 1,
    backendRank: index + 1,
    predictionId: null,
    ticker: item.ticker,
    companyName: item.companyName,
    predictionPeriod: item.period,
    predictionTimestamp: item.updatedAt,
    maturityTimestamp: null,
    trend: 'STABIL',
    marketPrice: '—',
    buyPrice: formatDisplayPrice(item.buyPrice),
    buyPriceRaw: buyRaw,
    buyLot: '—',
    sellPrice: formatDisplayPrice(item.sellPrice),
    sellPriceRaw: sellRaw,
    sellLot: '—',
    targetChangePct: null,
    netTargetChangePct: null,
    score: scoreRaw,
    scoreFormatted: scoreRaw !== null ? ID_NUM.format(scoreRaw) : '—',
    evidenceStrength: item.evidenceStrength ?? null,
    candidateStatus: item.status ?? null,
    riskRewardRaw: null,
    accuracy: accuracyMeasured ? String(item.accuracy) : 'Data belum mencukupi',
    accuracyMeasured,
    accuracyNumericPct: null,
    accuracyHorizonMismatch: false,
    accuracyEvidence: {
      accuracyValidationId: null,
      accuracyMethod: null,
      accuracyEvaluatedAt: null,
      accuracyHorizon: null,
      accuracySampleSize: null,
      successfulSampleCount: null,
      failedSampleCount: null,
      datasetReference: null,
      strategyVersion: null,
      evaluationStatus: null,
      horizonReached: null,
      leakageFree: null,
    },
    riskReward: null,
    dataStatus: 'LIVE_VERIFIED',
    verificationStatus: 'VERIFIED',
    verificationEvidence: {
      verificationStatus: 'VERIFIED',
      verificationEvidenceId: 'INGEST',
      verificationTimestamp: item.updatedAt,
      validationMethod: 'DIRECT_INPUT',
    },
    source: item.source || 'CLAUDE_CODE',
    sourceTimestamp: item.updatedAt,
    fetchTimestamp: item.updatedAt,
    reason: item.reason ?? null,
  };
}

function buildPeriodMaps(payload: MonitorPayload | null): {
  rankingsByPeriod: PeriodRankingsMap<CandidateRow>;
  statsByPeriod: Record<PredictionPeriod, PeriodRankingStats>;
  counts: Record<PredictionPeriod, number>;
  hasAnyRows: boolean;
} {
  const rankingsByPeriod = createEmptyPeriodRankings();
  const statsByPeriod = createEmptyPeriodStatsMap();
  const counts: Record<PredictionPeriod, number> = {
    '1D': 0,
    '1W': 0,
    '1M': 0,
    '1Y': 0,
  };

  if (!payload || !payload.ranking_by_period) {
    return { rankingsByPeriod, statsByPeriod, counts, hasAnyRows: false };
  }

  let total = 0;
  for (const period of PERIOD_ORDER) {
    const rawList = Array.isArray(payload.ranking_by_period[period])
      ? payload.ranking_by_period[period]
      : [];
    const mapped = rawList.map((row, idx) => toCandidateRow(row, idx));
    rankingsByPeriod[period] = mapped;
    counts[period] = mapped.length;
    total += mapped.length;
    statsByPeriod[period] = {
      totalReceived: mapped.length,
      verifiedCount: mapped.length,
      eligibleCount: mapped.length,
      rejectedCount: 0,
      rejectedBelowThreshold: 0,
      rejectedInvalidPeriod: 0,
      rejectedInvalidPrice: 0,
      rejectedFutureLeakage: 0,
      sourceTimestamp: payload.updated_at,
    };
  }

  return { rankingsByPeriod, statsByPeriod, counts, hasAnyRows: total > 0 };
}

export function applyMonitorMeta(base: StatusMeta, monitor: MonitorPayload | null): StatusMeta {
  if (!monitor) return base;
  const hasRows = monitor.rows.length > 0;
  const override = monitor.meta ?? {};

  return {
    ...base,
    dataSourceMode: hasRows ? 'LIVE_API' : base.dataSourceMode,
    supervisorStatus: (override.supervisorStatus as StatusMeta['supervisorStatus']) || base.supervisorStatus,
    streamConnectionStatus: (override.streamStatus as StatusMeta['streamConnectionStatus']) || (hasRows ? 'CONNECTED' : base.streamConnectionStatus),
    marketStatus: (override.marketStatus as StatusMeta['marketStatus']) || base.marketStatus,
    dataStatus: (override.dataStatus as StatusMeta['dataStatus']) || (hasRows ? 'LIVE_VERIFIED' : base.dataStatus),
    coverage: hasRows ? null : base.coverage,
    lastError: hasRows ? null : base.lastError,
  };
}

export function useMonitorIngest() {
  const [payload, setPayload] = useState<MonitorPayload | null>(null);
  const lastRevisionRef = useRef<number>(-1);

  const applyPayload = useCallback((data: MonitorPayload | null | undefined) => {
    if (!data || typeof data !== 'object') return;
    const rev = typeof data.revision === 'number' ? data.revision : 0;
    if (lastRevisionRef.current >= 0 && rev < lastRevisionRef.current) return;
    lastRevisionRef.current = rev;
    setPayload(data);
  }, []);

  const fetchMonitor = useCallback(async () => {
    try {
      const res = await fetch('/api/monitor', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as MonitorPayload;
      applyPayload(data);
    } catch {
      // Ignore transient network errors; keep current view state
    }
  }, [applyPayload]);

  useEffect(() => {
    let active = true;
    let source: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let fallbackTimer: number | null = null;
    let sseOpen = false;

    const clearTimers = () => {
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (fallbackTimer !== null) {
        window.clearInterval(fallbackTimer);
        fallbackTimer = null;
      }
    };

    const startFallbackPoll = () => {
      if (fallbackTimer !== null) return;
      fallbackTimer = window.setInterval(() => {
        if (active && !sseOpen) {
          void fetchMonitor();
        }
      }, FALLBACK_POLL_MS);
    };

    const stopFallbackPoll = () => {
      if (fallbackTimer !== null) {
        window.clearInterval(fallbackTimer);
        fallbackTimer = null;
      }
    };

    const connectStream = () => {
      if (!active || typeof EventSource === 'undefined') {
        startFallbackPoll();
        return;
      }

      try {
        source = new EventSource('/api/monitor/stream');

        source.onopen = () => {
          sseOpen = true;
          stopFallbackPoll();
        };

        const handleUpdate = (event: MessageEvent<string>) => {
          if (!active) return;
          try {
            const parsed = JSON.parse(event.data) as MonitorPayload;
            applyPayload(parsed);
          } catch {
            // Ignore malformed event chunks
          }
        };

        source.addEventListener('update', handleUpdate as EventListener);
        source.onmessage = handleUpdate;

        source.onerror = () => {
          sseOpen = false;
          source?.close();
          source = null;
          startFallbackPoll();
          if (active && reconnectTimer === null) {
            reconnectTimer = window.setTimeout(() => {
              reconnectTimer = null;
              connectStream();
            }, SSE_RECONNECT_MS);
          }
        };
      } catch {
        sseOpen = false;
        startFallbackPoll();
      }
    };

    void fetchMonitor();
    connectStream();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchMonitor();
        if (!source) connectStream();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      clearTimers();
      document.removeEventListener('visibilitychange', handleVisibility);
      source?.close();
      source = null;
    };
  }, [applyPayload, fetchMonitor]);

  const submitIngest = useCallback(async (body: unknown): Promise<{ ok: boolean; error?: string; accepted?: number; rejected?: number }> => {
    try {
      const res = await fetch('/api/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as MonitorPayload & { ok?: boolean; error?: string; accepted?: number; rejected?: number };
      if (!res.ok || json.ok === false) {
        return { ok: false, error: json.error || `HTTP ${res.status}` };
      }
      setPayload(json);
      return { ok: true, accepted: json.accepted ?? 0, rejected: json.rejected ?? 0 };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Gagal mengirim data' };
    }
  }, []);

  const clearIngest = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/ingest', { method: 'DELETE' });
      const json = (await res.json()) as MonitorPayload & { ok?: boolean };
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      setPayload(json);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Gagal menghapus data' };
    }
  }, []);

  const maps = buildPeriodMaps(payload);

  return {
    monitorPayload: payload,
    activities: payload?.activities ?? [],
    ...maps,
    submitIngest,
    clearIngest,
    refreshMonitor: fetchMonitor,
  };
}
