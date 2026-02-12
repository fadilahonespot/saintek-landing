# Analisis Content Type untuk Fitur Materi Ajar

## 📊 Ringkasan Content Type yang Perlu Ditambahkan

### Total: **5 Content Type Baru**

---

## 📋 Daftar Content Type

### 1. **MateriAjarProgress** 
**Fungsi:** Tracking progress pembelajaran mahasiswa per materi

**Fields:**
- `mahasiswa` (relation: manyToOne → Mahasiswa)
- `materiAjar` (relation: manyToOne → MateriAjar)
- `status` (enumeration: 'unread' | 'reading' | 'completed')
- `progress` (integer: 0-100)
- `lastAccessed` (datetime)
- `timeSpent` (integer: detik)
- `createdAt` (datetime)
- `updatedAt` (datetime)

**Unique Constraint:** `mahasiswa` + `materiAjar` (satu mahasiswa hanya punya satu progress per materi)

**Digunakan untuk:**
- Progress Tracking (fitur #2)
- Badge status (sudah dibaca/belum)
- Progress bar per mata kuliah

---

### 2. **MateriAjarComment**
**Fungsi:** Komentar dan diskusi per materi ajar

**Fields:**
- `materiAjar` (relation: manyToOne → MateriAjar)
- `author` (relation: manyToOne → Mahasiswa atau Dosen, via polymorphic atau separate fields)
- `authorType` (enumeration: 'mahasiswa' | 'dosen')
- `content` (text, required)
- `parentComment` (relation: manyToOne → MateriAjarComment, untuk reply)
- `isEdited` (boolean, default: false)
- `createdAt` (datetime)
- `updatedAt` (datetime)

**Digunakan untuk:**
- Komentar dan Diskusi (fitur #4)
- Threaded comments (reply)
- Mention system

**Note:** Bisa juga menggunakan polymorphic relation untuk author, atau membuat field terpisah `mahasiswa` dan `dosen` dengan validasi hanya satu yang terisi.

---

### 3. **MateriAjarBookmark**
**Fungsi:** Bookmark/favorite materi oleh mahasiswa

**Fields:**
- `mahasiswa` (relation: manyToOne → Mahasiswa)
- `materiAjar` (relation: manyToOne → MateriAjar)
- `createdAt` (datetime)

**Unique Constraint:** `mahasiswa` + `materiAjar` (satu mahasiswa hanya bisa bookmark sekali per materi)

**Digunakan untuk:**
- Bookmark/Favorite (fitur #5)
- Quick access di dashboard

**Alternatif:** Bisa menggunakan many-to-many relation langsung di Mahasiswa, tapi lebih baik pakai Content Type terpisah untuk fleksibilitas (bisa tambah field seperti `notes`, `tags`, dll di masa depan).

---

### 4. **MateriAjarRating**
**Fungsi:** Rating dan feedback mahasiswa untuk materi

**Fields:**
- `materiAjar` (relation: manyToOne → MateriAjar)
- `mahasiswa` (relation: manyToOne → Mahasiswa)
- `rating` (integer: 1-5, required)
- `feedback` (text, optional)
- `feedbackType` (enumeration: 'helpful' | 'clear' | 'complete', optional)
- `createdAt` (datetime)
- `updatedAt` (datetime)

**Unique Constraint:** `mahasiswa` + `materiAjar` (satu mahasiswa hanya bisa rate sekali per materi, tapi bisa update)

**Digunakan untuk:**
- Rating dan Feedback (fitur #6)
- Aggregate rating display
- Feedback summary untuk dosen

---

### 5. **MateriAjarDownload**
**Fungsi:** History download materi oleh mahasiswa

**Fields:**
- `materiAjar` (relation: manyToOne → MateriAjar)
- `mahasiswa` (relation: manyToOne → Mahasiswa)
- `fileUrl` (string, untuk tracking file yang diunduh)
- `downloadedAt` (datetime)
- `ipAddress` (string, optional - untuk analytics)
- `userAgent` (string, optional - untuk analytics)

**Tidak ada unique constraint:** Satu mahasiswa bisa download berkali-kali (untuk tracking history)

**Digunakan untuk:**
- Download History (fitur #9)
- Re-download indicator
- Analytics untuk dosen

---

## 🔄 Modifikasi Content Type yang Sudah Ada

### **MateriAjar** (Content Type yang sudah ada)
**Fields yang perlu ditambahkan:**
- `embedCode` (text, optional) - untuk embed video/konten interaktif
- `videoUrl` (string, optional) - untuk URL video (YouTube, Vimeo, dll)
- `thumbnail` (media: images, optional) - untuk preview image
- `relatedTasks` (relation: manyToMany → MateriAjar, filter: jenis='tugas') - untuk link ke tugas terkait

**Note:** `relatedTasks` bisa menggunakan self-relation many-to-many dengan filter, atau membuat Content Type terpisah untuk Tugas jika belum ada.

---

## 📊 Ringkasan Tabel

| No | Content Type | Jumlah Field | Unique Constraint | Prioritas |
|----|--------------|--------------|-------------------|-----------|
| 1 | MateriAjarProgress | 7 fields | mahasiswa + materiAjar | HIGH |
| 2 | MateriAjarComment | 7-8 fields | - (bisa banyak komentar) | MEDIUM |
| 3 | MateriAjarBookmark | 3 fields | mahasiswa + materiAjar | LOW |
| 4 | MateriAjarRating | 6 fields | mahasiswa + materiAjar | LOW |
| 5 | MateriAjarDownload | 5-7 fields | - (bisa banyak download) | LOW |
| - | **MateriAjar** (modifikasi) | +4 fields | - | HIGH |

---

## 🎯 Rekomendasi Implementasi Bertahap

### Phase 1 (Minimal - High Priority):
**Content Type yang diperlukan:**
1. ✅ **MateriAjarProgress** - untuk progress tracking dan badge status
2. ✅ **Modifikasi MateriAjar** - tambah `embedCode`, `videoUrl`, `thumbnail`

**Total: 1 Content Type baru + modifikasi 1 Content Type**

### Phase 2 (Medium Priority):
**Content Type yang diperlukan:**
3. ✅ **MateriAjarComment** - untuk komentar dan diskusi

**Total: +1 Content Type baru**

### Phase 3 (Low Priority - Nice to Have):
**Content Type yang diperlukan:**
4. ✅ **MateriAjarBookmark** - untuk bookmark
5. ✅ **MateriAjarRating** - untuk rating
6. ✅ **MateriAjarDownload** - untuk download history

**Total: +3 Content Type baru**

---

## 💡 Optimasi Alternatif

### Opsi 1: Menggabungkan beberapa fitur
Bisa menggabungkan beberapa data ke satu Content Type untuk mengurangi jumlah Content Type:

**MateriAjarInteraction** (menggabungkan Progress, Bookmark, Rating):
- `mahasiswa`, `materiAjar`
- `status` (progress)
- `isBookmarked` (boolean)
- `rating` (integer, nullable)
- `feedback` (text, nullable)
- `lastAccessed`, `timeSpent`

**Keuntungan:** Hanya 1 Content Type untuk 3 fitur
**Kerugian:** Kurang fleksibel, sulit untuk query terpisah

### Opsi 2: Menggunakan JSON field
Beberapa data bisa disimpan sebagai JSON di Content Type yang sudah ada:

**Di MateriAjarProgress:**
- `metadata` (JSON) - untuk menyimpan bookmark status, rating, dll

**Keuntungan:** Lebih sedikit Content Type
**Kerugian:** Sulit untuk query dan indexing, kurang terstruktur

### Opsi 3: Tetap Terpisah (Rekomendasi)
Menggunakan Content Type terpisah untuk setiap fitur.

**Keuntungan:**
- Struktur data jelas dan terstruktur
- Mudah untuk query dan indexing
- Fleksibel untuk pengembangan di masa depan
- Mudah untuk maintenance

**Kerugian:**
- Lebih banyak Content Type
- Lebih banyak relasi

---

## 📝 Kesimpulan

**Total Content Type Baru: 5**
**Content Type yang Dimodifikasi: 1 (MateriAjar)**

**Rekomendasi:** Implementasi bertahap dimulai dari Phase 1 (1 Content Type baru + modifikasi), kemudian Phase 2 (+1), dan Phase 3 (+3) sesuai kebutuhan dan prioritas.
