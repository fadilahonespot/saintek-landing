# Panduan Strapi agar Landing Page Jadi Dinamis

Dokumen ini memetakan **apa saja yang harus dibuat dan dikonfigurasi di Strapi** agar konten landing page bisa diatur dari CMS (tanpa mengubah kode).

---

## 0. Yang Sudah Ditambahkan di Strapi (Code)

Semua content type berikut **sudah dibuat** di proyek `strapi-cms-saintek` (schema + controller + routes + services + types):

- **Single Type:** Site (`/api/site`)
- **Collection Types:** Agenda Item, Facility, Program, Achievement, Scholarship, Quick Link, Partner, Testimonial, Faq

Setelah menjalankan Strapi (`npm run develop`), buka Admin → **Settings → Users & Permissions → Roles → Public** → centang **find** dan **findOne** untuk setiap API di atas, lalu isi konten.

---

## 1. Yang Sudah Ada di Strapi (Sudah Dipakai)

| Content Type | API Endpoint | Dipakai di Landing |
|--------------|--------------|--------------------|
| **Announcement** | `/api/announcements` | Section Pengumuman Terbaru, Daftar Pengumuman, halaman `/pengumuman/[slug]` |
| **Category** | `/api/categories` | Section Kategori |
| **Page** | `/api/pages` | Nav header/footer (link halaman dinamis), halaman `/page/[slug]` |

Pastikan permission **Public** untuk `find` dan `findOne` pada ketiga API di atas sudah diaktifkan.

---

## 2. Yang Perlu Ditambah di Strapi (Agar Semua Dinamis)

Konten yang saat ini masih di `app/config/campus.ts` perlu punya sumber di Strapi. Dibagi menjadi:

- **Single Type**: satu record untuk pengaturan global (hero, sambutan, tentang, statistik, PMB, kontak, footer, aset, video, peta).
- **Collection Type**: banyak record untuk list (agenda, fasilitas, prodi, prestasi, beasiswa, quick link, mitra, testimoni, FAQ).

---

### 2.1 Single Type: **Site** (atau nama: **Home** / **Global**)

Satu content type **Single Type** berisi pengaturan yang hanya ada satu (satu kampus, satu hero, satu kontak).

Disarankan struktur **komponen (Components)** yang dipakai di dalam Single Type agar schema rapi.

| Field / Group | Tipe | Keterangan |
|---------------|------|------------|
| **siteName** | Text (short) | Nama kampus (untuk Hero, title) |
| **tagline** | Text (short) | Tagline di Hero |
| **shortDesc** | Text (long) | Deskripsi singkat di Hero |
| **websiteUrl** | Text (short) | URL website resmi |

**Group: welcome** (Sambutan Pimpinan)

| Field | Tipe |
|-------|------|
| title | Text (short) |
| name | Text (short) |
| position | Text (short) |
| quote | Text (long) |
| image | Media (single, image) |

**Group: about** (Tentang Kampus)

| Field | Tipe |
|-------|------|
| title | Text (short) |
| description | Text (long) |
| vision | Text (long) |
| mission | JSON atau Text (long) — atau Repeatable Component "mission_item" (satu field text) |

**Group: pmb**

| Field | Tipe |
|-------|------|
| title | Text (short) |
| subtitle | Text (short) |
| description | Text (long) |
| ctaText | Text (short) |
| ctaUrl | Text (short) |
| period | Text (short) |

**Group: contact**

| Field | Tipe |
|-------|------|
| title | Text (short) |
| address | Text (long) |
| phone | Text (short) |
| email | Text (short) |
| hours | Text (short) |
| mapUrl | Text (short) |
| social | JSON — atau Repeatable Component: name, url, icon (text) |

**Group: footer**

| Field | Tipe |
|-------|------|
| copyright | Text (short) |
| links | JSON — atau Repeatable Component: label, href |
| externalLinks | JSON — atau Repeatable Component: label, href |

**Group: assets**

| Field | Tipe |
|-------|------|
| logo | Media (single, image) |
| heroImage | Media (single, image) |
| backgroundPattern | Media (single, image) |
| gallery | Media (multiple, images) |

**Lain-lain di root Single Type**

| Field | Tipe |
|-------|------|
| mapEmbedUrl | Text (long) — URL iframe Google Maps embed |
| videoTitle** | Text (short) — judul section video |
| videoEmbedUrl | Text (short) — URL embed YouTube |

**Statistik (stats)**  
Bisa di dalam Single Type sebagai **Repeatable Component** "stat_item":

| Field | Tipe |
|-------|------|
| label | Text (short) |
| value | Text (short) |

---

### 2.2 Collection Types untuk List

Semua pakai **slug** (UID dari judul/nama) untuk URL atau filter. Aktifkan **Public** → `find` dan `findOne` untuk masing-masing.

#### Agenda (Agenda Kegiatan)

| Field | Tipe |
|-------|------|
| title | Text (short) |
| slug | UID (attach to title) |
| date | Text (short) atau Date — contoh: "15 Mar 2025" |
| location | Text (short) |

API: `GET /api/agenda-items` (atau nama collection: `agenda-items`). Sort: `date:desc`.

---

#### Facility (Fasilitas)

| Field | Tipe |
|-------|------|
| title | Text (short) |
| description | Text (long) |
| icon | Enumeration: `book`, `cpu`, `building`, `wifi` (atau text) |

API: `GET /api/facilities`. Bisa tambah field **order** (number) untuk urutan tampil.

---

#### Program (Program Studi)

| Field | Tipe |
|-------|------|
| name | Text (short) |
| slug | UID (attach to name) |
| faculty | Text (short) |

API: `GET /api/programs`. Dipakai untuk section Prodi dan link ke `/prodi/[slug]`.

---

#### Achievement (Prestasi & Penghargaan)

| Field | Tipe |
|-------|------|
| title | Text (short) |
| year | Text (short) atau Number |
| description | Text (long) |

API: `GET /api/achievements`. Bisa sort `year:desc`.

---

#### Scholarship (Beasiswa)

| Field | Tipe |
|-------|------|
| name | Text (short) |
| deadline | Text (short) |
| link | Text (short) — URL |

API: `GET /api/scholarships`.

---

#### QuickLink (Layanan & Tautan)

| Field | Tipe |
|-------|------|
| label | Text (short) |
| href | Text (short) — URL |
| icon | Enumeration atau Text: `login`, `user-plus`, `book`, `graduation-cap`, `library`, `mail` |

API: `GET /api/quick-links`. Bisa field **order** (number).

---

#### Partner (Mitra / Kerja Sama)

| Field | Tipe |
|-------|------|
| name | Text (short) |
| url | Text (short) |
| logo | Media (single, image) — optional |

API: `GET /api/partners`.

---

#### Testimonial (Kata Alumni)

| Field | Tipe |
|-------|------|
| quote | Text (long) |
| name | Text (short) |
| program | Text (short) — nama prodi |
| photo | Media (single, image) |

API: `GET /api/testimonials`. Bisa **order** untuk urutan slider.

---

#### FAQ (Pertanyaan Umum)

| Field | Tipe |
|-------|------|
| question | Text (long) |
| answer | Text (long) |
| order | Number (optional) — urutan tampil |

API: `GET /api/faqs` (atau `faq-items`). Sort: `order:asc` atau `createdAt:asc`.

---

## 3. Ringkasan Content Type Baru

| Tipe | Nama di Strapi | API (contoh) | Keterangan |
|------|----------------|--------------|------------|
| Single | Site / Home / Global | `/api/site` atau `/api/home` | Hero, welcome, about, stats, pmb, contact, footer, assets, video, mapEmbedUrl |
| Collection | AgendaItem | `/api/agenda-items` | Agenda kegiatan |
| Collection | Facility | `/api/facilities` | Fasilitas kampus |
| Collection | Program | `/api/programs` | Program studi |
| Collection | Achievement | `/api/achievements` | Prestasi & penghargaan |
| Collection | Scholarship | `/api/scholarships` | Beasiswa |
| Collection | QuickLink | `/api/quick-links` | Layanan & tautan |
| Collection | Partner | `/api/partners` | Mitra kerja sama |
| Collection | Testimonial | `/api/testimonials` | Kata alumni |
| Collection | Faq | `/api/faqs` | Pertanyaan umum |

---

## 4. Permission yang Harus Diaktifkan

Di Strapi: **Settings → Users & Permissions → Roles → Public**

Untuk setiap API di atas (termasuk `site` atau `home`):

- Centang **find** (list)
- Centang **findOne** (detail, bila dipakai)

Tanpa ini, Next.js tidak bisa baca data untuk landing.

---

## 5. Urutan Pengerjaan yang Disarankan

1. **Single Type Site/Home**  
   Buat schema (termasuk components untuk welcome, about, pmb, contact, footer, assets, stats). Isi satu entry, publish. Test `GET /api/site` (atau `/api/home`).

2. **Collection yang dipakai di banyak section**  
   - Program (prodi)  
   - Facility  
   - Testimonial  
   - FAQ  

3. **Collection sisanya**  
   Agenda, Achievement, Scholarship, QuickLink, Partner.

4. **Di Next.js**  
   - Tambah fungsi fetch di `lib/strapi.ts` untuk setiap API baru.  
   - Ganti pemakaian `campus.*` di `app/page.tsx` (dan layout/komponen lain) dengan data dari Strapi.  
   - Fallback: jika Strapi error atau kosong, tetap pakai nilai dari `campus.ts` agar landing tidak rusak.

---

## 6. Catatan untuk Next.js

- **Media URL**: Di Strapi 5, URL gambar biasanya `http://localhost:1337/uploads/...`. Di Next.js bisa pakai `NEXT_PUBLIC_STRAPI_URL` untuk prefix URL media.
- **Revalidate**: Tetap pakai `revalidate: 60` (atau sesuai kebutuhan) supaya landing tidak selalu request ke Strapi setiap load.
- **Fallback**: Untuk production, tetap simpan `campus.ts` sebagai fallback jika API gagal atau belum diisi.

Setelah semua content type dan permission ini dibuat dan diisi di Strapi, landing page bisa dibuat sepenuhnya dinamis dari CMS.
