# AI_ONBOARDING.md — Panduan Setup Otomatis White-Label Dashboard

> **INSTRUKSI WAJIB UNTUK AI AGENT:**
> File ini adalah protokol resmi untuk men-setup project **White-Label Internal Sales, Commission, CRM & Marketing Dashboard** ini untuk brand baru.
> Jika `brand.config.json` atau `.env.example` masih berisi placeholder `{{...}}`, **JANGAN LANGSUNG CODING ATAU MENGUBAH FILE**.
> Kamu **WAJIB** menjalankan 4 fase di bawah ini secara berurutan dari **Fase 1 → Fase 2 → Fase 3 → Fase 4**.

---

## FASE 1: WAWANCARA INTERAKTIF (WAJIB SEBELUM CODING)

Tanyakan kepada pengguna secara terstruktur (boleh sekaligus dalam daftar bernomor yang rapi atau bertahap per kelompok) dan tunggu jawaban pengguna sebelum mengedit kode:

### 1A. Identitas Brand, Niche & Gaya Bahasa
1. **Nama Brand** (lengkap & singkatan, misal: `Acme Digital` / `ACME`).
2. **Niche / Jenis Bisnis & Target Audiens** (misal: agensi jasa, produk digital, kursus online, properti, FMCG).
3. **Domain Production** (misal: `dashboard.brandbaru.com`, jika sudah ada).
4. **Gaya Bahasa (Tone of Voice)** untuk label UI, nota, dan template follow-up WhatsApp (formal, santai-profesional, ramah/CS).

### 1B. Visual, Warna, Tipografi & Aset
1. **Warna Utama (`primaryColor`) & Warna Aksen (`accentColor`)** dalam format HEX (contoh: `#1e3a8a` & `#fbbf24`).
2. **Font Utama (`fontFamily`)** dari Google Fonts (contoh: `Inter`, `Plus Jakarta Sans`, `Poppins`).
3. **Logo / Favicon** (apakah user sudah punya file logo/favicon untuk ditaruh di `public/favicon.svg`, atau pakai default dulu; aset referensi lama ada di `assets/sample/`).

### 1C. Struktur Produk, Invoice & Logic Bisnis
1. **Struktur Katalog & Form Input Closingan:**
   - Label kategori produk (contoh default: `Kategori`, `Paket`, `Layanan`) dan daftar opsinya.
   - Label pelanggan di nota & form (misal: `Nama Klien`, `Nama Pembeli`, `Nama Perusahaan`).
   - Prefix & judul Nota/Invoice (misal: `INV`, `BUKTI PEMBAYARAN RESMI`).
   - Daftar tier harga default (jika memakai auto-harga di form closingan).
2. **Aturan Komisi & Pengeluaran Iklan:**
   - Persentase komisi staff (default: `10%` / `0.1`).
   - Aturan bonus harian (default: `Rp 50.000` setiap kelipatan omzet `Rp 1.000.000` per hari — atau nonaktifkan dengan `0`).
   - Tanggal mulai buku komisi & auto-biaya iklan (`YYYY-MM-DD`).
   - Sumber penjualan (`saleSources`, default: `Meta, TikTok, WA langsung, Referensi, Pelanggan lama, Lainnya`).
3. **Template WhatsApp:**
   - Nomor WhatsApp CS default (untuk rotasi/CTA) & template sapaan awal follow-up lead (mendukung variabel `{nama}`).

### 1D. Modul Dashboard & Integrasi Pihak Ketiga
Tanyakan modul mana yang ingin dipakai dan apakah user sudah punya akun/kredensialnya (jika belum, siapkan untuk **Fase 4 Tutorial Setup**):
- **Wajib (Core Dashboard):** Firebase Web App + Firebase Admin SDK + Vercel (Login, Overview Bisnis, Target Bulanan, Input Closingan, Semua Penjualan, Pengeluaran, Laporan & Saldo Komisi, Leaderboard, Manajemen Staff, Katalog Produk, Manajemen Leads).
- **Opsional 1 — WA Rotator & Meta Pixel Global:** Butuh email admin Firebase Auth (`{{ADMIN_EMAIL}}`).
- **Opsional 2 — Performa Iklan Meta API & Leadgen Webhook:** Butuh `META_APP_ID`, `META_APP_SECRET`, `META_AD_ACCOUNT_ID`, `META_PAGE_ID`, `META_VERIFY_TOKEN`, `META_REDIRECT_URI`.
- **Opsional 3 — Google Drive Resource Hub / Sampel Staff (`/samples`):** Butuh `DRIVE_ROOT_FOLDER_ID`.
- **Opsional 4 — Notifikasi Lead ke Telegram:** Butuh `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID`.
- **Opsional 5 — Meta Conversions API (CAPI) via Firebase Functions (`functions/`):** Butuh Firebase Blaze Plan.

---

## FASE 2: INSTALASI OTOMATIS DEPENDENSI

Setelah menerima jawaban Fase 1, jalankan perintah terminal berikut untuk memastikan environment siap:

```bash
# 1. Pastikan Node.js v20+ dan npm tersedia
node -v && npm -v

# 2. Install seluruh dependensi utama (Frontend React/Vite + Vercel Serverless API)
npm ci

# 3. (Opsional) Jika user mengaktifkan Firebase Cloud Functions (Meta CAPI)
npm --prefix functions install
```

> **Catatan Stack:** Project ini 100% berbasis **Node.js 20+ / TypeScript / React 19 / Vite / Tailwind CSS / Firebase / Vercel Serverless**. Tidak membutuhkan Python atau FFmpeg.

---

## FASE 3: INJEKSI BRANDING, KONFIGURASI & VERIFIKASI

Lakukan langkah-langkah berikut secara otomatis berdasarkan jawaban Fase 1:

1. **Perbarui `brand.config.json`** di root project dengan seluruh jawaban pengguna (nama brand, warna, font, niche, kategori, invoice, nomor WA, template pesan, aturan komisi, dan tanggal mulai).
2. **Ganti seluruh placeholder `{{...}}`** yang tersisa di file non-JSON:
   - `index.html` (`{{BRAND_NAME}}`)
   - `firestore.rules` (`{{ADMIN_EMAIL}}`)
   - `api/_lib/notify.ts`, `api/_lib/meta.ts`, `api/auth/internal-session.ts`, `api/admin/staff/*.ts`, `api/admin/samples/logs.ts` (`{{FIREBASE_PROJECT_ID}}`)
   - `functions/index.js` (`{{FIREBASE_PROJECT_ID}}`, `{{BRAND_DOMAIN}}`, `{{CRM_SOURCE_NAME}}`)
   - Sesuaikan label/opsi spesifik di `src/App.tsx` (terutama komponen `StaffInputForm`, `ManageCatalog`, dan `BrandSettings`) jika user meminta penyesuaian form/tier produk di luar default.
3. **Buat file `.env`** dari `.env.example` dan isi kredensial yang sudah diberikan user (jangan pernah commit `.env` ke Git!).
4. **Hapus atau sembunyikan tab opsional** di `Dashboard` (`src/App.tsx`) jika user memilih tidak menggunakan modul tertentu (misal Google Drive atau Meta Ads).
5. **Verifikasi Otomatis** dengan menjalankan perintah berikut di terminal:

```bash
# 1. Pastikan tidak ada placeholder {{...}} yang tertinggal di kode aktif
rg '\{\{[A-Z0-9_]+\}\}' src/ api/ functions/ index.html firestore.rules brand.config.json

# 2. Jalankan TypeScript check & production build
npm run build

# 3. (Opsional) Jalankan linter
npm run lint
```

Pastikan `npm run build` keluar dengan exit code `0` sebelum lanjut ke Fase 4.

---

## FASE 4: TUTORIAL SETUP INFRASTRUKTUR MENDALAM (WAJIB DIBERIKAN KE USER)

Setelah build sukses, kamu **WAJIB** memberikan panduan setup lengkap & mendalam berikut kepada pengguna (sesuaikan dengan modul yang mereka pilih) agar aplikasi bisa langsung live dan berfungsi 100%:

### Tutorial 1 — Setup Firebase (Wajib)
1. **Buat Project Firebase:**
   - Buka [Firebase Console](https://console.firebase.google.com/) → klik **Add project** → beri nama sesuai brand baru → selesaikan wizard.
2. **Aktifkan Cloud Firestore:**
   - Menu **Build > Firestore Database** → klik **Create database** → pilih lokasi **`asia-southeast2` (Jakarta)** → pilih **Start in production mode**.
3. **Publish Firestore Security Rules:**
   - Buka tab **Rules** di Firestore Database.
   - Salin seluruh isi file `firestore.rules` dari project ini (pastikan `{{ADMIN_EMAIL}}` sudah diganti email admin asli) → klik **Publish**.
4. **Aktifkan Authentication:**
   - Menu **Build > Authentication** → **Get started**.
   - Tab **Sign-in method** → aktifkan **Anonymous** (dipakai sesi awal sebelum login internal) dan **Email/Password** (dipakai fitur WA Rotator & Global Pixel).
   - Tab **Users** → **Add user** → buat akun dengan email yang sama dengan `{{ADMIN_EMAIL}}` di `firestore.rules`.
5. **Ambil Konfigurasi Web App (`VITE_FIREBASE_*`):**
   - Klik ikon gerigi (**Project settings**) → tab **General** → bagian **Your apps** → klik ikon Web (`</>`) → daftarkan app.
   - Salin `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId` ke `.env` (dan nanti ke Vercel).
6. **Generate Service Account Key untuk Backend API (`FIREBASE_*`):**
   - Di **Project settings** → tab **Service accounts** → klik **Generate new private key** → unduh file JSON (JANGAN masukkan ke Git!).
   - Dari file JSON tersebut, ambil:
     - `project_id` → `FIREBASE_PROJECT_ID`
     - `client_email` → `FIREBASE_CLIENT_EMAIL`
     - `private_key` → `FIREBASE_PRIVATE_KEY` (pastikan baris baru tetap tertulis sebagai `\n` dalam satu baris string).
7. **Buat Akun Admin Pertama untuk Login Dashboard:**
   - Karena sistem login dashboard memakai endpoint `/api/auth/internal-session` dengan password hash `scrypt`, buat dokumen admin pertama di Firestore pada koleksi **`internalAuth`** (atau melalui script seed admin / `usersData` yang otomatis dimigrasi saat login pertama):
     - Koleksi: `artifacts/<FIREBASE_PROJECT_ID>/public/data/usersData`
     - Buat 1 dokumen baru dengan field:
       - `name`: `"Admin Utama"` (string)
       - `username`: `"admin"` (string)
       - `password`: `"<password-sementara-yang-kuat>"` (string — akan otomatis di-hash & dipindahkan ke koleksi privat `internalAuth` saat login pertama, lalu field plaintext dibersihkan!)
       - `role`: `"admin"` (string)
   - Setelah berhasil login pertama kali, gunakan menu **Manajemen Staff** di dashboard untuk menambah akun staff/CS (otomatis ter-hash aman di server).

### Tutorial 2 — Deploy ke Vercel (Wajib untuk API Serverless)
1. Push repository project ini ke GitHub (pastikan `.env` dan file `*serviceAccount*.json` tidak ikut ter-commit).
2. Buka [Vercel Dashboard](https://vercel.com/) → **Add New Project** → pilih repo GitHub tersebut.
3. Framework Preset otomatis terdeteksi **Vite** (`npm run build`, output `dist`).
4. Buka **Settings > Environment Variables**, masukkan seluruh variabel dari `.env`:
   - Semua `VITE_FIREBASE_*` dan `VITE_BRAND_NAME`
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (paste lengkap termasuk `-----BEGIN PRIVATE KEY-----` dan `-----END PRIVATE KEY-----`, dengan `\n` dipertahankan)
   - Variabel opsional (Meta, Drive, Telegram) jika dipakai.
5. Klik **Deploy**. Setelah live, cek `vercel.json` sudah merutekan `/api/*` ke serverless functions dan semua route lain ke `index.html`.
6. Buka domain Vercel Anda → login menggunakan akun Admin pertama yang dibuat pada Tutorial 1 langkah 7.

### Tutorial 3 — Setup Meta Ads API, Pixel & Leadgen Webhook (Opsional)
1. Buka [Meta for Developers](https://developers.facebook.com/) → **My Apps > Create App** → pilih tipe **Business**.
2. Tambahkan produk **Facebook Login for Business** dan **Marketing API** (serta **Webhooks** jika ingin menarik Lead Ads otomatis).
3. Ambil **App ID** (`META_APP_ID`) dan **App Secret** (`META_APP_SECRET`) dari **App Settings > Basic**.
4. Di pengaturan **Facebook Login > Settings**, tambahkan **Valid OAuth Redirect URIs**:
   - `https://<DOMAIN-ANDA>/api/meta/callback`
   - Isi nilai yang sama ke env `META_REDIRECT_URI`.
5. Ambil **Ad Account ID** dari Meta Ads Manager (format `act_1234567890` atau angkanya saja; jika lebih dari satu akun, pisahkan dengan koma) → isi ke `META_AD_ACCOUNT_ID`.
6. Ambil **Facebook Page ID** (dari halaman Facebook > About > Page transparency) → isi ke `META_PAGE_ID`.
7. Buat string acak rahasia untuk `META_VERIFY_TOKEN`, simpan di Vercel Environment Variables, lalu redeploy.
8. Di Meta App > **Webhooks** → pilih objek **Page** → subscribe field **`leadgen`** dengan:
   - Callback URL: `https://<DOMAIN-ANDA>/api/meta/lead-webhook`
   - Verify Token: isi sama dengan `META_VERIFY_TOKEN`.
9. Buka dashboard sebagai Admin → menu **Performa Iklan** → klik **Hubungkan Meta** untuk menyelesaikan OAuth. Biaya iklan otomatis tersinkronisasi maksimal tiap 6 jam dan masuk ke pengeluaran/arus kas sejak `adCostStartDate`.
10. Untuk **Meta Pixel**, buka menu **Meta Pixel (Global)** di dashboard → login dengan email admin Firebase Auth → tempel Pixel ID / kode Pixel → aktifkan → Simpan.

### Tutorial 4 — Setup Google Drive Resource Hub / Sampel (Opsional)
1. Buka Google Drive dan buat/pilih satu folder induk (root folder) tempat menyimpan file sampel untuk staff.
2. Klik kanan folder → **Share** → masukkan alamat email `FIREBASE_CLIENT_EMAIL` (dari Service Account Firebase) dengan akses **Viewer**.
3. Ambil ID folder dari URL Google Drive (`https://drive.google.com/drive/folders/<ID_FOLDER_DISINI>`).
4. Masukkan ID tersebut ke env `DRIVE_ROOT_FOLDER_ID` di Vercel, lalu redeploy.
5. Pastikan **Google Drive API** sudah berstatus **Enabled** di [Google Cloud Console](https://console.cloud.google.com/apis/library/drive.googleapis.com) pada project Firebase yang sama.
6. Buka dashboard Admin → menu **Atur File Drive** → klik siapkan/indeks sampel. Staff kini bisa mencari & mengunduh sampel lewat menu **Unduh Sampel** atau route `/samples`.

### Tutorial 5 — Setup Notifikasi Lead ke Telegram (Opsional)
1. Buka Telegram, cari **`@BotFather`**, kirim `/newbot`, ikuti instruksi, lalu salin **HTTP API Token** → isi ke `TELEGRAM_BOT_TOKEN`.
2. Cari bot baru Anda di Telegram (atau masukkan ke grup admin), lalu kirim minimal 1 pesan bebas (misal `"halo"`).
3. Buka URL berikut di browser:
   `https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/getUpdates`
4. Cari nilai `"chat": { "id": 123456789 }` (jika grup, biasanya diawali tanda minus `-100...`) → isi ke `TELEGRAM_CHAT_ID` di Vercel dan redeploy.

### Tutorial 6 — Setup Firebase Cloud Functions untuk Meta CAPI (Opsional)
Jika membutuhkan server-side Meta Conversions API dari `functions/index.js`:
1. Upgrade project Firebase ke paket **Blaze (Pay as you go)**.
2. Install Firebase CLI (`npm install -g firebase-tools`), jalankan `firebase login`, lalu `firebase use <FIREBASE_PROJECT_ID>`.
3. Deploy functions: `firebase deploy --only functions`.
4. Salin URL endpoint `metaEvent` yang muncul, lalu tempel di menu **Meta Ads & Pixel** di dashboard.

---

## RINGKASAN ARSITEKTUR & WORKFLOW PROJECT

### Peta Struktur Folder
```text
.
├── brand.config.json            # Konfigurasi terpusat branding, tema, invoice, WA, & logic komisi
├── AI_ONBOARDING.md             # Protokol setup otomatis untuk AI Agent (file ini)
├── AGENTS.md                    # Pointer otomatis agar AI langsung membaca AI_ONBOARDING.md
├── .env.example                 # Template environment variables (tanpa kredensial asli)
├── firestore.rules              # Aturan keamanan Firestore (role admin/staff & privasi data)
├── vercel.json                  # Routing SPA + API Serverless Vercel
├── assets/sample/               # Arsip aset visual lama (hanya referensi, tidak dipakai app)
├── public/                      # Aset statis aktif (favicon, logo baru)
├── api/                         # Vercel Serverless Functions (Node.js / TypeScript)
│   ├── _lib/
│   │   ├── clients.ts           # Inisialisasi Firebase Admin SDK & Google Drive client + auth guard
│   │   ├── meta.ts              # Integrasi Meta Graph API, OAuth, sinkronisasi adsDaily, webhook
│   │   ├── notify.ts            # Pengiriman notifikasi lead baru ke Telegram
│   │   └── samples.ts           # Helper pencarian & ekstraksi teks sampel Google Drive
│   ├── auth/
│   │   └── internal-session.ts  # Login username/password (scrypt) -> terbitkan Firebase Custom Token
│   ├── admin/
│   │   ├── staff/               # CRUD akun staff (create, list, delete) khusus admin
│   │   └── samples/             # Prepare/indexing & log unduhan Google Drive
│   ├── samples/                 # Endpoint pencarian, preview, dan download sampel staff
│   └── meta.ts                  # Router endpoint /api/meta/* (OAuth, sync, lead-webhook)
├── functions/                   # (Opsional) Firebase Cloud Functions untuk Meta CAPI
└── src/                         # Frontend Dashboard (React 19 + TypeScript + Vite + Tailwind)
    ├── main.tsx                 # Entry routing: /wa/* (WA Rotator), /samples (Drive Hub), /* (Dashboard)
    ├── App.tsx                  # Inti aplikasi: LoginPage, Dashboard Admin & Staff, Sales, Komisi, Leads
    ├── metaSuite.tsx            # Komponen Traffic, Leads CRM, & pengaturan Meta Pixel/CAPI
    ├── lib/
    │   ├── brandConfig.ts       # Loader typed dari brand.config.json dengan fallback aman
    │   ├── firebase.ts          # Inisialisasi Firebase Web SDK dari VITE_FIREBASE_*
    │   └── csv.ts               # Helper export CSV & perhitungan tanggal pengeluaran berulang
    ├── features/marketing/      # Modul terpisah: AdsPerformance, BusinessPulse, CommissionBalance,
    │                            # commissionLedger, adsReport, WaRotatorAdmin, WaRedirect, MetaPixel
    └── drive/                   # Modul UI Google Drive Resource Hub (/samples)
```

### Alur Kerja (Workflow) Utama
1. **Autentikasi & Role (`admin` vs `staff`):**
   - Browser memulai sesi Firebase Anonymous untuk membaca pengaturan minimal, lalu menampilkan `LoginPage`.
   - Saat user submit username & password, frontend memanggil `POST /api/auth/internal-session`.
   - Backend memverifikasi password hash (`scrypt`) di koleksi privat `internalAuth`, lalu menerbitkan **Firebase Custom Token** berisi custom claims (`internalRole: 'admin' | 'staff'`, `samplesRole`).
   - Frontend memanggil `signInWithCustomToken(auth, token)` dan membuka `Dashboard` sesuai role.
2. **Penyimpanan Data Firestore (`artifacts/{FIREBASE_PROJECT_ID}/public/data/*`):**
   - `salesData`: data closingan (nominal, produk, sumber, staff, status komisi).
   - `expensesData`: pengeluaran operasional & berulang.
   - `payoutsData`: riwayat pencairan komisi staff (mendukung sistem saldo/ledger).
   - `leadsData`: database prospek & status follow-up WhatsApp.
   - `catalogData`: daftar produk/paket untuk mempermudah input closingan.
   - `settingsData`: pengaturan dinamis (favicon, target bulanan, harga default).
   - `activityLogs`: audit log aktivitas login & perubahan data penting.
   - Koleksi root server-only / khusus: `internalAuth` (kredensial hash), `metaConnection` & `adsDaily` (Meta Ads), `waGroups` (WA Rotator), `settings/meta` (Global Pixel), `driveSamples` & `driveDownloadLogs` (Google Drive).
3. **Logic Komisi & Performa Iklan:**
   - `commissionLedger.ts` menghitung saldo komisi staff secara deterministik dari `salesData` dan `payoutsData` menggunakan parameter di `brand.config.json` (`commissionStartDate`, `commissionRate`, `dailyBonusThreshold`, `dailyBonusAmount`).
   - `adsReport.ts` menggabungkan biaya harian `adsDaily` dari Meta dengan `salesData` dan `leadsData` untuk menghitung ROAS, biaya per chat/lead, dan otomatis memasukkannya ke pengeluaran sejak `adCostStartDate`.
