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

function getByAliases(r: Record<string, unknown>, aliases: string[]): unknown {
  const lowerMap = new Map<string, unknown>();
  for (const [k, v] of Object.entries(r)) {
    lowerMap.set(k.trim().toLowerCase().replace(/[\s-]+/g, '_'), v);
  }
  for (const key of aliases) {
    if (lowerMap.has(key)) {
      const val = lowerMap.get(key);
      if (val !== undefined && val !== null && val !== '') return val;
    }
  }
  return undefined;
}

export function normalizeRowInput(raw: unknown, defaultPeriod: PredictionPeriod = '1D'): IngestedRowInput | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;

  const rawTicker = cleanTicker(
    getByAliases(r, ['ticker', 'symbol', 'nama_saham', 'saham', 'kode', 'code', 'emiten_code'])
  );
  const ticker = rawTicker ?? `ROW-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  const period =
    normalizePeriodInput(
      getByAliases(r, ['period', 'prediction_period', 'prediksi', 'horizon', 'timeframe', 'periode', 'p'])
    ) ?? defaultPeriod;

  const companyName = cleanString(
    getByAliases(r, ['company_name', 'companyname', 'nama_perusahaan', 'emiten', 'name']),
    80
  );
  const buyPrice = cleanPriceOrText(
    getByAliases(r, ['buy_price', 'buyprice', 'harga_beli', 'buy', 'entry', 'beli', 'b'])
  );
  const sellPrice = cleanPriceOrText(
    getByAliases(r, ['sell_price', 'sellprice', 'harga_jual', 'sell', 'target', 'exit', 'jual', 's'])
  );
  const score = cleanNumber(
    getByAliases(r, ['score', 'skor', 'skor_kandidat', 'nilai', 'rating', 'confidence'])
  );
  const evidenceStrength = cleanString(
    getByAliases(r, ['evidence_strength', 'evidencestrength', 'kekuatan_bukti', 'evidence', 'bukti', 'strength']),
    40
  );
  const status = cleanString(
    getByAliases(r, ['status', 'candidate_status', 'status_kandidat', 'state', 'kondisi']),
    40
  );

  let accuracy: string | null = null;
  const rawAcc = getByAliases(r, ['accuracy', 'keakuratan', 'akurasi', 'acc', 'winrate', 'win_rate']);
  if (typeof rawAcc === 'number' && Number.isFinite(rawAcc)) {
    const pct = rawAcc >= 0 && rawAcc <= 1 ? rawAcc * 100 : rawAcc;
    accuracy = `${Number(pct.toFixed(1))}%`;
  } else {
    accuracy = cleanString(rawAcc, 40);
  }

  const reason = cleanString(
    getByAliases(r, ['reason', 'ranking_reason', 'notes', 'catatan', 'note', 'description', 'summary', 'alasan']),
    600
  );
  const source = cleanString(getByAliases(r, ['source', 'sumber', 'from']), 48) ?? 'CLAUDE_CODE';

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

/**
 * Parse plain-text Markdown tables (`| 1 hari | 9500 | 9900 | 85 | Kuat | Aktif | 74% |`),
 * TSV, CSV, or semicolon-delimited lines directly into normalized row objects.
 * Supports header-aware mapping (any column order) as well as headerless 7-col or 8-col lines.
 */
export function parseFlexibleTextRows(text: string): unknown[] {
  const normalizedText = text.includes('\n') ? text : text.replace(/\\n/g, '\n');
  const lines = normalizedText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const HEADER_KEYWORDS = new Set([
    'prediksi',
    'period',
    'periode',
    'horizon',
    'timeframe',
    'harga_beli',
    'buy_price',
    'buy',
    'beli',
    'entry',
    'harga_jual',
    'sell_price',
    'sell',
    'jual',
    'target',
    'exit',
    'skor',
    'score',
    'nilai',
    'rating',
    'kekuatan_bukti',
    'evidence_strength',
    'evidence',
    'bukti',
    'status',
    'state',
    'kondisi',
    'keakuratan',
    'accuracy',
    'akurasi',
    'winrate',
    'win_rate',
    'nama_saham',
    'ticker',
    'symbol',
    'kode',
    'saham',
  ]);

  const splitLine = (line: string): string[] | null => {
    if (line.includes('|')) {
      return line
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim());
    }
    if (line.includes('\t')) {
      return line.split('\t').map((c) => c.trim());
    }
    if (line.includes(';')) {
      return line.split(';').map((c) => c.trim().replace(/^"|"$/g, ''));
    }
    if (line.includes(',')) {
      return line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    }
    return null;
  };

  let headerCols: string[] | null = null;
  const parsed: Record<string, unknown>[] = [];

  for (const line of lines) {
    // Skip markdown separator lines like | --- | --- |
    if (/^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line)) continue;

    const cells = splitLine(line);
    if (!cells || cells.length < 2) continue;

    // Detect header row (at least 2 cells match known header column names)
    const normalizedHeaders = cells.map((c) =>
      c.toLowerCase().replace(/[^a-z0-9\s_-]/g, '').trim().replace(/[\s-]+/g, '_')
    );
    const headerHits = normalizedHeaders.filter((h) => HEADER_KEYWORDS.has(h)).length;
    if (headerHits >= 2) {
      headerCols = normalizedHeaders;
      continue;
    }

    if (headerCols) {
      const obj: Record<string, unknown> = {};
      for (let i = 0; i < Math.min(headerCols.length, cells.length); i++) {
        const key = headerCols[i];
        if (key) obj[key] = cells[i];
      }
      parsed.push(obj);
      continue;
    }

    if (cells.length < 3) continue;

    // Detect 8-col (includes both ticker & period) vs 7-col (either Nama saham..Keakuratan or legacy Prediksi..Keakuratan)
    const startsWithPeriod = normalizePeriodInput(cells[0]) !== null;
    if (cells.length >= 8) {
      if (normalizePeriodInput(cells[1]) !== null) {
        parsed.push({
          ticker: cells[0],
          period: cells[1],
          buy_price: cells[2],
          sell_price: cells[3],
          score: cells[4],
          evidence_strength: cells[5],
          status: cells[6],
          accuracy: cells[7],
        });
      } else {
        parsed.push({
          ticker: cells[0],
          buy_price: cells[1],
          sell_price: cells[2],
          score: cells[3],
          evidence_strength: cells[4],
          status: cells[5],
          accuracy: cells[6],
          period: cells[7],
        });
      }
    } else if (startsWithPeriod) {
      parsed.push({
        period: cells[0],
        buy_price: cells[1],
        sell_price: cells[2],
        score: cells[3],
        evidence_strength: cells[4],
        status: cells[5],
        accuracy: cells[6],
      });
    } else {
      parsed.push({
        ticker: cells[0],
        buy_price: cells[1],
        sell_price: cells[2],
        score: cells[3],
        evidence_strength: cells[4],
        status: cells[5],
        accuracy: cells[6],
      });
    }
  }
  return parsed;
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
  options: { replace?: boolean; defaultPeriod?: PredictionPeriod } = {}
): { accepted: number; rejected: number; state: MonitorStoreState } {
  const validRows: IngestedRowInput[] = [];
  let rejected = 0;

  for (const item of inputs.slice(0, MAX_ROWS)) {
    const normalized = normalizeRowInput(item, options.defaultPeriod ?? '1D');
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
  endpoints: {
    ingest: 'POST /api/ingest (alias: /api/rows, /api/table) — terima JSON object, JSON array, object per periode ({ "1D": [...], "1W": [...], "1M": [...], "1Y": [...] }), wrapper { period, rows, activity, meta, replace }, atau text/plain / CSV / TSV / titik koma / tabel Markdown (termasuk code fence)',
    live_stream: 'GET /api/monitor/stream — Server-Sent Events (event: update) untuk push real-time ke layar tanpa reload',
    activity: 'POST /api/activity — terima { "title": "..." }, { "titles": [...] }, { "aktivitas": "..." }, atau text/plain',
    read: 'GET /api/monitor',
    clear: 'DELETE /api/ingest (opsional ?ticker=...&period=...) atau POST /api/clear',
  },
  query_params: {
    period: 'opsional (1D | 1W | 1M | 1Y | 1 hari | 1 minggu | 1 bulan | 1 tahun) — tab default untuk semua baris yang tidak mencantumkan period',
    replace: 'true — ganti seluruh isi tabel',
  },
  columns_order_for_csv_or_markdown: [
    'nama_saham',
    'harga_beli',
    'harga_jual',
    'skor',
    'kekuatan_bukti',
    'status',
    'keakuratan',
  ],
  fields: {
    ticker: 'string (kolom Nama saham) — alias: symbol, nama_saham, saham, kode, code, emiten_code',
    period: "'1D' | '1W' | '1M' | '1Y' (tab periode, default: '1D' atau query ?period=) — alias: prediksi, horizon, timeframe, periode, p",
    buy_price: 'number | string — alias: harga_beli, buy, entry, beli, b',
    sell_price: 'number | string — alias: harga_jual, sell, target, exit, jual, s',
    score: 'number — alias: skor, nilai, rating, confidence',
    evidence_strength: 'string — alias: kekuatan_bukti, evidence, bukti, strength',
    status: 'string — alias: state, kondisi',
    accuracy: 'number | string — alias: keakuratan, akurasi, acc, winrate',
    replace: 'boolean (opsional) — true untuk mengganti seluruh isi tabel',
    text: 'string (opsional) — string CSV atau tabel Markdown langsung',
  },
};
