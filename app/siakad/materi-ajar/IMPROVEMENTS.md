# Rekomendasi Peningkatan Fitur Materi Ajar

Dokumen ini menjelaskan rekomendasi fitur untuk meningkatkan interaktivitas dan fungsionalitas modul Materi Ajar di portal SIAKAD.

## 🎯 Tujuan

Mengubah modul Materi Ajar dari sekadar daftar file yang bisa diunduh menjadi platform pembelajaran yang interaktif dan engaging.

---

## 📋 Fitur yang Direkomendasikan

### 1. **Preview File Langsung di Browser** ⭐ HIGH PRIORITY

**Masalah saat ini:**
- Mahasiswa harus mengunduh file untuk melihat isinya
- Tidak tahu apakah file relevan sebelum diunduh
- Membuang bandwidth dan waktu

**Solusi:**
- **PDF Viewer:** Integrasi viewer untuk PDF (menggunakan `react-pdf` atau `pdfjs-dist`)
- **Image Viewer:** Preview gambar langsung dengan lightbox/modal
- **Video Player:** Player untuk video materi (mendukung YouTube, Vimeo, atau video lokal)
- **Office Documents:** Preview untuk Word, Excel, PowerPoint (menggunakan Google Docs Viewer atau Office Online)

**Implementasi:**
```tsx
// Component: FilePreviewModal
- Deteksi tipe file berdasarkan MIME type
- Render preview sesuai tipe file
- Tombol download tetap tersedia
- Fullscreen mode untuk PDF/image
```

**Manfaat:**
- Menghemat bandwidth
- Pengalaman pengguna lebih baik
- Mahasiswa bisa cepat melihat isi materi

---

### 2. **Progress Tracking untuk Mahasiswa** ⭐ HIGH PRIORITY

**Masalah saat ini:**
- Tidak ada cara untuk melacak materi mana yang sudah dibaca
- Tidak ada indikator progress pembelajaran
- Sulit untuk mengetahui materi yang belum dibuka

**Solusi:**
- **Status Badge:** Indikator visual untuk setiap materi:
  - 🟢 Sudah dibaca/diunduh
  - 🟡 Sedang dibaca (progress)
  - ⚪ Belum dibuka
- **Progress Bar:** Progress bar per mata kuliah menunjukkan persentase materi yang sudah dibaca
- **Last Accessed:** Tampilkan kapan terakhir kali materi diakses
- **Reading Time:** Estimasi waktu membaca untuk setiap materi

**Backend Requirements:**
- Content Type baru: `MateriAjarProgress` atau field di tabel relasi
- Fields: `mahasiswaId`, `materiAjarId`, `status` (unread/reading/completed), `lastAccessed`, `progress` (0-100), `timeSpent`

**Manfaat:**
- Mahasiswa bisa melacak progress pembelajaran
- Dosen bisa melihat engagement mahasiswa
- Meningkatkan motivasi belajar

---

### 3. **Pencarian dan Filter yang Lebih Advanced** ⭐ MEDIUM PRIORITY

**Masalah saat ini:**
- Hanya filter berdasarkan tahun akademik, semester, dan mata kuliah
- Tidak ada pencarian teks
- Tidak bisa filter berdasarkan jenis (RPS/Materi/Tugas)

**Solusi:**
- **Search Bar:** Pencarian berdasarkan judul dan deskripsi
- **Filter Multi-select:**
  - Filter berdasarkan jenis (RPS, Materi, Tugas) - bisa pilih multiple
  - Filter berdasarkan pertemuan ke
  - Filter berdasarkan tanggal (minggu ini, bulan ini, dll)
- **Sort Options:**
  - Terbaru → Terlama
  - Terlama → Terbaru
  - Berdasarkan pertemuan ke
  - Berdasarkan judul (A-Z, Z-A)

**Implementasi:**
```tsx
// Component: AdvancedFilters
- SearchInput dengan debounce
- Multi-select dropdown untuk jenis
- Date range picker
- Sort dropdown
```

**Manfaat:**
- Mahasiswa bisa menemukan materi lebih cepat
- Pengalaman browsing lebih baik
- Meningkatkan efisiensi penggunaan

---

### 4. **Komentar dan Diskusi per Materi** ⭐ MEDIUM PRIORITY

**Masalah saat ini:**
- Tidak ada cara untuk bertanya tentang materi
- Diskusi masih dilakukan di WhatsApp
- Pertanyaan dan jawaban tidak terarsip

**Solusi:**
- **Comment System:** Komentar untuk setiap materi ajar
- **Threaded Comments:** Support reply ke komentar
- **Mention System:** Mention dosen atau mahasiswa lain
- **Reactions:** Like/helpful untuk komentar
- **Notification:** Notifikasi untuk dosen ketika ada pertanyaan baru

**Backend Requirements:**
- Content Type: `MateriAjarComment`
- Fields: `materiAjar`, `mahasiswa`/`dosen`, `content`, `parentComment` (untuk reply), `createdAt`, `updatedAt`

**Manfaat:**
- Diskusi terpusat dan terarsip
- Dosen bisa menjawab pertanyaan langsung di platform
- Mahasiswa lain bisa belajar dari pertanyaan

---

### 5. **Bookmark/Favorite Materi** ⭐ LOW PRIORITY

**Masalah saat ini:**
- Tidak ada cara untuk menyimpan materi penting
- Harus scroll untuk menemukan materi yang sering diakses

**Solusi:**
- **Bookmark Button:** Tombol bookmark di setiap materi
- **Bookmarked Section:** Tab/section khusus untuk materi yang di-bookmark
- **Quick Access:** Bookmark muncul di dashboard untuk akses cepat

**Backend Requirements:**
- Content Type: `MateriAjarBookmark` atau many-to-many relation
- Fields: `mahasiswa`, `materiAjar`, `createdAt`

**Manfaat:**
- Mahasiswa bisa mengorganisir materi penting
- Akses cepat ke materi yang sering digunakan

---

### 6. **Rating dan Feedback untuk Materi** ⭐ LOW PRIORITY

**Masalah saat ini:**
- Tidak ada cara untuk memberikan feedback tentang kualitas materi
- Dosen tidak tahu apakah materi membantu atau tidak

**Solusi:**
- **Star Rating:** Rating 1-5 bintang untuk setiap materi
- **Feedback Form:** Form singkat untuk feedback (helpful, clear, complete)
- **Aggregate Rating:** Tampilkan rating rata-rata di card materi
- **Feedback Summary:** Dashboard untuk dosen melihat feedback materi mereka

**Backend Requirements:**
- Content Type: `MateriAjarRating`
- Fields: `materiAjar`, `mahasiswa`, `rating` (1-5), `feedback` (optional), `createdAt`

**Manfaat:**
- Dosen bisa meningkatkan kualitas materi berdasarkan feedback
- Mahasiswa lain bisa melihat rating sebelum mengakses materi

---

### 7. **Tampilan Grid/List View Toggle** ⭐ LOW PRIORITY

**Masalah saat ini:**
- Hanya tampilan tabel/list
- Tidak ada variasi tampilan

**Solusi:**
- **Grid View:** Card-based layout dengan thumbnail/preview
- **List View:** Tabel seperti saat ini
- **Toggle Button:** Tombol untuk switch antara grid dan list
- **Card Features:** Di grid view, card menampilkan:
  - Thumbnail/preview image
  - Judul dan deskripsi singkat
  - Badge jenis dan status
  - Quick actions (preview, download, bookmark)

**Manfaat:**
- Pilihan tampilan sesuai preferensi
- Grid view lebih visual dan menarik
- List view lebih compact untuk banyak data

---

### 8. **Timeline/Calendar View** ⭐ LOW PRIORITY

**Masalah saat ini:**
- Tidak ada visualisasi temporal dari materi
- Sulit melihat urutan materi berdasarkan pertemuan

**Solusi:**
- **Timeline View:** Visualisasi timeline berdasarkan pertemuan ke
- **Calendar View:** Tampilan kalender dengan materi di tanggal yang sesuai
- **Week View:** Tampilan per minggu dengan materi yang relevan

**Manfaat:**
- Visualisasi yang lebih intuitif
- Mudah melihat urutan pembelajaran
- Bisa melihat materi untuk minggu tertentu

---

### 9. **Download History** ⭐ LOW PRIORITY

**Masalah saat ini:**
- Tidak ada catatan materi yang sudah diunduh
- Sulit untuk menemukan file yang sudah diunduh sebelumnya

**Solusi:**
- **Download Log:** Catatan setiap download dengan timestamp
- **Download History Page:** Halaman khusus untuk melihat history download
- **Re-download Indicator:** Badge untuk materi yang sudah pernah diunduh

**Backend Requirements:**
- Content Type: `MateriAjarDownload`
- Fields: `materiAjar`, `mahasiswa`, `downloadedAt`, `fileUrl`

**Manfaat:**
- Mahasiswa bisa melacak file yang sudah diunduh
- Bisa re-download dengan mudah jika file hilang

---

### 10. **Badge untuk Materi Baru/Updated** ⭐ MEDIUM PRIORITY

**Masalah saat ini:**
- Tidak ada indikator materi baru atau yang baru diupdate
- Mahasiswa tidak tahu jika ada materi baru

**Solusi:**
- **New Badge:** Badge "BARU" untuk materi yang dibuat dalam 7 hari terakhir
- **Updated Badge:** Badge "DIPERBARUI" untuk materi yang diupdate dalam 7 hari terakhir
- **Notification Integration:** Notifikasi di dropdown untuk materi baru (sudah ada)

**Manfaat:**
- Mahasiswa langsung tahu ada materi baru
- Meningkatkan engagement dengan materi terbaru

---

### 11. **Link ke Tugas Terkait** ⭐ MEDIUM PRIORITY

**Masalah saat ini:**
- Tidak ada hubungan eksplisit antara materi dan tugas
- Mahasiswa harus mencari tugas secara terpisah

**Solusi:**
- **Related Tasks:** Link ke tugas yang terkait dengan materi tertentu
- **Material-Task Relation:** Relasi antara materi ajar dan tugas di backend
- **Quick Access:** Tombol cepat untuk melihat tugas terkait

**Backend Requirements:**
- Field `relatedTasks` di schema `MateriAjar` (many-to-many relation ke tugas)

**Manfaat:**
- Hubungan antara materi dan tugas lebih jelas
- Navigasi yang lebih mudah

---

### 12. **Embed Video dan Konten Interaktif** ⭐ HIGH PRIORITY

**Masalah saat ini:**
- Hanya support file dan link
- Tidak ada support untuk konten interaktif

**Solusi:**
- **Video Embed:** Support embed YouTube, Vimeo, atau video lokal
- **Interactive Content:** Support embed untuk:
  - Google Forms (untuk quiz)
  - Google Slides/PowerPoint Online
  - H5P interactive content
  - CodePen/JSFiddle untuk contoh kode

**Backend Requirements:**
- Field baru: `embedCode` atau `videoUrl` di schema
- Validasi untuk URL embed yang aman

**Manfaat:**
- Konten pembelajaran lebih kaya
- Mendukung berbagai jenis media pembelajaran
- Meningkatkan interaktivitas

---

## 🎨 UI/UX Improvements

### 1. **Skeleton Loader**
- Tambahkan skeleton loader saat loading materi
- Menggunakan `SkeletonTable` atau `SkeletonList` yang sudah ada

### 2. **Empty State yang Lebih Informatif**
- Pesan yang lebih jelas ketika tidak ada materi
- Suggestion untuk mahasiswa (hubungi dosen, dll)

### 3. **Loading States**
- Loading indicator saat preview file
- Progress bar saat download file besar

### 4. **Error Handling**
- Error message yang jelas jika file tidak bisa diakses
- Fallback jika preview tidak tersedia

**✅ Implementasi (UI/UX):**
- Skeleton: `SkeletonTable` saat loading materi (sudah dipakai).
- Empty state: pesan jelas + blok "Saran" (hubungi dosen / pilih semester) + tombol Hapus Filter.
- Loading: teks "Memuat preview..." di overlay FilePreviewModal; toast "Memulai unduh..." saat klik Unduh.
- Error: state `previewError` untuk gambar gagal dimuat; fallback "Gagal Memuat Preview" dengan Buka di Tab Baru / Unduh; pesan fallback untuk tipe tidak didukung diperjelas.

**Catatan dev:** Jika muncul error `Can't resolve 'tailwindcss'`, jalankan dev/build dari folder **saintek-landing**: `cd saintek-landing && npm run dev`.

---

## 📊 Prioritas Implementasi

### Phase 1 (High Priority - Quick Wins):
1. ✅ Preview File Langsung di Browser (PDF, Image)
2. ✅ Badge untuk Materi Baru/Updated
3. ✅ Pencarian dan Filter yang Lebih Advanced
4. ✅ Skeleton Loader dan Empty State

### Phase 2 (Medium Priority):
5. ✅ Progress Tracking untuk Mahasiswa
6. ✅ Komentar dan Diskusi per Materi
7. ✅ Link ke Tugas Terkait
8. ✅ Embed Video dan Konten Interaktif

### Phase 3 (Low Priority - Nice to Have):
9. ✅ Bookmark/Favorite Materi
10. ✅ Rating dan Feedback untuk Materi
11. ✅ Tampilan Grid/List View Toggle
12. ✅ Timeline View (by pertemuan)
13. ✅ Download History

---

## 🔧 Technical Considerations

### Backend Changes Needed:
1. **Schema Updates:**
   - Tambah field `embedCode` atau `videoUrl` untuk embed content
   - Tambah field `relatedTasks` untuk relasi ke tugas
   - Tambah field `thumbnail` untuk preview image

2. **New Content Types:**
   - `MateriAjarProgress` - untuk tracking progress
   - `MateriAjarComment` - untuk komentar
   - `MateriAjarBookmark` - untuk bookmark
   - `MateriAjarRating` - untuk rating
   - `MateriAjarDownload` - untuk download history

3. **API Endpoints:**
   - `POST /api/siakad/materi-ajar/:id/mark-read` - mark as read
   - `POST /api/siakad/materi-ajar/:id/comments` - add comment
   - `POST /api/siakad/materi-ajar/:id/bookmark` - bookmark/unbookmark
   - `POST /api/siakad/materi-ajar/:id/rating` - submit rating
   - `GET /api/siakad/materi-ajar/:id/progress` - get progress

### Frontend Libraries Needed:
- `react-pdf` atau `pdfjs-dist` - untuk PDF viewer
- `react-player` - untuk video player
- `react-image-gallery` atau `yet-another-react-lightbox` - untuk image gallery
- `react-datepicker` - untuk date range picker
- `react-select` - untuk multi-select dropdown

---

## 📝 Notes

- Fitur-fitur ini bisa diimplementasikan secara bertahap
- Mulai dari fitur yang paling berdampak tinggi dan mudah diimplementasikan
- Test setiap fitur sebelum lanjut ke fitur berikutnya
- Kumpulkan feedback dari mahasiswa dan dosen untuk prioritas selanjutnya
