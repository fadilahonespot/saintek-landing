import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getKRSMahasiswa, validateKRS, ajukanKRS } from '../lib/api';
import { showToast } from '../components/Toast';
import type { KRS } from '../types';

/**
 * Custom hook untuk manage KRS data
 */
export function useKRS() {
  const { token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [krsList, setKrsList] = useState<KRS[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadKRS = useCallback(async () => {
    if (!token || !mahasiswaId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await getKRSMahasiswa(mahasiswaId, token);
      setKrsList(res.data || []);
    } catch (err: any) {
      const errorMsg = err?.message || 'Gagal memuat data KRS';
      setError(errorMsg);
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, mahasiswaId]);

  const validate = useCallback(
    async (data: {
      matakuliahIds: number[];
      tahunAkademik: string;
      semester: 'ganjil' | 'genap';
    }) => {
      if (!token || !mahasiswaId) {
        throw new Error('Token atau mahasiswa ID tidak tersedia');
      }

      try {
        const result = await validateKRS(
          {
            mahasiswaId,
            ...data,
          },
          token
        );
        return result.data;
      } catch (err: any) {
        const errorMsg = err?.message || 'Validasi gagal';
        showToast(errorMsg, 'error');
        throw err;
      }
    },
    [token, mahasiswaId]
  );

  const submit = useCallback(
    async (data: {
      matakuliahIds: number[];
      tahunAkademik: string;
      semester: 'ganjil' | 'genap';
    }) => {
      if (!token || !mahasiswaId) {
        throw new Error('Token atau mahasiswa ID tidak tersedia');
      }

      try {
        const result = await ajukanKRS(
          {
            mahasiswaId,
            ...data,
          },
          token
        );

        if (result.data?.success) {
          showToast(
            `KRS berhasil diajukan (${result.data.krsEntries?.length ?? 0} mata kuliah)`,
            'success'
          );
          await loadKRS();
          return result.data;
        } else {
          const errorMsg = (result.data?.errors || ['Gagal']).join(', ');
          showToast(errorMsg, 'error');
          throw new Error(errorMsg);
        }
      } catch (err: any) {
        const errorMsg = err?.message || 'Pengajuan gagal';
        showToast(errorMsg, 'error');
        throw err;
      }
    },
    [token, mahasiswaId, loadKRS]
  );

  useEffect(() => {
    if (mahasiswaId) {
      loadKRS();
    }
  }, [mahasiswaId, loadKRS]);

  return {
    krsList,
    loading,
    error,
    setMahasiswaId,
    loadKRS,
    validate,
    submit,
    pendingCount: krsList.filter((k) => k.statusKrs === 'pending').length,
    approvedCount: krsList.filter((k) => k.statusKrs === 'approved').length,
  };
}
