'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getMahasiswaWali, lepasMahasiswaWali } from '../../lib/api';
import { Users, UserMinus } from 'lucide-react';
import { showToast } from '../../components/Toast';

export default function DosenMahasiswaWaliPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    if (!token || !user?.username) return;
    try {
      const d = await getDosenByNidn(user.username, token);
      if (!d) {
        setLoading(false);
        return;
      }
      setDosen(d);
      const res = await getMahasiswaWali(d.id, token);
      setList(res.data || []);
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat daftar mahasiswa wali', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, user?.username]);

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

  const handleLepas = async (mahasiswaId: number) => {
    if (!dosen || !token) return;
    if (!confirm('Lepas mahasiswa ini dari bimbingan Anda? Dosen wali pada data mahasiswa akan dikosongkan.')) return;
    setActingId(mahasiswaId);
    try {
      await lepasMahasiswaWali(dosen.id, mahasiswaId, token);
      showToast('Mahasiswa berhasil dilepas dari dosen wali', 'success');
      setList((prev) => prev.filter((m) => m.id !== mahasiswaId));
    } catch (error: any) {
      showToast(error?.message || 'Gagal melepas mahasiswa wali', 'error');
    } finally {
      setActingId(null);
    }
  };

  const getProgramName = (p: any) => {
    if (!p) return '-';
    return typeof p === 'object' ? (p.name || p.nama || '-') : String(p);
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, string> = {
      aktif: 'bg-green-100 text-green-700',
      cuti: 'bg-yellow-100 text-yellow-700',
      lulus: 'bg-blue-100 text-blue-700',
      mengundurkan_diri: 'bg-slate-100 text-slate-700',
    };
    const label = status === 'aktif' ? 'Aktif' : status === 'cuti' ? 'Cuti' : status || 'Aktif';
    return (
      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${map[status] || 'bg-slate-100 text-slate-700'}`}>
        {label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Memuat daftar mahasiswa wali...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Daftar Mahasiswa Wali</h1>
        <p className="text-slate-600 mt-2">
          Data diambil dari tabel mahasiswa (field Dosen Wali). Mengisi Dosen Wali di data mahasiswa akan menambah daftar di sini; melepas atau mengosongkan di mahasiswa akan menyinkronkan daftar.
        </p>
      </div>

      {list.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <Users className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Belum ada mahasiswa wali</p>
          <p className="text-sm text-slate-500 mt-2">
            Mahasiswa yang Anda wali akan tampil di sini setelah ditetapkan di data master.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-slate-700">NIM</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-slate-700">Nama</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-slate-700">Program Studi</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-slate-700">Semester</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-slate-700">IPK</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-slate-700">Status</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-slate-700">Email</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-slate-700 w-24">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-4 px-4 text-sm font-medium text-slate-900">{m.nim || '-'}</td>
                    <td className="py-4 px-4 text-sm text-slate-900">{m.nama || '-'}</td>
                    <td className="py-4 px-4 text-sm text-slate-600">{getProgramName(m.program)}</td>
                    <td className="py-4 px-4 text-sm text-slate-600">
                      {m.semester != null ? `Semester ${m.semester}` : '-'}
                    </td>
                    <td className="py-4 px-4 text-sm text-slate-600">
                      {m.ipk != null ? m.ipk.toFixed(2) : '-'}
                    </td>
                    <td className="py-4 px-4">{getStatusBadge(m.statusMahasiswa)}</td>
                    <td className="py-4 px-4 text-sm text-slate-600">{m.email || '-'}</td>
                    <td className="py-4 px-4">
                      <button
                        type="button"
                        onClick={() => handleLepas(m.id)}
                        disabled={actingId === m.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        title="Lepas dari dosen wali (kosongkan di data mahasiswa)"
                      >
                        <UserMinus className="h-4 w-4" />
                        Lepas
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-sm text-slate-600">
            Total: {list.length} mahasiswa wali
          </div>
        </div>
      )}
    </div>
  );
}
