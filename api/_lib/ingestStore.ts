import fs from 'fs';
import path from 'path';
import type { PredictionPeriod } from '../../src/types/ranking.js';

export interface IngestedRowInput {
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

export interface MonitorMetaOverride {
  supervisorStatus?: string | null;
  streamStatus?: string | null;
  marketStatus?: string | null;
  dataStatus?: string | null;
  mode?: string | null;
}

export interface MonitorStoreState {
  rows: IngestedRowInput[];
  activities: string[];
  meta: MonitorMetaOverride;
  revision: number;
  updatedAt: string | null;
}

const VALID_PERIODS = new Set<PredictionPeriod>(['1D', '1W', '1M', '1Y']);
const MAX_ROWS = 200;
const MAX_ACTIVITIES = 30;
const STORE_PATH = path.resolve(process.cwd(), 'data', 'monitor_store.json');

const PERIOD_ALIASES: Record<string, PredictionPeriod> = {
  '1D': '1D',
  '1H': '1D',
  '1 HARI': '1D',
  'HARI': '1D',
  'DAILY': '1D',
  'DAY': '1D',
  '1W': '1W',
  '1MGG': '1W',
  '1 MINGGU': '1W',
  'MINGGU': '1W',
  'WEEK': '1W',
  'WEEKLY': '1W',
  '1M': '1M',
  '1BLN': '1M',
  '1 BULAN': '1M',
  'BULAN': '1M',
  'MONTH': '1M',
  'MONTHLY': '1M',
  '1Y': '1Y',
  '1TH': '1Y',
  '1 THN': '1Y',
  '1 TAHUN': '1Y',
  'TAHUN': '1Y',
  'YEAR': '1Y',
  'YEARLY': '1Y',
};

function cleanString(value: unknown, maxLen = 160): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  if (!cleaned) return null;
  return cleaned.slice(0, maxLen);
}

function cleanTicker(value: unknown): string | null {
  const s = cleanString(value, 16);
  if (!s) return null;
  const upper = s.toUpperCase().replace(/[^A-Z0-9.-]/g, '');
  return upper.length >= 2 && upper.length <= 12 ? upper : null;
}

export function normalizePeriodInput(value: unknown): PredictionPeriod | null {
  const s = cleanString(value, 24)?.toUpperCase();
  if (!s) return null;
  if (VALID_PERIODS.has(s as PredictionPeriod)) return s as PredictionPeriod;
  return PERIOD_ALIASES[s] ?? null;
}

function cleanNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const normalized = value.trim().replace(/\s+/g, '').replace(',', '.');
    if (!normalized) return null;
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function cleanPriceOrText(value: unknown): string | number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const numericCandidate = trimmed.replace(/[Rp\s.]/gi, '').replace(',', '.');
    if (/^\d+(\.\d+)?$/.test(numericCandidate)) {
      const parsed = Number(numericCandidate);
      if (Number.isFinite(parsed)) return parsed;
    }
    return cleanString(trimmed, 32);
  }
  return null;
}

export function normalizeRowInput(raw: unknown): IngestedRowInput | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;

  const rawTicker = cleanTicker(r.ticker ?? r.symbol ?? r.nama_saham ?? r.saham ?? r.kode);
  const ticker = rawTicker ?? `ROW-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  const period =
    normalizePeriodInput(r.period ?? r.prediction_period ?? r.prediksi ?? r.horizon) ?? '1D';

  const companyName = cleanString(
    r.company_name ?? r.companyName ?? r.nama_perusahaan ?? r.emiten,
    80
  );
  const buyPrice = cleanPriceOrText(r.buy_price ?? r.buyPrice ?? r.harga_beli);
  const sellPrice = cleanPriceOrText(r.sell_price ?? r.sellPrice ?? r.harga_jual);
  const score = cleanNumber(r.score ?? r.skor ?? r.skor_kandidat);
  const evidenceStrength = cleanString(
    r.evidence_strength ?? r.evidenceStrength ?? r.kekuatan_bukti ?? r.bukti,
    40
  );
  const status = cleanString(
    r.status ?? r.candidate_status ?? r.status_kandidat,
    40
  );

  let accuracy: string | null = null;
  const rawAcc = r.accuracy ?? r.keakuratan;
  if (typeof rawAcc === 'number' && Number.isFinite(rawAcc)) {
    const pct = rawAcc >= 0 && rawAcc <= 1 ? rawAcc * 100 : rawAcc;
    accuracy = `${Number(pct.toFixed(1))}%`;
  } else {
    accuracy = cleanString(rawAcc, 40);
  }

  const reason = cleanString(
    r.reason ?? r.ranking_reason ?? r.notes ?? r.catatan ?? r.note ?? r.description,
    600
  );
  const source = cleanString(r.source ?? r.sumber, 48) ?? 'CLAUDE_CODE';

  return {
    ticker,
    companyName: companyName ?? undefined,
    period,
    buyPrice,
    sellPrice,
    score,
    evidenceStrength,
    status,
    accuracy,
    reason,
    source,
    updatedAt: new Date().toISOString(),
  };
}

function emptyState(): MonitorStoreState {
  return {
    rows: [],
    activities: [],
    meta: {},
    revision: 0,
    updatedAt: null,
  };
}

let state: MonitorStoreState = loadFromDisk();

function loadFromDisk(): MonitorStoreState {
  try {
    if (!fs.existsSync(STORE_PATH)) return emptyState();
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<MonitorStoreState>;
    return {
      rows: Array.isArray(parsed.rows) ? parsed.rows.slice(0, MAX_ROWS) : [],
      activities: Array.isArray(parsed.activities)
        ? parsed.activities.filter((x): x is string => typeof x === 'string').slice(0, MAX_ACTIVITIES)
        : [],
      meta: parsed.meta && typeof parsed.meta === 'object' ? parsed.meta : {},
      revision: typeof parsed.revision === 'number' ? parsed.revision : 0,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return emptyState();
  }
}

function persistToDisk(next: MonitorStoreState): void {
  try {
    const dir = path.dirname(STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(next, null, 2), 'utf8');
  } catch (err) {
    console.warn('[ingestStore] gagal menyimpan ke disk:', err instanceof Error ? err.message : 'unknown');
  }
}

export function getMonitorState(): MonitorStoreState {
  return state;
}

export function upsertRows(
  inputs: unknown[],
  options: { replace?: boolean } = {}
): { accepted: number; rejected: number; state: MonitorStoreState } {
  const validRows: IngestedRowInput[] = [];
  let rejected = 0;

  for (const item of inputs.slice(0, MAX_ROWS)) {
    const normalized = normalizeRowInput(item);
    if (normalized) {
      validRows.push(normalized);
    } else {
      rejected += 1;
    }
  }

  let nextRows: IngestedRowInput[];
  if (options.replace) {
    nextRows = validRows;
  } else {
    const map = new Map<string, IngestedRowInput>();
    for (const row of state.rows) {
      map.set(`${row.period}:${row.ticker}`, row);
    }
    for (const row of validRows) {
      map.set(`${row.period}:${row.ticker}`, row);
    }
    nextRows = Array.from(map.values()).slice(0, MAX_ROWS);
  }

  const nowIso = new Date().toISOString();
  state = {
    ...state,
    rows: nextRows,
    revision: Date.now(),
    updatedAt: nowIso,
  };
  persistToDisk(state);
  return { accepted: validRows.length, rejected, state };
}

export function updateActivities(
  input: unknown,
  options: { replace?: boolean } = {}
): MonitorStoreState {
  const rawList = Array.isArray(input) ? input : [input];
  const titles: string[] = [];

  for (const entry of rawList) {
    if (typeof entry === 'string') {
      const cleaned = cleanString(entry, 120);
      if (cleaned) titles.push(cleaned);
    } else if (entry && typeof entry === 'object' && 'title' in entry) {
      const cleaned = cleanString((entry as { title?: unknown }).title, 120);
      if (cleaned) titles.push(cleaned);
    }
  }

  if (titles.length === 0 && !options.replace) {
    return state;
  }

  const merged = options.replace
    ? titles.slice(0, MAX_ACTIVITIES)
    : [...titles, ...state.activities.filter((t) => !titles.includes(t))].slice(0, MAX_ACTIVITIES);

  state = {
    ...state,
    activities: merged,
    revision: Date.now(),
    updatedAt: new Date().toISOString(),
  };
  persistToDisk(state);
  return state;
}

export function updateMeta(raw: unknown): MonitorStoreState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return state;
  const r = raw as Record<string, unknown>;
  const nextMeta: MonitorMetaOverride = { ...state.meta };
  const sup = cleanString(r.supervisor_status ?? r.status, 24);
  const str = cleanString(r.stream_status ?? r.stream, 24);
  const mkt = cleanString(r.market_status ?? r.market, 24);
  const dat = cleanString(r.data_status ?? r.data, 32);
  const mod = cleanString(r.mode, 32);

  if (sup) nextMeta.supervisorStatus = sup.toUpperCase();
  if (str) nextMeta.streamStatus = str.toUpperCase();
  if (mkt) nextMeta.marketStatus = mkt.toUpperCase();
  if (dat) nextMeta.dataStatus = dat.toUpperCase();
  if (mod) nextMeta.mode = mod.toUpperCase();

  state = {
    ...state,
    meta: nextMeta,
    revision: Date.now(),
    updatedAt: new Date().toISOString(),
  };
  persistToDisk(state);
  return state;
}

export function deleteIngested(ticker?: string, period?: string): MonitorStoreState {
  if (!ticker) {
    state = {
      ...emptyState(),
      revision: Date.now(),
      updatedAt: new Date().toISOString(),
    };
    persistToDisk(state);
    return state;
  }

  const cleanT = cleanTicker(ticker);
  const cleanP = period ? normalizePeriodInput(period) : null;
  const nextRows = state.rows.filter((row) => {
    if (!cleanT) return true;
    if (cleanP) return !(row.ticker === cleanT && row.period === cleanP);
    return row.ticker !== cleanT;
  });

  state = {
    ...state,
    rows: nextRows,
    revision: Date.now(),
    updatedAt: new Date().toISOString(),
  };
  persistToDisk(state);
  return state;
}

export function buildMonitorResponse() {
  const rankingByPeriod: Record<PredictionPeriod, IngestedRowInput[]> = {
    '1D': [],
    '1W': [],
    '1M': [],
    '1Y': [],
  };
  for (const row of state.rows) {
    rankingByPeriod[row.period].push(row);
  }
  for (const p of ['1D', '1W', '1M', '1Y'] as PredictionPeriod[]) {
    rankingByPeriod[p].sort((a, b) => {
      const sa = typeof a.score === 'number' ? a.score : -Infinity;
      const sb = typeof b.score === 'number' ? b.score : -Infinity;
      if (sa !== sb) return sb - sa;
      return a.ticker.localeCompare(b.ticker);
    });
  }
  return {
    rows: state.rows,
    ranking_by_period: rankingByPeriod,
    activities: state.activities,
    meta: state.meta,
    revision: state.revision,
    updated_at: state.updatedAt,
  };
}

export const INGEST_SCHEMA_DOC = {
  endpoint: 'POST /api/ingest',
  activity_endpoint: 'POST /api/activity',
  read_endpoint: 'GET /api/monitor',
  delete_endpoint: 'DELETE /api/ingest (?ticker=BBCA&period=1D opsional)',
  fields: {
    ticker: 'string (wajib) — alias: symbol, nama_saham, saham, kode',
    company_name: 'string (opsional) — alias: nama_perusahaan, emiten',
    period: "'1D' | '1W' | '1M' | '1Y' (default: '1D') — alias: prediksi, horizon ('1 hari', '1 minggu', '1 bulan', '1 tahun')",
    buy_price: 'number | string (opsional) — alias: harga_beli',
    sell_price: 'number | string (opsional) — alias: harga_jual',
    score: 'number (opsional) — alias: skor',
    evidence_strength: 'string (opsional) — alias: kekuatan_bukti, bukti',
    status: 'string (opsional) — alias: candidate_status',
    accuracy: 'number | string (opsional) — alias: keakuratan (mis. "72%" atau 0.72)',
    reason: 'string (opsional) — alias: catatan, notes',
    activity: 'string | string[] (opsional) — judul pekerjaan untuk Aktivitas',
    replace: 'boolean (opsional) — true untuk mengganti seluruh isi tabel',
  },
};
