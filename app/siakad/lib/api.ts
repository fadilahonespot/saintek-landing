/**
 * API client untuk portal mahasiswa SIAKAD
 */

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';
const isDev = typeof process !== 'undefined' && process.env.NODE_ENV === 'development';

/**
 * Helper untuk mendapatkan URL gambar lengkap dari Strapi atau lokal.
 * Jika path diawali dengan /uploads/, maka akan ditambahkan base URL Strapi.
 */
export function getStrapiMediaUrl(path: any): string {
  if (!path) return '';

  let mediaPath = '';
  if (typeof path === 'string') {
    mediaPath = path;
  } else if (Array.isArray(path) && path.length > 0) {
    // Media field might be an array even if single
    const first = path[0];
    mediaPath = first?.url || (first?.attributes ? first.attributes.url : '');
  } else if (typeof path === 'object') {
    mediaPath = path.url || (path.attributes ? path.attributes.url : '');
  }

  if (!mediaPath || typeof mediaPath !== 'string') return '';
  if (mediaPath.startsWith('http')) return mediaPath;
  if (mediaPath.startsWith('/uploads/')) return `${STRAPI_URL}${mediaPath}`;
  return mediaPath; // Path lokal
}

const requestCache = new Map<string, Promise<any>>();

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const method = options.method || 'GET';
  const fullUrl = `${STRAPI_URL}${endpoint}`;

  // Masukkan opsi body ke dalam key agar tidak salah dedup jika payload berbeda
  const optionsKey = options.body ? JSON.stringify(options.body) : '';
  const cacheKey = method === 'GET'
    ? `${fullUrl}:${token || 'no-token'}:${optionsKey}`
    : null;

  if (cacheKey) {
    const cached = requestCache.get(cacheKey);
    if (cached) {
      if (isDev) console.log(`[apiRequest] Deduplicated GET ${fullUrl}`);
      return cached;
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (isDev) {
    console.log(`[apiRequest] ${method} ${fullUrl}`);
  }

  const fetchPromise = (async () => {
    try {
      const res = await fetch(fullUrl, {
        cache: 'no-store',
        ...options,
        headers,
      });

      if (isDev) {
        console.log(`[apiRequest] ${res.status} ${res.statusText}`);
      }

      if (!res.ok) {
        const errorText = await res.text();
        if (isDev) console.error(`[apiRequest] Error body:`, errorText);

        if (res.status === 401) {
          localStorage.removeItem('siakad_token');
          localStorage.removeItem('siakad_user');
          localStorage.removeItem('siakad_role');
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('siakad:unauthorized'));
          }
        }

        let error;
        try {
          error = JSON.parse(errorText);
        } catch {
          error = { message: errorText || 'Request failed' };
        }
        throw new Error(error.error?.message || error.message || `HTTP ${res.status}`);
      }

      const responseText = await res.text();
      if (!responseText) {
        return {} as T;
      }

      try {
        const json = JSON.parse(responseText);
        return json as T;
      } catch (e) {
        if (isDev) console.error(`[apiRequest] Parse error:`, e);
        throw new Error('Invalid JSON response');
      }
    } finally {
      // Simpan di cache selama 2 detik (versi moderat)
      if (cacheKey) {
        setTimeout(() => requestCache.delete(cacheKey), 2000);
      }
    }
  })();

  if (cacheKey) {
    requestCache.set(cacheKey, fetchPromise);
  }

  return fetchPromise;
}


// Helper untuk mendapatkan detail mahasiswa lengkap
export async function getMahasiswaDetail(mahasiswaId: number, token: string): Promise<any> {
  try {
    const mahasiswaRes = await apiRequest<{ data: any }>(
      `/api/siakad/mahasiswa/by-nim/${mahasiswaId}`,
      {},
      token
    );
    return mahasiswaRes.data;
  } catch (error: any) {
    if (isDev) console.error('[getMahasiswaDetail]', error.message);
    return null;
  }
}

// Helper untuk mendapatkan mahasiswa ID dari user
export async function getMahasiswaByUser(token: string): Promise<any | null> {
  try {
    // Get user info dari localStorage (sudah ada dari login)
    const storedUser = localStorage.getItem('siakad_user');
    if (!storedUser) return null;

    const user = JSON.parse(storedUser);

    if (user.username) {
      try {
        const mahasiswaRes = await apiRequest<{ data: any }>(
          `/api/siakad/mahasiswa/by-nim/${encodeURIComponent(user.username)}`,
          {},
          token
        );
        if (mahasiswaRes.data?.id) return mahasiswaRes.data;
      } catch (nimError: any) {
        if (isDev) console.warn('[getMahasiswaByUser] by-nim:', nimError.message);
      }
    }

    try {
      const mahasiswaRes = await apiRequest<{ data: any }>(
        '/api/siakad/mahasiswa/me',
        {},
        token
      );
      if (mahasiswaRes.data?.id) return mahasiswaRes.data;
    } catch (meError: any) {
      if (isDev) console.warn('[getMahasiswaByUser] /me:', meError.message);
    }

    return null;
  } catch (error: any) {
    if (isDev) console.error('[getMahasiswaByUser]', error.message);
    return null;
  }
}

// KRS APIs
export async function getKRSMahasiswa(mahasiswaId: number, token: string, tahunAkademik?: string, semester?: string) {
  let url = `/api/siakad/krs/mahasiswa/${mahasiswaId}`;
  const params = new URLSearchParams();
  if (tahunAkademik) params.set('tahunAkademik', tahunAkademik);
  if (semester) params.set('semester', semester);
  if (params.toString()) url += `?${params.toString()}`;

  return apiRequest<{ data: any[] }>(url, {}, token);
}

export async function validateKRS(data: { mahasiswaId: number; jadwalIds: number[]; tahunAkademik: string; semester: string }, token: string) {
  return apiRequest<{ data: any }>('/api/siakad/krs/validate', {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

export async function ajukanKRS(data: { mahasiswaId: number; jadwalIds: number[]; tahunAkademik: string; semester: string }, token: string) {
  return apiRequest<{ data: any }>('/api/siakad/krs/ajukan', {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

// Nilai APIs
export async function getIPK(mahasiswaId: number, token: string) {
  return apiRequest<{ data: { ipk: number } }>(`/api/siakad/nilai/ipk/${mahasiswaId}`, {}, token);
}

export async function getIPS(mahasiswaId: number, token: string, tahunAkademik?: string, semester?: string) {
  let url = `/api/siakad/nilai/ips/${mahasiswaId}`;
  const params = new URLSearchParams();
  if (tahunAkademik) params.set('tahunAkademik', tahunAkademik);
  if (semester) params.set('semester', semester);
  if (params.toString()) url += `?${params.toString()}`;

  return apiRequest<{ data: { ips: number } }>(url, {}, token);
}

export async function getTranskrip(mahasiswaId: number, token: string) {
  return apiRequest<{ data: any }>(`/api/siakad/nilai/transkrip/${mahasiswaId}`, {}, token);
}

// Update profil mahasiswa (hanya field yang diizinkan)
export async function updateMahasiswaProfile(
  token: string,
  data: {
    telepon?: string;
    alamat?: string;
    jenisKelamin?: string;
    tempatLahir?: string;
    tanggalLahir?: string;
    foto?: number;
  }
) {
  return apiRequest<{ data: any }>('/api/siakad/mahasiswa/update-profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  }, token);
}

// Upload file ke Strapi (untuk foto profil, cover artikel, dll)
export async function uploadFile(file: File, token: string): Promise<{ id: number; url: string }> {
  const formData = new FormData();
  formData.append('files', file);
  const res = await fetch(`${STRAPI_URL}/api/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || err?.message || `Upload gagal: ${res.status}`);
  }
  const json = await res.json();
  const list = Array.isArray(json) ? json : json?.data ?? json;
  const first = Array.isArray(list) ? list[0] : list;
  if (first?.id != null && first?.url) return { id: first.id, url: first.url };
  throw new Error('Upload berhasil tetapi format respons tidak dikenali');
}

// Auth: ganti password (user harus sudah login)
export async function changePassword(
  token: string,
  data: { currentPassword: string; password: string; passwordConfirmation: string }
) {
  return apiRequest<{ data: { message: string } }>('/api/siakad/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

// Config APIs
export async function getTahunAkademikAktif(token: string) {
  try {
    return apiRequest<{ data: { tahunAkademik: string; semester: string } }>('/api/siakad/config/tahun-akademik', {}, token);
  } catch (error: any) {
    if (isDev) console.error('[getTahunAkademikAktif]', error.message);
    return { data: { tahunAkademik: '2025/2026', semester: 'ganjil' } };
  }
}
export async function getDeadlineNilaiConfig(token: string, tahunAkademik: string, semester: string) {
  try {
    return apiRequest<{
      data: {
        deadlineNilai: string;
        isLewatDeadline: boolean;
        isSemesterBerakhir: boolean;
        periodeMulai: string;
        periodeAkhir: string;
      };
    }>(
      `/api/siakad/config/deadline-nilai?tahunAkademik=${encodeURIComponent(tahunAkademik)}&semester=${encodeURIComponent(semester)}`,
      {},
      token
    );
  } catch (error: any) {
    if (isDev) console.error('[getDeadlineNilaiConfig]', error.message);
    return { data: { deadlineNilai: null, isLewatDeadline: false, isSemesterBerakhir: false, periodeMulai: '', periodeAkhir: '' } };
  }
}

export async function getKrsPengaturanConfig(token: string) {
  try {
    const res = await apiRequest<{ data: any }>('/api/siakad/config/krs-pengaturan', {}, token);
    return { data: res.data || res };
  } catch (error: any) {
    if (isDev) console.error('[getKrsPengaturanConfig]', error.message);
    return { data: null };
  }
}


export async function getAcademicInfo(token: string) {
  try {
    return apiRequest<{
      data: {
        logoUrl?: string;
        namaKampus: string;
        namaFakultas: string;
        alamat: string;
        telepon: string;
        website: string;
        email: string;
        namaRektor?: string;
        nidnRektor?: string;
        namaDekan?: string;
        nidnDekan?: string;
        namaKaprodi?: string;
        nidnKaprodi?: string;
        kota: string;
      }
    }>('/api/siakad/config/academic-info', {}, token);
  } catch (error: any) {
    if (isDev) console.error('[getAcademicInfo]', error.message);
    return {
      data: {
        logoUrl: '/Universitas_Saintek_Muhammadiyah.png',
        namaKampus: 'Universitas Muhammadiyah Surabaya',
        namaFakultas: 'Fakultas Teknik dan Ilmu Komputer',
        alamat: 'Jl. Sutorejo No.59, Surabaya, Jawa Timur 60113',
        telepon: '(031) 3811966',
        website: 'www.um-surabaya.ac.id',
        email: 'ftik@um-surabaya.ac.id',
        kota: 'Surabaya'
      }
    };
  }
}

export async function getAgenda(token: string, limit = 5) {
  try {
    const response = await apiRequest<{
      data: Array<{ id: number; title: string; slug: string; description?: string; dateFrom: string; dateTo?: string; location?: string }>;
    }>(`/api/agenda-items?sort[0]=dateFrom:asc&pagination[limit]=${limit}`, {}, token);
    return { data: response.data || [] };
  } catch (error) {
    console.error('API getAgenda failed:', error);
    return { data: [] };
  }
}

// Pengumuman APIs

export async function getPengumuman(token: string, limit = 20, role?: 'dosen' | 'mahasiswa', page = 1) {
  try {
    // Build query parameters - gunakan format manual untuk nested parameters
    const queryParts: string[] = [];
    queryParts.push('publicationState=live');
    queryParts.push('sort=publishedAt:desc');

    // Pagination: gunakan page dan pageSize (bukan limit atau offset)
    // Pastikan hanya menggunakan page-based pagination
    queryParts.push(`pagination[page]=${encodeURIComponent(page)}`);
    queryParts.push(`pagination[pageSize]=${encodeURIComponent(limit)}`);

    // Build filter query untuk targetAudience
    if (role === 'dosen') {
      // Dosen: public, dosen, dosen_dan_mahasiswa
      queryParts.push('filters[targetAudience][$in][0]=public');
      queryParts.push('filters[targetAudience][$in][1]=dosen');
      queryParts.push('filters[targetAudience][$in][2]=dosen_dan_mahasiswa');
    } else if (role === 'mahasiswa') {
      // Mahasiswa: public, mahasiswa, dosen_dan_mahasiswa
      queryParts.push('filters[targetAudience][$in][0]=public');
      queryParts.push('filters[targetAudience][$in][1]=mahasiswa');
      queryParts.push('filters[targetAudience][$in][2]=dosen_dan_mahasiswa');
    } else {
      // Jika tidak ada role, hanya tampilkan public
      queryParts.push('filters[targetAudience][$eq]=public');
    }

    queryParts.push('populate[cover][populate]=*');
    queryParts.push('populate[file][populate]=*');

    const url = `/api/announcements?${queryParts.join('&')}`;
    const response = await apiRequest<{
      data: Array<{ id: number; title: string; slug: string; body?: string; content?: string; publishedAt: string; targetAudience?: string }>;
      meta?: {
        pagination?: {
          page: number;
          pageSize: number;
          pageCount: number;
          total: number;
        };
      };
    }>(url, {}, token);

    // Fallback: filter di frontend jika API tidak support atau field belum ada
    if (response.data && role) {
      response.data = response.data.filter((item) => {
        const target = item.targetAudience || 'public';
        if (target === 'public') return true;
        if (role === 'dosen' && (target === 'dosen' || target === 'dosen_dan_mahasiswa')) return true;
        if (role === 'mahasiswa' && (target === 'mahasiswa' || target === 'dosen_dan_mahasiswa')) return true;
        return false;
      });
    }

    return response;
  } catch (error: any) {
    if (isDev) console.error('[getPengumuman]', error.message);
    return { data: [], meta: { pagination: { page: 1, pageSize: limit, pageCount: 0, total: 0 } } };
  }
}

export async function getPengumumanBySlug(token: string, slug: string, role?: 'dosen' | 'mahasiswa') {
  try {
    // Build filter query untuk targetAudience
    let filterQuery = '';
    if (role === 'dosen') {
      // Dosen: public, dosen, dosen_dan_mahasiswa
      filterQuery = '&filters[targetAudience][$in][0]=public&filters[targetAudience][$in][1]=dosen&filters[targetAudience][$in][2]=dosen_dan_mahasiswa';
    } else if (role === 'mahasiswa') {
      // Mahasiswa: public, mahasiswa, dosen_dan_mahasiswa
      filterQuery = '&filters[targetAudience][$in][0]=public&filters[targetAudience][$in][1]=mahasiswa&filters[targetAudience][$in][2]=dosen_dan_mahasiswa';
    } else {
      // Jika tidak ada role, hanya tampilkan public
      filterQuery = '&filters[targetAudience][$eq]=public';
    }

    const url = `/api/announcements?filters[slug][$eq]=${encodeURIComponent(slug)}&publicationState=live${filterQuery}&populate[cover][populate]=*&populate[file][populate]=*`;
    const response = await apiRequest<{ data: Array<{ id: number; title: string; slug: string; body?: string; content?: string; publishedAt: string; targetAudience?: string }> }>(url, {}, token);

    if (!response.data || response.data.length === 0) {
      return null;
    }

    const item = response.data[0];

    // Fallback: filter di frontend jika API tidak support atau field belum ada
    if (role) {
      const target = item.targetAudience || 'public';
      if (target !== 'public') {
        if (role === 'dosen' && target !== 'dosen' && target !== 'dosen_dan_mahasiswa') {
          return null;
        }
        if (role === 'mahasiswa' && target !== 'mahasiswa' && target !== 'dosen_dan_mahasiswa') {
          return null;
        }
      }
    }

    return item;
  } catch (error: any) {
    if (isDev) console.error('[getPengumumanBySlug]', error.message);
    return null;
  }
}

// Jadwal APIs
export async function getJadwalMahasiswa(mahasiswaId: number, token: string, tahunAkademik?: string, semester?: string) {
  let url = `/api/siakad/jadwal/mahasiswa/${mahasiswaId}`;
  const params = new URLSearchParams();
  if (tahunAkademik) params.set('tahunAkademik', tahunAkademik);
  if (semester) params.set('semester', semester);
  if (params.toString()) url += `?${params.toString()}`;

  return apiRequest<{ data: any[] }>(url, {}, token);
}

// Dosen APIs (portal dosen)
export async function getDosenByNidn(nidn: string, token: string) {
  try {
    const res = await apiRequest<{ data: any }>(
      `/api/siakad/dosen/by-nidn/${encodeURIComponent(nidn)}`,
      {},
      token
    );
    return res.data;
  } catch (error: any) {
    if (isDev) console.error('[getDosenByNidn]', error.message);
    return null;
  }
}

export async function updateDosenProfile(
  token: string,
  data: {
    telepon?: string;
    gelarDepan?: string;
    gelarBelakang?: string;
    jenisKelamin?: string;
    bidangKeahlian?: string;
    foto?: number;
  }
) {
  return apiRequest<{ data: any }>('/api/siakad/dosen/update-profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  }, token);
}

export async function getJadwalDosen(
  dosenId: string | number,
  token: string,
  tahunAkademik?: string,
  semester?: string,
  options?: { includeEnded?: boolean }
) {
  let url = `/api/siakad/jadwal/dosen/${dosenId}`;
  const params = new URLSearchParams();
  if (tahunAkademik) params.set('tahunAkademik', tahunAkademik);
  if (semester) params.set('semester', semester);
  if (options?.includeEnded) params.set('includeEnded', 'true');
  if (params.toString()) url += `?${params.toString()}`;
  return apiRequest<{ data: any[] }>(url, {}, token);
}

export async function getKRSByDosenWali(dosenId: string | number, token: string, tahunAkademik?: string, semester?: string, statusKrs?: string) {
  let url = `/api/siakad/krs/dosen-wali/${dosenId}`;
  const params = new URLSearchParams();
  if (tahunAkademik) params.set('tahunAkademik', tahunAkademik);
  if (semester) params.set('semester', semester);
  if (statusKrs) params.set('statusKrs', statusKrs);
  if (params.toString()) url += `?${params.toString()}`;
  return apiRequest<{ data: any[] }>(url, {}, token);
}

export async function approveKRS(krsId: string | number, dosenId: string | number, token: string, catatan?: string) {
  return apiRequest<{ data: any; message: string }>(`/api/siakad/krs/${krsId}/approve`, {
    method: 'POST',
    body: JSON.stringify({ dosenId, catatan }),
  }, token);
}

export async function rejectKRS(krsId: string | number, dosenId: string | number, catatan: string, token: string) {
  return apiRequest<{ data: any; message: string }>(`/api/siakad/krs/${krsId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ dosenId, catatan }),
  }, token);
}

export async function getMahasiswaWali(dosenId: string | number, token: string) {
  return apiRequest<{ data: any[] }>(`/api/siakad/dosen/${dosenId}/mahasiswa-wali`, {}, token);
}

export async function lepasMahasiswaWali(dosenId: number, mahasiswaId: number, token: string) {
  return apiRequest<{ data: { ok: boolean }; message: string }>(
    `/api/siakad/dosen/${dosenId}/mahasiswa-wali/${mahasiswaId}/lepas`,
    { method: 'POST' },
    token
  );
}

export async function getStatistikDosen(
  dosenId: string | number,
  token: string,
  tahunAkademik?: string,
  semester?: string
) {
  let url = `/api/siakad/dosen/${dosenId}/statistik`;
  const params = new URLSearchParams();
  if (tahunAkademik) params.set('tahunAkademik', tahunAkademik);
  if (semester) params.set('semester', semester);
  if (params.toString()) url += `?${params.toString()}`;
  return apiRequest<{
    data: {
      jumlahMahasiswaWali: number;
      krsDisetujui: number;
      krsDitolak: number;
      totalSks: number;
      jumlahMatakuliah: number;
      jumlahJadwal: number;
    };
  }>(url, {}, token);
}

export async function getSuratKeteranganMengajar(
  dosenId: string | number,
  token: string,
  tahunAkademik: string,
  semester: string
) {
  const url = `/api/siakad/dosen/${dosenId}/surat-keterangan-mengajar?tahunAkademik=${encodeURIComponent(tahunAkademik)}&semester=${encodeURIComponent(semester)}`;
  return apiRequest<{
    data: {
      dosen: { nama: string; nidn: string; gelarDepan?: string; gelarBelakang?: string };
      tahunAkademik: string;
      semester: string;
      jadwal: any[];
    };
  }>(url, {}, token);
}

export async function getBimbinganByDosen(
  dosenId: number,
  token: string,
  mahasiswaId?: number
) {
  let url = `/api/siakad/bimbingan/dosen/${dosenId}`;
  if (mahasiswaId) url += `?mahasiswaId=${mahasiswaId}`;
  return apiRequest<{ data: any[] }>(url, {}, token);
}

export async function getBimbinganByMahasiswa(mahasiswaId: number, token: string) {
  return apiRequest<{ data: any[] }>(
    `/api/siakad/bimbingan/mahasiswa/${mahasiswaId}`,
    {},
    token
  );
}



export async function createBimbingan(
  token: string,
  data: {
    dosenId: number;
    mahasiswaId: number;
    tanggal: string;
    topikBimbingan?: string;
    subjek: string;
    catatan: string;
    fileLampiran?: number[]; // Strapi media IDs
  }
) {
  return apiRequest<{ data: any }>('/api/siakad/bimbingan', {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

export async function updateBimbingan(
  token: string,
  id: number,
  data: {
    tanggal?: string;
    topikBimbingan?: string;
    subjek?: string;
    catatan?: string;
    balasanDosen?: string;
    statusPengajuan?: string;
    fileBalasan?: number[];
  }
) {
  return apiRequest<{ data: any }>(`/api/siakad/bimbingan/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }, token);
}

export async function deleteBimbingan(token: string, id: number) {
  return apiRequest<{ data: { ok: boolean }; message: string }>(
    `/api/siakad/bimbingan/${id}`,
    { method: 'DELETE' },
    token
  );
}

export async function getMahasiswaPerMatakuliah(
  dosenId: number,
  token: string,
  tahunAkademik: string,
  semester: string,
  jadwalId?: number
) {
  let url = `/api/siakad/dosen/${dosenId}/mahasiswa-per-matakuliah?tahunAkademik=${encodeURIComponent(tahunAkademik)}&semester=${encodeURIComponent(semester)}`;
  if (jadwalId) url += `&jadwalId=${jadwalId}`;
  return apiRequest<{ data: Array<{ jadwal: any; matakuliah: any; mahasiswa: any[] }> }>(url, {}, token);
}

export async function getNilaiInputList(dosenId: string | number, token: string, jadwalId: string | number) {
  return apiRequest<{
    data: {
      jadwal: any;
      rows: Array<{ mahasiswa: any; matakuliah: any; tahunAkademik: string; semester: string; nilai: any }>;
      deadlineNilai?: string;
      isLewatDeadline?: boolean;
    };
  }>(`/api/siakad/dosen/${dosenId}/nilai-input?jadwalId=${jadwalId}`, {}, token);
}

export async function getNilaiHistory(dosenId: string | number, token: string, jadwalId: string | number) {
  return apiRequest<{
    data: {
      jadwal: any;
      rows: Array<{ mahasiswa: any; matakuliah: any; tahunAkademik: string; semester: string; nilai: any }>;
    };
  }>(`/api/siakad/dosen/${dosenId}/nilai-history?jadwalId=${jadwalId}`, {}, token);
}

export async function submitNilai(
  dosenId: string | number,
  token: string,
  data: {
    mahasiswaId: string | number;
    matakuliahId: string | number;
    tahunAkademik: string;
    semester: string;
    nilaiTugas?: number;
    nilaiUts?: number;
    nilaiUas?: number;
    statusNilai?: string;
  }
) {
  return apiRequest<{ data: any; message: string }>(`/api/siakad/dosen/${dosenId}/nilai-input`, {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

export async function getAbsensiList(dosenId: string | number, token: string, jadwalId: string | number, tanggal: string) {
  const url = `/api/siakad/dosen/${dosenId}/absensi?jadwalId=${jadwalId}&tanggal=${encodeURIComponent(tanggal)}`;
  return apiRequest<{
    data: { jadwal: any; rows: Array<{ mahasiswa: any; status: string | null }> };
  }>(url, {}, token);
}

export async function getAbsensiRecap(dosenId: string | number, token: string, jadwalId: string | number) {
  const url = `/api/siakad/dosen/${dosenId}/absensi/rekap?jadwalId=${jadwalId}`;
  return apiRequest<{
    data: {
      jadwal: any;
      totalPertemuan: number;
      rows: Array<{
        mahasiswa: any;
        hadir: number;
        izin: number;
        alfa: number;
        total: number;
        persentaseHadir: number;
      }>;
    };
  }>(url, {}, token);
}

export async function submitAbsensi(
  dosenId: string | number,
  token: string,
  data: { jadwalId: string | number; tanggal: string; items: Array<{ mahasiswaId: string | number; status: string }> }
) {
  return apiRequest<{ data: { ok: boolean }; message: string }>(`/api/siakad/dosen/${dosenId}/absensi`, {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

export async function getLaporanMengajar(
  dosenId: number,
  token: string,
  tahunAkademik?: string,
  semester?: string
) {
  let url = `/api/siakad/dosen/${dosenId}/laporan-mengajar`;
  const params = new URLSearchParams();
  if (tahunAkademik) params.set('tahunAkademik', tahunAkademik);
  if (semester) params.set('semester', semester);
  if (params.toString()) url += `?${params.toString()}`;
  return apiRequest<{
    data: {
      rows: Array<{
        jadwalId: number;
        matakuliah: any;
        displayName: string;
        tahunAkademik: string;
        semester: string;
        kelas: string;
        sks: number;
        jumlahMahasiswa: number;
      }>;
      totalSks: number;
      totalMatakuliah: number;
    };
  }>(url, {}, token);
}

export type MateriAjarPagination = { page: number; pageSize: number; total: number; pageCount: number };

/** Daftar jadwal dosen untuk filter materi ajar (ringan). */
export async function getMateriAjarJadwal(
  dosenId: number,
  token: string,
  tahunAkademik?: string,
  semester?: string
) {
  let url = `/api/siakad/dosen/${dosenId}/materi-ajar/jadwal`;
  const params = new URLSearchParams();
  if (tahunAkademik) params.set('tahunAkademik', tahunAkademik);
  if (semester) params.set('semester', semester);
  if (params.toString()) url += `?${params.toString()}`;
  return apiRequest<{ data: any[] }>(url, {}, token);
}

export async function getMateriAjarList(
  dosenId: string | number,
  token: string,
  jadwalId?: string | number,
  page = 1,
  pageSize = 10,
  tahunAkademik?: string,
  semester?: string
) {
  const params = new URLSearchParams();
  if (jadwalId) params.set('jadwalId', String(jadwalId));
  if (tahunAkademik) params.set('tahunAkademik', tahunAkademik);
  if (semester) params.set('semester', semester);
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  const url = `/api/siakad/dosen/${dosenId}/materi-ajar?${params.toString()}`;
  return apiRequest<{ data: any[]; jadwalList?: any[]; pagination: MateriAjarPagination }>(url, {}, token);
}

export async function createMateriAjar(
  dosenId: string | number,
  token: string,
  data: {
    jadwalId: string | number;
    jenis: string;
    judul: string;
    deskripsi?: string | null;
    pertemuanKe?: number | null;
    tanggal?: string | null;
    deadline?: string | null;
    link?: string | null;
    fileId?: number | null;
    videoUrl?: string | null;
    embedCode?: string | null;
    questions?: any;
    maxAttempts?: number | null;
    quizDuration?: number | null;
  }
) {
  return apiRequest<{ data: any; message: string }>(`/api/siakad/dosen/${dosenId}/materi-ajar`, {
    method: 'POST',
    body: JSON.stringify(data),
  }, token);
}

export async function updateMateriAjar(
  dosenId: string | number,
  materiAjarId: string | number,
  token: string,
  data: {
    jenis?: string;
    judul?: string;
    deskripsi?: string | null;
    pertemuanKe?: number | null;
    tanggal?: string | null;
    deadline?: string | null;
    link?: string | null;
    fileId?: number | null;
    videoUrl?: string | null;
    embedCode?: string | null;
    questions?: any;
    maxAttempts?: number | null;
    quizDuration?: number | null;
  }
) {
  return apiRequest<{ data: any; message: string }>(
    `/api/siakad/dosen/${dosenId}/materi-ajar/${materiAjarId}`,
    {
      method: 'PUT',
      body: JSON.stringify(data),
    },
    token
  );
}

export async function getMateriAjarMahasiswa(
  mahasiswaId: number,
  token: string,
  tahunAkademik?: string,
  semester?: string,
  jadwalId?: number,
  page = 1,
  pageSize = 10
) {
  let url = `/api/siakad/mahasiswa/${mahasiswaId}/materi-ajar`;
  const params = new URLSearchParams();
  if (tahunAkademik) params.set('tahunAkademik', tahunAkademik);
  if (semester) params.set('semester', semester);
  if (jadwalId) params.set('jadwalId', String(jadwalId));
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  if (params.toString()) url += `?${params.toString()}`;
  return apiRequest<{ data: any[]; jadwalList: any[]; pagination: MateriAjarPagination }>(url, {}, token);
}

export async function getMateriAjarProgress(mahasiswaId: number, token: string, jadwalId?: number) {
  let url = `/api/siakad/mahasiswa/${mahasiswaId}/materi-ajar/progress`;
  if (jadwalId) url += `?jadwalId=${jadwalId}`;
  return apiRequest<{ data: Record<number, { status: string; progress: number; lastAccessed: string | null; timeSpent: number }> }>(url, {}, token);
}

export async function markMateriAjarRead(
  mahasiswaId: number,
  materiAjarId: number,
  token: string,
  status: 'unread' | 'reading' | 'completed' = 'completed',
  progress: number = 100,
  timeSpent: number = 0
) {
  return apiRequest<{ data: any; message: string }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/materi-ajar/${materiAjarId}/mark-read`,
    {
      method: 'POST',
      body: JSON.stringify({ status, progress, timeSpent }),
    },
    token
  );
}

export async function getMateriAjarComments(materiAjarId: number, token: string) {
  return apiRequest<{ data: any[] }>(
    `/api/siakad/materi-ajar/${materiAjarId}/comments`,
    {},
    token
  );
}

export async function getMateriAjarMentionables(materiAjarId: number, token: string) {
  return apiRequest<{ data: { mahasiswa: { id: number; nama: string; nim?: string }[]; dosen: { id: number; nama: string; nidn?: string }[] } }>(
    `/api/siakad/materi-ajar/${materiAjarId}/mentionables`,
    {},
    token
  );
}

export async function createMateriAjarCommentMahasiswa(
  mahasiswaId: number,
  materiAjarId: number,
  token: string,
  data: {
    content: string;
    parentCommentId?: number;
    mentionedMahasiswaIds?: number[];
    mentionedDosenIds?: number[];
  }
) {
  return apiRequest<{ data: any; message: string }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/materi-ajar/${materiAjarId}/comments`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
    token
  );
}

export async function createMateriAjarCommentDosen(
  dosenId: number,
  materiAjarId: number,
  token: string,
  data: {
    content: string;
    parentCommentId?: number;
    mentionedMahasiswaIds?: number[];
    mentionedDosenIds?: number[];
  }
) {
  return apiRequest<{ data: any; message: string }>(
    `/api/siakad/dosen/${dosenId}/materi-ajar/${materiAjarId}/comments`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
    token
  );
}

// Notifikasi diskusi (balasan & mention)
export async function getNotificationsMahasiswa(
  mahasiswaId: number,
  token: string,
  opts?: { limit?: number; unreadOnly?: boolean }
) {
  const params = new URLSearchParams();
  if (opts?.limit) params.set('limit', String(opts.limit));
  if (opts?.unreadOnly) params.set('unreadOnly', 'true');
  const q = params.toString();
  return apiRequest<{ data: any[]; unreadCount: number }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/notifications${q ? `?${q}` : ''}`,
    {},
    token
  );
}

export async function markNotificationReadMahasiswa(mahasiswaId: number, notificationId: number, token: string) {
  return apiRequest<{ data: { read: boolean }; message: string }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/notifications/${notificationId}/read`,
    { method: 'PATCH' },
    token
  );
}

export async function markAllNotificationsReadMahasiswa(mahasiswaId: number, token: string) {
  return apiRequest<{ data: { read: boolean }; message: string }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/notifications/read-all`,
    { method: 'PATCH' },
    token
  );
}

export async function getNotificationsDosen(
  dosenId: number,
  token: string,
  opts?: { limit?: number; unreadOnly?: boolean }
) {
  const params = new URLSearchParams();
  if (opts?.limit) params.set('limit', String(opts.limit));
  if (opts?.unreadOnly) params.set('unreadOnly', 'true');
  const q = params.toString();
  return apiRequest<{ data: any[]; unreadCount: number }>(
    `/api/siakad/dosen/${dosenId}/notifications${q ? `?${q}` : ''}`,
    {},
    token
  );
}

export async function markNotificationReadDosen(dosenId: number, notificationId: number, token: string) {
  return apiRequest<{ data: { read: boolean }; message: string }>(
    `/api/siakad/dosen/${dosenId}/notifications/${notificationId}/read`,
    { method: 'PATCH' },
    token
  );
}

export async function markAllNotificationsReadDosen(dosenId: number, token: string) {
  return apiRequest<{ data: { read: boolean }; message: string }>(
    `/api/siakad/dosen/${dosenId}/notifications/read-all`,
    { method: 'PATCH' },
    token
  );
}

export async function getMateriAjarBookmarkIds(mahasiswaId: number, token: string) {
  return apiRequest<{ data: number[] }>(`/api/siakad/mahasiswa/${mahasiswaId}/materi-ajar/bookmark-ids`, {}, token);
}

export async function toggleMateriAjarBookmark(mahasiswaId: number, materiAjarId: number, token: string) {
  return apiRequest<{ data: { bookmarked: boolean }; message: string }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/materi-ajar/${materiAjarId}/bookmark`,
    { method: 'POST' },
    token
  );
}

export async function submitMateriAjarRating(
  mahasiswaId: number,
  materiAjarId: number,
  token: string,
  data: { rating: number; feedback?: string }
) {
  return apiRequest<{ data: any; message: string }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/materi-ajar/${materiAjarId}/rating`,
    { method: 'POST', body: JSON.stringify(data) },
    token
  );
}

export type MateriAjarRatingItem = { id: number; rating: number; feedback?: string; mahasiswa?: { id: number; nama?: string; nim?: string } };

export async function getMateriAjarRating(materiAjarId: number, token: string) {
  return apiRequest<{ data: { average: number; count: number; ratings?: MateriAjarRatingItem[] } }>(
    `/api/siakad/materi-ajar/${materiAjarId}/rating`,
    {},
    token
  );
}

/** Rating rata-rata + jumlah diskusi per materi (untuk list). ids = array materi id. */
export async function getMateriAjarStats(
  ids: number[],
  token: string
): Promise<{ data: Record<number, { average: number; ratingCount: number; commentCount: number }> }> {
  if (ids.length === 0) return { data: {} };
  const q = ids.join(',');
  return apiRequest(
    `/api/siakad/materi-ajar/stats?ids=${encodeURIComponent(q)}`,
    {},
    token
  );
}

export async function getMyMateriAjarRating(mahasiswaId: number, materiAjarId: number, token: string) {
  return apiRequest<{ data: { rating: number; feedback?: string } | null }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/materi-ajar/${materiAjarId}/rating`,
    {},
    token
  );
}

export async function logMateriAjarDownload(
  mahasiswaId: number,
  materiAjarId: number,
  token: string,
  fileUrl?: string
) {
  return apiRequest<{ data: { logged: boolean }; message: string }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/materi-ajar/${materiAjarId}/download-log`,
    { method: 'POST', body: JSON.stringify({ fileUrl }) },
    token
  );
}

export async function getMateriAjarDownloadedIds(mahasiswaId: number, token: string) {
  return apiRequest<{ data: number[] }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/materi-ajar/downloaded-ids`,
    {},
    token
  );
}

export async function submitQuiz(
  mahasiswaId: number,
  materiAjarId: number,
  token: string,
  data: { answers: { questionId: number; selectedOption: number }[]; timeSpent: number }
) {
  return apiRequest<{ data: any; message: string }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/kuis/${materiAjarId}/submit`,
    { method: 'POST', body: JSON.stringify(data) },
    token
  );
}

export async function getMyQuizSubmission(mahasiswaId: number, materiAjarId: number, token: string) {
  return apiRequest<{ data: any | null }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/kuis/${materiAjarId}`,
    {},
    token
  );
}

export async function getAbsensiMahasiswa(
  mahasiswaId: string | number,
  token: string,
  tahunAkademik?: string,
  semester?: string,
  jadwalId?: string | number
) {
  let url = `/api/siakad/mahasiswa/${mahasiswaId}/absensi`;
  const params = new URLSearchParams();
  if (tahunAkademik) params.set('tahunAkademik', tahunAkademik);
  if (semester) params.set('semester', semester);
  if (jadwalId) params.set('jadwalId', String(jadwalId));
  if (params.toString()) url += `?${params.toString()}`;
  return apiRequest<{
    data: Array<{
      id: number;
      documentId: string;
      displayName: string;
      matakuliah: any;
      kelas: string;
      tahunAkademik: string;
      semester: string;
      absensi: Array<{ id: number; documentId: string; tanggal: string; status: string }>;
      ringkasan: { total: number; hadir: number; izin: number; alfa: number };
    }>;
    jadwalList: any[];
  }>(url, {}, token);
}

// Mata Kuliah APIs
export async function getMatakuliah(
  token: string,
  filters?: {
    statusMatakuliah?: string;
    tahunAkademik?: string;
    semester?: string;
    hanyaYangAdaJadwal?: boolean;
    programId?: number;
    semesterMahasiswa?: number;
  }
) {
  try {
    // Gunakan custom endpoint yang sudah dibuat di plugin siakad
    let url = '/api/siakad/matakuliah';
    const params = new URLSearchParams();

    if (filters?.statusMatakuliah) {
      params.set('statusMatakuliah', filters.statusMatakuliah);
    }

    if (filters?.tahunAkademik) {
      params.set('tahunAkademik', filters.tahunAkademik);
    }

    if (filters?.semester) {
      params.set('semester', filters.semester);
    }

    // Filter berdasarkan program/jurusan mahasiswa
    if (filters?.programId) {
      params.set('programId', filters.programId.toString());
    }

    // Filter berdasarkan semester matakuliah (semester berapa mata kuliah itu diambil)
    if (filters?.semesterMahasiswa) {
      params.set('semesterMahasiswa', filters.semesterMahasiswa.toString());
    }

    // Jika tahunAkademik dan semester ada, hanya tampilkan yang punya jadwal
    if (filters?.hanyaYangAdaJadwal !== false && filters?.tahunAkademik && filters?.semester) {
      params.set('hanyaYangAdaJadwal', 'true');
    }

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const result = await apiRequest<{ data: Array<{ id: number; nama: string; sks: number; kode: string }> }>(url, {}, token);
    return result;
  } catch (error: any) {
    if (isDev) console.error('[getMatakuliah]', error.message);
    return { data: [] };
  }
}

// ==================== ARTICLES (BLOG) ====================

export type ArticlePagination = { page: number; pageSize: number; total: number; pageCount: number };

export async function getArticles(
  token: string,
  options?: {
    author?: string; // e.g. 'dosen:0422089501'
    category?: string;
    status?: 'draft' | 'published' | 'all';
    page?: number;
    pageSize?: number;
    search?: string;
  }
) {
  const params = new URLSearchParams();

  if (options?.author) {
    params.set('filters[author][$eq]', options.author);
  }

  if (options?.category) {
    params.set('filters[categories][name][$eq]', options.category);
  }

  if (options?.status === 'published') {
    params.set('publicationState', 'live');
  } else if (options?.status === 'draft') {
    params.set('publicationState', 'preview');
    params.set('filters[publishedAt][$null]', 'true');
  } else if (options?.status === 'all') {
    params.set('publicationState', 'preview');
  }

  if (options?.search) {
    params.set('filters[title][$containsi]', options.search);
  }

  params.set('pagination[page]', String(options?.page || 1));
  params.set('pagination[pageSize]', String(options?.pageSize || 10));
  params.set('populate', '*');
  params.set('sort', 'createdAt:desc');

  const url = `/api/articles?${params.toString()}`;
  return apiRequest<{
    data: any[];
    meta: { pagination: ArticlePagination }
  }>(url, {}, token);
}

export async function getDosenArticlesStats(token: string, nidn: string) {
  try {
    const authorFilter = `dosen:${nidn}`;
    const [all, published, draft, comments, articlesData] = await Promise.all([
      getArticles(token, { author: authorFilter, status: 'all', pageSize: 1 }),
      getArticles(token, { author: authorFilter, status: 'published', pageSize: 1 }),
      getArticles(token, { author: authorFilter, status: 'draft', pageSize: 1 }),
      apiRequest<any>(`/api/comments?filters[article][author][$eq]=${encodeURIComponent(authorFilter)}&pagination[pageSize]=1`, {}, token),
      getArticles(token, { author: authorFilter, status: 'all', pageSize: 100 }) // Ambil sampai 100 artikel untuk sum views
    ]);

    const totalViews = (articlesData.data || []).reduce((acc: number, curr: any) => acc + (curr.views || 0), 0);

    return {
      total: all.meta.pagination.total || 0,
      published: published.meta.pagination.total || 0,
      draft: draft.meta.pagination.total || 0,
      comments: comments.meta?.pagination?.total || 0,
      views: totalViews,
    };
  } catch (error) {
    console.error('[getDosenArticlesStats]', error);
    return { total: 0, published: 0, draft: 0, comments: 0, views: 0 };
  }
}

export async function getArticleBySlug(slug: string, token: string) {
  // 1. Coba cari berdasarkan field 'slug'
  const slugUrl = `/api/articles?filters[slug][$eq]=${encodeURIComponent(slug)}&populate=*&publicationState=preview`;
  try {
    const resSlug = await apiRequest<{ data: any[] }>(slugUrl, {}, token);
    if (resSlug.data && resSlug.data.length > 0) {
      return resSlug.data[0];
    }

    // 2. Jika tidak ketemu, coba anggap 'slug' adalah 'documentId' (Strapi 5)
    const idUrl = `/api/articles/${slug}?populate=*&publicationState=preview`;
    const resId = await apiRequest<{ data: any }>(idUrl, {}, token);
    if (resId.data) {
      return resId.data;
    }
  } catch (e) {
    console.error("[API] Error fetching article by slug/id:", e);
  }
  return null;
}

export async function createArticle(
  token: string,
  data: {
    title: string;
    slug?: string;
    content: string;
    author: string; // Harus format 'dosen:NIDN'
    categories?: any[];
    coverImage?: string;
    publishedAt?: string | null; // null untuk draft
  }
) {
  return apiRequest<{ data: any }>('/api/articles', {
    method: 'POST',
    body: JSON.stringify({ data }),
  }, token);
}

export async function updateArticle(
  articleId: string | number,
  token: string,
  data: {
    title?: string;
    slug?: string;
    content?: string;
    categories?: any[];
    coverImage?: string;
    publishedAt?: string | null;
  }
) {
  return apiRequest<{ data: any }>(`/api/articles/${articleId}`, {
    method: 'PUT',
    body: JSON.stringify({ data }),
  }, token);
}

export async function deleteArticle(articleId: string | number, token: string) {
  return apiRequest<{ data: any }>(`/api/articles/${articleId}`, {
    method: 'DELETE',
  }, token);
}

export async function getCategories(token: string) {
  return apiRequest<{ data: any[] }>('/api/categories?sort=name:asc', {}, token);
}

// Comments Artikel
export async function getArticleComments(articleDocumentId: string, token: string) {
  return apiRequest<{ data: any[] }>(
    `/api/comments?filters[article][documentId][$eq]=${encodeURIComponent(articleDocumentId)}&populate=*&sort=createdAt:asc`,
    {},
    token
  );
}

export async function getArticleCommentCount(articleDocumentId: string, token: string) {
  const url = `/api/comments?filters[article][documentId][$eq]=${encodeURIComponent(articleDocumentId)}&pagination[limit]=1`;
  const res = await apiRequest<{ meta: { pagination: { total: number } } }>(url, {}, token);
  return res.meta?.pagination?.total || 0;
}

export async function createArticleComment(
  data: { articleDocumentId: string; authorName: string; authorEmail: string; content: string },
  token: string
) {
  return apiRequest<{ data: any }>('/api/comments', {
    method: 'POST',
    body: JSON.stringify({
      data: {
        article: data.articleDocumentId,
        authorName: data.authorName,
        authorEmail: data.authorEmail,
        content: data.content,
      },
    }),
  }, token);
}

// Tugas Submission
export async function submitTugas(
  mahasiswaId: string,
  materiAjarId: string,
  token: string,
  data: { link?: string; catatan?: string; fileId?: number }
) {
  return apiRequest<{ data: any; message: string }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/tugas/${materiAjarId}/submit`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
    token
  );
}

export async function getMyTugasSubmission(
  mahasiswaId: string,
  materiAjarId: string,
  token: string
) {
  return apiRequest<{ data: any }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/tugas/${materiAjarId}`,
    {},
    token
  );
}

export async function listMyTugasSubmissions(
  mahasiswaId: string,
  token: string
) {
  return apiRequest<{ data: any[] }>(
    `/api/siakad/mahasiswa/${mahasiswaId}/tugas-submissions`,
    {},
    token
  );
}

export async function getTugasSubmissions(
  dosenId: string,
  materiAjarId: string,
  token: string
) {
  return apiRequest<{ data: any[] }>(
    `/api/siakad/dosen/${dosenId}/materi-ajar/${materiAjarId}/submissions`,
    {},
    token
  );
}

export async function gradeTugasSubmission(
  dosenId: string,
  submissionId: string,
  token: string,
  data: { nilai: number; umpanBalik?: string }
) {
  return apiRequest<{ data: any; message: string }>(
    `/api/siakad/dosen/${dosenId}/tugas-submission/${submissionId}/grade`,
    {
      method: 'PUT',
      body: JSON.stringify(data),
    },
    token
  );
}
export async function getQuizSubmissions(
  dosenId: string,
  materiAjarId: string,
  token: string
) {
  return apiRequest<{ data: any[]; questions?: any[] }>(
    `/api/siakad/dosen/${dosenId}/materi-ajar/${materiAjarId}/quiz-submissions`,
    {},
    token
  );
}

// ==========================================
// INTEGRASI API HARI LIBUR NASIONAL
// Menggunakan layanan use.apiindonesia.id
// ==========================================

const API_LIBUR_KEY =
  process.env.NEXT_PUBLIC_APIINDONESIA_KEY ||
  'aip_live_eO2aMtgyYKrwYOScAzlmaqks5rRKXy0E';

export interface HolidayItem {
  id?: string;
  date: string; // Format: YYYY-MM-DD
  name: string;
  type?: string;
  is_joint_leave?: number;
  description?: string | null;
  source?: string;
  year?: number;
  is_active?: number;
  created_at?: string;
  updated_at?: string;
}

// In-memory cache untuk daftar hari libur per tahun (TTL 3 hari)
const CACHE_TTL_MS = 3 * 24 * 60 * 60 * 1000;
const holidayCache = new Map<number, { data: HolidayItem[]; expiresAt: number }>();
const STORAGE_CACHE_KEY = 'siakad_libur_cache_v1';

interface PersistentStorageEntry {
  year: number;
  timestamp: number;
  data: HolidayItem[];
}

function getLocalStoredHolidays(year: number): HolidayItem[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_CACHE_KEY);
    if (!raw) return null;
    const allCache: Record<string, PersistentStorageEntry> = JSON.parse(raw);
    const entry = allCache[String(year)];
    if (!entry) return null;
    // Validasi: harus untuk tahun yang diminta, belum lewat 3 hari, dan ada datanya
    if (
      entry.year === year &&
      typeof entry.timestamp === 'number' &&
      Date.now() - entry.timestamp < CACHE_TTL_MS &&
      Array.isArray(entry.data) &&
      entry.data.length > 0
    ) {
      return entry.data;
    }
  } catch {
    // Abaikan jika localStorage tidak aktif atau corrupt
  }
  return null;
}

function saveLocalStoredHolidays(year: number, data: HolidayItem[]) {
  if (typeof window === 'undefined') return;
  try {
    let allCache: Record<string, PersistentStorageEntry> = {};
    const raw = window.localStorage.getItem(STORAGE_CACHE_KEY);
    if (raw) {
      try {
        allCache = JSON.parse(raw);
      } catch {
        allCache = {};
      }
    }
    allCache[String(year)] = {
      year,
      timestamp: Date.now(),
      data,
    };
    window.localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(allCache));
  } catch {
    // Abaikan jika quota localStorage penuh
  }
}

export async function getDaftarHariLibur(tahun?: number, bulan?: number): Promise<HolidayItem[]> {
  const targetYear = tahun || new Date().getFullYear();

  try {
    let holidays: HolidayItem[] = [];

    // 1. Cek In-Memory Cache (RAM)
    const cachedMemory = holidayCache.get(targetYear);
    if (cachedMemory && Date.now() < cachedMemory.expiresAt) {
      holidays = cachedMemory.data;
    }

    // 2. Jika di RAM tidak ada, cek localStorage browser (persisten saat refresh / browser restart)
    if (holidays.length === 0) {
      const cachedStorage = getLocalStoredHolidays(targetYear);
      if (cachedStorage) {
        holidays = cachedStorage;
        holidayCache.set(targetYear, { data: holidays, expiresAt: Date.now() + CACHE_TTL_MS });
      }
    }

    // 3. Jika belum ada (misalnya tahun baru berubah dari 2026 ke 2027) atau sudah kadaluarsa > 3 hari:
    // Lakukan fetch ulang!
    if (holidays.length === 0) {
      let res: Response | null = null;
      try {
        res = await fetch(`/api/libur?tahun=${targetYear}`);
      } catch {
        res = null;
      }

      // Fallback direct upstream jika rute lokal tidak tersedia
      if (!res || !res.ok) {
        res = await fetch(`https://use.apiindonesia.id/api/v1/libur?tahun=${targetYear}`, {
          headers: {
            'x-api-key': API_LIBUR_KEY,
          },
        });
      }

      if (res && res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.data)) {
          holidays = json.data;
          // Simpan ke in-memory cache dan localStorage
          holidayCache.set(targetYear, { data: holidays, expiresAt: Date.now() + CACHE_TTL_MS });
          saveLocalStoredHolidays(targetYear, holidays);
        }
      }
    }

    if (bulan) {
      const monthStr = String(bulan).padStart(2, '0');
      return holidays.filter((item) => {
        const parts = item.date?.split('-');
        return parts && parts[1] === monthStr;
      });
    }

    return holidays;
  } catch (error) {
    console.error('API Daftar Hari Libur gagal:', error);
    return [];
  }
}

export async function cekHariLiburHariIni(): Promise<{ date: string; is_holiday: boolean; holiday_list: string[] }> {
  try {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;

    const holidays = await getDaftarHariLibur(year);
    const todayHolidays = holidays.filter((h) => h.date === todayStr);

    if (todayHolidays.length > 0) {
      return {
        date: todayStr,
        is_holiday: true,
        holiday_list: todayHolidays.map((h) => h.name),
      };
    }

    return {
      date: todayStr,
      is_holiday: false,
      holiday_list: [],
    };
  } catch (error) {
    console.error('API Hari Libur gagal:', error);
    return { date: '', is_holiday: false, holiday_list: [] };
  }
}
