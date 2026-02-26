import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser } from '../lib/api';
import type { Mahasiswa } from '../types';

/**
 * Custom hook untuk mendapatkan data mahasiswa
 */
export function useMahasiswa() {
  const { token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [mahasiswa, setMahasiswa] = useState<Mahasiswa | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMahasiswa = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const mhs = await getMahasiswaByUser(token);
      if (!mhs) {
        setLoading(false);
        return;
      }

      setMahasiswaId(mhs.id);
      setMahasiswa(mhs);
    } catch (err: any) {
      setError(err?.message || 'Gagal memuat data mahasiswa');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadMahasiswa();
  }, [loadMahasiswa]);

  return {
    mahasiswaId,
    mahasiswa,
    loading,
    error,
    refetch: loadMahasiswa,
  };
}
