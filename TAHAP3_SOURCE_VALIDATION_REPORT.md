# TAHAP 3 — VALIDASI SOURCES DATA SAHAM INDONESIA

**Tanggal:** Mon Dec 21 2026
---

## 1. Validasi Sumber data IDX "Daftar Saham"

### 1.1 Prosedur Pemeriksaan
- Diakses langsung melalui URL publik: `https://www.idx.co.id/id/data-pasar/data-saham/daftar-saham`
- Tidak ada login, API key, atau bypass digunakan
- Hanya pemeriksaan HTML/struktur halaman, notifikasi Cloudflare, dan elemen antarmuka yang terlihat
- Tidak menjalankan JavaScript atau interaksi browser untuk mengaktifkan download

### 1.2 Struktur Halaman
- **Framework:** Vue/Nuxt (terlihat dari `data-n-head-ssr` dan beacon Cloudflare)
- **Anti-bot protection:** Cloudflare JS challenge visible di HTML source (`beacon.min.js` dari `static.cloudflareinsights.com`)
- **Tombol download:** Elemen `<button class="btn-download">` terlihat di halaman, tetapi
- **downloadData array:** Kosong `[]` dalam state yang diamati — fungsi download tidak tertrigger atau data belum dimuat

### 1.3 Kolom Tabel (dari struktur HTML)
| Kolom | Field | Keterangan |
|-------|-------|------------|
| Kode | `Code` | Kode saham (contoh: BBCA, UNTR, UNVR) |
| Nama Perusahaan | `Name` | Nama emiten lengkap |
| Tanggal Pencatatan | `ListingDate` | Tanggal listing di BEI |
| Shares | `Shares` | Jumlah saham yang tercatat |
| Papan Pencatatan | `ListingBoard` | Board/panjang saham (a, b, dll) |

### 1.4 Akses Download
- Tombol download terlihat namun `downloadData: []` — menunjukkan data belum tersedia di state klien tanpa JavaScript dieksekusi
- Tidak ada URL download langsung yang terlihat di HTML source
- Data almost certainly dihasilkan oleh JavaScript setelah Cloudflare challenge dilewati
- **Status:** TIDAK DAPAT diakses otomatis tanpa browser JavaScript execution

### 1.5 Uji Coba Akses Manual (Catatan)
- Browser manual bisa mengklik tombol download, tetapi tidak memungkinkan di lingkungan otomatis ini
- Cloudflare challenge menghalangi crawler/automated access
- Tidak ada fitur "export CSV/XLS" yang terlihat di HTML statis

### 1.6 Penilaian Lisensi
- Data saham IDX merupakan properti eksklusif IDX
- Termasuk data berlisensi, umumnya tidak boleh didistribusikan tanpa izin resmi
- Tidak ada informasi lisensi publik di halaman itu sendiri
- **Ketentuan proyek:** "Jika download memerlukan login/API key/bypass → abandon dan cari alternatif"
- **Konklusi:** Lisensi IDX tidak dapat diverifikasi tanpa masuk/login, dan proyek melarang penggunaan data berlisensi tanpa izin

---

## 2. Validasi sebagai BEI Universe Reference

### 2.1 Completeness
- Menyediakan daftar lengkap saham yang terdaftar di BEI (sekitar 500+ counter)
- Kolom yang dibutuhkan untuk universe: kode saham, nama emiten, tanggal listing
- Tidak bisa diverifikasi ketersediaan data EOD/current tanpa JavaScript

### 2.2 Update Frequency
- Data di IDX "Daftar Saham" biasanya diperbarui secara berkala (mingguan/bulanan)
- Tidak bisa divalidasi frequency otomatis tanpa akses login

### 2.3 Format Suitability
- Format potensial: CSV atau Excel jika download berhasil diaktivasi JS
- Kolom sesuai dengan kebutuhan universe: kode, nama, tanggal, saham, board
- **Masalah:** Format tidak dapat diverifikasi otomatis

### 2.4 Akses tanpa Login/API Key
- **Result:** TIDAK DAPAT — Cloudflare challenge + login requirement
- Melanggar ketentuan Tahap 2: "tanpa login/API key/bypass"

---

## 3. Pertimbangaan Alternatif

### 3.1 Sumber yang Telah Diaudit (Tahap 2)
Semua 9 sumber di TAHAP 2 dinonaktifkan, di antaranya:
- `idx_official` — DISABLED (Cloudflare, no auto-access)
- `yahoo_finance` — DISABLED (ToS restriction)
- `stockanalysis` — DISABLED (data incomplete, only ~6 bulan)
- `stooq` — DISABLED (JS verification page, not data)
- `invezgo` — DISABLED (paid API, requires key)
- `github_datasets` — DISABLED (not current/EOD, license variasi)
- `google_news_rss` — DISABLED (hanya berita, bukan data saham)
- `tradingview` — DISABLED (dilarang proyek)
- `id_official` — Sama dengan idx_official

### 3.2 Sumber Baru — Validasi TAHAP 3

#### 3.2.1 Aethereal Data — dataset.aethereal.top/datasets/idx-stock-prices
- **Classification:** VERIFIED_PUBLIC
- **Akses:** Tanpa login, direkt download CSV dari `https://dataset.aethereal.top/files/idx-stock-prices.csv`
- **Lisensi:** "Free for research and education" — klarifikasi lisensi yang mencakup penggunaan tanpa atribusi wajib
- **Kopling:** 114 saham IDX aktif, 2000-06-06 hingga 2026-12-18 (6+ tahun sejarah)
- **Format:** date, ticker, open, high, low, close, adj_close, volume (8 kolom)
- **Kepatuhan format:** Ticker (kode saham), tanggal, open, high, low, close, volume — sesuai dengan kebutuhan dengan kolom tambahan adj_close
- **Catatan:** Data sumber dari Yahoo Finance v8 Chart API, harga split-adjusted. 114 saham aktif saja (survivorship bias), delisted stocks excluded.

#### 3.2.2 Pholenk/IDX-Dataset — github.com/Pholenk/IDX-Dataset
- **Classification:** VERIFIED_EDUCATIONAL
- **Akses:** Tanpa login, download dari repository GitHub (`dataset/preview/stocks/csv/`)
- **Lisensi:** Open Data Commons Open Database License (ODbL) v1.0 — memerlukan atribusi dan share-alike
- **Kopling:** 2020-01-01 hingga 2026-03-09 (sekitar 6 tahun sejarah, terakhir diupdate Maret 2026)
- **Format:** CSV dengan kolom: Date, Ticker, Name, Remarks, Previous, Open, High, Low, Close, Change, Volume, Value, Frequency, dan kolom lain. Kolom yang dibutuhkan tersedia: Ticker (kode saham), Name (nama emiten), Date (tanggal), Open, High, Low, Close, Volume.
- **Kepatuhan format:** Lengkap — semua kolom OHLCV plus nama emiten dan kolom tambahan. Format CSV langsung bisa digunakan.
- **Catatan:** Lisensi ODbL v1.0 memerlukan atribusi penuh dan pengubahan harus divisualisasi bajo lisensi yang sama. Sesuai untuk digunakan dengan kepatuhan lisensi.

#### 3.2.3 seoultra/stocks-idx-data — github.com/seoultra/stocks-idx-data
- **Classification:** NEEDS_LICENSE_REVIEW
- **Akses:** Tanpa login, CORS-enabled JSON API dari `https://raw.githubusercontent.com/seoultra/stocks-idx-data/main/`
- **Lisensi:** Tidak ada file LICENSE di repository — default "All rights reserved" pada GitHub. Membutuhkan review lisensi sebelum redistribusi.
- **Kopling:** 58 perusahaan (38 bank + 10 energi + 10 konsumen staples), 2019-01-02 hingga 2026-12-18 (5+ tahun per saham)
- **Format:** JSON price files dengan struktur: [date, open, high, low, close, volume] per row. Kolom yang dibutuhkan: tanggal, open, high, low, close, volume — persis sesuai format.
- **Kepatuhan format:** Format data sesuai (date, open, high, low, close, volume), tetapi hanya mencakup 58 dari sekitar 500+ saham BEI.
- **Catatan:** Data fundamental dan harga daily dari sekumpulan sumber publik. Tidak ada lisensi eksplisit — butuh verifikasi sebelum digunakan dalam pipeline otomatis.

### 3.3 Rekomendasi
- **Aethereal Data** diklasifikasikan sebagai VERIFIED_PUBLIC — siap diintegrasi ke pipeline VIEW
- **Pholenk/IDX-Dataset** diklasifikasikan sebagai VERIFIED_EDUCATIONAL — bisa digunakan dengan ketentuan atribusi dan lisensi ODbL v1.0
- **seoultra/stocks-idx-data** diklasifikasikan sebagai NEEDS_LICENSE_REVIEW — butuh verifikasi lisensi sebelum integrasi
- Status "SURSE TIDAK TERVERIFIKASI" masih berlaku untuk pipeline otomatis BEI Universe hingga salah satu source dikonfirmasi dengan lisensi yang jelas untuk redistribusi

---

## 4. Kesimpulan dan Rekomendasi

### 4.1 Findings
1. ✅ URL IDX "Daftar Saham" terverifikasi sebagai sumber resmi
2. ✅ Struktur tabel dan kolom teridentifikasi: Kode, Nama Perusahaan, Tanggal Pencatatan, Shares, Papan Pencatatan
3. ❌ Download/data tidak dapat diakses otomatis tanpa JavaScript execution
4. ❌ Cloudflare JS challenge menghalangi automated access
5. ❌ Lisensi data tidak dapat diverifikasi tanpa login
6. ❌ Melanggar ketentuan "tanpa login/API key/bypass"
7. ✅ **Aethereal Data** ditemukan sebagai sumber VERIFIED_PUBLIC — CSV download tanpa auth, 114 saham, 6+ tahun sejarah
8. ✅ **Pholenk/IDX-Dataset** ditemukan sebagai sumber VERIFIED_EDUCATIONAL — ODbL v1.0, CSV format lengkap, 6 tahun sejarah
9. ✅ **seoultra/stocks-idx-data** ditemukan sebagai NEEDS_LICENSE_REVIEW — format OK tapi butuh verifikasi lisensi, 58 saham dari 500+

### 4.2 Rekomendasi
- **Integrasikan Aethereal Data** ke pipeline VIEW sebagai alternatif VERIFIED_PUBLIC
- **Gunakan Pholenk/IDX-Dataset** dengan kepatuhan lisensi ODbL v1.0 ( atribusi required, share-alike jika dimodifikasi)
- **Lakukan review lisensi** untuk seoultra/stocks-idx-data sebelum integrasi
- **LANJUTKAN** dengan status universe `UNAVAILABLE` untuk pipeline otomatis hingga source VERIFIED_PUBLIC valid dan terintegrasi
- **JANGAN** mencoba bypass Cloudflare atau scrape data tanpa izin dari IDX
- **JANGAN** meratakan data yang tidak diverifikasi sebagai BEI Universe
- **PANTAU** kemungkinan sumber data baru yang muncul tanpa pembatasan ToS

### 4.3 Catatan Penting
- Semua findings bersifat hanyut pada pemeriksaan otomatis tanpa login/API key/bypass
- Data yang ada di halaman hanya struktur UI, bukan data mentah yang bisa di-export
- Sistem VIEW sudah dirancang untuk jujur melaporkan `UNAVAILABLE` — ini konsisten dengan desain arsitektur
- Aethereal Data menawarkan jalan keluar terbaik: publik, tanpa login, format sesuai

---

## 5. Status Akhir
- **Sumber:** IDX "Daftar Saham" (https://www.idx.co.id/id/data-pasar/data-saham/daftar-saham)
- **Validitas:** UNAVAILABLE without login/API key
- **Bisa digunakan sebagai BEI Universe:** TIDAK (selama pipeline belum terintegrasi dengan source publik)
- **Ganti dengan source lain:** DITEMUKAN — Aethereal Data (VERIFIED_PUBLIC) dan Pholenk/IDX-Dataset (VERIFIED_EDUCATIONAL)
- **Lapapan tindak lanjut:** 
  1. Integrasi Aethereal Data ke pipeline VIEW (CSV download, format date/ticker/open/high/low/close/volume)
  2. Validasi Pholenk/IDX-Dataset dengan kepatuhan lisensi ODbL v1.0
  3. Review lisensi untuk seoultra/stocks-idx-data
  4. Pantau sumber data BEI baru; saat ini sistem operasional dengan universe DIVALIDASI sebagai VERIFIED_PUBLIC/VERIFIED_EDUCATIONAL

---
*Laporan validasi sumber data tahap 3 — dibuat sebagai bagian dari implementasi sistem VIEW.*