'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getIPK, getKRSMahasiswa, getJadwalMahasiswa, getAgenda, getPengumuman, getTahunAkademikAktif, getAcademicInfo, getStrapiMediaUrl, cekHariLiburHariIni } from '../lib/api';
import { BookOpen, Award, TrendingUp, User, Calendar, Bell, Download, GraduationCap, Folder, Clipboard, Clock, MapPin, AlertCircle, ExternalLink, Building2, CalendarDays, PartyPopper } from 'lucide-react';
import Link from 'next/link';
import { showToast } from '../components/Toast';
import { SkeletonStats, SkeletonList } from '../components/SkeletonLoader';
import AnnouncementCarousel from '../components/AnnouncementCarousel';
import { stripHtml } from '../utils/format';
import type { Mahasiswa, Jadwal, Pengumuman } from '../types';

export default function DashboardPage() {
  const { user, token, isDosen } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [mahasiswa, setMahasiswa] = useState<Mahasiswa | null>(null);
  const [academicInfo, setAcademicInfo] = useState<any>(null);
  const [ipk, setIpk] = useState<number | null>(null);
  const [totalKRS, setTotalKRS] = useState(0);
  const [pendingKRS, setPendingKRS] = useState(0);
  const [jadwalHariIni, setJadwalHariIni] = useState<Jadwal[]>([]);
  const [pengumumanTerbaru, setPengumumanTerbaru] = useState<Pengumuman[]>([]);
  const [agendaTerbaru, setAgendaTerbaru] = useState<any[]>([]);
  const [isHolidayInfo, setIsHolidayInfo] = useState<{ is_holiday: boolean; holiday_list: string[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingJadwal, setLoadingJadwal] = useState(true);
  const [loadingPengumuman, setLoadingPengumuman] = useState(true);
  const [loadingAgenda, setLoadingAgenda] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!token) return;

      try {
        // Load branding & holiday
        Promise.all([
          getAcademicInfo(token).catch(() => ({ data: null })),
          cekHariLiburHariIni().catch(() => ({ is_holiday: false, holiday_list: [] }))
        ]).then(([academicRes, holidayRes]) => {
          if (academicRes.data) setAcademicInfo(academicRes.data);
          if (holidayRes) setIsHolidayInfo(holidayRes);
        });

        // Get mahasiswa ID & detail
        const mhs = await getMahasiswaByUser(token);
        if (!mhs) {
          setLoading(false);
          return;
        }
        setMahasiswaId(mhs.id);
        setMahasiswa(mhs);

        setLoadingStats(true);
        setLoadingJadwal(true);
        setLoadingPengumuman(true);
        setLoadingAgenda(true);

        try {
          const [ipkRes, krsRes, configRes, pengumumanRes, agendaRes] = await Promise.all([
            getIPK(mhs.id, token).catch(() => ({ data: { ipk: null } })),
            getKRSMahasiswa(mhs.id, token).catch(() => ({ data: [] })),
            getTahunAkademikAktif(token).catch(() => ({ data: { tahunAkademik: '', semester: '' } })),
            getPengumuman(token, 5, isDosen ? 'dosen' : 'mahasiswa').catch(() => ({ data: [] })),
            getAgenda(token, 5).catch(() => ({ data: [] }))
          ]);

          // Process IPK
          setIpk(ipkRes.data?.ipk ?? null);

          // Process KRS
          const krsList = krsRes.data || [];
          setTotalKRS(krsList.length);
          setPendingKRS(0);

          // Process Announcements
          setPengumumanTerbaru(pengumumanRes.data || []);
          setLoadingPengumuman(false);

          // Process Agenda
          setAgendaTerbaru(agendaRes.data || []);
          setLoadingAgenda(false);
          setLoadingStats(false);

          // Process Jadwal using config
          if (configRes?.data?.tahunAkademik) {
            const activeTa = configRes.data.tahunAkademik;
            const activeSem = configRes.data.semester;

            // setTahunAkademikAktif(activeTa); // This state setter is not defined, removed.

            try {
              const jadwalRes = await getJadwalMahasiswa(mhs.id, token, activeTa, activeSem);
              const jadwalList = jadwalRes.data || [];
              const hariMap: Record<number, string> = {
                1: 'senin', 2: 'selasa', 3: 'rabu', 4: 'kamis', 5: 'jumat', 6: 'sabtu', 0: 'minggu'
              };
              const hariIni = hariMap[new Date().getDay()];
              const jadwalHariIniFiltered = jadwalList
                .filter((j: any) => j.hari === hariIni && j.statusJadwal === 'aktif')
                .sort((a: any, b: any) => (a.jamMulai || '00:00').localeCompare(b.jamMulai || '00:00'));

              setJadwalHariIni(jadwalHariIniFiltered);
            } catch (err) {
              console.error('Error loading jadwal:', err);
            }
          }
        } catch (err) {
          console.error('Error in parallel dashboard fetch:', err);
        } finally {
          setLoadingJadwal(false);
          setLoadingStats(false);
          setLoadingPengumuman(false);
          setLoadingAgenda(false);
        }
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat data dashboard', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [token]);

  if (loading) {
    return (
      <div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-600 mt-2">Memuat data...</p>
        </div>
        <SkeletonStats />
        <div className="mt-8">
          <SkeletonList items={3} />
        </div>
      </div>
    );
  }

  const stats = [
    {
      icon: Award,
      label: 'IPK',
      value: ipk !== null ? ipk.toFixed(2) : (mahasiswa?.ipk !== null && mahasiswa?.ipk !== undefined ? mahasiswa.ipk.toFixed(2) : '-'),
      color: 'from-teal-500 to-teal-600',
    },
    {
      icon: BookOpen,
      label: 'Total KRS',
      value: totalKRS.toString(),
      color: 'from-cyan-500 to-cyan-600',
    },
    {
      icon: Calendar,
      label: 'Semester',
      value: mahasiswa?.semester ? `Semester ${mahasiswa.semester}` : '-',
      color: 'from-emerald-500 to-emerald-600',
    },
    {
      icon: TrendingUp,
      label: 'Status',
      value: mahasiswa?.statusMahasiswa === 'aktif' ? 'Aktif' : (mahasiswa?.statusMahasiswa || 'Aktif'),
      color: 'from-blue-500 to-blue-600',
    },
  ];

  const campusLogo = academicInfo?.logo ? getStrapiMediaUrl(academicInfo.logo) : academicInfo?.logoUrl;
  const campusName = academicInfo?.namaKampus || 'SIAKAD';

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
            Selamat Datang, <span className="text-teal-600">{mahasiswa?.nama?.split(' ')[0] || user?.username}</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium mt-1">
            Pantau perkembangan akademik dan jadwal perkuliahan Anda.
          </p>
          {mahasiswa?.program && (
            <div className="flex items-center gap-2 mt-2 text-sm text-slate-500">
              <span className="px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-slate-700">
                {typeof mahasiswa.program === 'object' ? (mahasiswa.program as { name?: string; nama?: string }).nama ?? (mahasiswa.program as any).name : String(mahasiswa.program)}
              </span>
              {mahasiswa?.semester && (
                <span className="px-2 py-0.5 rounded-full bg-teal-50 font-semibold text-teal-700">
                  Semester {mahasiswa.semester}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Announcement Carousel Banner */}
      <div className="mb-8">
        <AnnouncementCarousel announcements={pengumumanTerbaru} loading={loadingPengumuman} />
      </div>

      {/* KRS Pending Alert */}
      {pendingKRS > 0 && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-medium text-amber-900">
              {pendingKRS} KRS menunggu persetujuan dosen wali
            </p>
            <p className="text-sm text-amber-700 mt-1">
              Silakan cek status KRS Anda di halaman{' '}
              <Link href="/siakad/krs" className="underline font-medium">
                KRS
              </Link>
            </p>
          </div>
        </div>
      )}

      {/* Stats cards */}
      {loadingStats ? (
        <SkeletonStats />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div
                key={i}
                className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                </div>
                <p className="text-sm text-slate-600 mb-1">{stat.label}</p>
                <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Jadwal Hari Ini & Pengumuman */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Jadwal Hari Ini */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-900">Kelas Hari Ini</h2>
            <Calendar className="h-5 w-5 text-slate-400" />
          </div>
          {loadingJadwal ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="p-3 rounded-lg border border-slate-200 animate-pulse">
                  <div className="h-5 bg-slate-200 rounded w-3/4 mb-2" />
                  <div className="h-4 bg-slate-200 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : isHolidayInfo?.is_holiday ? (
            <div className="p-6 rounded-xl border border-rose-200 bg-rose-50 text-center flex flex-col items-center">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-4">
                <PartyPopper className="h-8 w-8 text-rose-500" />
              </div>
              <h3 className="text-xl font-bold text-rose-900 mb-2">Libur Nasional</h3>
              <p className="text-rose-700 font-medium text-lg">
                {isHolidayInfo.holiday_list.join(', ')}
              </p>
              <p className="text-rose-600 text-sm mt-3 bg-white px-4 py-2 rounded-lg font-medium inline-block shadow-sm">
                Seluruh kegiatan perkuliahan ditiadakan
              </p>
            </div>
          ) : jadwalHariIni.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              Tidak ada kelas hari ini
            </div>
          ) : (
            <div className="space-y-3">
              {jadwalHariIni.map((j: any) => {
                const matakuliah = j.matakuliah;
                return (
                  <div
                    key={j.id}
                    className="p-3 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-slate-900 truncate">
                          {matakuliah?.nama ?? j.displayName}
                        </h3>
                        <div className="flex items-center gap-3 mt-1 text-sm text-slate-600">
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {j.jamMulai ? j.jamMulai.substring(0, 5) : '-'} -{' '}
                            {j.jamSelesai ? j.jamSelesai.substring(0, 5) : '-'}
                          </span>
                          {j.ruangan && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-4 w-4" />
                              {j.ruangan}
                            </span>
                          )}
                        </div>
                        {j.kelas && (
                          <p className="text-xs text-slate-500 mt-1">Kelas {j.kelas}</p>
                        )}
                      </div>
                      <Link
                        href="/siakad/materi-ajar"
                        className="flex-shrink-0 p-2 rounded-lg text-teal-600 hover:bg-teal-50 transition-colors"
                        title="Lihat materi ajar"
                      >
                        <Folder className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-4 pt-4 border-t border-slate-200">
            <Link
              href="/siakad/jadwal"
              className="text-sm text-teal-600 hover:underline font-medium"
            >
              Lihat semua jadwal →
            </Link>
          </div>
        </div>

        {/* Agenda Kegiatan */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-900">Agenda Kegiatan</h2>
            <CalendarDays className="h-5 w-5 text-slate-400" />
          </div>
          {loadingAgenda ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="p-3 rounded-lg border border-slate-200 animate-pulse">
                  <div className="h-5 bg-slate-200 rounded w-3/4 mb-2" />
                  <div className="h-4 bg-slate-200 rounded w-full mb-1" />
                  <div className="h-3 bg-slate-200 rounded w-24" />
                </div>
              ))}
            </div>
          ) : agendaTerbaru.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              Belum ada agenda kegiatan
            </div>
          ) : (
            <div className="space-y-3">
              {agendaTerbaru.map((agenda: any) => {
                const title = agenda.title || 'Tanpa judul';
                // Jika ingin membuat halaman agenda mandiri, bisa pakai `/siakad/agenda/${agenda.slug}`
                return (
                  <Link
                    key={agenda.id}
                    href={agenda.slug ? `/agenda/${agenda.slug}` : '/agenda'}
                    className="block p-3 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-slate-50 transition-colors"
                  >
                    <h3 className="font-medium text-slate-900 line-clamp-2 mb-1">{title}</h3>
                    {agenda.location && (
                      <p className="text-sm text-slate-600 mb-1 flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {agenda.location}
                      </p>
                    )}
                    {agenda.dateFrom && (
                      <p className="text-xs text-teal-600 font-medium flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        {new Date(agenda.dateFrom).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900 mb-4">Akses Cepat</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href="/siakad/krs"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-teal-100 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-teal-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Kartu Rencana Studi</p>
              <p className="text-sm text-slate-600">Lihat dan ajukan KRS</p>
            </div>
          </Link>
          <Link
            href="/siakad/jadwal"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Calendar className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Jadwal Kuliah</p>
              <p className="text-sm text-slate-600">Lihat jadwal mingguan</p>
            </div>
          </Link>
          <Link
            href="/siakad/materi-ajar"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-sky-100 flex items-center justify-center">
              <Folder className="h-5 w-5 text-sky-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">RPS / Materi Ajar</p>
              <p className="text-sm text-slate-600">RPS, materi, dan tugas</p>
            </div>
          </Link>
          <Link
            href="/siakad/absensi"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
              <Clipboard className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Absensi Saya</p>
              <p className="text-sm text-slate-600">Riwayat hadir/izin/alfa</p>
            </div>
          </Link>
          <Link
            href="/siakad/nilai"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-cyan-100 flex items-center justify-center">
              <GraduationCap className="h-5 w-5 text-cyan-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Nilai & Transkrip</p>
              <p className="text-sm text-slate-600">Lihat nilai dan transkrip</p>
            </div>
          </Link>
          <Link
            href="/siakad/pengumuman"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
              <Bell className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Pengumuman</p>
              <p className="text-sm text-slate-600">Info dan pengumuman</p>
            </div>
          </Link>
          <Link
            href="/siakad/dokumen"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-violet-100 flex items-center justify-center">
              <Download className="h-5 w-5 text-violet-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Dokumen</p>
              <p className="text-sm text-slate-600">KHS, Transkrip, Surat</p>
            </div>
          </Link>
          <Link
            href="/siakad/profile"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
              <User className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Profil</p>
              <p className="text-sm text-slate-600">Lihat dan edit profil</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
