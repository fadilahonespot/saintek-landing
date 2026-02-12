'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getIPK, getKRSMahasiswa, getJadwalMahasiswa, getPengumuman } from '../lib/api';
import { BookOpen, Award, TrendingUp, User, Calendar, Bell, Download, GraduationCap, Folder, Clipboard, Clock, MapPin, AlertCircle, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { showToast } from '../components/Toast';
import { SkeletonStats, SkeletonList } from '../components/SkeletonLoader';
import type { Mahasiswa, Jadwal, Pengumuman } from '../types';

export default function DashboardPage() {
  const { user, token, isDosen } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [mahasiswa, setMahasiswa] = useState<Mahasiswa | null>(null);
  const [ipk, setIpk] = useState<number | null>(null);
  const [totalKRS, setTotalKRS] = useState(0);
  const [pendingKRS, setPendingKRS] = useState(0);
  const [jadwalHariIni, setJadwalHariIni] = useState<Jadwal[]>([]);
  const [pengumumanTerbaru, setPengumumanTerbaru] = useState<Pengumuman[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingJadwal, setLoadingJadwal] = useState(true);
  const [loadingPengumuman, setLoadingPengumuman] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!token) return;

      try {
        // Get mahasiswa ID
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
          }
        }

        // Load IPK
        setLoadingStats(true);
        try {
          const ipkRes = await getIPK(mhs.id, token);
          setIpk(ipkRes.data?.ipk ?? null);
        } catch {
          // IPK mungkin belum ada
        }

        // Load KRS
        try {
          const krsRes = await getKRSMahasiswa(mhs.id, token);
          const krsList = krsRes.data || [];
          setTotalKRS(krsList.length);
          // Tidak perlu menghitung pending KRS untuk mahasiswa
          // Notifikasi KRS pending hanya untuk dosen wali
          setPendingKRS(0);
        } catch {
          // KRS mungkin belum ada
        } finally {
          setLoadingStats(false);
        }

        // Load jadwal untuk hari ini
        setLoadingJadwal(true);
        try {
          const jadwalRes = await getJadwalMahasiswa(mhs.id, token);
          const jadwalList = jadwalRes.data || [];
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
          const jadwalHariIniFiltered = jadwalList.filter(
            (j: any) => j.hari === hariIni && j.statusJadwal === 'aktif'
          );
          // Sort by jamMulai
          jadwalHariIniFiltered.sort((a: any, b: any) => {
            const timeA = a.jamMulai || '00:00';
            const timeB = b.jamMulai || '00:00';
            return timeA.localeCompare(timeB);
          });
          setJadwalHariIni(jadwalHariIniFiltered);
        } catch {
          // Jadwal mungkin belum ada
        } finally {
          setLoadingJadwal(false);
        }

        // Load pengumuman terbaru
        setLoadingPengumuman(true);
        try {
          const pengumumanRes = await getPengumuman(token, 2, isDosen ? 'dosen' : 'mahasiswa');
          setPengumumanTerbaru(pengumumanRes.data || []);
        } catch {
          // Pengumuman mungkin belum ada
        } finally {
          setLoadingPengumuman(false);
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

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-600 mt-2">
          Selamat datang, <span className="font-medium">{mahasiswa?.nama || user?.username}</span>
        </p>
        {mahasiswa?.program && (
          <p className="text-sm text-slate-500 mt-1">
            {typeof mahasiswa.program === 'object' ? (mahasiswa.program as { name?: string; nama?: string }).nama ?? mahasiswa.program.name : String(mahasiswa.program)}
            {mahasiswa?.semester && ` • Semester ${mahasiswa.semester}`}
          </p>
        )}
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

        {/* Pengumuman Terbaru */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-900">Pengumuman Terbaru</h2>
            <Bell className="h-5 w-5 text-slate-400" />
          </div>
          {loadingPengumuman ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="p-3 rounded-lg border border-slate-200 animate-pulse">
                  <div className="h-5 bg-slate-200 rounded w-3/4 mb-2" />
                  <div className="h-4 bg-slate-200 rounded w-full mb-1" />
                  <div className="h-3 bg-slate-200 rounded w-24" />
                </div>
              ))}
            </div>
          ) : pengumumanTerbaru.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              Belum ada pengumuman
            </div>
          ) : (
            <div className="space-y-3">
              {pengumumanTerbaru.map((p: any) => {
                const contentText = p.content
                  ? p.content.replace(/<[^>]+>/g, '').substring(0, 100)
                  : '';
                const title = p.title ?? p.slug ?? 'Tanpa judul';
                return (
                  <Link
                    key={p.id}
                    href={p.slug ? `/siakad/pengumuman/${p.slug}` : '/siakad/pengumuman'}
                    className="block p-3 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-slate-50 transition-colors"
                  >
                    <h3 className="font-medium text-slate-900 line-clamp-2 mb-1">{title}</h3>
                    {contentText && (
                      <p className="text-sm text-slate-600 line-clamp-2">{contentText}...</p>
                    )}
                    {p.publishedAt && (
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(p.publishedAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
          <div className="mt-4 pt-4 border-t border-slate-200">
            <Link
              href="/siakad/pengumuman"
              className="text-sm text-teal-600 hover:underline font-medium"
            >
              Lihat semua pengumuman →
            </Link>
          </div>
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
