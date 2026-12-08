# Saintek Landing & Portal SIAKAD

Website **Universitas Saintek Muhammadiyah Jakarta** berbasis **Next.js 16 (App Router)** yang mengonsumsi API **Strapi 5**. Terdiri dari dua bagian utama:

- **Landing page publik** — hero, sambutan, tentang, statistik, fasilitas, program studi, agenda, pengumuman, prestasi, testimoni, mitra, blog, PMB, FAQ, dan kontak. Urutan seksi diatur dari CMS (Page Builder / Dynamic Zone) pada Single Type `Site`.
- **Portal SIAKAD** (`/siakad`) — portal mahasiswa & dosen dengan autentikasi (JWT Strapi): KRS, jadwal, absensi, nilai, bimbingan, materi ajar, pengumuman, blog dosen, profil, dan lain-lain.

## Tech Stack

| Kategori | Teknologi |
|----------|-----------|
| Framework | Next.js 16 (App Router, Server Components) |
| UI | React 19, Tailwind CSS 4, lucide-react, framer-motion |
| Bahasa | TypeScript 5 |
| CMS / API | Strapi 5 (`strapi-cms-saintek`) |
| Utilitas | date-fns, marked, xlsx, html2pdf.js, nextjs-toploader |
| Hosting | Netlify (`@netlify/plugin-nextjs`) |

## Prasyarat

- **Node.js 20** (lihat `.nvmrc`; gunakan `nvm use`)
- **npm** (atau yarn/pnpm/bun)
- **Strapi** berjalan di `http://localhost:1337` (project `strapi-cms-saintek`)

## Konfigurasi Environment

Salin `.env.example` menjadi `.env.local`, lalu isi nilainya:

| Variabel | Wajib | Keterangan |
|----------|-------|------------|
| `NEXT_PUBLIC_STRAPI_URL` | Ya | Base URL Strapi, mis. `http://localhost:1337` |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` | Tidak | Site key Google reCAPTCHA v2 (checkbox) untuk form komentar. Jika kosong, captcha dilewati saat development |
| `RECAPTCHA_SECRET_KEY` | Tidak | Secret key reCAPTCHA untuk verifikasi di server (API route `/api/comments`) |
| `NEXT_PUBLIC_APIINDONESIA_KEY` | Tidak | API key `use.apiindonesia.id` untuk data hari libur (API route `/api/libur`) |
| `NEXT_PUBLIC_SITE_URL` | Tidak | URL publik situs, dipakai untuk tombol share artikel/pengumuman |

Catatan:
- Hanya variabel berawalan `NEXT_PUBLIC_` yang tersedia di browser.
- `.env.local` tidak ikut ter-commit (di-ignore), jadi jangan menaruh kredensial di file yang di-commit.

## Menjalankan Aplikasi

1. Jalankan Strapi terlebih dahulu:

   ```bash
   cd ../strapi-cms-saintek && npm run develop
   ```

2. Install dependency di folder ini:

   ```bash
   npm install
   ```

3. Jalankan development server:

   ```bash
   npm run dev
   ```

4. Buka [http://localhost:3000](http://localhost:3000).

## Scripts

| Script | Keterangan |
|--------|------------|
| `npm run dev` | Development server (webpack) |
| `npm run dev:turbo` | Development server dengan Turbopack |
| `npm run build` | Build production |
| `npm run start` | Menjalankan hasil build |
| `npm run lint` | ESLint |

## Struktur Proyek

```
app/
  page.tsx                  # Landing page (merender seksi sesuai urutan dari Strapi)
  layout.tsx                # Root layout (font, header/footer, data global dari Strapi)
  components/
    sections/               # Komponen seksi landing (Hero, About, News, PMB, FAQ, dst.)
    template/               # Header, Footer, Layout kampus
  config/campus.ts          # Data fallback landing jika Strapi kosong/error
  agenda/                   # Daftar & detail agenda
  pengumuman/               # Detail pengumuman
  daftar-pengumuman/        # Daftar seluruh pengumuman
  blog/                     # Daftar & detail artikel
  prodi/                    # Daftar & detail program studi
  page/[slug]/              # Halaman dinamis dari content type Page
  api/
    comments/route.ts       # Proxy kirim komentar artikel + verifikasi reCAPTCHA
    libur/route.ts          # Proxy data hari libur nasional + cache disk 3 hari
  siakad/                   # Portal SIAKAD (mahasiswa & dosen)
lib/strapi.ts               # Semua fetch helper ke Strapi + tipe data
data/cache-libur.json       # Cache persisten data hari libur
public/                     # Aset statis (logo, gambar)
```

## Penjelasan Singkat Arsitektur

- `getLandingData()` di `lib/strapi.ts` menggabungkan data dari Single Type `Site` (via `/api/site`) dengan data collection (program, agenda, testimoni, FAQ, artikel, pengumuman, dst.) **dan** fallback `app/config/campus.ts`. Jika Strapi mati atau belum diisi, landing tetap tampil.
- Hanya seksi yang aktif (`__component` ada di Dynamic Zone `sections` dan tidak `isHidden`) yang datanya di-fetch, sehingga mengurangi request.
- Landing page memakai `revalidate = 60` (ISR), sedangkan fetch Strapi di portal SIAKAD memakai `cache: "no-store"` agar data selalu segar.
- URL media relatif (`/uploads/...`) diubah menjadi URL penuh Strapi melalui `resolveStrapiMediaUrl()`. Domain Strapi harus terdaftar di `images.remotePatterns` pada `next.config.ts`.

## Permission Strapi yang Dibutuhkan

Aktifkan minimal `find` dan `findOne` untuk role **Public** (Settings → Users & Permissions → Roles → Public) pada endpoint berikut:

- `site`, `announcements`, `categories`, `pages`, `comments`
- `facilities`, `programs`, `achievements`, `scholarships`, `quick-links`, `partners`, `testimonials`, `faqs`, `agenda-items`, `accreditations`, `articles`
- `siakad/dosen/by-nidn` (untuk hidrasi penulis artikel)

Detail pemetaan konten CMS ada di [STRAPI_LANDING_DINAMIS.md](./STRAPI_LANDING_DINAMIS.md).

## Rute Utama

| Rute | Keterangan |
|------|------------|
| `/` | Landing page |
| `/agenda`, `/agenda/[slug]` | Daftar & detail agenda |
| `/pengumuman/[slug]` | Detail pengumuman |
| `/daftar-pengumuman` | Daftar seluruh pengumuman |
| `/blog`, `/blog/[slug]` | Daftar & detail artikel (dengan komentar) |
| `/prodi`, `/prodi/[slug]` | Daftar & detail program studi |
| `/page/[slug]` | Halaman dinamis dari CMS |
| `/siakad/login` | Login portal |
| `/siakad/dashboard` | Dashboard mahasiswa |
| `/siakad/dosen/dashboard` | Dashboard dosen |

## API Route Internal

| Endpoint | Method | Keterangan |
|----------|--------|------------|
| `/api/comments` | POST | Kirim komentar artikel ke Strapi. Memvalidasi field dan memverifikasi reCAPTCHA jika secret di-set |
| `/api/libur` | GET | Data hari libur nasional (`?tahun=YYYY`). Cache 3 hari (memory/disk + header `Cache-Control`), fallback ke cache lama jika upstream gagal |

## Deploy

Konfigurasi Netlify ada di `netlify.toml`:

- Build: `npm run build`
- `NODE_VERSION = 20`
- Plugin: `@netlify/plugin-nextjs`

Langkah deploy:

1. Set environment variable (`NEXT_PUBLIC_STRAPI_URL`, dst.) di dashboard Netlify.
2. Jika repo monorepo, set **Base directory** ke `saintek-landing`.
3. Deploy. Pastikan domain Strapi sudah ada di `images.remotePatterns` (`next.config.ts`) — domain dari `NEXT_PUBLIC_STRAPI_URL` otomatis ditambahkan saat build, tetapi `localhost` tidak bisa dipakai di production.

## Troubleshooting

- **Gambar tidak muncul** — cek `NEXT_PUBLIC_STRAPI_URL` dan `images.remotePatterns` di `next.config.ts`.
- **Data kosong / landing memakai data contoh** — Strapi mati atau konten belum di-publish; cek juga permission role Public.
- **Gambar dari `localhost` gagal di production** — `localhost` hanya berlaku saat development. Gunakan URL Strapi production.
- **Komentar gagal terkirim** — pastikan `RECAPTCHA_SECRET_KEY` valid jika di-set, dan endpoint `comments` di Strapi mengizinkan `create`.
- **Data hari libur gagal** — periksa `NEXT_PUBLIC_APIINDONESIA_KEY`; route akan memakai cache lama bila upstream tidak dapat diakses.
