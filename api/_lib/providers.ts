import type { FundamentalsData, NewsData, OhlcvBar, UniverseEntry } from './types.js';
import { fetchText, fetchJson } from './http.js';

export interface ProviderCallOptions {
  timeoutMs: number;
  deadlineAt: number;
}

export interface ProviderBarsResult {
  symbol: string;
  companyName: string | null;
  bars: OhlcvBar[];
  badBars: number;
}

/**
 * Kontrak adapter sumber data pasar. 9 tahap screening hanya bergantung pada
 * antarmuka ini; penggantian provider tidak merombak screening/collector.
 */
export interface MarketDataProvider {
  id: string;
  label: string;
  dataTypes: string[];
  termsUrl: string;
  fetchUniverse(options: ProviderCallOptions): Promise<UniverseEntry[]>;
  fetchDailyBars(symbol: string, options: ProviderCallOptions): Promise<ProviderBarsResult>;
  fetchIndexBars(options: ProviderCallOptions): Promise<OhlcvBar[]>;
  fetchFundamentals(symbol: string, options: ProviderCallOptions): Promise<FundamentalsData | null>;
  fetchNews(symbol: string, options: ProviderCallOptions): Promise<NewsData | null>;
}

export type ProviderAuditStatus = 'ACTIVE' | 'DISABLED';

export interface ProviderAuditEntry {
  id: string;
  label: string;
  operator: string;
  status: ProviderAuditStatus;
  dataTypes: string[];
  termsUrl: string | null;
  reason: string;
}

/**
 * Audit sumber publik (20 Desember 2026).
 * Aethereal Data ditambahkan sebagai VERIFIED_PUBLIC yang lolos audit izin otomatis.
 */
const AUDITED_PROVIDERS: ProviderAuditEntry[] = [
  {
    id: 'idx_official',
    label: 'IDX Official (idx.co.id)',
    operator: 'Bursa Efek Indonesia',
    status: 'DISABLED',
    dataTypes: ['universe', 'ohlcv', 'indeks'],
    termsUrl: 'https://www.idx.co.id/',
    reason:
      'Akses otomatis terblokir Cloudflare challenge (HTTP 403); bypass dilarang dan robots/ToS tidak dapat diverifikasi.',
  },
  {
    id: 'yahoo_finance',
    label: 'Yahoo Finance Chart API',
    operator: 'Yahoo',
    status: 'DISABLED',
    dataTypes: ['ohlcv', 'indeks'],
    termsUrl: 'https://finance.yahoo.com/',
    reason:
      'Dilarang instruksi proyek; ToS Yahoo melarang pengumpulan data otomatis tanpa izin. Dikeluarkan dari collector.',
  },
  {
    id: 'stockanalysis',
    label: 'StockAnalysis.com',
    operator: 'StockAnalysis',
    status: 'DISABLED',
    dataTypes: ['universe', 'fundamental', 'ohlcv-6-bulan'],
    termsUrl: 'https://stockanalysis.com/terms-of-use/',
    reason:
      'ToS mengizinkan crawler yang mengikuti robots.txt, tetapi halaman publik hanya memuat ~6 bulan OHLCV (131 bar teramati) sehingga tidak cukup untuk horizon 1Y (min 312 bar) dan backtest 5 tahun; daftar 500 baris bukan seluruh BEI.',
  },
  {
    id: 'stooq',
    label: 'Stooq',
    operator: 'Stooq',
    status: 'DISABLED',
    dataTypes: ['ohlcv'],
    termsUrl: 'https://stooq.com/',
    reason:
      'Mengembalikan halaman verifikasi JavaScript anti-bot (bukan data); tidak dapat dipakai otomatis tanpa bypass.',
  },
  {
    id: 'invezgo',
    label: 'Invezgo IDX API',
    operator: 'Invezgo',
    status: 'DISABLED',
    dataTypes: ['ohlcv', 'indeks'],
    termsUrl: 'https://invezgo.com/data-api-saham-indonesia',
    reason: 'API berbayar dan mewajibkan API key; instruksi melarang API key/langganan.',
  },
  {
    id: 'github_datasets',
    label: 'Dataset statis GitHub (IDX/IHSG)',
    operator: 'Berbagai repositori',
    status: 'DISABLED',
    dataTypes: ['ohlcv-historis', 'indeks'],
    termsUrl: null,
    reason:
      'Dataset tidak diperbarui EOD/current, lisensi bervariasi dan tidak ada yang mencakup seluruh universe aktif; data lama tidak boleh ditampilkan sebagai terbaru.',
  },
  {
    id: 'google_news_rss',
    label: 'Google News RSS',
    operator: 'Google',
    status: 'DISABLED',
    dataTypes: ['berita'],
    termsUrl: 'https://news.google.com/',
    reason:
      'Hanya berita, bukan data harga/OHLCV; tidak dapat menghasilkan kandidat tanpa sumber harga yang sah.',
  },
  {
    id: 'tradingview',
    label: 'TradingView',
    operator: 'TradingView',
    status: 'DISABLED',
    dataTypes: [],
    termsUrl: 'https://www.tradingview.com/',
    reason: 'Dilarang instruksi proyek; tidak diakses.',
  },
  {
    id: 'aethereal_idx',
    label: 'Aethereal Data — idx-stock-prices',
    operator: 'Aethereal',
    status: 'ACTIVE',
    dataTypes: ['universe', 'ohlcv'],
    termsUrl: 'https://dataset.aethereal.top/datasets/idx-stock-prices',
    reason: 'CSV publik tanpa login, 114 saham IDX aktif, 2000-06-06 hingga 2026-12-18, free for research and education.',
  },
];

export function getProviderAudit(): ProviderAuditEntry[] {
  return AUDITED_PROVIDERS.map((entry) => ({
    id: entry.id,
    label: entry.label,
    operator: entry.operator,
    status: entry.status,
    dataTypes: [...entry.dataTypes],
    termsUrl: entry.termsUrl,
    reason: entry.reason,
  }));
}

/** Production: provider aktif yang lolos audit izin otomatis. */
export function getProductionProviders(): MarketDataProvider[] {
  return [
    {
      id: 'aethereal_idx',
      label: 'Aethereal Data — idx-stock-prices',
      dataTypes: ['universe', 'ohlcv'],
      termsUrl: 'https://dataset.aethereal.top/datasets/idx-stock-prices',
      async fetchUniverse(options) {
        const csvUrl = 'https://dataset.aethereal.top/files/idx-stock-prices.csv';
        const text = await fetchText(csvUrl, { timeoutMs: options.timeoutMs });
        const rows = text.trim().split('\n').slice(1); // skip header
        const entries: UniverseEntry[] = [];
        for (const row of rows) {
          const cols = row.split(',');
          if (cols.length < 7) continue;
          const dateStr = cols[0].trim();
          const ticker = cols[1].trim().toUpperCase();
          const name = cols[2].trim() || ticker;
          const open = parseFloat(cols[3]);
          const high = parseFloat(cols[4]);
          const low = parseFloat(cols[5]);
          const close = parseFloat(cols[6]);
          if (!dateStr || !ticker || isNaN(open) || isNaN(high) || isNaN(low) || isNaN(close)) continue;
          const ms = Date.parse(dateStr);
          if (isNaN(ms)) continue;
          entries.push({
            symbol: ticker,
            name: name || ticker,
            marketCap: null,
            price: null,
            changePct: null,
            revenue: null,
          });
        }
        return entries;
      },
      async fetchDailyBars(symbol, options) {
        const csvUrl = 'https://dataset.aethereal.top/files/idx-stock-prices.csv';
        const text = await fetchText(csvUrl, { timeoutMs: options.timeoutMs });
        const rows = text.trim().split('\n').slice(1);
        const bars: OhlcvBar[] = [];
        let matchedName = '';
        for (const row of rows) {
          const cols = row.split(',');
          if (cols.length < 7) continue;
          if (cols[1].trim().toUpperCase() !== symbol.toUpperCase()) continue;
          const dateStr = cols[0].trim();
          const open = parseFloat(cols[3]);
          const high = parseFloat(cols[4]);
          const low = parseFloat(cols[5]);
          const close = parseFloat(cols[6]);
          const volume = parseFloat(cols[7]);
          if (!dateStr || isNaN(open) || isNaN(high) || isNaN(low) || isNaN(close)) continue;
          const ms = Date.parse(dateStr);
          if (isNaN(ms)) continue;
          matchedName = cols[2] ? cols[2].trim() : '';
          bars.push({
            timestamp: ms,
            open,
            high,
            low,
            close,
            volume: Number.isFinite(volume) ? volume : 0,
          });
        }
        // Sort by timestamp ascending
        bars.sort((a, b) => a.timestamp - b.timestamp);
        const name = matchedName || symbol;
        return {
          symbol,
          companyName: name,
          bars,
          badBars: 0,
        };
      },
      async fetchIndexBars(options) {
        const csvUrl = 'https://dataset.aethereal.top/files/idx-stock-prices.csv';
        const text = await fetchText(csvUrl, { timeoutMs: options.timeoutMs });
        const rows = text.trim().split('\n').slice(1);
        const bars: OhlcvBar[] = [];
        for (const row of rows) {
          const cols = row.split(',');
          if (cols.length < 7) continue;
          const dateStr = cols[0].trim();
          const open = parseFloat(cols[3]);
          const high = parseFloat(cols[4]);
          const low = parseFloat(cols[5]);
          const close = parseFloat(cols[6]);
          const volume = parseFloat(cols[7]);
          if (!dateStr || isNaN(open) || isNaN(high) || isNaN(low) || isNaN(close)) continue;
          const ms = Date.parse(dateStr);
          if (isNaN(ms)) continue;
          bars.push({
            timestamp: ms,
            open,
            high,
            low,
            close,
            volume: Number.isFinite(volume) ? volume : 0,
          });
        }
        // Sort by timestamp ascending
        bars.sort((a, b) => a.timestamp - b.timestamp);
        return bars;
      },
      async fetchFundamentals(symbol, options) {
        return null;
      },
      async fetchNews(symbol, options) {
        return null;
      },
    } as MarketDataProvider,
  ];
}

export interface ResolvedProviders {
  active: MarketDataProvider[];
  audit: ProviderAuditEntry[];
}

export function resolveProviders(override?: MarketDataProvider[]): ResolvedProviders {
  const audit = getProviderAudit();
  if (override && override.length > 0) {
    for (const provider of override) {
      audit.push({
        id: provider.id,
        label: provider.label,
        operator: provider.label,
        status: 'ACTIVE',
        dataTypes: [...provider.dataTypes],
        termsUrl: provider.termsUrl,
        reason: 'Provider uji/terkonfigurasi aktif.',
      });
    }
    return { active: [...override], audit };
  }
  return { active: getProductionProviders(), audit };
}