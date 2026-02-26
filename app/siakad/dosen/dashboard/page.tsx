'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getJadwalDosen, getKRSByDosenWali, getStatistikDosen, getDosenArticlesStats, getAcademicInfo, getStrapiMediaUrl, getPengumuman, getAgenda, getArticles, cekHariLiburHariIni } from '../../lib/api';
import { Calendar, ClipboardCheck, User, Bell, BookOpen, Users, CheckCircle, XCircle, BookMarked, FileCheck, FileText, ClipboardList, FolderOpen, BarChart3, PenTool, MessageSquare, Eye, GraduationCap, CalendarDays, MapPin, PartyPopper } from 'lucide-react';
import Link from 'next/link';
import { showToast } from '../../components/Toast';

import { SkeletonPage } from '../../components/SkeletonLoader';
import AnnouncementCarousel from '../../components/AnnouncementCarousel';

export default function DosenDashboardPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [totalJadwal, setTotalJadwal] = useState(0);
  const [totalKRSPending, setTotalKRSPending] = useState(0);
  const [statistik, setStatistik] = useState<{
    totalSks: number;
    jumlahMatakuliah: number;
    jumlahMahasiswaWali: number;
    krsDisetujui: number;
    krsDitolak: number;
  } | null>(null);
  const [blogStats, setBlogStats] = useState({ total: 0, comments: 0, views: 0 });
  const [academicInfo, setAcademicInfo] = useState<any>(null);
  const [pengumuman, setPengumuman] = useState<any[]>([]);
  const [agendaTerbaru, setAgendaTerbaru] = useState<any[]>([]);
  const [artikelTerbaru, setArtikelTerbaru] = useState<any[]>([]);
  const [isHolidayInfo, setIsHolidayInfo] = useState<{ is_holiday: boolean; holiday_list: string[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingPengumuman, setLoadingPengumuman] = useState(true);
  const [loadingAgenda, setLoadingAgenda] = useState(true);
  const [loadingArtikel, setLoadingArtikel] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!token || !user?.username) return;

      try {
        // Load branding & holiday
        Promise.all([
          getAcademicInfo(token).catch(() => ({ data: null })),
          cekHariLiburHariIni().catch(() => ({ is_holiday: false, holiday_list: [] }))
        ]).then(([academicRes, holidayRes]) => {
          if (academicRes.data) setAcademicInfo(academicRes.data);
          if (holidayRes) setIsHolidayInfo(holidayRes);
        });

        const d = await getDosenByNidn(user.username, token);
        if (!d) {
          setLoading(false);
          return;
        }
        setDosen(d);

        setLoadingPengumuman(true);
        setLoadingAgenda(true);
        setLoadingArtikel(true);
        const [jadwalRes, krsRes, statRes, blogRes, pengumumanRes, agendaRes, articlesRes] = await Promise.all([
          getJadwalDosen(d.id, token).catch(() => ({ data: [] })),
          getKRSByDosenWali(d.id, token).catch(() => ({ data: [] })),
          getStatistikDosen(d.id, token).catch(() => null),
          getDosenArticlesStats(token, d.nidn).catch(() => ({ total: 0, comments: 0, views: 0 })),
          getPengumuman(token, 5, 'dosen').catch(() => ({ data: [] })),
          getAgenda(token, 5).catch(() => ({ data: [] })),
          getArticles(token, { pageSize: 5, status: 'published' }).catch(() => ({ data: [] })),
        ]);
        setTotalJadwal(jadwalRes.data?.length ?? 0);
        setTotalKRSPending(krsRes.data?.length ?? 0);
        if (statRes?.data) setStatistik(statRes.data);
        if (blogRes) setBlogStats(blogRes);
        setPengumuman(pengumumanRes.data || []);
        setAgendaTerbaru(agendaRes.data || []);
        setArtikelTerbaru(articlesRes.data || []);
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat data dashboard', 'error');
      } finally {
        setLoading(false);
        setLoadingPengumuman(false);
        setLoadingAgenda(false);
        setLoadingArtikel(false);
      }
    }

    loadData();
  }, [token, user?.username]);

  if (loading) {
    return (
      <div className="p-4 md:p-8">
        <SkeletonPage />
      </div>
    );
  }

  const stats = [
    {
      icon: BookOpen,
      label: 'Total SKS Diajar',
      value: statistik?.totalSks?.toString() ?? '-',
      color: 'from-teal-500 to-teal-600',
    },
    {
      icon: Calendar,
      label: 'Mata Kuliah',
      value: statistik?.jumlahMatakuliah?.toString() ?? totalJadwal.toString(),
      color: 'from-cyan-500 to-cyan-600',
      href: '/siakad/dosen/jadwal',
    },
    {
      icon: Users,
      label: 'Mahasiswa Wali',
      value: statistik?.jumlahMahasiswaWali?.toString() ?? '-',
      color: 'from-blue-500 to-blue-600',
      href: '/siakad/dosen/mahasiswa-wali',
    },
    {
      icon: CheckCircle,
      label: 'KRS Disetujui',
      value: statistik?.krsDisetujui?.toString() ?? '0',
      color: 'from-emerald-500 to-emerald-600',
    },
    {
      icon: XCircle,
      label: 'KRS Ditolak',
      value: statistik?.krsDitolak?.toString() ?? '0',
      color: 'from-red-500 to-red-600',
    },
    {
      icon: ClipboardCheck,
      label: 'KRS Menunggu',
      value: totalKRSPending.toString(),
      color: 'from-amber-500 to-amber-600',
      href: '/siakad/dosen/krs',
    },
    {
      icon: FileText,
      label: 'Artikel Blog',
      value: blogStats.total.toString(),
      color: 'from-indigo-500 to-indigo-600',
      href: '/siakad/dosen/artikel',
    },
    {
      icon: MessageSquare,
      label: 'Komentar Blog',
      value: blogStats.comments.toString(),
      color: 'from-pink-500 to-pink-600',
      href: '/siakad/dosen/artikel',
    },
    {
      icon: Eye,
      label: 'Total Dibaca',
      value: blogStats.views.toString(),
      color: 'from-blue-500 to-blue-600',
      href: '/siakad/dosen/artikel',
    },
  ];

  const campusLogo = academicInfo?.logo ? getStrapiMediaUrl(academicInfo.logo) : academicInfo?.logoUrl;
  const campusName = academicInfo?.namaKampus || 'SIAKAD';

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
            Panel <span className="text-teal-600">Dosen</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium mt-1">
            Selamat datang kembali, <span className="text-slate-900 font-bold">{dosen?.nama || user?.username}</span>
          </p>
          {dosen?.nidn && (
            <p className="text-xs text-slate-400 mt-1 font-mono uppercase tracking-wider">NIDN: {dosen.nidn}</p>
          )}
        </div>
      </div>

      {/* Announcement Carousel Banner */}
      <div className="mb-8">
        <AnnouncementCarousel announcements={pengumuman} loading={loadingPengumuman} />
      </div>

      {/* Holiday Alert */}
      {isHolidayInfo?.is_holiday && (
        <div className="mb-8 p-6 rounded-xl border border-rose-200 bg-rose-50 flex items-center gap-6 shadow-sm">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm flex-shrink-0">
            <PartyPopper className="h-8 w-8 text-rose-500" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-rose-900 mb-1">Libur Nasional: {isHolidayInfo.holiday_list.join(', ')}</h3>
            <p className="text-rose-700 font-medium">
              Seluruh kegiatan mengajar dan perkuliahan hari ini ditiadakan.
            </p>
          </div>
        </div>
      )}

      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-3">Statistik</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            const content = (
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-shadow h-full">
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center mb-2`}>
                  <Icon className="h-5 w-5 text-white" />
                </div>
                <p className="text-xs text-slate-600 mb-0.5">{stat.label}</p>
                <p className="text-xl font-bold text-slate-900">{stat.value}</p>
              </div>
            );
            return stat.href ? (
              <Link key={i} href={stat.href} className="block">
                {content}
              </Link>
            ) : (
              <div key={i}>{content}</div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Agenda Kegiatan */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-900">Agenda Kegiatan</h2>
            <CalendarDays className="h-5 w-5 text-slate-400" />
          </div>
          {loadingAgenda ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="p-3 rounded-lg border border-slate-200 animate-pulse">
                  <div className="h-5 bg-slate-200 rounded w-3/4 mb-2" />
                  <div className="h-4 bg-slate-200 rounded w-full mb-1" />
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

        {/* Artikel Pribadi Terbaru */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-900">Artikel Blog Terkini</h2>
            <PenTool className="h-5 w-5 text-slate-400" />
          </div>
          {loadingArtikel ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="p-3 rounded-lg border border-slate-200 animate-pulse">
                  <div className="h-5 bg-slate-200 rounded w-3/4 mb-2" />
                  <div className="h-4 bg-slate-200 rounded w-full mb-1" />
                </div>
              ))}
            </div>
          ) : artikelTerbaru.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              Belum ada artikel blog
            </div>
          ) : (
            <div className="space-y-3">
              {artikelTerbaru.map((art: any) => {
                const title = art.title || 'Tanpa judul';
                // Jika ingin menampilkan nama penulisnya, kita bisa menggunakan art.author
                const authorStr = typeof art.author === 'string' ? art.author : art.author?.name || '';
                return (
                  <Link
                    key={art.id}
                    href={art.slug ? `/blog/${art.slug}` : '/blog'}
                    className="block p-3 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-slate-50 transition-colors"
                  >
                    <h3 className="font-medium text-slate-900 line-clamp-2 mb-1">{title}</h3>
                    {art.publishedAt && (
                      <p className="text-xs text-slate-500 font-medium flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        <span>
                          {new Date(art.publishedAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                        {authorStr && (
                          <>
                            <span className="mx-1">•</span>
                            <span className="truncate max-w-[120px]" title={authorStr.replace('dosen:', '')}>
                              {authorStr.replace('dosen:', '')}
                            </span>
                          </>
                        )}
                      </p>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
          <div className="mt-4 pt-4 border-t border-slate-200">
            <Link
              href="/blog"
              className="text-sm text-teal-600 hover:underline font-medium"
            >
              Lihat semua artikel blog →
            </Link>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900 mb-4">Akses Cepat</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href="/siakad/dosen/jadwal"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-teal-100 flex items-center justify-center">
              <Calendar className="h-5 w-5 text-teal-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Jadwal Mengajar</p>
              <p className="text-sm text-slate-600">Lihat jadwal perkuliahan Anda</p>
            </div>
          </Link>
          <Link
            href="/siakad/dosen/krs"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
              <ClipboardCheck className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Persetujuan KRS</p>
              <p className="text-sm text-slate-600">Setujui atau tolak KRS mahasiswa wali</p>
            </div>
          </Link>
          <Link
            href="/siakad/dosen/mahasiswa-per-matakuliah"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Mahasiswa per Matakuliah</p>
              <p className="text-sm text-slate-600">Daftar mahasiswa di tiap kelas Anda</p>
            </div>
          </Link>
          <Link
            href="/siakad/dosen/absensi"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
              <ClipboardList className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Absensi</p>
              <p className="text-sm text-slate-600">Tandai hadir/izin/alfa per pertemuan</p>
            </div>
          </Link>
          <Link
            href="/siakad/dosen/input-nilai"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-cyan-100 flex items-center justify-center">
              <FileText className="h-5 w-5 text-cyan-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Input Nilai</p>
              <p className="text-sm text-slate-600">Isi nilai Tugas, UTS, UAS per kelas</p>
            </div>
          </Link>
          <Link
            href="/siakad/dosen/materi-ajar"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-sky-100 flex items-center justify-center">
              <FolderOpen className="h-5 w-5 text-sky-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">RPS / Materi Ajar</p>
              <p className="text-sm text-slate-600">Upload atau link RPS, materi, tugas</p>
            </div>
          </Link>
          <Link
            href="/siakad/dosen/laporan-mengajar"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-rose-100 flex items-center justify-center">
              <BarChart3 className="h-5 w-5 text-rose-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Laporan Mengajar</p>
              <p className="text-sm text-slate-600">Ringkasan matakuliah, SKS, jumlah mahasiswa</p>
            </div>
          </Link>
          <Link
            href="/siakad/dosen/bimbingan"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-violet-100 flex items-center justify-center">
              <BookMarked className="h-5 w-5 text-violet-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Bimbingan</p>
              <p className="text-sm text-slate-600">Catatan bimbingan mahasiswa wali</p>
            </div>
          </Link>
          <Link
            href="/siakad/dosen/surat-keterangan-mengajar"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
              <FileCheck className="h-5 w-5 text-slate-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Surat Keterangan Mengajar</p>
              <p className="text-sm text-slate-600">Generate PDF daftar mengajar</p>
            </div>
          </Link>
          <Link
            href="/siakad/dosen/pengumuman"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Bell className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Pengumuman</p>
              <p className="text-sm text-slate-600">Info dan pengumuman</p>
            </div>
          </Link>
          <Link
            href="/siakad/dosen/artikel"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
              <PenTool className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Blog & Artikel</p>
              <p className="text-sm text-slate-600">Tulis tulisan atau opini Anda</p>
            </div>
          </Link>
          <Link
            href="/siakad/dosen/profile"
            className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
              <User className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">Profil</p>
              <p className="text-sm text-slate-600">Lihat profil dosen</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
