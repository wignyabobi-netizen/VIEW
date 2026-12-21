# Audit TAHAP 7 — Batch Test Preparation

**Status**: Menunggu hasil batch test (collectRanking tanpa symbol parameter)
**Waktu Mulai**: 2026-12-21

## Persiapan Audit Selama Menunggu

Sedang menunggu batch test untuk 114 simbol. Berikut catatan audit yang akan saya lakukan setelah test selesai:

### 1. Distribusi Candidate Status

Setelah batch test selesai, saya akan menghitung distribusi status untuk setiap horizon:

| Status | Keterangan |
|--------|------------|
| AKTIF (LOLOS) | Lolos 9 tahap screening, eligible ranking |
| TIDAK AKTIF (DITOLAK) | Ditolak di salah satu dari 9 tahap |
| INSUFFICIENT_DATA | Data historis atau indikator tidak lengkap |
| INVALID | Format simbol salah, data tidak tersedia |
| ERROR | Timeout, provider gagal, kesalahan sistem |

### 2. Score Distribution

Akan diverifikasi sebaran score dari formula `(passing_stages / 7) × 100`:
- score = 100: semua stages 1-7 lolos
- score = 85: 6 dari 7 stages lolos
- score = 71: 5 dari 7 stages lolos
- dst...

### 3. Rejection Reason Analysis

Top rejection reasons per horizon akan saya catat:
- Stage 1: Symbol format, US ticker banned
- Stage 2: Insufficient bars, high<low OHLCV
- Stage 3: Volume unavailable
- Stage 4: Index below SMA20, rs NaN/Infinity
- Stage 5: Technical indicators unavailable
- Stage 6: Fundamentals/news validation
- Stage 7: Risk/reward, volatility thresholds
- Stage 8: Backtest accuracy < 0.1, insufficient sample

### 4. Ranking Distribution

Setelah mendapat daftar kandidat per horizon, saya akan verifikasi:
- Setiap horizon ranking independen
- Sorting: score → accuracy → risk_reward → symbol
- Tidak ada hardcoded rank
- Same symbol bisa muncul di semua 4 ranking dengan rank berbeda

### 5. Evidence Strength Distribution

Akan diverifikasi klasifikasi KUAT/SEDANG:
- KUAT: sampleSize >= minSamples*2 AND accuracy >= 0.6
- SEDANG: otherwise
- Per horizon sample size berbeda (1D: 1891, 1W: 1889, 1M: 468, 1Y: 40)

### 6. RS Value Distribution

Verifikasi nilai RS:
- Positive RS values range
- Negative RS values (sudah fix Stage 4)
- RS NaN/Infinity count (seharusnya 0 setelah fix)
- RS sebagai faktor risiko dalam output

---

**Catatan Penting**: Jika batch test timeout atau gagal, saya akan melaporkan:
- Berapa simbol yang sudah terproses sebelum timeout
- Stage mana yang menjadi bottleneck
- Rejection reasons yang paling umum
- Apa yang perlu dioptimalkan untuk batch processing selanjutnya

Saat ini: Menunggu hasil batch test...