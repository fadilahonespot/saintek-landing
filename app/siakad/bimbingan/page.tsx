'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getBimbinganByMahasiswa } from '../lib/api';
import { BookMarked, Calendar, User } from 'lucide-react';
import { showToast } from '../components/Toast';

export default function BimbinganMahasiswaPage() {
  const { user, token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!token || !user?.username) return;
    setErrorMessage(null);
    try {
      const mhs = await getMahasiswaByUser(token);
      if (!mhs) {
        setErrorMessage('Data mahasiswa tidak ditemukan. Pastikan akun Anda terhubung ke data mahasiswa (NIM).');
        setLoading(false);
        return;
      }
      setMahasiswaId(mhs.id);
      const res = await getBimbinganByMahasiswa(mhs.id, token);
      setList(res.data || []);
    } catch (error: any) {
      const msg = error?.message || 'Gagal memuat bimbingan';
      setErrorMessage(msg === 'Not Found' ? 'Endpoint tidak ditemukan. Coba refresh atau hubungi admin.' : msg);
      showToast(msg, 'error');
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [token, user?.username]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const formatDate = (d: string) => {
    try {
      return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch {
      return d;
    }
  };

  const getNamaDosen = (d: any) => (d?.nama ?? d?.nidn ?? 'Dosen Wali');

  if (loading) {
    return (
      <div className="flex justify-center min-h-[400px] items-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Memuat...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Bimbingan</h1>
        <p className="text-slate-600 mt-2">Catatan bimbingan dari dosen wali Anda</p>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          {errorMessage}
        </div>
      )}

      {list.length === 0 && !errorMessage ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <BookMarked className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Belum ada catatan bimbingan</p>
          <p className="text-sm text-slate-500 mt-2">Catatan dari dosen wali akan muncul di sini.</p>
        </div>
      ) : list.length > 0 ? (
        <div className="space-y-4">
          {list.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center">
                    <User className="h-5 w-5 text-teal-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">{getNamaDosen(b.dosen)}</p>
                    <p className="text-sm text-slate-500 flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {formatDate(b.tanggal)}
                    </p>
                  </div>
                </div>
              </div>
              <p className="text-slate-700 whitespace-pre-wrap mt-2">{b.catatan}</p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
