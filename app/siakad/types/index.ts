/**
 * Type definitions untuk SIAKAD
 */

// User & Auth Types
export interface User {
  id: number;
  username: string;
  email: string;
  role?: {
    id: number;
    name: string;
    type: string;
  };
}

export interface AuthResponse {
  jwt: string;
  user: User;
}

// Mahasiswa Types
export interface Faculty {
  id: number;
  namaFakultas: string;
  namaDekan?: string;
  nidnDekan?: string;
  ttdDekan?: any;
}

export interface Program {
  id: number;
  name: string;
  slug?: string;
  namaKaprodi?: string;
  nidnKaprodi?: string;
  faculty_rel?: Faculty;
  ttdKaprodi?: any;
}

export interface DosenWali {
  id: number;
  nidn: string;
  nama: string;
  gelar?: string;
  email?: string;
}

export interface Mahasiswa {
  id: number;
  nim: string;
  nama: string;
  email: string;
  telepon?: string;
  alamat?: string;
  jenisKelamin?: 'L' | 'P';
  tempatLahir?: string;
  tanggalLahir?: string;
  tahunMasuk: number;
  semester: number;
  statusMahasiswa: 'aktif' | 'cuti' | 'do' | 'lulus' | 'mengundurkan_diri';
  ipk?: number;
  totalSks?: number;
  program?: Program | number;
  dosenWali?: DosenWali | number;
  foto?: {
    id: number;
    url: string;
  };
}

// Dosen Types
export interface Dosen {
  id: number;
  nidn: string;
  nama: string;
  gelar?: string;
  jabatanFungsional?: string;
  bidangKeahlian?: string;
  email?: string;
  program?: Program | number;
}

// Matakuliah Types
export interface Matakuliah {
  id: number;
  kode: string;
  nama: string;
  sks: number;
  semester: number;
  jenis: string;
  kuota: number;
  statusMatakuliah: 'aktif' | 'tidak_aktif';
  program?: Program | number;
  prerequisite?: Matakuliah[] | number[];
}

// Jadwal Types
export interface Jadwal {
  id: number;
  hari: 'senin' | 'selasa' | 'rabu' | 'kamis' | 'jumat' | 'sabtu' | 'minggu';
  jamMulai: string;
  jamSelesai: string;
  ruangan: string;
  kelas: string;
  sesi?: 'sesi_1' | 'sesi_2' | 'penuh' | '1' | '2';
  kapasitas: number;
  tahunAkademik: string;
  semester: 'ganjil' | 'genap';
  statusJadwal: 'aktif' | 'tidak_aktif';
  matakuliah?: Matakuliah | number;
  dosen?: Dosen | number;
}

// KRS Types
export interface KRS {
  id: number;
  tahunAkademik: string;
  semester: 'ganjil' | 'genap';
  statusKrs: 'pending' | 'approved' | 'rejected' | 'cancelled';
  mahasiswa?: Mahasiswa | number;
  jadwal?: Jadwal | number;
  matakuliah?: Matakuliah | number;
  approvedBy?: Dosen | number;
  approvedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Nilai Types
export interface Nilai {
  id: number;
  nilaiTugas?: number;
  nilaiUts?: number;
  nilaiUas?: number;
  nilaiAkhir?: number;
  grade?: string;
  bobot?: number;
  statusNilai?: 'draft' | 'final';
  tahunAkademik: string;
  semester: 'ganjil' | 'genap';
  mahasiswa?: Mahasiswa | number;
  matakuliah?: Matakuliah | number;
  jadwal?: Jadwal | number;
  createdAt?: string;
  updatedAt?: string;
}

// Pengumuman Types (content/body optional - API may return either)
export interface Pengumuman {
  id: number;
  title: string;
  content?: string;
  body?: string;
  slug: string;
  kategori?: string;
  targetAudience?: 'mahasiswa' | 'dosen' | 'semua' | string;
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  cover?: { url: string };
  file?: { url: string; name: string };
}

// Materi Ajar Types
export interface MateriAjar {
  id: number;
  judul: string;
  jenis: 'rps' | 'materi' | 'tugas';
  deskripsi?: string;
  file?: {
    id: number;
    url: string;
    name: string;
    mime: string;
    size: number;
  };
  jadwal?: Jadwal | number;
  createdAt?: string;
  updatedAt?: string;
}

// Absensi Types
export interface Absensi {
  id: number;
  tanggal: string;
  status: 'hadir' | 'izin' | 'sakit' | 'alpha';
  keterangan?: string;
  mahasiswa?: Mahasiswa | number;
  jadwal?: Jadwal | number;
  createdAt?: string;
  updatedAt?: string;
}

// API Response Types
export interface ApiResponse<T> {
  data: T;
  meta?: {
    pagination?: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}

export interface ApiError {
  error: {
    message: string;
    status?: number;
  };
}

// Form Types
export interface KRSFormData {
  tahunAkademik: string;
  semester: 'ganjil' | 'genap';
  matakuliahIds: number[];
}

export interface NilaiFormData {
  nilaiTugas?: number;
  nilaiUts?: number;
  nilaiUas?: number;
  statusNilai?: 'draft' | 'final';
}

// Filter Types
export interface FilterOptions {
  tahunAkademik?: string;
  semester?: 'ganjil' | 'genap';
  status?: string;
  search?: string;
}
