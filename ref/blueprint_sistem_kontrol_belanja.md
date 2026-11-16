# Blueprint Sistem Kontrol Belanja Dapur Gizi RSU Avisena Cimahi

Dokumen ini adalah panduan arsitektur dan teknis untuk membangun aplikasi web pengontrolan belanja bahan makanan gizi RSU Avisena Cimahi. Aplikasi ini menggunakan arsitektur **Fullstack Next.js** untuk performa tinggi dan kemudahan pemeliharaan.

## 1. AI Context & Reference Repositories

*Bagian ini dikhususkan agar AI Developer (LLM) yang membaca dokumen ini dapat menyelaraskan gaya penulisan kode, pola pikir UI/UX, dan standar kualitas aplikasi.*

Harap jadikan repository/konsep berikut sebagai acuan utama dalam *reasoning* dan *code generation*:

* **[ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)**: Fokus pada antarmuka yang bersih, layout modern minimalis, aksesibel untuk staf rumah sakit, dan pengalaman pengguna yang minim friksi (efisiensi klik, *micro-interactions*).
* **[taste-skill](https://github.com/leonxlnx/taste-skill)**: Pendekatan arsitektur dengan "taste" yang tinggi—kode yang elegan, modular, terstruktur dengan baik, tidak berlebihan (*over-engineered*), dan mudah dibaca oleh manusia.
* **[impeccable](https://github.com/pbakaus/impeccable)**: Standar tanpa cela (*flawless*) untuk penanganan error (*error handling*), optimasi performa, validasi tipe data (TypeScript), dan standar *engineering* tingkat tinggi.

## 2. Tech Stack & Arsitektur

* **Framework:** Next.js (Wajib menggunakan *App Router* untuk Server Components).
* **Bahasa Pemrograman:** TypeScript (Strict mode wajib).
* **Database ORM:** Prisma ORM.
* **Styling:** Tailwind CSS + Shadcn UI (opsional, untuk komponen modular yang rapi).
* **Database:** PostgreSQL.

## 3. Panduan UI/UX & Color Palette

Berdasarkan logo RSU Avisena Cimahi, desain antarmuka harus menggunakan estetika minimalis modern dengan palet warna berikut yang diimplementasikan ke dalam konfigurasi Tailwind (`tailwind.config.ts`):

* **Primary (Teal / Hijau Kebiruan):** `#00A99D` (Berdasarkan kurva kiri logo. Gunakan untuk tombol utama, *active state*, dan elemen aksi).
* **Secondary (Dark Blue / Biru Tua):** `#1B5299` (Berdasarkan oval atas. Gunakan untuk aksen navigasi, teks *heading* tebal, atau header tabel).
* **Accent (Orange / Jingga):** `#F7941D` (Berdasarkan oval bawah. Gunakan untuk notifikasi penting, tombol *warning*, atau *badge* status).
* **Neutral (Dark Grey):** `#58595B` (Berdasarkan teks "avisena". Gunakan untuk warna teks utama/paragraf dan label form).
* **Background:** Putih bersih atau *off-white* (`#F9FAFB`) agar kontras dengan warna logo terlihat tajam.

## 4. Tata Cara Penulisan Kode (Clean Code Guidelines)

1. **Pemisahan Server & Client (RSC):**
   * Default-kan semua komponen sebagai *Server Components*.
   * Hanya gunakan `"use client"` di level komponen terkecil (seperti tombol interaktif, form dengan *state*) yang membutuhkan *hooks* (`useState`, `useEffect`).
2. **Server Actions:**
   * Gunakan Next.js Server Actions untuk proses mutasi data (Create, Update, Delete) ke database. Hindari pembuatan API Route `/api/...` jika tidak benar-benar diperlukan oleh pihak ketiga.
3. **Strict TypeScript:**
   * Dilarang keras menggunakan tipe `any`. Selalu manfaatkan *type generation* dari Prisma.
4. **Environment Variables:**
   * Pertahankan struktur bawaan file `.env` dan pastikan kredensial database disetup dengan benar untuk PostgreSQL.

## 5. Desain Struktur Database (Prisma Schema)

Berikut adalah skema database yang sudah dinormalisasi untuk master data bahan makanan. 

*(Catatan: Tahap migrasi/seeding awal data dari Excel akan dilakukan menggunakan script `prisma/seed.ts` terpisah, tidak di dalam flow aplikasi utama).*

```prisma
// schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Kategori {
  id_kategori   Int            @id @default(autoincrement())
  nama_kategori String
  deskripsi     String?
  bahanMakanan  BahanMakanan[]
}

model Satuan {
  id_satuan    Int            @id @default(autoincrement())
  nama_satuan  String
  bahanMakanan BahanMakanan[]
}

model BahanMakanan {
  id_bahan     Int      @id @default(autoincrement())
  kode_bahan   String?  @unique
  nama_bahan   String
  id_kategori  Int
  id_satuan    Int
  harga_awal   Decimal  @db.Decimal(10, 2)
  status_aktif Boolean  @default(true)
  created_at   DateTime @default(now())
  updated_at   DateTime @updatedAt

  kategori     Kategori @relation(fields: [id_kategori], references: [id_kategori])
  satuan       Satuan   @relation(fields: [id_satuan], references: [id_satuan])
}
```

## 6. Langkah Implementasi (Action Plan) Awal

1. **Inisialisasi Proyek:** `npx create-next-app@latest .` (Pilih TypeScript, Tailwind, App Router).
2. **Setup Tailwind:** Masukkan variabel warna Avisena (Teal, Dark Blue, Orange, Dark Grey) ke dalam `tailwind.config.ts`.
3. **Setup Database:** Instal Prisma (`npm i prisma --save-dev`, `npx prisma init`), salin skema di atas ke `schema.prisma`, hubungkan ke PostgreSQL, dan jalankan `npx prisma db push`.
4. **Seeding (Terpisah):** Buat script `prisma/seed.ts` untuk mem-parsing data dari Excel/JSON ke dalam database.
5. **Bangun UI Master Data:** Buat halaman untuk menampilkan tabel Kategori, Satuan, dan Bahan Makanan menggunakan Server Components.