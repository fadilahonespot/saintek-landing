'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getMahasiswaWali, getBimbinganByDosen, createBimbingan } from '../../lib/api';
import { BookMarked, Plus, Calendar, User } from 'lucide-react';
import { showToast } from '../../components/Toast';

export default function DosenBimbinganPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [mahasiswaWaliList, setMahasiswaWaliList] = useState<any[]>([]);
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMahasiswaId, setFilterMahasiswaId] = useState<string>('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ mahasiswaId: '', tanggal: '', catatan: '' });

  const loadData = useCallback(async () => {
    if (!token || !user?.username) return;
    try {
      const d = await getDosenByNidn(user.username, token);
      if (!d) {
        setLoading(false);
        return;
      }
      setDosen(d);
      const [mhsRes, bimbinganRes] = await Promise.all([
        getMahasiswaWali(d.id, token),
        getBimbinganByDosen(d.id, token, filterMahasiswaId ? Number(filterMahasiswaId) : undefined),
      ]);
      setMahasiswaWaliList(mhsRes.data || []);
      setList(bimbinganRes.data || []);
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat data', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, user?.username, filterMahasiswaId]);

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dosen || !token || !form.mahasiswaId || !form.tanggal || !form.catatan.trim()) {
      showToast('Isi semua field', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await createBimbingan(token, {
        dosenId: dosen.id,
        mahasiswaId: Number(form.mahasiswaId),
        tanggal: form.tanggal,
        catatan: form.catatan.trim(),
      });
      showToast('Catatan bimbingan berhasil disimpan', 'success');
      setForm({ mahasiswaId: '', tanggal: '', catatan: '' });
      setShowForm(false);
      loadData();
    } catch (error: any) {
      showToast(error?.message || 'Gagal menyimpan', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (d: string) => {
    try {
      return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch {
      return d;
    }
  };

  const getNamaMahasiswa = (m: any) => (m?.nama ?? m?.nim ?? '-');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Memuat...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Bimbingan Mahasiswa Wali</h1>
          <p className="text-slate-600 mt-2">Catatan bimbingan per mahasiswa wali</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 font-medium"
        >
          <Plus className="h-5 w-5" />
          Tambah Catatan
        </button>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-4">
        <label className="text-sm font-medium text-slate-700">Filter mahasiswa:</label>
        <select
          value={filterMahasiswaId}
          onChange={(e) => setFilterMahasiswaId(e.target.value)}
          className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
        >
          <option value="">Semua mahasiswa wali</option>
          {mahasiswaWaliList.map((m) => (
            <option key={m.id} value={m.id}>{m.nim} - {m.nama}</option>
          ))}
        </select>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm mb-8">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Tambah Catatan Bimbingan</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mahasiswa</label>
              <select
                value={form.mahasiswaId}
                onChange={(e) => setForm((f) => ({ ...f, mahasiswaId: e.target.value }))}
                required
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              >
                <option value="">Pilih mahasiswa wali</option>
                {mahasiswaWaliList.map((m) => (
                  <option key={m.id} value={m.id}>{m.nim} - {m.nama}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                value={form.tanggal}
                onChange={(e) => setForm((f) => ({ ...f, tanggal: e.target.value }))}
                required
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Catatan</label>
              <textarea
                value={form.catatan}
                onChange={(e) => setForm((f) => ({ ...f, catatan: e.target.value }))}
                required
                rows={4}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                placeholder="Isi catatan bimbingan..."
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 disabled:opacity-50"
              >
                {submitting ? 'Menyimpan...' : 'Simpan'}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setForm({ mahasiswaId: '', tanggal: '', catatan: '' }); }}
                className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {list.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <BookMarked className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Belum ada catatan bimbingan</p>
          <p className="text-sm text-slate-500 mt-2">Klik &quot;Tambah Catatan&quot; untuk menambah.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-teal-100 flex items-center justify-center">
                    <User className="h-5 w-5 text-teal-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">{getNamaMahasiswa(b.mahasiswa)}</p>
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
      )}
    </div>
  );
}
