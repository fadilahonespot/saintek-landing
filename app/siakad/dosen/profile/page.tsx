'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn } from '../../lib/api';
import { User, Mail, Phone, BookOpen, KeyRound, Edit, Briefcase } from 'lucide-react';
import Link from 'next/link';
import { showToast } from '../../components/Toast';

const JABATAN_LABELS: Record<string, string> = {
  tenaga_pengajar: 'Tenaga Pengajar',
  asisten_ahli: 'Asisten Ahli',
  lektor: 'Lektor',
  lektor_kepala: 'Lektor Kepala',
  guru_besar: 'Guru Besar',
};

const STATUS_LABELS: Record<string, string> = {
  aktif: 'Aktif',
  cuti: 'Cuti',
  pensiun: 'Pensiun',
  non_aktif: 'Non Aktif',
};

export default function DosenProfilePage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!token || !user?.username) return;
      try {
        const d = await getDosenByNidn(user.username, token);
        setDosen(d);
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat profil', 'error');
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


  const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
            Profil <span className="text-teal-600">Dosen</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium mt-2">Informasi lengkap data akademik dan profesional Anda</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/siakad/dosen/profile/edit"
            className="flex items-center gap-2 px-6 py-2.5 bg-teal-600 text-white font-bold rounded-xl hover:bg-teal-700 transition-all shadow-md shadow-teal-600/20"
          >
            <Edit className="h-4 w-4" />
            Edit Profil
          </Link>
          <Link
            href="/siakad/ganti-password"
            className="flex items-center gap-2 px-6 py-2.5 bg-white text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-all border border-slate-200 shadow-sm"
          >
            <KeyRound className="h-4 w-4" />
            Ganti Password
          </Link>
        </div>
      </div>

      {/* Profile Header */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
        <div className="p-6 border-b border-slate-200 flex flex-wrap items-center gap-6">
          {(() => {
            const foto = dosen?.foto;
            const fotoUrl = foto?.url || (typeof foto === 'string' ? foto : null);

            if (fotoUrl) {
              const imageUrl = fotoUrl.startsWith('http') ? fotoUrl : `${STRAPI_URL}${fotoUrl}`;
              return (
                <img
                  src={imageUrl}
                  alt={dosen?.nama || 'Foto Profil'}
                  className="w-24 h-24 rounded-full object-cover border-2 border-slate-200"
                />
              );
            }
            return (
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center text-white text-3xl font-bold">
                {dosen?.nama?.charAt(0)?.toUpperCase() || user?.username?.charAt(0)?.toUpperCase() || 'D'}
              </div>
            );
          })()}
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-slate-900">
              {dosen?.gelarDepan ? `${dosen.gelarDepan} ` : ''}
              {dosen?.nama || user?.username || '-'}
              {dosen?.gelarBelakang ? `, ${dosen.gelarBelakang}` : ''}
            </h2>
            <p className="text-slate-600 font-medium">NIDN: {dosen?.nidn || user?.username || '-'}</p>
            {dosen?.statusDosen && (
              <span className={`inline-block mt-2 px-3 py-1 rounded-full text-sm font-medium ${dosen.statusDosen === 'aktif' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'
                }`}>
                {STATUS_LABELS[dosen.statusDosen] || dosen.statusDosen}
              </span>
            )}
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-teal-600 mt-0.5" />
            <div>
              <p className="text-sm text-slate-500">Email</p>
              <p className="text-slate-900 font-medium">{dosen?.email || user?.email || '-'}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="h-5 w-5 text-teal-600 mt-0.5" />
            <div>
              <p className="text-sm text-slate-500">Telepon</p>
              <p className="text-slate-900 font-medium">{dosen?.telepon || '-'}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <User className="h-5 w-5 text-teal-600 mt-0.5" />
            <div>
              <p className="text-sm text-slate-500">Jenis Kelamin</p>
              <p className="text-slate-900 font-medium">
                {dosen?.jenisKelamin === 'L' ? 'Laki-laki' : dosen?.jenisKelamin === 'P' ? 'Perempuan' : '-'}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <BookOpen className="h-5 w-5 text-teal-600 mt-0.5" />
            <div>
              <p className="text-sm text-slate-500">Jabatan Fungsional</p>
              <p className="text-slate-900 font-medium">
                {JABATAN_LABELS[dosen?.jabatanFungsional] || dosen?.jabatanFungsional || '-'}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Briefcase className="h-5 w-5 text-teal-600 mt-0.5" />
            <div>
              <p className="text-sm text-slate-500">Program Studi</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {dosen?.programs && dosen.programs.length > 0 ? (
                  dosen.programs.map((p: any) => (
                    <span key={p.id} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs border border-slate-200">
                      {p.nama || p.name}
                    </span>
                  ))
                ) : '-'}
              </div>
            </div>
          </div>
          <div className="md:col-span-2 flex items-start gap-3 border-t border-slate-100 pt-6">
            <User className="h-5 w-5 text-teal-600 mt-0.5" />
            <div>
              <p className="text-sm text-slate-500">Bidang Keahlian</p>
              <p className="text-slate-900 mt-1">{dosen?.bidangKeahlian || '-'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
