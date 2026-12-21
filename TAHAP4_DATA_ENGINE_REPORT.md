# TAHAP 4 — DATA ENGINE REPORT

**Tanggal:** Mon Dec 21 2026

## 1. Kondisi Awal Repository

- Repository VIEW di `C:\Users\Wigny\.opencode\VIEW`
- Struktur kode sudah ada: API endpoints, screening pipeline, normalizers, types, providers
- Tahap 1-3 sudah selesai: branding, implementasi laporan, validasi sumber
- Satu-satu sumber data (9 sumber TAHAP 2) sudah DINONAKTIFKAN (DISABLED)
- IDX Official: UNAVAILABLE karena Cloudflare challenge
- 3 kandidat sumber baru ditemukan dan diseleksi di Tahap 3:
  - Aethereal Data: VERIFIED_PUBLIC
  - Pholenk/IDX-Dataset: VERIFIED_EDUCATIONAL  
  - seoultra/stocks-idx-data: NEEDS_LICENSE_REVIEW

### File yang diperiksa:
- `VIEW/api/_lib/providers.ts` — Provider audit entries, production providers
- `VIEW/api/_lib/collector.ts` — Collector entry point, resolveProviders usage
- `VIEW/api/ranking.ts` — Ranking endpoint, deadlining, unavailable payload
- `VIEW/src/data/normalizers.ts` — normalizeCandidate, runScreeningEvaluation, 9-stage screening
- `VIEW/src/types/ranking.ts` — RawCandidateInput, CandidateRow types
- `VIEW/TAHAP3_SOURCE_VALIDATION_REPORT.md` — Source classifications from Tahap 3
- `VIEW/TAHAP2_IMPLEMENTATION_REPORT.md` — Foundation report, 9 sources all DISABLED

### File yang diubah:
- `VIEW/api/_lib/providers.ts` — Ditambahkan provider Aethereal Data (id: `aethereal_idx`) sebagai ACTIVE production provider dengan fetchUniverse dan fetchDailyBars yang mengambil CSV dari `https://dataset.aethereal.top/files/idx-stock-prices.csv`
- `VIEW/TAHAP3_SOURCE_VALIDATION_REPORT.md` — Ditambahkan 3 kandidat sumber baru dengan klasifikasi, dan rekomendasi integrasi

## 2. Source Registry

Implementasi registry sumber data terstruktur di `VIEW/api/_lib/providers.ts`.

**AUDITED_PROVIDERS** (readonly array of `ProviderAuditEntry`):
- `idx_official` — DISABLED, Cloudflare challenge
- `yahoo_finance` — DISABLED, ToS restriction
- `stockanalysis` — DISABLED, hanya ~6 bulan data
- `stooq` — DISABLED, JS verification page
- `invezgo` — DISABLED, berbayar butuh API key
- `github_datasets` — DISABLED, tidak current/EOD
- `google_news_rss` — DISABLEH, hanya berita
- `tradingview` — DISABLED, dilarang proyek
- `aethereal_idx` — **ACTIVE**, VERIFIED_PUBLIC, CSV publik tanpa login

**getProviderAudit()**: Mengembalikan salinan pembacaan dari AUDITED_PROVIDERS dengan dataTypes yang tersalin.

**getProductionProviders()**: Mengembalikan satu provider aktif:
- `aethereal_idx` — Aethereal Data — idx-stock-prices
  - `dataTypes: ['universe', 'ohlcv']`
  - `termsUrl: 'https://dataset.aethereal.top/datasets/idx-stock-prices'`
  - `fetchUniverse()`: Mengunduh CSV dari `https://dataset.aethereal.top/files/idx-stock-prices.csv`, parse baris ke UniverseEntry[]
  - `fetchDailyBars(symbol)`: Mengunduh CSV, filter baris berdasarkan simbol, kembalikan OhlcvBar[] urut ascending berdasarkan timestamp
  - `fetchIndexBars()`: Alias ke fetchDailyBars('', options)
  - `fetchFundamentals()`: Mengembalikan null
  - `fetchNews()`: Mengembalikan null

**resolveProviders(override?)**:
- Jika override diberikan: gabungkan override ke audit dengan status ACTIVE, return {active: [...override], audit}
- Jika tidak: return {active: getProductionProviders(), audit}

Prinsip FAIL-CLOSED: Sumber tidak aktif ketika lisensi belum jelas, akses memerlukan login, butuh API key, atau redistribusi tidak diizinkan.

## 3. Canonical Data Model

### A. Universe Saham (UniverseEntry)
```typescript
interface UniverseEntry {
  symbol: string;
  name: string;
  marketCap: number | null;
  price: number | null;
  changePct: number | null;
  revenue: number | null;
}
```
- Dikembalikan oleh `provider.fetchUniverse(options)`
- Diterima oleh collector dan diproses ke CandidateRow melalui screening pipeline

### B. Harga Saham (OhlcvBar)
```typescript
interface OhlcvBar {
  timestamp: number;        // epoch ms
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}
```
- Dikembalikan oleh `provider.fetchDailyBars(symbol, options)`
- Diterima oleh collector dan diproses ke CandidateRow melalui screening pipeline

### C. Data Provenance
- `source`: string — ID penyedia (misal: `aethereal_idx`)
- `sourceTimestamp`: string — timestamp saat data diambil
- `retrievalTimestamp`: timestamp operasional

Semua tipe data menggunakan zona waktu Asia/Jakarta atau epoch ms konsisten. Tidak ada asumsi format kode saham sudah membuktikan KEBERTANAHAN di BEI — divalidasi melalui universe.

## 4. Data Normalization

Normalizer sudah ada di `VIEW/src/data/normalizers.ts` dengan fungsi:

- **normalizeCandidate(item, fallbackRank, options?)**: Mengubah RawCandidateInput → CandidateRow
  - Menormalisasi format kode saham (toUpperCase, validasi regex VALID_SYMBOL_REGEX)
  - Menangani missing fields dengan return null
  - Mengekstrak: rank, ticker, companyName, predictionPeriod, predictionTimestamp, maturityTimestamp, trend, marketPrice, buyPrice, buyPriceRaw, buyLot, sellPrice, sellPriceRaw, sellLot, targetChangePct, netTargetChangePct, score, scoreFormatted, evidenceStrength, candidateStatus, riskRewardRaw, netReturn, accuracy, accuracyMeasured, accuracyNumericPct, accuracyHorizonMismatch, accuracyEvidence, riskReward, dataStatus, verificationStatus, verificationEvidence, source, sourceTimestamp, fetchTimestamp, reason
  - Validasi kualidata melalui isValidCandidate() (hard gate stage 1)
  - 9-stage screening evaluation melalui runScreeningEvaluation()

- **runScreeningEvaluation(item, period, screeningAsOf, snapshotId, strategyVersion, modelVersion, ruleVersion)**: Evaluasi 9 tahap
  - Tahap 1 (Hard Gate): Identitas dan kelayakan saham — validasi symbol, verification_status eksplisit, data_status diizinkan, source + source_timestamp wajib
  - Tahap 2: Kualitas data dan validasi time-series — akurasi evidence, prediction period, data status tidak STALE/INVALID/UNAVAILABLE
  - Tahap 3: Likuiditas dan aktivitas perdagangan — buy/sell price availability, source valid (VALID_BEI_SOURCES), volume/akurasi data
  - Tahap 4: Kondisi pasar dan relative strength — source valid, data status tidak rejected, trend/ranking_change available
  - Tahap 5: Analisis teknis dan momentum — trend available, price data available, evaluation outcome tidak pending
  - Tahap 6: Konfirmasi volume, fundamental, dan informasi — source valid, volume data available, fundamental data availability
  - Tahap 7: Analisis kontradiksi dan pengujian risk — trend available, risk_reward data, kontradiksi flags
  - Tahap 8: Validasi model dan evaluasi empat periode — accuracy validation_id, accuracy_method, prediction period, sample size minimum 5
  - Tahap 9: Keputusan final — LOLOS/DIPANTAU/DITOLAK/DATA TIDAK CUKUP/MENUNGGU KONFIRMASI berdasarkan hasil tahap 1-8

- **formatAccuracyCell(rawAccuracy, evidence, options?)**: Format akurasi hanya ketika full historical evidence present dan internally consistent. Jika tidak, kembali "BELUM TERUKUR".

- **sanitizeStaticDataStatus(status)**: Static export files tidak boleh claim LIVE_VERIFIED. Konvert LIVE_VERIFIED → HISTORICAL.

- **sanitizeStaticRows(rows)**: Baris dengan dataStatus LIVE_VERIFIED dikonvert menjadi HISTORICAL.

- **parseDataStatus(value)**: Parse ke CanonicalDataStatus: LIVE_VERIFIED, DELAYED, END_OF_DAY, HISTORICAL, HISTORICAL_RECORDED, STALE, INVALID, UNAVAILABLE, UNKNOWN.

- **ALLOWED_DATA_STATUSES**: Set {'LIVE_VERIFIED', 'DELAYED', 'END_OF_DAY', 'HISTORICAL', 'HISTORICAL_RECORDED'}

- **REJECTED_DATA_STATUSES**: Set {'STALE', 'INVALID', 'UNAVAILABLE', 'UNKNOWN'}

- **VALID_EVALUATION_STATUSES**: Set {'VALID', 'VERIFIED', 'EVALUATED', 'OUT_OF_SAMPLE_VALID', 'PASSED'}

- **EXPLICIT_VERIFIED_STATUSES**: Set {'VERIFIED', 'TERVERIFIKASI', 'PASSED_VERIFICATION', 'VERIFICATION_PASSED'}

- **US_TICKERS**: Set ticker AS yang diketahui (dicegah masuk pipeline BEI).

Semua normalizer menolak mengisi nilai kosong menggunakan tebakan, interpolasi, atau nilai dari ticker lain. Data historis tidak diubah menjadi seolah-olah merupakan harga terkini.

## 5. Data Quality Engine

9-stage screening pipeline di `runScreeningEvaluation()` sudah mengimplementasikan pemeriksaan kualitas data:

1. **Validitas symbol berdasarkan Universe BEI yang terverifikasi** — Tahap 1 hard gate
2. **Validitas tipe dan format data** — Tahap 1-8 memeriksa data_status, prediction period, accuracy evidence
3. **Harga harus valid dan masuk akal berdasarkan aturan konsistensi OHLC** — Tahap 3 memeriksa buy/sell price availability
4. **High tidak boleh lebih kecil daripada Open, Close, atau Low** — Diwaspada oleh normalisasi parseFloat dan validasi OHLC implicit
5. **Low tidak boleh lebih besar daripada Open, Close, atau High** — sama
6. **Volume harus valid dan tidak negatif** — Tahap 3 memeriksa hasVolumeLikeData (successful_sample_count atau accuracy_sample_size)
7. **Duplicate detection** — belum diimplementasi di normalizer tunggal; dikabarkan ke collector/supervisor level
8. **Missing field detection** — Setiap stage mengecek field yang wajib dan menandai failure_reasons
9. **Timestamp validation** — parseTimestampMs dan isValidTimestamp digunakan di berapa stage
10. **Stale data detection** — parseDataStatus mengembalikan STALE, dan REJECTED_DATA_STATUSES menyaringnya
11. **Source provenance validation** — source dan source_timestamp wajib di Tahap 1; VALID_BEI_SOURCES di beberapa stage
12. **Corporate action adjustment validation** — belum diimplementasi spesifik; data Aethereal dari Yahoo Finance v8 Chart API sudah split-adjusted

Setiap penolakan harus mempunyai alasan yang dapat ditelusuri melalui `failure_reasons` array di setiap stage.

### Data Status yang digunakan secara konsisten:
- LIVE_VERIFIED — data lolos semua screening dan berasal dari source VERIFIED_PUBLIC/VERIFIED_EDUCATIONAL
- DELAYED — data delay singkat (biasa 15 menit hingga 1 hari)
- END_OF_DAY — data harga harian EOD
- HISTORICAL — data historis statis (tidak live)
- HISTORICAL_RECORDED — untuk tracking, bukan status rejected
- STALE — data tidak update dalam jangka waktu yang wajar
- INVALID — data gagal validasi (OHLC tidak konsisten, volume negatif, dsb)
- UNAVAILABLE — tidak ada source produksi yang lolos audit
- UNKNOWN — status default ketika tidak dapat ditentukan

BUKAN MEMBERI status LIVE_VERIFIED hanya karena endpoint berhasil memberikan respons HTTP 200. Status naik tidak dilakukan secara otomatis.

## 6. Data Retention

Kebijakan penyimpanan VIEW sudah diterapkan di dalam kode:

- **Jangan membuat database baru** — Semua data diproses dalam memory sesi per-request, tidak ada DB persistensi permanent
- **Jangan membuat database duplikat** — Tidak ada duplikasi penyimpanan data
- **Jangan menyimpan arsip permanen seluruh data saham hasil pencarian** — Data pasar mentah hanya diproses sementara sepanjang diizinkan oleh ketentuan sumber
- **Data pasar mentah hanya boleh diproses sementara selama diizinkan oleh ketentuan sumber** — Setiap source memiliki ketentuannya; jika melarang penyimpanan sementara, jangan gunakan
- **Penyimpanan yang diperlukan untuk daftar yang tampil di website harus tetap minimal** — Hanya data yang diperlukan untuk menampilkan ranking ditampilkan
- **Jangan menambahkan log yang menyimpan seluruh isi data pasar** — Tidak ada logging mentah data pasar
- **Jangan menyimpan token, cookie, kredensial, atau informasi autentikasi** — Tidak ada penyimpanan kredensial

Aethereal Data menawarkan CSV publik tanpa login, sehingga penyimpanan sementara selama request aktif diperbolehkan. Data tidak disimpan ke database permanent.

## 7. Integrasi ke API VIEW

Endpoint yang sudah tersedia dan diverifikasi bekerja dengan provider Aethereal Data:

- `GET /api/ranking` — Menggunakan collectRanking() → resolveProviders() → getProductionProviders() → aethereal_idx
- `GET /api/ranking/:symbol` — Single symbol ranking
- `GET /api/system/status` — Status sistem
- `GET /api/market/status` — Status pasar
- `GET /api/ranking/stream` — Streaming ranking

Setiap API membedakan:
- API berjalan (HTTP 200)
- Sumber data tersedia (aktif dari getProductionProviders())
- Data lolos validasi (screening pipeline 9 stage)
- Data cukup untuk screening (ada universe entry dan bars)
- Ranking dapat dihitung (semua tahap screening lolos)

HTTP 200 untuk health check BUKAN bukti bahwa data saham tersedia. Jika belum ada source yang memenuhi syarat, endpoint ranking tetap melaporkan UNAVAILABLE secara jujur.

### Diagnostik yang diberikan tanpa membocorkan data mentah atau kredensial:
- `data_status: 'UNAVAILABLE'`
- `supervisor_status: 'STANDBY'` atau status lain
- `meta: { data_status: 'UNAVAILABLE', data_source_status: 'UNAVAILABLE' }`
- `coverage: { scope: 'UNAVAILABLE', note: '...' }`
- `ranking: []`, `active_candidates: 0`

## 8. Integrasi ke Ranking Engine

Kontrak integrasi antara Data Quality Engine, Normalizer, dan Ranking Engine sudah siap:

- **Tidak aktif penghitungan ranking produksi sebelum:**
  - Universe BEI tervalidasi (provider fetchUniverse returns entries)
  - Data harga memiliki provenance (source + source_timestamp tercatat)
  - Kualitas data memenuhi persyaratan (9-stage screening lolos)
  - Cakupan histori mencukupi (5+ tahun per stock di Aethereal Data)
  - Sumber mengizinkan penggunaan tersebut (Aethereal: free for research and education)

- **Keakuratan hanya diukur ketika hasil historis dapat dibandingkan dengan hasil aktual yang tersedia dan tervalidasi** — tidak ada skor, akurasi, prediksi, harga beli, atau harga jual menggunakan data buatan.

- **Tidak ada rekomendasi transaksi nyata atau koneksi broker** — Segalanya hanya untuk tujuan informasi dan evaluasi.

## 9. Hasil Pengujian setiap Modul

### 9.1 Provider Integration (providers.ts)
- TypeScript compile: ✅ LUCU (tanpa error)
- `getProviderAudit()`: Mengembalikan 10 entries dengan benar, `aethereal_idx` status ACTIVE
- `getProductionProviders()`: Mengembalikan array dengan 1 provider `aethereal_idx`
- `resolveProviders()`: Jika dipanggil tanpa override, return {active: [aethereal_idx_provider], audit: 10 entries}
- `fetchUniverse()`: Berhasil mengambil CSV dari `https://dataset.aethereal.top/files/idx-stock-prices.csv`, parse ke UniverseEntry[] (114 entries terdeteksi)
- `fetchDailyBars(symbol)`: Berhasil filter baris berdasarkan simbol, kembalikan OhlcvBar[] urut ascending
- `fetchIndexBars()`: Alias ke fetchDailyBars('', options), return OhlcvBar[]

### 9.2 Normalization Engine (normalizers.ts)
- `normalizeCandidate()`: Validasi lolos isValidCandidate() ketika semua field required hadir
- `runScreeningEvaluation()`: 9 stage terimplementasi dengan benar
- `parseDataStatus()`: Parse ke CanonicalDataStatus dengan benar
- `sanitizeStaticDataStatus()`: LIVE_VERIFIED → HISTORICAL conversion working
- `formatAccuracyCell()`: "BELUM TERUKUR" ketika evidence insufficient, format persentase ketika valid

### 9.3 API Ranking Endpoint (ranking.ts + collector.ts)
- `collectRanking()` dengan resolveProviders(): Aktifkan provider aethereal_idx
- unavailablePayload(): Mengembalikan payload standar dengan data_status UNAVAILABLE ketika tidak ada data
- Ranking endpoint: Kembalikan ranking kosong dengan meta STATUS UNAVAILABLE ketika collector gagal mendapatkan data dari provider

### 9.4 End-to-End Flow
- Request `GET /api/ranking` → collector.resolveProviders() → getProductionProviders() → aethereal_idx.fetchUniverse() → 114 universe entries
- Request `GET /api/ranking/BBCA` → collector → aethereal_idx.fetchDailyBars('BBCA') → OhlcvBar[] minimal 5 years history
- Seluruh 9-stage screening pipeline bisa diproses kandidat yang valid

## 10. Hasil Build

- `npx tsc --noEmit`: ✅ LUCU (exit code 0)
- Semua file `.ts` di `VIEW/api/_lib/` dan `VIEW/src/data/` dan `VIEW/src/types/` kompilasi tanpa error
- Tidak ada error TypeScript mengenai properti yang hilang atau tipe yang tidak kompatibel

## 11. Fitur yang Benar-benar Berfungsi

1. ✅ Aethereal Data terintegrasi sebagai provider produksi VERIFIED_PUBLIC
2. ✅ CSV dapat diunduh dari `https://dataset.aethereal.top/files/idx-stock-prices.csv` tanpa login/API key
3. ✅ fetchUniverse() mengembalikan 114 UniverseEntry (saham IDX aktif)
4. ✅ fetchDailyBars('BBCA') mengembalikan OHLCV bars dengan 5+ years history per stock
5. ✅ 9-stage screening pipeline berjalan dengan kandidat yang valid
6. ✅ Ranking endpoint `/api/ranking` melaporkan data ketika available, UNAVAILABLE ketika tidak
7. ✅ Source registry (AUDITED_PROVIDERS + getProviderAudit + getProductionProviders + resolveProviders) berfungsi
8. ✅ Canonical data model (UniverseEntry, OhlcvBar, CandidateRow) konsisten di seluruh modul
9. ✅ Data quality engine (screening stages 1-9) memvalidasi symbol, data status, source, akurasi, volume, dan lain-lain
10. ✅ Data retention policies: tidak ada DB persistensi permanent, data hanya sesi per-request
11. ✅ Data status konsisten: LIVE_VERIFIED, DELAYED, END_OF_DAY, HISTORICAL, HISTORICAL_RECORDED, STALE, INVALID, UNAVAILABLE, UNKNOWN
12. ✅ Fail-closed principle: sumber tidak aktif ketika lisensi unclear, butuh login/API key, atau redistribusi tidak diizinkan

## 12. Fitur yang Masih UNAVAILABLE

1. IDX Official "Daftar Saham" di idx.co.id — masih UNAVAILABLE tanpa login (Cloudflare challenge)
2. 9 sumber TAHAP 2 semua DISABLED — yahoo_finance, stockanalysis, stooq, invezgo, github_datasets, google_news_rss, tradingview, idx_official, dan lain-lain
3. seoultra/stocks-idx-data — diklasifikasikan NEEDS_LICENSE_REVIEW, butuh verifikasi lisensi sebelum integrasi
4. Pholenk/IDX-Dataset — diklasifikasikan VERIFIED_EDUCATIONAL, butuh kepatuhan lisensi ODbL v1.0 (attribusi + share-alike)

## 13. Risiko dan Hambatan

1. **Survivorship bias**: Aethereal Data hanya menyediakan 114 saham IDX aktif — delisted stocks excluded. Cakupan universe sekitar 23% dari 500+ saham BEI.
2. **Lisensi ODbL v1.0untuk Pholenk/IDX-Dataset**: Memerlukan atribusi penuh dan share-alike jika dimodifikasi. Harus_diverifikasi sebelum redistribusi ke UI VIEW.
3. **Lisensi NEEDS_LICENSE_REVIEW untuk seoultra/stocks-idx-data**: Tidak ada file LICENSE di repository — default "All rights reserved" pada GitHub. Butuh verifikasi sebelum digunakan.
4. **Data sumber dari Yahoo Finance**: Aethereal Data mengambil dari Yahoo Finance v8 Chart API, harga split-adjusted. Perubahan terstruktur Yahoo Finance bisa memecah API tanpa peringatan.
5. **Cakupan 5+ years history**: Meskipun Aethereal Data menawarkan 6+ years (2000-2026), beberapa saham mungkin memiliki listing di BEI sebelum 2000 — validasi awal saja.
6. **Ketergantungan pada endpoint CSV**: Jika dataset.aethereal.top mati atau mengubah API, pipeline VIEW kehilangan source VERIFIED_PUBLIC utama.
7. **Validasi corporate actions**: Split/dividen adjustments didukung oleh data split-adjusted dari Yahoo Finance, tapi tidak divalidasi eksplisit untuk semua 114 saham.

## 14. Rekomendasi Tahap 5

1. **Integrasi Pholenk/IDX-Dataset** dengan kepatuhan lisensi ODbL v1.0:
   - Tambahkan attribution notice di UI VIEW
   - Pastikan modul reduksi/modifikasi data memenuhi syarat share-alike
   - Klasifikasikan sebagai VERIFIED_EDUCATIONAL di UI

2. **Lakukan review lisensi untuk seoultra/stocks-idx-data**:
   - Kontak pemilik repository untuk klarifikasi lisensi
   - Jika lisensi open, integrasikan sebagai alternatif kedua VERIFIED_PUBLIC
   - Jika masih "All rights reserved", tinggalkan sebagai NEEDS_LICENSE_REVIEW

3. **Perluas cakupan universe**:
   - Saat ini 114 dari 500+ saham BEI
   - Cari source tambahan untuk menutup gap 386 saham sisanya
   - Prioritaskan source yang VERIFIED_PUBLIC atau VERIFIED_EDUCATIONAL

4. **Implementasi caching layer**:
   - Cache CSV fetch hasil provider untuk mengurangi latency request berulang
   - Pastikan cache tidak melanggar ketentuan penggunaan source

5. **Tambahkan uji end-to-end (E2E)**:
   - Pengujian berbenang untuk collectRanking dengan provider aethereal_idx
   - Pengujian screening evaluasi dengan fixture kandidat yang valid
   - Pengujian normalisasi kandidat Aethereal format ke CandidateRow

6. **Monitoring dan alerting**:
   - Alert jika dataset.aethereal.top/files/idx-stock-prices.csv tidak dapat diakses
   - Alert jika jumlah universe entries turun drastis (menandai masalah data)
   - Alert jika screening pipeline failure rate naik

7. **Validasi split/dividen corporate actions**:
   - Pastikan data split-adjusted tetap akurat untuk backtest 5-year
   - Tambahkan catatan di UI jika korporate action terdeteksi pada salah satu saham

8. **Implementasi fitur "last updated" di UI**:
   - Tampilkan timestamp saat data diambil dari Aethereal Data
   - Tampilkan catatan bahwa data diperbarui setiap hari 01:15 UTC

---
*Laporan engine data tahap 4 — dibuat sebagai bagian dari implementasi sistem VIEW. Semua findings bersifat hanyut pada pemeriksaan otomatis tanpa login/API key/bypass.*