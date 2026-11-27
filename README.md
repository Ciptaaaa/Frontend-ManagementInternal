# Frontend: Internal Leave & Reimbursement System

Aplikasi web internal perusahaan (11-20 personel) untuk pengajuan cuti tahunan, unggah surat dokter, klaim reimbursement struk, dan meja verifikasi Admin HR/Finance. Dibangun dengan React 19, Vite 6, TypeScript, Tailwind CSS v4, Bun, serta terintegrasi langsung dengan Backend Go (Fiber v3 + PostgreSQL + Cloudinary).

> Dokumen referensi arsitektur visual tersedia di [`DESIGN.md`](DESIGN.md) ("Buku Kas & Arsip Personalia", `Dial: ENERGY 2 / RHYTHM 2 / MOTION 2`).

---

## Pratinjau Motion & Antarmuka

![Pratinjau Animasi Arsip Personalia dan Kas Internal](docs/preview-motion.webp)

---

## Ringkasan Cakupan & Metrik

| Metrik | Jumlah | Keterangan |
|---|---|---|
| Halaman Aplikasi | **10** | 1 Login + 5 Ruang Karyawan + 4 Meja Admin & HR |
| Lapisan Atomic Design | **5** | `atoms`, `molecules`, `organisms`, `templates`, `pages` |
| Bahasa (i18n) | **2** | Bahasa Indonesia (`id`) & English (`en`), termasuk auto-translate kode error Backend |
| Tema Tampilan | **2** | `Kertas Arsip` (Light) & `Arsip Malam` (Dark) dengan View Transitions API |
| Kontras Aksesibilitas | **WCAG AA** | Teks utama `16.38:1` (Light) / `16.16:1` (Dark), batas komponen `>= 3.5:1` |

---

## Tech Stack

| Lapisan | Teknologi | Peran |
|---|---|---|
| Runtime & Package Manager | **Bun** | Instalasi paket, script runner, dan build |
| Framework & Build Tool | **React 19 + Vite 6 + TypeScript 5.7** | SPA client-side dengan proxy `/api` ke port `8080` |
| Styling & Komponen UI | **Tailwind CSS v4 + shadcn/ui + Magic UI** | Token CSS custom properties + `@magicui/animated-theme-toggler` |
| Animasi & Transisi | **Motion (`motion/react`)** | Simulator slip kebijakan interaktif (`layoutId` + `AnimatePresence`) & `useReducedMotion` |
| HTTP Client & Stream | **Axios** | Interceptor rotasi silent-refresh `401` + stream blob lampiran terenkripsi |
| Internasionalisasi | **i18next + react-i18next** | Switch bahasa `ID` / `EN` instan + sinkronisasi `<html lang>` & locale `date-fns` |
| Notifikasi & Ikon | **Sonner + Lucide React** | Toast kanan atas (`top-right`) mengikuti bahasa/tema aktif |

---

## Arsitektur Atomic Design

```mermaid
flowchart TD
    P[pages<br/>10 Halaman Rute] --> T[templates<br/>AppShellTemplate & AuthLayoutTemplate]
    T --> O[organisms<br/>NavigationRail, QuotaLedgerBar, AttachmentPreviewModal]
    O --> M[molecules<br/>ModalDialog, ConfirmDialog, PageHeader, PaginationBar, LanguageSwitcher, ThemeSwitcher]
    M --> A[atoms<br/>Button, StatusStamp, BrandLogo, InitialsAvatar, AnimatedThemeToggler]

    P --> API[lib/api.ts<br/>Axios + Auto Refresh + Error Code Translator]
    P --> CTX[context/<br/>AuthContext & ThemeContext]
    API --> I18N[i18n/<br/>Kamus ID & EN]

    style P fill:#ddf3e8,stroke:#0f5338,stroke-width:2px
    style O fill:#fef3c7,stroke:#b45309,stroke-width:2px
    style A fill:#fdece6,stroke:#9e3b16,stroke-width:2px
```

### Struktur Direktori

```text
Frontend/
├── public/
│   └── favicon.svg                  # Ikon browser (buku arsip emerald + segel terracotta)
├── docs/
│   └── preview-motion.webp          # Animasi WebP auto-loop (ffmpeg -loop 0) untuk README
├── src/
│   ├── components/
│   │   ├── atoms/
│   │   │   ├── ui/
│   │   │   │   └── animated-theme-toggler.tsx  # Magic UI View Transitions theme button
│   │   │   ├── BrandLogo.tsx        # Emblem buku arsip + judul aplikasi
│   │   │   ├── Button.tsx           # Tombol 44px dengan 5 varian semantik
│   │   │   ├── InitialsAvatar.tsx   # Avatar inisial nama personel
│   │   │   └── StatusStamp.tsx      # Stempel status persegi (4px radius)
│   │   ├── molecules/
│   │   │   ├── ConfirmDialog.tsx    # Dialog konfirmasi pembatalan & hapus
│   │   │   ├── LanguageSwitcher.tsx # Toggle kotak 44x44 ID / EN
│   │   │   ├── ModalDialog.tsx      # Modal aksesibel dengan dukungan tombol Escape
│   │   │   ├── PageHeader.tsx       # Kepala halaman standar dengan slot aksi
│   │   │   ├── PaginationBar.tsx    # Navigasi halaman tabel data
│   │   │   └── ThemeSwitcher.tsx    # Toggle kotak 44x44 Terang / Gelap
│   │   ├── organisms/
│   │   │   ├── AttachmentPreviewModal.tsx # Pemutar stream blob surat dokter & struk
│   │   │   ├── NavigationRail.tsx   # Menu Ruang Karyawan & Meja Admin (collapsible)
│   │   │   └── QuotaLedgerBar.tsx   # Meter kuota cuti tahunan tersegmentasi
│   │   └── templates/
│   │       ├── AppShellTemplate.tsx # Kerangka utama + drawer mobile + banner password
│   │       └── AuthLayoutTemplate.tsx # Kerangka halaman login
│   ├── context/
│   │   ├── AuthContext.tsx          # Bootstrap sesi, login, logout, profil /auth/me
│   │   └── ThemeContext.tsx         # Persistensi tema terang/gelap di localStorage
│   ├── i18n/
│   │   ├── index.ts                 # Setup i18next & sinkronisasi atribut lang
│   │   └── locales/
│   │       ├── id.ts                # Kamus Bahasa Indonesia (UI, toast, 37 kode error BE)
│   │       └── en.ts                # Kamus Bahasa Inggris (UI, toast, 37 kode error BE)
│   ├── lib/
│   │   ├── api.ts                   # Axios instance, single-flight refresh, blob fetcher
│   │   ├── format.ts                # Format Rupiah (IDR), tanggal WIB, ukuran berkas
│   │   └── utils.ts                 # Helper cn() (clsx + tailwind-merge)
│   ├── pages/
│   │   ├── LoginPage.tsx            # Simulator slip kebijakan (Motion) + form login
│   │   ├── DashboardPage.tsx        # Ringkasan kuota, antrean pribadi & meja admin
│   │   ├── LeavePage.tsx            # Kalkulasi pratinjau H-1, submit cuti & surat dokter
│   │   ├── ReimbursementPage.tsx    # Klaim 1-5 struk & pantau pencairan dana
│   │   ├── HolidaysPage.tsx         # Kalender libur nasional, sync API & readiness tahun
│   │   ├── AccountPage.tsx          # Kartu induk karyawan & ganti password
│   │   ├── AdminLeavePage.tsx       # Approve/reject cuti, verifikasi surat & rekalkulasi
│   │   ├── AdminReimbursementPage.tsx # Verifikasi nominal klaim, mark paid & CRUD plafon
│   │   ├── AdminUsersPage.tsx       # Direktori karyawan, buat akun & reset password
│   │   └── AdminSystemPage.tsx      # Jurnal audit log & kirim ulang notifikasi gagal
│   ├── types/
│   │   └── api.ts                   # Kontrak TypeScript 1:1 dengan DTO Backend Go
│   ├── App.tsx                      # Guard rute (ProtectedGuard, AdminGuard) + Sonner
│   ├── index.css                    # Token warna Kertas Arsip / Arsip Malam & base a11y
│   └── main.tsx                     # Entrypoint React 19
├── components.json                  # Konfigurasi shadcn/ui (alias ke atoms/ui)
├── DESIGN.md                        # Dokumen arah desain & log alasan keputusan (R-31)
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Alur Integrasi dengan Backend Go

### 1. Siklus Autentikasi & Silent Refresh

```mermaid
sequenceDiagram
    autonumber
    actor U as Browser (React SPA)
    participant AX as Axios Interceptor
    participant BE as Go Fiber (/api/v1)

    U->>BE: POST /auth/login (email, password)
    BE-->>U: 200 OK (access_token di JSON + cookie HTTPOnly refresh_token)
    U->>AX: Simpan access_token di memori (bukan localStorage)

    Note over U,BE: Saat aplikasi dimuat ulang (F5) atau token 15 menit kedaluwarsa
    U->>AX: Request endpoint terproteksi -> 401 Unauthorized
    AX->>BE: POST /auth/refresh (kirim cookie HTTPOnly otomatis)
    alt Sesi masih berlaku (termasuk 60s grace window multi-tab)
        BE-->>AX: access_token baru (+ rotasi cookie)
        AX->>BE: Ulangi request semula dengan Bearer token baru
    else Sesi dicabut / kedaluwarsa
        BE-->>AX: 401 Unauthorized
        AX-->>U: Bersihkan sesi & arahkan ke /login
    end
```

### 2. Pratinjau & Pengajuan Cuti (Kebijakan H-1)

- **Notis Cuti Tahunan (`ANNUAL`)**: Minimal **H-1 hari kerja** sebelum tanggal mulai cuti (akhir pekan Sabtu-Minggu dan tanggal merah di tabel `holidays` tidak dihitung sebagai hari kerja).
- **Cuti Sakit (`SICK`)**: Dapat diajukan hari ini atau mundur 1 hari (`backdate_days = 1`). Surat dokter (JPG/PNG, sisi terpendek min. 600 px, maks. 5 MB) dapat dilampirkan langsung atau disusulkan melalui modal **Detail / Surat** maksimal **H+1 pukul 23:59 WIB** agar potongan kuota menjadi `0 hari`.
- **Stream Berkas Privat**: URL Cloudinary tidak pernah diekspos ke client. Komponen `AttachmentPreviewModal` mengunduh stream byte melalui `/api/v1/leave/requests/:id/certificates/:attachmentId` dan `/api/v1/reimbursements/:id/attachments/:attachmentId` menggunakan header `Authorization: Bearer <token>`, lalu merendernya via `URL.createObjectURL(blob)`.

### 3. Notifikasi Sonner Multi-Bahasa (`ID` & `EN`)

Setiap respons error dari Backend Go membawa kode terstruktur (`MIN_NOTICE_NOT_MET`, `HOLIDAYS_NOT_LOADED`, `INSUFFICIENT_LEAVE_BALANCE`, `LEAVE_OVERLAP`, `NEGATIVE_BALANCE_CONFIRMATION_REQUIRED`, dll.). Fungsi `extractApiError()` di [`src/lib/api.ts`](src/lib/api.ts) memetakan kode tersebut ke kamus [`id.ts`](src/i18n/locales/id.ts) atau [`en.ts`](src/i18n/locales/en.ts) sesuai bahasa aktif pengguna sebelum ditampilkan oleh Sonner di sudut kanan atas (`top-right`).

---

## Menjalankan Proyek

### Prasyarat

- **Bun** v1.1+
- **Backend Go** berjalan di `http://localhost:8080` (lihat panduan di `../Backend/README.md`)

### Langkah Menjalankan (Development)

```bash
# 1. Masuk ke folder Frontend
cd Frontend

# 2. Instal seluruh dependency
bun install

# 3. Jalankan dev server Vite (otomatis mem-proxy /api ke localhost:8080)
bun run dev
```

Buka `http://localhost:3000` (atau `http://localhost:3001` bila port `3000` sedang dipakai).

### Konfigurasi Environment (Opsional)

Secara bawaan, Vite mem-proxy semua request `/api/v1` ke `http://localhost:8080`. Jika Backend berjalan di domain/port berbeda pada staging atau production, buat file `.env`:

```env
VITE_API_BASE_URL=https://api.perusahaan.internal/api/v1
```

Pastikan `CORS_ALLOWED_ORIGINS` pada `.env` Backend mencantumkan origin Frontend (`http://localhost:3000,http://localhost:3001`).

### Build & Pratinjau Production

```bash
# Type-check TypeScript ketat + bundle produksi ke folder dist/
bun run build

# Uji hasil build produksi secara lokal
bun run preview
```
