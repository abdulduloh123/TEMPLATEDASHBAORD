# AGENTS.md — Instruksi Wajib untuk AI Coding Agent

1. **Cek Status Onboarding Terlebih Dahulu:**
   - Sebelum menulis kode atau mengubah file apa pun, periksa `brand.config.json`.
   - Jika masih ditemukan placeholder berformat `{{...}}` (seperti `{{BRAND_NAME}}`), **WAJIB baca dan jalankan seluruh protokol di `AI_ONBOARDING.md` secara berurutan (Fase 1 → Fase 2 → Fase 3 → Fase 4)**.
   - Jangan melompati **Fase 1 (Wawancara Interaktif)** dan jangan melompati **Fase 4 (Tutorial Setup Mendalam)** kepada pengguna.

2. **Fokus Scope Project:**
   - Project ini adalah **Internal Dashboard & Business Logic System** (Login → Dashboard Admin & Staff), bukan website landing page publik.
   - Jangan membuat halaman landing/marketing publik kecuali pengguna secara eksplisit memintanya.

3. **Keamanan & Kebersihan:**
   - Jangan pernah menuliskan API key, service account private key, nomor WA asli, atau kredensial produksi langsung di source code. Gunakan `.env` (lokal/Vercel) untuk rahasia dan `brand.config.json` untuk konfigurasi brand.
   - Aset lama di `assets/sample/` hanya untuk referensi visual — jangan diimpor ke kode produksi.

4. **Verifikasi Wajib Setelah Perubahan:**
   - Jalankan `npm run build` (`tsc -b && vite build`) dan pastikan lulus tanpa error sebelum menyerahkan hasil ke pengguna.
