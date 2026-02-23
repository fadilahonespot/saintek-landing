'use client';

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getJadwalDosen, getTahunAkademikAktif, getDeadlineNilaiConfig } from '../../lib/api';
import { Calendar, Clock, MapPin, BookOpen, ChevronLeft, ChevronRight, ClipboardList, FileText, FolderOpen, CalendarPlus } from 'lucide-react';
import Link from 'next/link';
import { showToast } from '../../components/Toast';
import { SkeletonList } from '../../components/SkeletonLoader';

function buildAbsensiUrl(jadwal: any, date: Date, filterTa?: string, filterSem?: string) {
  const tanggal = date.toISOString().slice(0, 10);
  const jadwalId = jadwal?.id;
  if (!jadwalId) return '/siakad/dosen/absensi';
  const ta = filterTa || jadwal?.tahunAkademik;
  const sem = filterSem || jadwal?.semester;
  let url = `/siakad/dosen/absensi?jadwalId=${jadwalId}&tanggal=${tanggal}`;
  if (ta) url += `&tahunAkademik=${encodeURIComponent(ta)}`;
  if (sem) url += `&semester=${encodeURIComponent(sem)}`;
  return url;
}

function buildInputNilaiUrl(jadwal: any, filterTa?: string, filterSem?: string) {
  const jadwalId = jadwal?.id;
  if (!jadwalId) return '/siakad/dosen/input-nilai';
  const ta = filterTa || jadwal?.tahunAkademik;
  const sem = filterSem || jadwal?.semester;
  let url = `/siakad/dosen/input-nilai?jadwalId=${jadwalId}`;
  if (ta) url += `&tahunAkademik=${encodeURIComponent(ta)}`;
  if (sem) url += `&semester=${encodeURIComponent(sem)}`;
  return url;
}

function buildMateriAjarUrl(jadwal: any, filterTa?: string, filterSem?: string) {
  const jadwalId = jadwal?.id;
  if (!jadwalId) return '/siakad/dosen/materi-ajar';
  const ta = filterTa || jadwal?.tahunAkademik;
  const sem = filterSem || jadwal?.semester;
  let url = `/siakad/dosen/materi-ajar?jadwalId=${jadwalId}`;
  if (ta) url += `&tahunAkademik=${encodeURIComponent(ta)}`;
  if (sem) url += `&semester=${encodeURIComponent(sem)}`;
  return url;
}

function buildGoogleCalendarUrl(jadwal: any, date: Date): string {
  const title = encodeURIComponent(jadwal.matakuliah?.nama || 'Kelas');
  const jamMulai = (jadwal.jamMulai || '08:00').toString().substring(0, 5).replace(':', '') + '00';
  const jamSelesai = (jadwal.jamSelesai || '10:00').toString().substring(0, 5).replace(':', '') + '00';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const start = `${y}${m}${d}T${jamMulai}`;
  const end = `${y}${m}${d}T${jamSelesai}`;
  const details = encodeURIComponent(
    `${jadwal.matakuliah?.kode || ''} • ${jadwal.matakuliah?.sks || 0} SKS${jadwal.kelas ? ` • Kelas ${jadwal.kelas}` : ''}`
  );
  const location = encodeURIComponent(jadwal.ruangan ? `Ruangan ${jadwal.ruangan}` : '');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&location=${location}`;
}

function JadwalCard({
  jadwal,
  formatTime,
  columnDate,
  filterTa,
  filterSem,
}: {
  jadwal: any;
  formatTime: (t: string) => string;
  columnDate: Date;
  filterTa?: string;
  filterSem?: string;
}) {
  return (
    <div className="p-3 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 transition-colors group">
      <p className="font-medium text-slate-900 text-sm mb-1">
        {jadwal.matakuliah?.nama || '-'}
      </p>
      <div className="space-y-1 text-xs text-slate-600 mb-2">
        <div className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          <span>{formatTime(jadwal.jamMulai)} - {formatTime(jadwal.jamSelesai)}</span>
        </div>
        <div className="flex items-center gap-1">
          <MapPin className="h-3 w-3" />
          <span>{jadwal.ruangan}</span>
        </div>
        {jadwal.kelas && <span>Kelas {jadwal.kelas}</span>}
      </div>
      <div className="flex flex-wrap gap-1 pt-1 border-t border-teal-200/50">
        <Link
          href={buildAbsensiUrl(jadwal, columnDate, filterTa, filterSem)}
          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-teal-700 bg-white/80 rounded hover:bg-white border border-teal-200"
        >
          <ClipboardList className="h-3 w-3" />
          Absensi
        </Link>
        <Link
          href={buildMateriAjarUrl(jadwal, filterTa, filterSem)}
          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-teal-700 bg-white/80 rounded hover:bg-white border border-teal-200"
        >
          <FolderOpen className="h-3 w-3" />
          Materi
        </Link>
        <Link
          href={buildInputNilaiUrl(jadwal, filterTa, filterSem)}
          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-teal-700 bg-white/80 rounded hover:bg-white border border-teal-200"
        >
          <FileText className="h-3 w-3" />
          Nilai
        </Link>
        <a
          href={buildGoogleCalendarUrl(jadwal, columnDate)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-teal-700 bg-white/80 rounded hover:bg-white border border-teal-200"
          title="Tambah ke Google Calendar"
        >
          <CalendarPlus className="h-3 w-3" />
          Google
        </a>
      </div>
    </div>
  );
}

function JadwalCardDetail({
  jadwal,
  formatTime,
  selectedDate,
  filterTa,
  filterSem,
}: {
  jadwal: any;
  formatTime: (t: string) => string;
  selectedDate: Date;
  filterTa?: string;
  filterSem?: string;
}) {
  return (
    <div className="p-5 rounded-lg border border-slate-200 hover:border-teal-300 transition-colors">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center shrink-0">
          <BookOpen className="h-6 w-6 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-slate-900">{jadwal.matakuliah?.nama || '-'}</h3>
          <p className="text-sm text-slate-600">
            {jadwal.matakuliah?.kode || '-'} • {jadwal.matakuliah?.sks || 0} SKS
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-4 mb-4">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-teal-600 shrink-0" />
          <span className="text-sm font-medium">{formatTime(jadwal.jamMulai)} - {formatTime(jadwal.jamSelesai)}</span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-teal-600 shrink-0" />
          <span className="text-sm font-medium">{jadwal.ruangan}</span>
        </div>
        {jadwal.kelas && (
          <span className="text-sm text-slate-600">Kelas {jadwal.kelas}</span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link
          href={buildAbsensiUrl(jadwal, selectedDate, filterTa, filterSem)}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-teal-700 bg-teal-50 rounded-lg hover:bg-teal-100 border border-teal-200"
        >
          <ClipboardList className="h-4 w-4" />
          Absensi
        </Link>
        <Link
          href={buildMateriAjarUrl(jadwal, filterTa, filterSem)}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-teal-700 bg-teal-50 rounded-lg hover:bg-teal-100 border border-teal-200"
        >
          <FolderOpen className="h-4 w-4" />
          Materi Ajar
        </Link>
        <Link
          href={buildInputNilaiUrl(jadwal, filterTa, filterSem)}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-teal-700 bg-teal-50 rounded-lg hover:bg-teal-100 border border-teal-200"
        >
          <FileText className="h-4 w-4" />
          Input Nilai
        </Link>
        <a
          href={buildGoogleCalendarUrl(jadwal, selectedDate)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-teal-700 bg-teal-50 rounded-lg hover:bg-teal-100 border border-teal-200"
          title="Tambah ke Google Calendar"
        >
          <CalendarPlus className="h-4 w-4" />
          Tambah ke Google Calendar
        </a>
      </div>
    </div>
  );
}

export default function DosenJadwalPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [jadwalList, setJadwalList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'weekly' | 'daily'>('weekly');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [tahunAkademik, setTahunAkademik] = useState<string>('');
  const [semester, setSemester] = useState<string>('');
  const [semesterInfo, setSemesterInfo] = useState<{ periodeMulai: string, periodeAkhir: string } | null>(null);

  useEffect(() => {
    if (!token || !user?.username) {
      setDosen(null);
      setJadwalList([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setDosen(null);
    setJadwalList([]);

    async function loadData() {
      if (!user?.username || !token) return; // For TS lint
      try {
        const [d, configRes] = await Promise.all([
          getDosenByNidn(user.username, token),
          getTahunAkademikAktif(token).catch(() => ({ data: { tahunAkademik: '', semester: '' } })),
        ]);
        if (cancelled) return;
        if (!d) return;
        setDosen(d);
        const ta = configRes?.data?.tahunAkademik;
        const sem = configRes?.data?.semester;
        if (ta) setTahunAkademik(ta);
        if (sem) {
          setSemester(sem);
          getDeadlineNilaiConfig(token, ta, sem).then((infoRes) => {
            if (infoRes.data) {
              setSemesterInfo({
                periodeMulai: infoRes.data.periodeMulai,
                periodeAkhir: infoRes.data.periodeAkhir
              });
            }
          });
        }

        // Coba load jadwal jika ada tahun akademik
        if (ta && sem) {
          const jadwalRes = await getJadwalDosen(d.id, token, ta, sem);
          if (cancelled) return;
          setJadwalList(jadwalRes.data || []);
        }
      } catch (error: any) {
        if (cancelled) return;
        showToast(error?.message || 'Gagal memuat jadwal', 'error');
        setJadwalList([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();
    return () => { cancelled = true; };
  }, [token, user?.username]);

  const hariIndonesia = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
  const hariLabels: Record<string, string> = {
    senin: 'Senin', selasa: 'Selasa', rabu: 'Rabu', kamis: 'Kamis', jumat: 'Jumat', sabtu: 'Sabtu',
  };

  const jadwalByHari = useMemo(() => {
    const grouped: Record<string, any[]> = {};
    hariIndonesia.forEach((hari) => {
      grouped[hari] = jadwalList.filter((j) => j.hari === hari);
      grouped[hari].sort((a, b) => (a.jamMulai || '').localeCompare(b.jamMulai || ''));
    });
    return grouped;
  }, [jadwalList]);

  const getJadwalForDate = (date: Date) => {
    const dayIndex = date.getDay();
    const hariMap: Record<number, string> = {
      1: 'senin', 2: 'selasa', 3: 'rabu', 4: 'kamis', 5: 'jumat', 6: 'sabtu', 0: 'minggu',
    };
    const hari = hariMap[dayIndex];
    return hari ? jadwalByHari[hari] || [] : [];
  };

  const formatTime = (time: string) => (time ? time.substring(0, 5) : '-');

  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate);
    const step = viewMode === 'daily' ? 1 : 7;
    newDate.setDate(newDate.getDate() + (direction === 'next' ? step : -step));
    setSelectedDate(newDate);
  };

  const goToToday = () => setSelectedDate(new Date());
  const goToThisWeek = () => setSelectedDate(new Date());

  const getMondayOfWeek = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    date.setDate(diff);
    return date;
  };

  const weekDates = useMemo(() => {
    const monday = getMondayOfWeek(selectedDate);
    return hariIndonesia.map((_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [selectedDate]);

  const today = new Date();
  const isToday = (d: Date) =>
    d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();

  if (loading) {
    return (
      <div>
        <div className="mb-8">
          <div className="h-9 bg-slate-200 rounded w-64 animate-pulse mb-2" />
          <div className="h-5 bg-slate-100 rounded w-80 animate-pulse" />
        </div>
        <SkeletonList items={4} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Jadwal Mengajar</h1>
          <p className="text-slate-600 mt-2">Jadwal perkuliahan yang Anda ampu</p>
          {tahunAkademik && semester && (
            <p className="text-sm text-slate-500 mt-1">
              {tahunAkademik} • Semester {semester === 'ganjil' ? 'Ganjil' : 'Genap'}
              {semesterInfo && ` — Periode: ${semesterInfo.periodeMulai} s.d. ${semesterInfo.periodeAkhir}`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-300 p-1">
          <button
            type="button"
            onClick={() => setViewMode('weekly')}
            className={`px-4 py-2 rounded text-sm font-medium ${viewMode === 'weekly' ? 'bg-teal-500 text-white' : 'text-slate-700 hover:bg-slate-50'}`}
          >
            Mingguan
          </button>
          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`px-4 py-2 rounded text-sm font-medium ${viewMode === 'daily' ? 'bg-teal-500 text-white' : 'text-slate-700 hover:bg-slate-50'}`}
          >
            Harian
          </button>
        </div>
      </div>

      {jadwalList.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Belum ada jadwal mengajar</p>
        </div>
      ) : viewMode === 'weekly' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => navigateDate('prev')} className="p-2 rounded-lg hover:bg-slate-100">
                <ChevronLeft className="h-5 w-5 text-slate-600" />
              </button>
              <span className="text-sm font-medium text-slate-700 min-w-[180px] text-center">
                {weekDates[0]?.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} - {weekDates[5]?.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              <button type="button" onClick={() => navigateDate('next')} className="p-2 rounded-lg hover:bg-slate-100">
                <ChevronRight className="h-5 w-5 text-slate-600" />
              </button>
            </div>
            <button
              type="button"
              onClick={goToThisWeek}
              className="px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 text-sm font-medium"
            >
              Minggu Ini
            </button>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-slate-200">
              {hariIndonesia.map((hari, idx) => {
                const date = weekDates[idx];
                const todayHighlight = date && isToday(date);
                return (
                  <div key={hari} className="bg-white">
                    <div className={`p-4 border-b border-slate-200 ${todayHighlight ? 'bg-teal-50 border-teal-200' : 'bg-slate-50'}`}>
                      <h3 className="font-semibold text-slate-900">{hariLabels[hari]}</h3>
                      {date && (
                        <p className={`text-xs mt-0.5 ${todayHighlight ? 'text-teal-600 font-medium' : 'text-slate-500'}`}>
                          {date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                        </p>
                      )}
                    </div>
                    <div className="p-3 space-y-2 min-h-[280px] lg:min-h-[320px]">
                      {jadwalByHari[hari].length === 0 ? (
                        <p className="text-sm text-slate-400 text-center mt-4">Tidak ada kelas</p>
                      ) : (
                        jadwalByHari[hari].map((jadwal) => (
                          <JadwalCard
                            key={jadwal.id}
                            jadwal={jadwal}
                            formatTime={formatTime}
                            columnDate={weekDates[idx]}
                            filterTa={tahunAkademik}
                            filterSem={semester}
                          />
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-200 flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => navigateDate('prev')} className="p-2 rounded-lg hover:bg-slate-100">
                <ChevronLeft className="h-5 w-5 text-slate-600" />
              </button>
              <h2 className="text-xl font-semibold text-slate-900">
                {selectedDate.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </h2>
              <button type="button" onClick={() => navigateDate('next')} className="p-2 rounded-lg hover:bg-slate-100">
                <ChevronRight className="h-5 w-5 text-slate-600" />
              </button>
            </div>
            <button
              type="button"
              onClick={goToToday}
              className="px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 text-sm font-medium"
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
                  <JadwalCardDetail
                    key={jadwal.id}
                    jadwal={jadwal}
                    formatTime={formatTime}
                    selectedDate={selectedDate}
                    filterTa={tahunAkademik}
                    filterSem={semester}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
