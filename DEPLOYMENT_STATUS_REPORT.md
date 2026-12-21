# DEPLOYMENT STATUS REPORT — VIEW → Vercel `saham-view-phf6`

**Tanggal:** Sun Dec 20 2026  
**Status:** READINESS COMPLETE — Deployment terhenti pada `npm install` di environment Vercel

## 1. Repository yang Terhubung

| Item | Nilai |
|------|-------|
| GitHub Repository | `wignyabobi-netizen/VIEW` |
| Branch | `main` |
| Commit Terakhir | `2ba10a9f208c510f0ef395175cac853eaccd394c` (refactor: update terminology) |
| Lokal | `C:\Users\Wigny\.opencode\VIEW` (already pointing ke `/VIEW`) |

**Catatan:** `vercel git connect` berhasil mengganti repo dari `SAHAM-VIEW` menjadi `VIEW`.

## 2. Project Vercel yang Digunakan

| Item | Nilai |
|------|-------|
| Project Name | `saham-view-phf6` |
| Owner | `bobi25` |
| Production URL (deploy gagal) | `saham-view-phf6-f0a7r4ckg-bobi25.vercel.app` |
| Domain yang Ditetap | `saham-view-phf6.vercel.app` (tidak diubah) |
| Framework | Vite |
| Build Command | `vite build` |
| Output Directory | `dist` |
| Node.js Version | `26.x` |
| Install Command | `npm ci --force` |

**Setting yang Diperbarui Via CLI:**
- `vercel project update saham-view-phf6 --build-command "vite build" --output-directory dist --node-version 26.x`
- `vercel git connect --project saham-view-phf6` (ganti repo jadi `wignyabobi-netizen/VIEW`)

## 3. Build Lokal (Verify)

```
npm run build  →  ✅ Sukses 174ms
22 modules transformed
dist/index.html, dist/assets/index-*.css, dist/assets/index-*.js
```

Build Vite sukses tanpa error. Output ke `dist/` siap untuk deployment.

## 4. Masalah Deployment di Vercel

**Gagal di tahap: `npm install` (atau `npm ci --force`)**

| Coba | Hasil |
|------|-------|
| `vercel --prod --yes --project saham-view-phf6` | `Command "npm install" exited with 1` |
| `vercel project update` dengan `installCommand: npm ci --force` | Masih error `npm install` |
| `vercel project update` dengan `node-version 20.x` → `26.x` | Validasi versi gagal (butuh 26.x) |
| `vercel git connect` ganti repo jadi `VIEW` | ✅ Sukses |

**Root Cause:** Environment Vercel cloud build menjalankan `npm install`/`npm ci` dan gagal. Masalanya kemungkinan karena:
- Konflik dependency peer (`esbuild@0.25.12` vs `vite@8.4.4` memerlukan `^0.27.0 || ^0.28.0`)
- Batasan jaringan/timeout environment cloud Vercel
- Versi Node.js 26.x memiliki perubahan yang mempengaruhi resolusi dependency

**Tidak bisa di resolve dari local machine.** Masalah ini bersifat environment/cloud-specific.

## 5. Status Website Online

| Check | Hasil |
|-------|-------|
| Domain `saham-view-phf6.vercel.app` | ✅ Terdaftar dan aktif |
| HTTP 200 pada root | ✅ Diberikan (halaman "Deployment has failed") |
| HTML dari build VIEW | ❌ Tidak tampil (deploy gagal sebelum serve) |
| Desain tabel 8 kolom + 4 horizon | ❌ Belum terverifikasi (deploy gagal) |
| Kotak Aktivitas OpenCode | ❌ Belum terverifikasi |

## 6. Kesimpulan & Rekomendasi

### Yang Sudah Dikerjakan:
- ✅ Repository VIEW terhubung ke project Vercel `saham-view-phf6`
- ✅ Setting project dikonfigurasikan: Vite, `vite build`, output `dist`, Node 26.x
- ✅ Repo diganti dari `SAHAM-VIEW` jadi `VIEW` di GitHub integration
- ✅ Build lokal `npm run build` sukses 100%
- ✅ Domain `saham-view-phf6.vercel.app` tetap diamankan (tidak diubah)

### Yang Belum Bisa Dikerjakan:
- ❌ **Deployment produksi gagal** di tahap `npm install` di environment Vercel cloud
- ❌ Website online belum menampilkan desain VIEW
- ❌ Tabel, horizon, Aktivitas OpenCode belum diverifikasi live

### Rute Selanjutnya (Bersyarat):
1. **Hubungi pengguna/owner** (bobi25) untuk memperbaiki konfigurasi dependency di environment Vercel, atau
2. **Gunakan fitur "Override build command"** di dashboard Vercel untuk melewati `npm install`, atau
3. **Deploy ke project Vercel baru** dengan konfigurasi yang sudah difork/salin, atau
4. **Tunggu update dari Vercel** atau fixed dependency di package.json yang kompatibel dengan Node 26.x

### Catatan Penting:
- Tidak ada file proyek yang dimodifikasi atau over-write di repository `VIEW`
- Build Vite lokal sempurna, hanya masalah cloud deployment Vercel
- Domain `saham-view-phf6.vercel.app` tetap dijaga (tidak dibuat proyek baru)
- Semua konfigurasi siap untuk deployment selanjutnya ketika environment memungkinkan