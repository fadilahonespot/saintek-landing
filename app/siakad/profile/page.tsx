'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser } from '../lib/api';
import { User, Mail, Phone, MapPin, Calendar, GraduationCap, BookOpen, Award, Edit, Shield, KeyRound } from 'lucide-react';
import Link from 'next/link';
import { showToast } from '../components/Toast';
import { SkeletonProfile } from '../components/SkeletonLoader';

export default function ProfilePage() {
  const { user, token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [mahasiswa, setMahasiswa] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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

        // Get detail mahasiswa dari endpoint by-nim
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
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat profil', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [token]);

  if (loading) {
    return <SkeletonProfile />;
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '-';
    try {
      return new Date(dateString).toLocaleDateString('id-ID', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; color: string }> = {
      aktif: { label: 'Aktif', color: 'bg-green-100 text-green-700' },
      cuti: { label: 'Cuti', color: 'bg-yellow-100 text-yellow-700' },
      do: { label: 'DO', color: 'bg-red-100 text-red-700' },
      lulus: { label: 'Lulus', color: 'bg-blue-100 text-blue-700' },
      mengundurkan_diri: { label: 'Mengundurkan Diri', color: 'bg-gray-100 text-gray-700' },
    };
    const statusInfo = statusMap[status] || { label: status, color: 'bg-gray-100 text-gray-700' };
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusInfo.color}`}>
        {statusInfo.label}
      </span>
    );
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Profil Mahasiswa</h1>
          <p className="text-slate-600 mt-2">Informasi lengkap data mahasiswa</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/siakad/profile/edit"
            className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition-colors"
          >
            <Edit className="h-4 w-4" />
            Edit Profil
          </Link>
          <Link
            href="/siakad/ganti-password"
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition-colors"
          >
            <KeyRound className="h-4 w-4" />
            Ganti Password
          </Link>
        </div>
      </div>

      {/* Profile Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6 shadow-sm">
        <div className="flex items-start gap-6">
          {(() => {
            const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';
            const foto = mahasiswa?.foto;
            const fotoUrl = foto?.url || (typeof foto === 'string' ? foto : null);
            
            if (fotoUrl) {
              const imageUrl = fotoUrl.startsWith('http') ? fotoUrl : `${STRAPI_URL}${fotoUrl}`;
              return (
                <img
                  src={imageUrl}
                  alt={mahasiswa?.nama || 'Foto Profil'}
                  className="w-24 h-24 rounded-full object-cover border-2 border-slate-200"
                />
              );
            }
            return (
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center text-white text-3xl font-bold">
                {mahasiswa?.nama?.charAt(0)?.toUpperCase() || user?.username?.charAt(0)?.toUpperCase() || 'M'}
              </div>
            );
          })()}
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              {mahasiswa?.nama || user?.username || '-'}
            </h2>
            <p className="text-slate-600 mb-4">{mahasiswa?.nim || user?.username || '-'}</p>
            <div className="flex items-center gap-4">
              {mahasiswa?.statusMahasiswa && getStatusBadge(mahasiswa.statusMahasiswa)}
              {mahasiswa?.ipk !== null && mahasiswa?.ipk !== undefined && (
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-teal-600" />
                  <span className="text-slate-700 font-medium">IPK: {mahasiswa.ipk.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Informasi Pribadi */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-xl font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <User className="h-5 w-5 text-teal-600" />
            Informasi Pribadi
          </h3>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-sm text-slate-500">Email</p>
                <p className="text-slate-900 font-medium">{mahasiswa?.email || user?.email || '-'}</p>
              </div>
            </div>
            {mahasiswa?.telepon && (
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-500">Telepon</p>
                  <p className="text-slate-900 font-medium">{mahasiswa.telepon}</p>
                </div>
              </div>
            )}
            {mahasiswa?.tempatLahir && (
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-500">Tempat, Tanggal Lahir</p>
                  <p className="text-slate-900 font-medium">
                    {mahasiswa.tempatLahir}
                    {mahasiswa.tanggalLahir && `, ${formatDate(mahasiswa.tanggalLahir)}`}
                  </p>
                </div>
              </div>
            )}
            {mahasiswa?.jenisKelamin && (
              <div className="flex items-start gap-3">
                <User className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-500">Jenis Kelamin</p>
                  <p className="text-slate-900 font-medium">{mahasiswa.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}</p>
                </div>
              </div>
            )}
            {mahasiswa?.alamat && (
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-500">Alamat</p>
                  <p className="text-slate-900 font-medium">{mahasiswa.alamat}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Informasi Akademik */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-xl font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-teal-600" />
            Informasi Akademik
          </h3>
          <div className="space-y-4">
            {mahasiswa?.program && (
              <div className="flex items-start gap-3">
                <BookOpen className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-500">Program Studi</p>
                  <p className="text-slate-900 font-medium">
                    {typeof mahasiswa.program === 'object' ? mahasiswa.program.nama || mahasiswa.program.name : mahasiswa.program}
                  </p>
                </div>
              </div>
            )}
            {mahasiswa?.semester !== null && mahasiswa?.semester !== undefined && (
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-500">Semester</p>
                  <p className="text-slate-900 font-medium">Semester {mahasiswa.semester}</p>
                </div>
              </div>
            )}
            {mahasiswa?.tahunMasuk && (
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-500">Tahun Masuk</p>
                  <p className="text-slate-900 font-medium">{mahasiswa.tahunMasuk}</p>
                </div>
              </div>
            )}
            {mahasiswa?.totalSks !== null && mahasiswa?.totalSks !== undefined && (
              <div className="flex items-start gap-3">
                <BookOpen className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-500">Total SKS</p>
                  <p className="text-slate-900 font-medium">{mahasiswa.totalSks} SKS</p>
                </div>
              </div>
            )}
            {mahasiswa?.dosenWali && (
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-teal-500 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-500">Dosen Wali</p>
                  <p className="text-slate-900 font-medium">
                    {typeof mahasiswa.dosenWali === 'object'
                      ? mahasiswa.dosenWali.nama || mahasiswa.dosenWali.displayName || (mahasiswa.dosenWali as any).name
                      : String(mahasiswa.dosenWali)}
                  </p>
                  {typeof mahasiswa.dosenWali === 'object' && (mahasiswa.dosenWali as any).nidn && (
                    <p className="text-sm text-slate-500 mt-0.5">NIDN: {(mahasiswa.dosenWali as any).nidn}</p>
                  )}
                  {typeof mahasiswa.dosenWali === 'object' && (mahasiswa.dosenWali as any).email && (
                    <p className="text-sm text-slate-600 mt-0.5">{(mahasiswa.dosenWali as any).email}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">IPK</p>
              <p className="text-3xl font-bold text-slate-900">
                {mahasiswa?.ipk !== null && mahasiswa?.ipk !== undefined ? mahasiswa.ipk.toFixed(2) : '-'}
              </p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-teal-100 flex items-center justify-center">
              <Award className="h-6 w-6 text-teal-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">Total SKS</p>
              <p className="text-3xl font-bold text-slate-900">{mahasiswa?.totalSks || 0}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-cyan-100 flex items-center justify-center">
              <BookOpen className="h-6 w-6 text-cyan-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">Semester</p>
              <p className="text-3xl font-bold text-slate-900">
                {mahasiswa?.semester !== null && mahasiswa?.semester !== undefined ? mahasiswa.semester : '-'}
              </p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-emerald-100 flex items-center justify-center">
              <Calendar className="h-6 w-6 text-emerald-600" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
