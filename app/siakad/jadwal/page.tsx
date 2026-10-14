'use client';

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getTahunAkademikAktif, getDeadlineNilaiConfig, getDaftarHariLibur, getAgenda, type HolidayItem } from '../lib/api';
import { Calendar, Clock, MapPin, Users, BookOpen, ChevronLeft, ChevronRight, Folder, CalendarPlus, PartyPopper, CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { useJadwal } from '../hooks/useJadwal';
import { SkeletonList } from '../components/SkeletonLoader';
import { formatTime, formatDateTime } from '../utils/format';
import type { Jadwal } from '../types';

function buildMateriAjarUrl(jadwal: Jadwal): string {
  const jadwalId = jadwal?.id;
  if (!jadwalId) return '/siakad/materi-ajar';
  const ta = jadwal.tahunAkademik;
  const sem = jadwal.semester;
  let url = `/siakad/materi-ajar?jadwalId=${jadwalId}`;
  if (ta) url += `&tahunAkademik=${encodeURIComponent(ta)}`;
  if (sem) url += `&semester=${encodeURIComponent(sem)}`;
  return url;
}

function buildGoogleCalendarUrl(jadwal: Jadwal, date: Date): string {
  const matakuliah = typeof jadwal.matakuliah === 'object' ? jadwal.matakuliah : null;
  const title = encodeURIComponent(matakuliah?.nama || 'Kelas');
  const jamMulai = (jadwal.jamMulai || '08:00').toString().substring(0, 5).replace(':', '') + '00';
  const jamSelesai = (jadwal.jamSelesai || '10:00').toString().substring(0, 5).replace(':', '') + '00';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const start = `${y}${m}${d}T${jamMulai}`;
  const end = `${y}${m}${d}T${jamSelesai}`;
  const details = encodeURIComponent(
    `${matakuliah?.kode || ''} • ${matakuliah?.sks || 0} SKS${jadwal.kelas ? ` • Kelas ${jadwal.kelas}` : ''}`
  );
  const location = encodeURIComponent(jadwal.ruangan ? `Ruangan ${jadwal.ruangan}` : '');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&location=${location}`;
}

function buildGoogleCalendarUrlForAgenda(agenda: any, date: Date): string {
  const title = encodeURIComponent(agenda.title || 'Agenda');
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const dStr = String(date.getDate()).padStart(2, '0');

  let startH = '08';
  let startM = '00';
  let endH = '10';
  let endM = '00';

  if (agenda.dateFrom) {
    const fromD = new Date(agenda.dateFrom);
    startH = String(fromD.getHours()).padStart(2, '0');
    startM = String(fromD.getMinutes()).padStart(2, '0');
    endH = String(fromD.getHours() + 2).padStart(2, '0');
    endM = startM;
  }

  if (agenda.dateTo) {
    const toD = new Date(agenda.dateTo);
    endH = String(toD.getHours()).padStart(2, '0');
    endM = String(toD.getMinutes()).padStart(2, '0');
  }

  const start = `${y}${m}${dStr}T${startH}${startM}00`;
  const end = `${y}${m}${dStr}T${endH}${endM}00`;
  const details = encodeURIComponent(agenda.description || 'Agenda Universitas');
  const location = encodeURIComponent(agenda.location || '');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&location=${location}`;
}

export default function JadwalPage() {
  const { token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [tahunAkademik, setTahunAkademik] = useState<string>('');
  const [semester, setSemester] = useState<string>('');
  const [semesterInfo, setSemesterInfo] = useState<{ periodeMulai: string, periodeAkhir: string } | null>(null);
  const [viewMode, setViewMode] = useState<'monthly' | 'weekly' | 'daily'>('monthly');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [holidays, setHolidays] = useState<{ date: string, name: string }[]>([]);
  const [agendaEvents, setAgendaEvents] = useState<any[]>([]);
  const [filterSesi, setFilterSesi] = useState<'all' | '1' | '2'>('all');

  const {
    jadwalList,
    loading,
    setMahasiswaId: setJadwalMahasiswaId,
    getJadwalByHari,
  } = useJadwal(tahunAkademik, semester);

  useEffect(() => {
    async function loadMahasiswa() {
      if (!token) return;
      try {
        const [mhs, configRes] = await Promise.all([
          getMahasiswaByUser(token),
          getTahunAkademikAktif(token).catch(() => ({ data: { tahunAkademik: '', semester: '' } })),
        ]);
        if (mhs) {
          setMahasiswaId(mhs.id);
          setJadwalMahasiswaId(mhs.id);
        }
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

        getAgenda(token, 100).then((res) => {
          if (res?.data) setAgendaEvents(res.data);
        });
      } catch (error) {
        // Error handled by hook
      }
    }
    loadMahasiswa();
  }, [token, setJadwalMahasiswaId]);

  // Load hari libur secara dinamis mengikuti navigasi kalender (termasuk transisi pergantian tahun seperti Des 2026 -> Jan 2027)
  const currentCalendarYear = selectedDate.getFullYear();
  const currentCalendarMonth = selectedDate.getMonth(); // 0 = Jan, 11 = Des

  useEffect(() => {
    let cancelled = false;
    const yearsToLoad = new Set<number>([currentCalendarYear]);

    // Jika sedang di bulan Desember (11), prefetch juga Januari tahun berikutnya
    if (currentCalendarMonth === 11) {
      yearsToLoad.add(currentCalendarYear + 1);
    }
    // Jika sedang di bulan Januari (0), ambil juga sisa Desember tahun sebelumnya
    if (currentCalendarMonth === 0) {
      yearsToLoad.add(currentCalendarYear - 1);
    }

    Promise.all(Array.from(yearsToLoad).map((yr) => getDaftarHariLibur(yr))).then((results) => {
      if (cancelled) return;
      setHolidays((prev) => {
        const map = new Map<string, HolidayItem>();
        prev.forEach((h) => map.set(h.date, h));
        results.flat().forEach((h) => {
          if (h && h.date) map.set(h.date, h);
        });
        return Array.from(map.values());
      });
    });

    return () => {
      cancelled = true;
    };
  }, [currentCalendarYear, currentCalendarMonth]);

  const hariIndonesia = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
  const hariLabels: Record<string, string> = {
    senin: 'Senin',
    selasa: 'Selasa',
    rabu: 'Rabu',
    kamis: 'Kamis',
    jumat: 'Jumat',
    sabtu: 'Sabtu',
  };

  // Create jadwalByHari object (jadwal sudah difilter oleh API sesuai tahun berjalan dan sesi)
  const jadwalByHari = useMemo(() => {
    const grouped: Record<string, Jadwal[]> = {};
    hariIndonesia.forEach((hari) => {
      grouped[hari] = jadwalList.filter((j) => {
        if (j.hari !== hari || j.statusJadwal !== 'aktif') return false;
        if (filterSesi === 'all') return true;
        const isSesi2 = j.sesi === 'sesi_2' || j.sesi === '2';
        const isPenuh = j.sesi === 'penuh';
        if (isPenuh) return true;
        if (filterSesi === '1') return !isSesi2;
        if (filterSesi === '2') return isSesi2;
        return true;
      });
      grouped[hari].sort((a, b) => {
        const timeA = a.jamMulai || '00:00';
        const timeB = b.jamMulai || '00:00';
        return timeA.localeCompare(timeB);
      });
    });
    return grouped;
  }, [jadwalList, filterSesi]);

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

  const getHolidayInfo = (date: Date) => {
    if (!date) return null;
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const dStr = String(date.getDate()).padStart(2, '0');
    const dateString = `${y}-${m}-${dStr}`;
    return holidays.find((h) => h.date === dateString);
  };

  const getAgendaForDate = (date: Date) => {
    if (!date) return [];
    return agendaEvents.filter((agenda) => {
      const from = new Date(agenda.dateFrom);
      const fromD = new Date(from.getFullYear(), from.getMonth(), from.getDate());

      let toD = fromD;
      if (agenda.dateTo) {
        const to = new Date(agenda.dateTo);
        toD = new Date(to.getFullYear(), to.getMonth(), to.getDate());
      }

      const checkD = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      return checkD >= fromD && checkD <= toD;
    });
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate);
    if (viewMode === 'monthly') {
      newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    } else {
      const step = viewMode === 'daily' ? 1 : 7;
      newDate.setDate(newDate.getDate() + (direction === 'next' ? step : -step));
    }
    setSelectedDate(newDate);
  };

  const goToToday = () => setSelectedDate(new Date());
  const goToThisWeek = () => setSelectedDate(new Date());

  const monthDates = useMemo(() => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    let startDayIdx = firstDay.getDay() - 1;
    if (startDayIdx === -1) startDayIdx = 6;

    const dates = [];
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDayIdx - 1; i >= 0; i--) {
      dates.push(new Date(year, month - 1, prevMonthLastDay - i));
    }

    for (let i = 1; i <= lastDay.getDate(); i++) {
      dates.push(new Date(year, month, i));
    }

    const remainingCount = 7 - (dates.length % 7);
    if (remainingCount < 7) {
      for (let i = 1; i <= remainingCount; i++) {
        dates.push(new Date(year, month + 1, i));
      }
    }

    return dates;
  }, [selectedDate]);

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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
            Jadwal <span className="text-teal-600">Kuliah</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium mt-2">Lihat jadwal perkuliahan Anda</p>
          {tahunAkademik && semester && (
            <p className="text-sm text-slate-400 mt-1 font-mono">
              {tahunAkademik} • Semester {semester === 'ganjil' ? 'Ganjil' : 'Genap'}
              {semesterInfo && ` — Periode: ${semesterInfo.periodeMulai} s.d. ${semesterInfo.periodeAkhir}`}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter Sesi Perkuliahan */}
          <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1">
            <button
              onClick={() => setFilterSesi('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                filterSesi === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Sesi
            </button>
            <button
              onClick={() => setFilterSesi('1')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                filterSesi === '1'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sesi 1
            </button>
            <button
              onClick={() => setFilterSesi('2')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                filterSesi === '2'
                  ? 'bg-purple-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sesi 2
            </button>
          </div>

          <div className="flex items-center gap-1 bg-white rounded-lg border border-slate-300 p-1">
            <button
              onClick={() => setViewMode('monthly')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${viewMode === 'monthly'
                ? 'bg-teal-500 text-white'
                : 'text-slate-700 hover:bg-slate-50'
                }`}
            >
              Bulanan
            </button>
            <button
              onClick={() => setViewMode('weekly')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${viewMode === 'weekly'
                ? 'bg-teal-500 text-white'
                : 'text-slate-700 hover:bg-slate-50'
                }`}
            >
              Mingguan
            </button>
            <button
              onClick={() => setViewMode('daily')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${viewMode === 'daily'
                ? 'bg-teal-500 text-white'
                : 'text-slate-700 hover:bg-slate-50'
                }`}
            >
              Harian
            </button>
          </div>
        </div>
      </div>

      {jadwalList.length === 0 && (
        <div className="mb-4 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 shadow-sm">
          <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <span>
            Belum ada jadwal kuliah yang terhubung ke akun Anda. Pastikan KRS Anda sudah disetujui.
            Kalender tetap ditampilkan sehingga Anda dapat melihat hari libur nasional dan agenda kampus.
          </span>
        </div>
      )}
      {viewMode === 'monthly' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => navigateDate('prev')} className="p-2 rounded-lg hover:bg-slate-100">
                <ChevronLeft className="h-5 w-5 text-slate-600" />
              </button>
              <h2 className="text-xl font-semibold text-slate-900 min-w-[200px] text-center">
                {selectedDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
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
              Bulan Ini
            </button>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="grid grid-cols-7 gap-px bg-slate-200">
              {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'].map((hari) => (
                <div key={hari} className="bg-slate-50 p-3 text-center text-sm font-semibold text-slate-700">
                  {hari}
                </div>
              ))}
              {monthDates.map((date, idx) => {
                const isCurrentMonth = date.getMonth() === selectedDate.getMonth();
                const todayHighlight = isToday(date);
                const holidayInfo = getHolidayInfo(date);
                const dailyAgendas = getAgendaForDate(date);
                const dailyJadwals = getJadwalForDate(date);

                const tooltipPosClass = (idx % 7) > 3 ? 'right-0' : 'left-0';
                const rowIdx = Math.floor(idx / 7);
                const totalRows = Math.ceil(monthDates.length / 7);
                const tooltipVPosClass = rowIdx >= totalRows - 2 ? 'bottom-0' : 'top-0';

                return (
                  <div
                    key={idx}
                    className={`bg-white p-2 min-h-[120px] ${!isCurrentMonth ? 'opacity-50 bg-slate-50' : ''} ${todayHighlight ? 'ring-2 ring-inset ring-teal-500 bg-teal-50/30' : ''}`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full ${todayHighlight ? 'bg-teal-500 text-white' : 'text-slate-700'}`}>
                        {date.getDate()}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {holidayInfo && (
                        <div className="relative group/item z-10 hover:z-50">
                          <div className="text-[10px] sm:text-xs font-medium text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded truncate cursor-pointer transition-colors hover:bg-rose-200">
                            🎉 {holidayInfo.name}
                          </div>
                          <div className={`absolute ${tooltipVPosClass} ${tooltipPosClass} w-max max-w-[200px] z-[60] p-2 bg-rose-50 text-rose-900 text-xs rounded-lg shadow-xl border border-rose-200 opacity-0 invisible group-hover/item:opacity-100 group-hover/item:visible group-active/item:opacity-100 group-active/item:visible transition-all duration-200 cursor-pointer pointer-events-none`}>
                            <div className="font-bold border-b border-rose-100 pb-1 mb-1">🎉 Libur Nasional</div>
                            <div className="whitespace-normal leading-relaxed">{holidayInfo.name}</div>
                          </div>
                        </div>
                      )}

                      {!holidayInfo && dailyAgendas.map((agenda, i) => (
                        <div key={`agenda-${i}`} className="relative group/item z-10 hover:z-50 mt-1">
                          <div className="text-[10px] sm:text-xs font-medium text-indigo-700 bg-indigo-100 px-1.5 py-0.5 rounded truncate cursor-pointer hover:bg-indigo-200 transition-colors">
                            📅 {agenda.title}
                          </div>
                          <div className={`absolute ${tooltipVPosClass} ${tooltipPosClass} w-max max-w-[220px] z-[60] p-2 bg-indigo-50 text-indigo-900 text-xs rounded-lg shadow-xl border border-indigo-200 opacity-0 invisible group-hover/item:opacity-100 group-hover/item:visible group-active/item:opacity-100 group-active/item:visible transition-all duration-200 cursor-pointer`}>
                            <div className="font-bold border-b border-indigo-100 pb-1 mb-1 flex items-center gap-1"><CalendarDays className="h-3 w-3 text-indigo-500" /> Agenda</div>
                            <div className="whitespace-normal leading-relaxed font-semibold">{agenda.title}</div>
                            {agenda.dateFrom && (
                              <div className="text-[10px] text-indigo-600 mt-1 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {formatDateTime(agenda.dateFrom)}
                              </div>
                            )}
                            {agenda.location && (
                              <div className="text-[10px] text-indigo-600 mt-0.5 flex items-center gap-1">
                                <MapPin className="w-3 h-3" /> {agenda.location}
                              </div>
                            )}
                            <div className="flex flex-wrap gap-1 mt-2 pt-1 border-t border-indigo-200/50">
                              <a
                                href={buildGoogleCalendarUrlForAgenda(agenda, date)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-medium text-indigo-700 bg-white/80 rounded hover:bg-white border border-indigo-200"
                                title="Tambah ke Google Calendar"
                              >
                                <CalendarPlus className="h-2.5 w-2.5" />
                                Google
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}

                      {!holidayInfo && dailyJadwals.slice(0, 3).map((jadwal, i) => {
                        const matakuliahNama = typeof jadwal.matakuliah === 'object' ? jadwal.matakuliah?.nama : 'Kelas';
                        return (
                          <div key={`jadwal-${i}`} className="relative group/item z-10 hover:z-50 mt-1">
                            <div className="text-[10px] sm:text-xs font-medium text-teal-700 bg-teal-100 px-1.5 py-0.5 rounded truncate cursor-pointer hover:bg-teal-200 transition-colors">
                              • {matakuliahNama}
                            </div>
                            <div className={`absolute ${tooltipVPosClass} ${tooltipPosClass} w-max max-w-[220px] z-[60] p-2 bg-teal-50 text-teal-900 text-xs rounded-lg shadow-xl border border-teal-200 opacity-0 invisible group-hover/item:opacity-100 group-hover/item:visible group-active/item:opacity-100 group-active/item:visible transition-all duration-200 cursor-pointer`}>
                              <div className="font-bold border-b border-teal-100 pb-1 mb-1 flex items-center gap-1"><BookOpen className="h-3 w-3 text-teal-500" /> Kelas Reguler</div>
                              <div className="whitespace-normal leading-relaxed font-semibold">{matakuliahNama}</div>
                              <div className="text-[10px] text-teal-600 mt-1 space-y-0.5">
                                {jadwal.jamMulai && <div className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatTime(jadwal.jamMulai)} - {formatTime(jadwal.jamSelesai)}</div>}
                                {jadwal.ruangan && <div className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {jadwal.ruangan}</div>}
                                {jadwal.kelas && <div className="flex items-center gap-1"><Users className="h-3 w-3" /> Kelas {jadwal.kelas}</div>}
                              </div>
                              <div className="flex flex-wrap gap-1 mt-2 pt-1 border-t border-teal-200/50">
                                <Link
                                  href={buildMateriAjarUrl(jadwal)}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-medium text-teal-700 bg-white/80 rounded hover:bg-white border border-teal-200"
                                  title="Lihat materi ajar"
                                >
                                  <Folder className="h-2.5 w-2.5" />
                                  Materi
                                </Link>
                                <a
                                  href={buildGoogleCalendarUrl(jadwal, date)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-medium text-teal-700 bg-white/80 rounded hover:bg-white border border-teal-200"
                                  title="Tambah ke Google Calendar"
                                >
                                  <CalendarPlus className="h-2.5 w-2.5" />
                                  Google
                                </a>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {!holidayInfo && dailyJadwals.length > 3 && (
                        <div className="text-[10px] text-slate-500 px-1 font-medium mt-1">
                          +{dailyJadwals.length - 3} kelas lainnya
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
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
                const holidayInfo = date ? getHolidayInfo(date) : null;
                const dailyAgendas = date ? getAgendaForDate(date) : [];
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
                    <div className="p-3 space-y-2 min-h-[280px] lg:min-h-[360px]">
                      {dailyAgendas.map((agenda) => (
                        <div key={`agenda-${agenda.id}`} className="p-3 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 transition-colors">
                          <div className="flex items-center gap-1.5 mb-1.5 border-b border-indigo-200/50 pb-1.5">
                            <CalendarDays className="h-3.5 w-3.5 text-indigo-500" />
                            <span className="text-xs font-semibold text-indigo-700 uppercase tracking-wide">Agenda</span>
                          </div>
                          <p className="font-medium text-slate-900 text-sm mb-1">{agenda.title}</p>
                          <div className="space-y-1 text-xs text-slate-600">
                            {agenda.dateFrom && (
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                <span>
                                  {formatDateTime(agenda.dateFrom)}
                                </span>
                              </div>
                            )}
                            {agenda.location && (
                              <div className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                <span className="truncate">{agenda.location}</span>
                              </div>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1 mt-2 pt-1 border-t border-indigo-200/50">
                            <a
                              href={buildGoogleCalendarUrlForAgenda(agenda, date)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-indigo-700 bg-white/80 rounded hover:bg-white border border-indigo-200"
                              title="Tambah ke Google Calendar"
                            >
                              <CalendarPlus className="h-3 w-3" />
                              Google
                            </a>
                          </div>
                        </div>
                      ))}

                      {holidayInfo ? (
                        <div className="text-center p-4 bg-rose-50 rounded-lg border border-rose-100 flex flex-col items-center justify-center h-full min-h-[150px]">
                          <PartyPopper className="h-6 w-6 text-rose-400 mb-2" />
                          <p className="text-sm font-medium text-rose-600">Libur Nasional</p>
                          <p className="text-xs text-rose-500 text-center mt-1 text-balance">{holidayInfo.name}</p>
                        </div>
                      ) : jadwalByHari[hari].length === 0 && dailyAgendas.length === 0 ? (
                        <p className="text-sm text-slate-400 text-center mt-4">Tidak ada jadwal</p>
                      ) : (
                        jadwalByHari[hari].map((jadwal) => (
                          <div
                            key={jadwal.id}
                            className="p-3 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <p className="font-semibold text-slate-900 text-sm truncate">
                                {typeof jadwal.matakuliah === 'object' && jadwal.matakuliah?.nama ? jadwal.matakuliah.nama : '-'}
                              </p>
                              {jadwal.sesi && (
                                <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 border ${
                                  (jadwal.sesi === 'sesi_2' || jadwal.sesi === '2') ? 'bg-purple-100 text-purple-700 border-purple-200' : jadwal.sesi === 'penuh' ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-sky-100 text-sky-700 border-sky-200'
                                }`}>
                                  {(jadwal.sesi === 'sesi_2' || jadwal.sesi === '2') ? 'S2' : jadwal.sesi === 'penuh' ? 'Penuh' : 'S1'}
                                </span>
                              )}
                            </div>
                            <div className="space-y-1 text-xs text-slate-600 mb-2">
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                <span>{formatTime(jadwal.jamMulai)} - {formatTime(jadwal.jamSelesai)}</span>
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
                            <div className="flex flex-wrap gap-1 pt-1 border-t border-teal-200/50">
                              <Link
                                href={buildMateriAjarUrl(jadwal)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-teal-700 bg-white/80 rounded hover:bg-white border border-teal-200"
                                title="Lihat materi ajar"
                              >
                                <Folder className="h-3 w-3" />
                                Materi
                              </Link>
                              <a
                                href={buildGoogleCalendarUrl(jadwal, date)}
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
                {selectedDate.toLocaleDateString('id-ID', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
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
            {getHolidayInfo(selectedDate) ? (
              <div className="p-8 rounded-xl border border-rose-200 bg-rose-50 text-center flex flex-col items-center">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-4">
                  <PartyPopper className="h-8 w-8 text-rose-500" />
                </div>
                <h3 className="text-xl font-bold text-rose-900 mb-2">Libur Nasional</h3>
                <p className="text-rose-700 font-medium text-lg">
                  {getHolidayInfo(selectedDate)?.name}
                </p>
                <p className="text-rose-600 text-sm mt-3 bg-white px-4 py-2 rounded-lg font-medium inline-block shadow-sm">
                  Seluruh kegiatan perkuliahan ditiadakan
                </p>
              </div>
            ) : getJadwalForDate(selectedDate).length === 0 && getAgendaForDate(selectedDate).length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Tidak ada jadwal untuk hari ini</p>
              </div>
            ) : (
              <div className="space-y-4">
                {getAgendaForDate(selectedDate).map((agenda) => (
                  <div key={`agenda-${agenda.id}`} className="p-5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 transition-all">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-12 h-12 rounded-lg bg-indigo-500 flex items-center justify-center shrink-0 shadow-sm">
                            <CalendarDays className="h-6 w-6 text-white" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-1">Agenda Universitas</p>
                            <h3 className="text-lg font-semibold text-slate-900">{agenda.title}</h3>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                          <div className="flex items-center gap-2">
                            <Clock className="h-5 w-5 text-indigo-600 shrink-0" />
                            <div>
                              <p className="text-xs text-slate-500">Waktu</p>
                              <p className="text-sm font-medium text-slate-900">
                                {formatDateTime(agenda.dateFrom)}
                              </p>
                            </div>
                          </div>
                          {agenda.location && (
                            <div className="flex items-center gap-2 md:col-span-2">
                              <MapPin className="h-5 w-5 text-indigo-600 shrink-0" />
                              <div>
                                <p className="text-xs text-slate-500">Lokasi</p>
                                <p className="text-sm font-medium text-slate-900 line-clamp-1" title={agenda.location}>{agenda.location}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-indigo-200/50">
                      <a
                        href={buildGoogleCalendarUrlForAgenda(agenda, selectedDate)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-indigo-700 bg-white rounded-lg hover:bg-indigo-50 border border-indigo-200"
                        title="Tambah ke Google Calendar"
                      >
                        <CalendarPlus className="h-4 w-4" />
                        Tambah ke Google Calendar
                      </a>
                    </div>
                  </div>
                ))}

                {getJadwalForDate(selectedDate).map((jadwal) => (
                  <div
                    key={jadwal.id}
                    className="p-5 rounded-lg border border-slate-200 hover:border-teal-300 hover:shadow-md transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center shrink-0">
                              <BookOpen className="h-6 w-6 text-white" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="text-lg font-semibold text-slate-900">
                                  {typeof jadwal.matakuliah === 'object' && jadwal.matakuliah?.nama ? jadwal.matakuliah.nama : '-'}
                                </h3>
                                {jadwal.sesi && (
                                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold border ${
                                    (jadwal.sesi === 'sesi_2' || jadwal.sesi === '2') ? 'bg-purple-50 text-purple-700 border-purple-200' : jadwal.sesi === 'penuh' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-sky-50 text-sky-700 border-sky-200'
                                  }`}>
                                    {(jadwal.sesi === 'sesi_2' || jadwal.sesi === '2') ? 'Sesi 2' : jadwal.sesi === 'penuh' ? 'Penuh' : 'Sesi 1'}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-slate-600">
                                {typeof jadwal.matakuliah === 'object' && jadwal.matakuliah?.kode ? jadwal.matakuliah.kode : '-'} • {typeof jadwal.matakuliah === 'object' && jadwal.matakuliah?.sks ? jadwal.matakuliah.sks : 0} SKS
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Link
                              href={buildMateriAjarUrl(jadwal)}
                              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-teal-600 hover:bg-teal-50 transition-colors text-sm font-medium"
                              title="Lihat materi ajar"
                            >
                              <Folder className="h-4 w-4" />
                              Materi
                            </Link>
                            <a
                              href={buildGoogleCalendarUrl(jadwal, selectedDate)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-teal-600 hover:bg-teal-50 transition-colors text-sm font-medium"
                              title="Tambah ke Google Calendar"
                            >
                              <CalendarPlus className="h-4 w-4" />
                              Google Calendar
                            </a>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                          <div className="flex items-center gap-2">
                            <Clock className="h-5 w-5 text-teal-600 shrink-0" />
                            <div>
                              <p className="text-xs text-slate-500">Waktu</p>
                              <p className="text-sm font-medium text-slate-900">
                                {formatTime(jadwal.jamMulai)} - {formatTime(jadwal.jamSelesai)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="h-5 w-5 text-teal-600 shrink-0" />
                            <div>
                              <p className="text-xs text-slate-500">Ruangan</p>
                              <p className="text-sm font-medium text-slate-900">{jadwal.ruangan}</p>
                            </div>
                          </div>
                          {jadwal.kelas && (
                            <div className="flex items-center gap-2">
                              <Users className="h-5 w-5 text-teal-600 shrink-0" />
                              <div>
                                <p className="text-xs text-slate-500">Kelas</p>
                                <p className="text-sm font-medium text-slate-900">{jadwal.kelas}</p>
                              </div>
                            </div>
                          )}
                          {jadwal.dosen && (
                            <div className="flex items-center gap-2">
                              <Users className="h-5 w-5 text-teal-600 shrink-0" />
                              <div>
                                <p className="text-xs text-slate-500">Dosen</p>
                                <p className="text-sm font-medium text-slate-900">
                                  {typeof jadwal.dosen === 'object' ? (jadwal.dosen as any).nama : jadwal.dosen}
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
