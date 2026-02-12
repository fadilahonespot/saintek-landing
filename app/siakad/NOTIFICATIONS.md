# Dokumentasi Sistem Notifikasi SIAKAD

Dokumen ini menjelaskan semua notifikasi yang ada di sistem SIAKAD dan notifikasi yang bisa ditambahkan.

## ✅ Notifikasi yang Sudah Diimplementasikan

### 1. **Notifikasi KRS Pending untuk Dosen** 🔔
**Lokasi:** `components/NotificationsDropdown.tsx`

**Deskripsi:**
- Notifikasi muncul ketika ada mahasiswa wali yang mengajukan KRS dengan status `pending`
- **Scope:** Hanya muncul untuk dosen wali yang bersangkutan (bukan semua dosen)
- **Cara kerja:**
  1. Sistem mencari semua mahasiswa yang `dosenWali = dosenId`
  2. Mengambil KRS dengan status `pending` dari mahasiswa-mahasiswa tersebut
  3. Menampilkan badge count dan notifikasi di dropdown

**Tampilan:**
- Badge count di bell icon (warna amber)
- Notifikasi di dropdown dengan icon BookOpen
- Link ke halaman `/siakad/dosen/krs`

**Status:** ✅ Sudah benar - hanya untuk dosen wali yang bersangkutan

---

### 2. **Notifikasi Persetujuan KRS untuk Mahasiswa** ✅
**Lokasi:** `components/NotificationsDropdown.tsx`

**Deskripsi:**
- Notifikasi muncul ketika KRS mahasiswa disetujui atau ditolak oleh dosen wali
- **Scope:** Hanya muncul untuk mahasiswa yang KRS-nya disetujui/ditolak
- **Filter:** Hanya menampilkan KRS yang disetujui/ditolak dalam 7 hari terakhir
- **Limit:** Maksimal 5 notifikasi terbaru

**Tampilan:**
- Icon hijau (CheckCircle) untuk KRS yang disetujui
- Icon merah (XCircle) untuk KRS yang ditolak
- Menampilkan nama mata kuliah dan tanggal persetujuan
- Link ke halaman `/siakad/krs`

**Status:** ✅ Baru ditambahkan - hanya untuk mahasiswa yang bersangkutan

---

### 3. **Pengumuman Terbaru** 📢
**Lokasi:** `components/NotificationsDropdown.tsx`

**Deskripsi:**
- Menampilkan pengumuman terbaru (5 pengumuman)
- **Scope:** 
  - Untuk mahasiswa: pengumuman dengan `targetAudience = 'mahasiswa'` atau `'semua'`
  - Untuk dosen: pengumuman dengan `targetAudience = 'dosen'` atau `'semua'`

**Tampilan:**
- Icon FileText
- Judul pengumuman (line-clamp 2)
- Tanggal publish
- Link ke detail pengumuman

**Status:** ✅ Sudah ada

---

### 4. **Toast Notifications** 💬
**Lokasi:** `components/Toast.tsx`

**Deskripsi:**
- Notifikasi sementara untuk feedback aksi user
- Muncul di bagian bawah layar
- Auto-dismiss setelah 4 detik

**Tipe:**
- `success` - Hijau (bg-emerald-600)
- `error` - Merah (bg-red-600)
- `info` - Abu-abu (bg-slate-700)

**Digunakan untuk:**
- Success: KRS berhasil diajukan, nilai berhasil disimpan, dll
- Error: Gagal memuat data, validasi gagal, dll
- Info: Informasi umum

**Status:** ✅ Sudah ada

---

### 5. **Notifikasi Materi Ajar Baru** 📚
**Lokasi:** `components/NotificationsDropdown.tsx`

**Deskripsi:**
- Notifikasi untuk mahasiswa ketika dosen mengupload materi ajar baru (RPS atau Materi)
- **Scope:** Hanya untuk mahasiswa yang mengambil mata kuliah tersebut (berdasarkan KRS approved)
- **Filter:** Hanya menampilkan materi ajar yang dibuat dalam 7 hari terakhir
- **Limit:** Maksimal 5 notifikasi terbaru

**Tampilan:**
- Icon FolderOpen (warna teal)
- Judul materi ajar
- Nama mata kuliah dan tanggal upload
- Link ke halaman `/siakad/materi-ajar`

**Status:** ✅ Baru diimplementasikan

---

### 6. **Notifikasi Tugas Baru** 📝
**Lokasi:** `components/NotificationsDropdown.tsx`

**Deskripsi:**
- Notifikasi untuk mahasiswa ketika ada tugas baru dari dosen
- **Scope:** Hanya untuk mahasiswa yang mengambil mata kuliah tersebut (berdasarkan KRS approved)
- **Filter:** Hanya menampilkan tugas yang dibuat dalam 7 hari terakhir
- **Limit:** Maksimal 5 notifikasi terbaru

**Tampilan:**
- Icon ClipboardList (warna blue)
- Judul tugas
- Nama mata kuliah dan tanggal upload
- Link ke halaman `/siakad/materi-ajar`

**Status:** ✅ Baru diimplementasikan

---

## 🔄 Notifikasi yang Bisa Ditambahkan (Rekomendasi)

### 1. **Notifikasi Deadline Pengajuan KRS** ⏰
**Deskripsi:**
- Notifikasi untuk mahasiswa tentang deadline pengajuan KRS
- Muncul beberapa hari sebelum deadline

**Implementasi:**
- Perlu field `deadlineKRS` di config/tahun akademik
- Notifikasi muncul X hari sebelum deadline

**Prioritas:** Medium

---

### 4. **Notifikasi Deadline Tugas** ⏰
**Deskripsi:**
- Notifikasi reminder untuk mahasiswa tentang deadline pengumpulan tugas
- Muncul beberapa hari sebelum deadline

**Implementasi:**
- Perlu field `deadline` di tugas
- Notifikasi muncul 3 hari, 1 hari, dan hari H sebelum deadline

**Prioritas:** Medium

---

### 5. **Notifikasi Nilai Baru** 📊
**Deskripsi:**
- Notifikasi untuk mahasiswa ketika dosen menginput/mengupdate nilai
- **Scope:** Hanya untuk mahasiswa yang nilainya diupdate

**Implementasi:**
- Track `updatedAt` di nilai
- Filter nilai yang diupdate dalam 7 hari terakhir
- Hanya untuk nilai yang sudah final

**Prioritas:** Medium

---

### 6. **Notifikasi Jadwal Berubah** 📅
**Deskripsi:**
- Notifikasi untuk mahasiswa ketika jadwal kuliah berubah (ruangan, waktu, dll)
- **Scope:** Hanya untuk mahasiswa yang mengambil mata kuliah tersebut

**Implementasi:**
- Track perubahan jadwal dengan lifecycle hook
- Bandingkan nilai lama dan baru
- Notifikasi jika ada perubahan signifikan

**Prioritas:** Low

---

### 7. **Notifikasi Absensi Rendah** ⚠️
**Deskripsi:**
- Notifikasi warning untuk mahasiswa jika tingkat kehadiran rendah
- Muncul jika kehadiran < 75% atau < threshold tertentu

**Implementasi:**
- Hitung persentase kehadiran per mata kuliah
- Notifikasi jika < threshold
- Bisa muncul per semester atau per mata kuliah

**Prioritas:** Medium

---

### 8. **Notifikasi IPK/IPS Update** 📈
**Deskripsi:**
- Notifikasi untuk mahasiswa ketika IPK/IPS mereka terupdate
- Muncul setelah nilai final diinput dan IPK dihitung ulang

**Implementasi:**
- Track perubahan IPK di lifecycle hook mahasiswa
- Notifikasi jika IPK berubah (naik atau turun)

**Prioritas:** Low

---

### 9. **Notifikasi Pengumuman Penting** 🔴
**Deskripsi:**
- Notifikasi khusus untuk pengumuman yang ditandai sebagai "penting"
- Badge berbeda atau prioritas lebih tinggi

**Implementasi:**
- Perlu field `isImportant` atau `priority` di pengumuman
- Tampilkan di bagian atas dropdown dengan styling berbeda

**Prioritas:** Low

---

### 10. **Notifikasi Reminder untuk Dosen** 📋
**Deskripsi:**
- Notifikasi untuk dosen tentang:
  - Deadline input nilai
  - Reminder untuk approve KRS yang sudah lama pending
  - Reminder untuk upload materi ajar

**Implementasi:**
- Perlu config untuk deadline input nilai
- Track KRS yang pending > X hari
- Track jadwal yang belum punya materi ajar

**Prioritas:** Medium

---

## 📊 Ringkasan Notifikasi

| No | Notifikasi | Untuk | Status | Prioritas |
|----|-----------|-------|--------|-----------|
| 1 | KRS Pending | Dosen Wali | ✅ Ada | - |
| 2 | KRS Approval | Mahasiswa | ✅ Ada | - |
| 3 | Pengumuman Terbaru | Semua | ✅ Ada | - |
| 4 | Toast Notifications | Semua | ✅ Ada | - |
| 5 | Materi Ajar Baru | Mahasiswa | ✅ Ada | - |
| 6 | Tugas Baru | Mahasiswa | ✅ Ada | - |
| 7 | Deadline Pengajuan KRS | Mahasiswa | ❌ Belum | Medium |
| 8 | Deadline Tugas | Mahasiswa | ❌ Belum | Medium |
| 9 | Nilai Baru | Mahasiswa | ❌ Belum | Medium |
| 10 | Jadwal Berubah | Mahasiswa | ❌ Belum | Low |
| 11 | Absensi Rendah | Mahasiswa | ❌ Belum | Medium |
| 12 | IPK/IPS Update | Mahasiswa | ❌ Belum | Low |
| 13 | Pengumuman Penting | Semua | ❌ Belum | Low |
| 14 | Reminder untuk Dosen | Dosen | ❌ Belum | Medium |

---

## 🔧 Struktur Notifikasi Saat Ini

### Badge Count
- Dihitung dari: `pendingKrsCount + recentKRSApprovals.length + recentMateriAjar.length + recentTugas.length`
- Hanya muncul jika `badgeCount > 0`
- Maksimal menampilkan "99+"

### Dropdown Content (untuk Dosen)
1. **KRS Pending** - dengan link ke `/siakad/dosen/krs`
2. **Pengumuman Terbaru** - dengan link ke detail pengumuman
3. **Empty State** - jika tidak ada notifikasi

### Dropdown Content (untuk Mahasiswa)
1. **KRS Approval** - dengan link ke `/siakad/krs`
2. **Tugas Baru** - dengan link ke `/siakad/materi-ajar`
3. **Materi Ajar Baru** - dengan link ke `/siakad/materi-ajar`
4. **Pengumuman Terbaru** - dengan link ke detail pengumuman
5. **Empty State** - jika tidak ada notifikasi

---

## 💡 Rekomendasi Implementasi Selanjutnya

### High Priority
✅ **Sudah diimplementasikan:**
- Notifikasi Materi Ajar Baru
- Notifikasi Tugas Baru

### Medium Priority
1. **Notifikasi Deadline Tugas** - Membantu mahasiswa tidak lupa deadline
2. **Notifikasi Nilai Baru** - Informasi penting untuk mahasiswa
3. **Notifikasi Absensi Rendah** - Warning untuk mahasiswa
4. **Notifikasi Deadline Pengajuan KRS** - Reminder untuk mahasiswa

### Low Priority
5. **Notifikasi Jadwal Berubah** - Informasi perubahan jadwal
6. **Notifikasi IPK/IPS Update** - Update nilai IPK/IPS
7. **Notifikasi Pengumuman Penting** - Prioritas tinggi untuk pengumuman
8. **Reminder untuk Dosen** - Deadline input nilai, approve KRS, dll

---

## 📝 Catatan Teknis

- Semua notifikasi menggunakan scope yang tepat (hanya untuk user yang relevan)
- Notifikasi menggunakan format yang konsisten
- Badge count dihitung secara real-time saat dropdown dibuka
- Notifikasi KRS approval hanya menampilkan yang dalam 7 hari terakhir
- Pengumuman terbaru dibatasi 5 item
