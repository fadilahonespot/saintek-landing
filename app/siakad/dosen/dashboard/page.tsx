'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getJadwalDosen, getKRSByDosenWali, getStatistikDosen, getDosenArticlesStats } from '../../lib/api';
import { Calendar, ClipboardCheck, User, Bell, BookOpen, Users, CheckCircle, XCircle, BookMarked, FileCheck, FileText, ClipboardList, FolderOpen, BarChart3, PenTool, MessageSquare, Eye } from 'lucide-react';
import Link from 'next/link';
import { showToast } from '../../components/Toast';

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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!token || !user?.username) return;

      try {
        const d = await getDosenByNidn(user.username, token);
        if (!d) {
          setLoading(false);
          return;
        }
        setDosen(d);

        const [jadwalRes, krsRes, statRes, blogRes] = await Promise.all([
          getJadwalDosen(d.id, token).catch(() => ({ data: [] })),
          getKRSByDosenWali(d.id, token).catch(() => ({ data: [] })),
          getStatistikDosen(d.id, token).catch(() => null),
          getDosenArticlesStats(token, d.nidn).catch(() => ({ total: 0, comments: 0, views: 0 })),
        ]);
        setTotalJadwal(jadwalRes.data?.length ?? 0);
        setTotalKRSPending(krsRes.data?.length ?? 0);
        if (statRes?.data) setStatistik(statRes.data);
        if (blogRes) setBlogStats(blogRes);
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat data dashboard', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [token, user?.username]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Memuat data...</p>
        </div>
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

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Dashboard Dosen</h1>
        <p className="text-slate-600 mt-2">
          Selamat datang, <span className="font-medium">{dosen?.nama || user?.username}</span>
        </p>
        {dosen?.nidn && (
          <p className="text-sm text-slate-500 mt-1">NIDN: {dosen.nidn}</p>
        )}
      </div>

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
