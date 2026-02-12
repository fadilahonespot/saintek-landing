/**
 * Utility functions untuk formatting data
 */

/**
 * Format tanggal ke format Indonesia
 */
export function formatDate(dateString: string | Date | null | undefined): string {
  if (!dateString) return '-';
  
  try {
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    if (isNaN(date.getTime())) return '-';
    
    return date.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return '-';
  }
}

/**
 * Format tanggal dengan waktu
 */
export function formatDateTime(dateString: string | Date | null | undefined): string {
  if (!dateString) return '-';
  
  try {
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    if (isNaN(date.getTime())) return '-';
    
    return date.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

/**
 * Format tanggal singkat (DD/MM/YYYY)
 */
export function formatDateShort(dateString: string | Date | null | undefined): string {
  if (!dateString) return '-';
  
  try {
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    if (isNaN(date.getTime())) return '-';
    
    return date.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    return '-';
  }
}

/**
 * Format waktu (HH:MM)
 */
export function formatTime(timeString: string | null | undefined): string {
  if (!timeString) return '-';
  
  try {
    // Handle format "HH:MM:SS" atau "HH:MM"
    const parts = timeString.split(':');
    if (parts.length >= 2) {
      return `${parts[0]}:${parts[1]}`;
    }
    return timeString;
  } catch {
    return '-';
  }
}

/**
 * Format angka dengan pemisah ribuan
 */
export function formatNumber(num: number | null | undefined): string {
  if (num === null || num === undefined) return '-';
  return new Intl.NumberFormat('id-ID').format(num);
}

/**
 * Format IPK/IPS dengan 2 desimal
 */
export function formatIPK(ipk: number | null | undefined): string {
  if (ipk === null || ipk === undefined) return '-';
  return ipk.toFixed(2);
}

/**
 * Format nilai dengan 1 desimal
 */
export function formatNilai(nilai: number | null | undefined): string {
  if (nilai === null || nilai === undefined) return '-';
  return nilai.toFixed(1);
}

/**
 * Format grade
 */
export function formatGrade(grade: string | null | undefined): string {
  if (!grade) return '-';
  
  const gradeMap: Record<string, string> = {
    A: 'A',
    A_MINUS: 'A-',
    B_PLUS: 'B+',
    B: 'B',
    B_MINUS: 'B-',
    C_PLUS: 'C+',
    C: 'C',
    C_MINUS: 'C-',
    D: 'D',
    E: 'E',
  };
  
  return gradeMap[grade] || grade;
}

/**
 * Format status KRS
 */
export function formatStatusKRS(status: string): { label: string; color: string } {
  const statusMap: Record<string, { label: string; color: string }> = {
    pending: { label: 'Menunggu', color: 'bg-amber-100 text-amber-800' },
    approved: { label: 'Disetujui', color: 'bg-emerald-100 text-emerald-700' },
    rejected: { label: 'Ditolak', color: 'bg-red-100 text-red-700' },
    cancelled: { label: 'Dibatalkan', color: 'bg-slate-100 text-slate-600' },
  };
  
  return statusMap[status] || { label: status, color: 'bg-slate-100 text-slate-600' };
}

/**
 * Format status mahasiswa
 */
export function formatStatusMahasiswa(status: string): string {
  const statusMap: Record<string, string> = {
    aktif: 'Aktif',
    cuti: 'Cuti',
    do: 'Drop Out',
    lulus: 'Lulus',
    mengundurkan_diri: 'Mengundurkan Diri',
  };
  
  return statusMap[status] || status;
}

/**
 * Format semester
 */
export function formatSemester(semester: 'ganjil' | 'genap' | string): string {
  return semester === 'ganjil' ? 'Ganjil' : semester === 'genap' ? 'Genap' : semester;
}

/**
 * Dapatkan periode mulai dan akhir semester (formatted Indonesia).
 * Ganjil: 1 Agt year1 - 31 Jan year2; Genap: 1 Feb - 31 Jul year2
 */
export function getPeriodeSemester(
  tahunAkademik: string,
  semester: string
): { periodeMulai: string; periodeAkhir: string } | null {
  const m = tahunAkademik?.match(/^(\d{4})\/(\d{4})$/);
  if (!m) return null;
  const year1 = parseInt(m[1], 10);
  const year2 = parseInt(m[2], 10);
  if (year2 !== year1 + 1) return null;

  const sem = String(semester || '').toLowerCase();
  let start: Date;
  let end: Date;

  if (sem === 'ganjil') {
    start = new Date(year1, 7, 1);   // 1 Agustus
    end = new Date(year2, 0, 31);    // 31 Januari
  } else if (sem === 'genap') {
    start = new Date(year2, 1, 1);   // 1 Februari
    end = new Date(year2, 6, 31);    // 31 Juli
  } else {
    return null;
  }

  const fmt = (d: Date) =>
    d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  return { periodeMulai: fmt(start), periodeAkhir: fmt(end) };
}

/**
 * Dapatkan deadline pengisian nilai untuk semester (Ganjil: 15 Feb, Genap: 15 Agu)
 */
export function getDeadlineNilai(tahunAkademik: string, semester: string): string | null {
  const m = tahunAkademik?.match(/^(\d{4})\/(\d{4})$/);
  if (!m) return null;
  const year2 = parseInt(m[2], 10);
  const sem = String(semester || '').toLowerCase();
  let deadline: Date;
  if (sem === 'ganjil') {
    deadline = new Date(year2, 1, 15); // 15 Februari
  } else if (sem === 'genap') {
    deadline = new Date(year2, 7, 15); // 15 Agustus
  } else {
    return null;
  }
  return deadline.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * Dapatkan tahun akademik dan semester aktif berdasarkan tanggal berjalan.
 * Pola umum: Ganjil = Agt–Jan, Genap = Feb–Jul
 */
export function getActiveTahunSemester(date?: Date): { tahunAkademik: string; semester: 'ganjil' | 'genap' } {
  const d = date || new Date();
  const month = d.getMonth() + 1; // 1-12
  const year = d.getFullYear();

  if (month >= 2 && month <= 7) {
    // Feb–Jul: Semester Genap
    return { tahunAkademik: `${year - 1}/${year}`, semester: 'genap' };
  }
  // Agt–Jan: Semester Ganjil
  if (month >= 8) {
    return { tahunAkademik: `${year}/${year + 1}`, semester: 'ganjil' };
  }
  // Januari: masih Ganjil tahun sebelumnya
  return { tahunAkademik: `${year - 1}/${year}`, semester: 'ganjil' };
}

/**
 * Format hari
 */
export function formatHari(hari: string): string {
  const hariMap: Record<string, string> = {
    senin: 'Senin',
    selasa: 'Selasa',
    rabu: 'Rabu',
    kamis: 'Kamis',
    jumat: 'Jumat',
    sabtu: 'Sabtu',
    minggu: 'Minggu',
  };
  
  return hariMap[hari.toLowerCase()] || hari;
}

/**
 * Format file size
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/**
 * Truncate text dengan ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength)}...`;
}

/**
 * Strip HTML tags
 */
export function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '').trim();
}

/**
 * Format NIM dengan separator
 */
export function formatNIM(nim: string): string {
  if (!nim) return '-';
  // Format: XXX-XXXX-XXXX
  if (nim.length === 9) {
    return `${nim.substring(0, 3)}-${nim.substring(3, 7)}-${nim.substring(7)}`;
  }
  return nim;
}

/**
 * Format NIDN dengan separator
 */
export function formatNIDN(nidn: string): string {
  if (!nidn) return '-';
  // Format: XXXX-XXXX-XXXX
  if (nidn.length === 10) {
    return `${nidn.substring(0, 4)}-${nidn.substring(4, 8)}-${nidn.substring(8)}`;
  }
  return nidn;
}
