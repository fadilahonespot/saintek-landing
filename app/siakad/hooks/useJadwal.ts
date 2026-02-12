import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getJadwalMahasiswa } from '../lib/api';
import { showToast } from '../components/Toast';
import type { Jadwal } from '../types';

/**
 * Custom hook untuk manage Jadwal data
 * @param tahunAkademik - Tahun akademik (opsional, untuk filter)
 * @param semester - Semester ganjil/genap (opsional)
 */
export function useJadwal(tahunAkademik?: string, semester?: string) {
  const { token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [jadwalList, setJadwalList] = useState<Jadwal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadJadwal = useCallback(async () => {
    if (!token || !mahasiswaId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await getJadwalMahasiswa(mahasiswaId, token, tahunAkademik, semester);
      setJadwalList(res.data || []);
    } catch (err: any) {
      const errorMsg = err?.message || 'Gagal memuat data jadwal';
      setError(errorMsg);
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, mahasiswaId, tahunAkademik, semester]);

  // Get jadwal untuk hari tertentu
  const getJadwalByHari = useCallback(
    (hari: string) => {
      return jadwalList.filter(
        (j) => j.hari === hari && j.statusJadwal === 'aktif'
      );
    },
    [jadwalList]
  );

  // Get jadwal hari ini
  const getJadwalHariIni = useCallback(() => {
    const hariMap: Record<number, string> = {
      1: 'senin',
      2: 'selasa',
      3: 'rabu',
      4: 'kamis',
      5: 'jumat',
      6: 'sabtu',
      0: 'minggu',
    };
    const hariIni = hariMap[new Date().getDay()];
    return getJadwalByHari(hariIni).sort((a, b) => {
      const timeA = a.jamMulai || '00:00';
      const timeB = b.jamMulai || '00:00';
      return timeA.localeCompare(timeB);
    });
  }, [getJadwalByHari]);

  // Group by hari
  const groupedByHari = useCallback(() => {
    const grouped: Record<string, Jadwal[]> = {};
    const hariOrder = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu', 'minggu'];

    jadwalList
      .filter((j) => j.statusJadwal === 'aktif')
      .forEach((jadwal) => {
        if (!grouped[jadwal.hari]) {
          grouped[jadwal.hari] = [];
        }
        grouped[jadwal.hari].push(jadwal);
      });

    // Sort each day's jadwal by jamMulai
    Object.keys(grouped).forEach((hari) => {
      grouped[hari].sort((a, b) => {
        const timeA = a.jamMulai || '00:00';
        const timeB = b.jamMulai || '00:00';
        return timeA.localeCompare(timeB);
      });
    });

    // Return in order
    return hariOrder
      .filter((hari) => grouped[hari] && grouped[hari].length > 0)
      .map((hari) => ({
        hari,
        jadwal: grouped[hari],
      }));
  }, [jadwalList]);

  useEffect(() => {
    if (mahasiswaId) {
      loadJadwal();
    }
  }, [mahasiswaId, loadJadwal]);

  return {
    jadwalList,
    loading,
    error,
    setMahasiswaId,
    loadJadwal,
    getJadwalByHari,
    getJadwalHariIni,
    groupedByHari: groupedByHari(),
  };
}
