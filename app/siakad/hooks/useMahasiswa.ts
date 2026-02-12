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

      // Load detail mahasiswa
      const storedUser = localStorage.getItem('siakad_user');
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        try {
          const mahasiswaRes = await fetch(
            `${process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337'}/api/siakad/mahasiswa/by-nim/${encodeURIComponent(userData.username)}`,
            {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
            }
          );

          if (mahasiswaRes.ok) {
            const data = await mahasiswaRes.json();
            setMahasiswa(data.data);
          }
        } catch (err) {
          console.error('Error loading mahasiswa detail:', err);
          setError('Gagal memuat data mahasiswa');
        }
      }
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
