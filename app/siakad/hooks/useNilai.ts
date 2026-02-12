import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getTranskrip, getIPK, getIPS } from '../lib/api';
import { showToast } from '../components/Toast';
import type { Nilai } from '../types';

/**
 * Custom hook untuk manage Nilai data
 */
export function useNilai() {
  const { token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [transkrip, setTranskrip] = useState<Nilai[]>([]);
  const [ipk, setIpk] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTranskrip = useCallback(async () => {
    if (!token || !mahasiswaId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await getTranskrip(mahasiswaId, token);
      setTranskrip(res.data?.nilai || []);
    } catch (err: any) {
      const errorMsg = err?.message || 'Gagal memuat data nilai';
      setError(errorMsg);
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, mahasiswaId]);

  const loadIPK = useCallback(async () => {
    if (!token || !mahasiswaId) return;

    try {
      const res = await getIPK(mahasiswaId, token);
      setIpk(res.data?.ipk ?? null);
    } catch (err) {
      // IPK mungkin belum ada
      setIpk(null);
    }
  }, [token, mahasiswaId]);

  const loadIPS = useCallback(
    async (tahunAkademik: string, semester: 'ganjil' | 'genap') => {
      if (!token || !mahasiswaId) return null;

      try {
        const res = await getIPS(mahasiswaId, token, tahunAkademik, semester);
        return res.data?.ips ?? null;
      } catch (err) {
        return null;
      }
    },
    [token, mahasiswaId]
  );

  useEffect(() => {
    if (mahasiswaId) {
      loadTranskrip();
      loadIPK();
    }
  }, [mahasiswaId, loadTranskrip, loadIPK]);

  // Group by semester
  const groupedBySemester = useCallback(() => {
    const grouped: Record<string, { nilai: Nilai[]; ips: number | null }> = {};
    
    transkrip.forEach((nilai) => {
      const key = `${nilai.tahunAkademik || '-'} - ${nilai.semester || '-'}`;
      if (!grouped[key]) {
        grouped[key] = { nilai: [], ips: null };
      }
      grouped[key].nilai.push(nilai);
    });

    return grouped;
  }, [transkrip]);

  return {
    transkrip,
    ipk,
    loading,
    error,
    setMahasiswaId,
    loadTranskrip,
    loadIPK,
    loadIPS,
    groupedBySemester: groupedBySemester(),
    tahunAkademikOptions: Array.from(
      new Set(transkrip.map((n) => n.tahunAkademik).filter(Boolean))
    ).sort() as string[],
    semesterOptions: Array.from(
      new Set(transkrip.map((n) => n.semester).filter(Boolean))
    ).sort() as string[],
  };
}
