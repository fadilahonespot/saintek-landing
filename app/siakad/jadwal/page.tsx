'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getJadwalMahasiswa } from '../lib/api';
import { Calendar, Clock, MapPin, Users, BookOpen, ChevronLeft, ChevronRight, Folder } from 'lucide-react';
import Link from 'next/link';
import { showToast } from '../components/Toast';

export default function JadwalPage() {
  const { token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [jadwalList, setJadwalList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'weekly' | 'daily'>('weekly');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [filterTahunAkademik, setFilterTahunAkademik] = useState<string>('');
  const [filterSemester, setFilterSemester] = useState<string>('');

  useEffect(() => {
    async function loadData() {
      if (!token) return;

      try {
        const mhs = await getMahasiswaByUser(token);
        if (!mhs) {
          setLoading(false);
          return;
        }
        setMahasiswaId(mhs.id);

        // Load jadwal
        const jadwalRes = await getJadwalMahasiswa(
          mhs.id,
          token,
          filterTahunAkademik || undefined,
          filterSemester || undefined
        );
        setJadwalList(jadwalRes.data || []);
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat jadwal', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [token, filterTahunAkademik, filterSemester]);

  const hariIndonesia = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
  const hariLabels: Record<string, string> = {
    senin: 'Senin',
    selasa: 'Selasa',
    rabu: 'Rabu',
    kamis: 'Kamis',
    jumat: 'Jumat',
    sabtu: 'Sabtu',
  };

  // Group jadwal by hari
  const jadwalByHari: Record<string, any[]> = {};
  hariIndonesia.forEach((hari) => {
    jadwalByHari[hari] = jadwalList.filter((j) => j.hari === hari && j.statusJadwal === 'aktif');
    // Sort by jamMulai
    jadwalByHari[hari].sort((a, b) => {
      const timeA = a.jamMulai || '00:00';
      const timeB = b.jamMulai || '00:00';
      return timeA.localeCompare(timeB);
    });
  });

  // Get jadwal for selected date (daily view)
  const getJadwalForDate = (date: Date) => {
    const dayIndex = date.getDay();
    const hariMap: Record<number, string> = {
      1: 'senin',
      2: 'selasa',
      3: 'rabu',
      4: 'kamis',
      5: 'jumat',
      6: 'sabtu',
      0: 'minggu',
    };
    const hari = hariMap[dayIndex];
    return hari ? jadwalByHari[hari] || [] : [];
  };

  const formatTime = (time: string) => {
    if (!time) return '-';
    return time.substring(0, 5); // HH:mm
  };

  const getCurrentWeekDates = () => {
    const today = selectedDate;
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
    const monday = new Date(today.setDate(diff));
    const week = [];
    for (let i = 0; i < 6; i++) {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      week.push(date);
    }
    return week;
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    setSelectedDate(newDate);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Memuat jadwal...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Jadwal Kuliah</h1>
          <p className="text-slate-600 mt-2">Lihat jadwal perkuliahan Anda</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={filterTahunAkademik}
            onChange={(e) => setFilterTahunAkademik(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">Semua Tahun</option>
            <option value="2024/2025">2024/2025</option>
            <option value="2025/2026">2025/2026</option>
            <option value="2026/2027">2026/2027</option>
          </select>
          <select
            value={filterSemester}
            onChange={(e) => setFilterSemester(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">Semua Semester</option>
            <option value="ganjil">Ganjil</option>
            <option value="genap">Genap</option>
          </select>
          <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-300 p-1">
            <button
              onClick={() => setViewMode('weekly')}
              className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
                viewMode === 'weekly'
                  ? 'bg-teal-500 text-white'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              Mingguan
            </button>
            <button
              onClick={() => setViewMode('daily')}
              className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
                viewMode === 'daily'
                  ? 'bg-teal-500 text-white'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              Harian
            </button>
          </div>
        </div>
      </div>

      {jadwalList.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Belum ada jadwal kuliah</p>
          <p className="text-sm text-slate-500 mt-2">
            Pastikan KRS Anda sudah disetujui dan memiliki jadwal yang terhubung
          </p>
        </div>
      ) : viewMode === 'weekly' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="grid grid-cols-6 gap-px bg-slate-200">
            {hariIndonesia.map((hari) => (
              <div key={hari} className="bg-white">
                <div className="p-4 bg-slate-50 border-b border-slate-200">
                  <h3 className="font-semibold text-slate-900">{hariLabels[hari]}</h3>
                </div>
                <div className="p-3 space-y-2 min-h-[400px]">
                  {jadwalByHari[hari].length === 0 ? (
                    <p className="text-sm text-slate-400 text-center mt-4">Tidak ada kelas</p>
                  ) : (
                    jadwalByHari[hari].map((jadwal) => (
                      <div
                        key={jadwal.id}
                        className="p-3 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p className="font-medium text-slate-900 text-sm flex-1">
                            {jadwal.matakuliah?.nama || '-'}
                          </p>
                          <Link
                            href="/siakad/materi-ajar"
                            className="flex-shrink-0 p-1 rounded text-teal-600 hover:bg-teal-200 transition-colors"
                            title="Lihat materi ajar"
                          >
                            <Folder className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                        <div className="space-y-1 text-xs text-slate-600">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>
                              {formatTime(jadwal.jamMulai)} - {formatTime(jadwal.jamSelesai)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            <span>{jadwal.ruangan}</span>
                          </div>
                          {jadwal.kelas && (
                            <div className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              <span>Kelas {jadwal.kelas}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigateWeek('prev')}
                className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <ChevronLeft className="h-5 w-5 text-slate-600" />
              </button>
              <h2 className="text-xl font-semibold text-slate-900">
                {selectedDate.toLocaleDateString('id-ID', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </h2>
              <button
                onClick={() => navigateWeek('next')}
                className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <ChevronRight className="h-5 w-5 text-slate-600" />
              </button>
            </div>
            <button
              onClick={() => setSelectedDate(new Date())}
              className="px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors text-sm font-medium"
            >
              Hari Ini
            </button>
          </div>
          <div className="p-6">
            {getJadwalForDate(selectedDate).length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Tidak ada jadwal untuk hari ini</p>
              </div>
            ) : (
              <div className="space-y-4">
                {getJadwalForDate(selectedDate).map((jadwal) => (
                  <div
                    key={jadwal.id}
                    className="p-5 rounded-lg border border-slate-200 hover:border-teal-300 hover:shadow-md transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center">
                              <BookOpen className="h-6 w-6 text-white" />
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold text-slate-900">
                                {jadwal.matakuliah?.nama || '-'}
                              </h3>
                              <p className="text-sm text-slate-600">
                                {jadwal.matakuliah?.kode || '-'} • {jadwal.matakuliah?.sks || 0} SKS
                              </p>
                            </div>
                          </div>
                          <Link
                            href="/siakad/materi-ajar"
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-teal-600 hover:bg-teal-50 transition-colors text-sm font-medium"
                            title="Lihat materi ajar"
                          >
                            <Folder className="h-4 w-4" />
                            Materi
                          </Link>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                          <div className="flex items-center gap-2">
                            <Clock className="h-5 w-5 text-teal-600" />
                            <div>
                              <p className="text-xs text-slate-500">Waktu</p>
                              <p className="text-sm font-medium text-slate-900">
                                {formatTime(jadwal.jamMulai)} - {formatTime(jadwal.jamSelesai)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="h-5 w-5 text-teal-600" />
                            <div>
                              <p className="text-xs text-slate-500">Ruangan</p>
                              <p className="text-sm font-medium text-slate-900">{jadwal.ruangan}</p>
                            </div>
                          </div>
                          {jadwal.kelas && (
                            <div className="flex items-center gap-2">
                              <Users className="h-5 w-5 text-teal-600" />
                              <div>
                                <p className="text-xs text-slate-500">Kelas</p>
                                <p className="text-sm font-medium text-slate-900">{jadwal.kelas}</p>
                              </div>
                            </div>
                          )}
                          {jadwal.dosen && (
                            <div className="flex items-center gap-2">
                              <Users className="h-5 w-5 text-teal-600" />
                              <div>
                                <p className="text-xs text-slate-500">Dosen</p>
                                <p className="text-sm font-medium text-slate-900">
                                  {typeof jadwal.dosen === 'object' ? jadwal.dosen.nama : jadwal.dosen}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
