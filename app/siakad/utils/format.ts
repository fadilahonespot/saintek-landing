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
 * Format sesi perkuliahan
 */
export function formatSesi(sesi?: string | null): string {
  if (sesi === 'sesi_2' || sesi === '2') return 'Sesi 2';
  if (sesi === 'penuh') return 'Semester Penuh';
  return 'Sesi 1';
}

export function formatSesiBadge(sesi?: string | null): { label: string; color: string } {
  if (sesi === 'sesi_2' || sesi === '2') {
    return { label: 'Sesi 2', color: 'bg-purple-100 text-purple-700 border-purple-200' };
  }
  if (sesi === 'penuh') {
    return { label: 'Penuh', color: 'bg-amber-100 text-amber-700 border-amber-200' };
  }
  return { label: 'Sesi 1', color: 'bg-sky-100 text-sky-700 border-sky-200' };
}

/**
 * Dapatkan periode mulai dan akhir semester.
 * DEPRECATED: Gunakan data dari API /api/siakad/config/deadline-nilai
 */
export function getPeriodeSemester(
  tahunAkademik: string,
  semester: string
): { periodeMulai: string; periodeAkhir: string } | null {
  // Hardcode dihapus. Sekarang diserahkan ke API backend agar dinamis.
  return null;
}

/**
 * Dapatkan deadline pengisian nilai.
 * DEPRECATED: Gunakan data dari API /api/siakad/config/deadline-nilai
 */
export function getDeadlineNilai(tahunAkademik: string, semester: string): string | null {
  // Hardcode dihapus. Sekarang diserahkan ke API backend agar dinamis.
  return null;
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
 * Strip HTML tags / Extract text from Strapi Blocks
 */
export function stripHtml(text: unknown): string {
  if (!text) return '';

  if (typeof text === 'string') {
    return text.replace(/<[^>]+>/g, '').trim();
  }

  if (Array.isArray(text)) {
    // Handle Strapi Blocks format
    return text
      .map((block: any) => {
        if (block.children && Array.isArray(block.children)) {
          return block.children.map((child: any) => child.text ?? '').join('');
        }
        return '';
      })
      .join(' ')
      .trim();
  }

  return '';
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
