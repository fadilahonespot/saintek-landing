'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getJadwalDosen, getMateriAjarList, createMateriAjar, uploadFile } from '../../lib/api';
import { FileText, Plus, Loader2, ExternalLink } from 'lucide-react';
import { showToast } from '../../components/Toast';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

export default function DosenMateriAjarPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [tahunAkademik, setTahunAkademik] = useState('2025/2026');
  const [semester, setSemester] = useState('ganjil');
  const [jadwalList, setJadwalList] = useState<any[]>([]);
  const [selectedJadwalId, setSelectedJadwalId] = useState<string>('');
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    jenis: 'materi',
    judul: '',
    deskripsi: '',
    pertemuanKe: '',
    tanggal: '',
    link: '',
  });
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token || !user?.username) return;
    getDosenByNidn(user.username, token).then(setDosen);
  }, [token, user?.username]);

  const loadJadwal = useCallback(async () => {
    if (!dosen || !token) return;
    try {
      const res = await getJadwalDosen(dosen.id, token, tahunAkademik, semester);
      setJadwalList(res.data || []);
      if (!selectedJadwalId && res.data?.length) {
        setSelectedJadwalId(String((res.data[0] as any).id));
      }
    } catch {
      setJadwalList([]);
    }
  }, [dosen, token, tahunAkademik, semester]);

  useEffect(() => {
    loadJadwal();
  }, [loadJadwal]);

  const loadMateri = useCallback(async () => {
    if (!dosen || !token) {
      setList([]);
      return;
    }
    setLoading(true);
    try {
      const res = await getMateriAjarList(dosen.id, token, selectedJadwalId ? Number(selectedJadwalId) : undefined);
      setList(res.data || []);
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat materi ajar', 'error');
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [dosen, token, selectedJadwalId]);

  useEffect(() => {
    if (dosen) loadMateri();
  }, [dosen, loadMateri]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dosen || !token || !selectedJadwalId) return;
    if (!form.judul.trim()) {
      showToast('Judul wajib diisi', 'error');
      return;
    }
    if (!form.link.trim() && !file) {
      showToast('Isi link atau unggah file', 'error');
      return;
    }
    setSubmitting(true);
    try {
      let fileId: number | undefined;
      if (file) {
        const up = await uploadFile(file, token);
        fileId = up.id;
      }
      await createMateriAjar(dosen.id, token, {
        jadwalId: Number(selectedJadwalId),
        jenis: form.jenis,
        judul: form.judul.trim(),
        deskripsi: form.deskripsi.trim() || undefined,
        pertemuanKe: form.pertemuanKe !== '' ? Number(form.pertemuanKe) : undefined,
        tanggal: form.tanggal || undefined,
        link: form.link.trim() || undefined,
        fileId,
      });
      showToast('Materi ajar berhasil ditambahkan', 'success');
      setForm({ jenis: 'materi', judul: '', deskripsi: '', pertemuanKe: '', tanggal: '', link: '' });
      setFile(null);
      setShowForm(false);
      loadMateri();
    } catch (error: any) {
      showToast(error?.message || 'Gagal menambah materi ajar', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const jenisLabel: Record<string, string> = { rps: 'RPS', materi: 'Materi', tugas: 'Tugas' };

  if (!dosen) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">RPS / Materi Ajar</h1>
        <p className="text-slate-600 mt-2">
          Upload atau tautan RPS, materi ajar, dan tugas per matakuliah.
        </p>
      </div>

      <div className="flex flex-wrap gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tahun Akademik</label>
          <select
            value={tahunAkademik}
            onChange={(e) => setTahunAkademik(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
          >
            <option value="2024/2025">2024/2025</option>
            <option value="2025/2026">2025/2026</option>
            <option value="2026/2027">2026/2027</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Semester</label>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
          >
            <option value="ganjil">Ganjil</option>
            <option value="genap">Genap</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Kelas / Matakuliah</label>
          <select
            value={selectedJadwalId}
            onChange={(e) => setSelectedJadwalId(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 min-w-[240px]"
          >
            <option value="">Semua kelas</option>
            {jadwalList.map((j: any) => (
              <option key={j.id} value={j.id}>
                {j.matakuliah?.nama ?? j.displayName} {j.kelas ? `(${j.kelas})` : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg font-medium hover:bg-teal-600"
          >
            <Plus className="h-5 w-5" />
            Tambah RPS/Materi/Tugas
          </button>
        </div>
      </div>

      {showForm && selectedJadwalId && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-4">Tambah Baru</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Jenis</label>
              <select
                value={form.jenis}
                onChange={(e) => setForm((f) => ({ ...f, jenis: e.target.value }))}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              >
                <option value="rps">RPS</option>
                <option value="materi">Materi Ajar</option>
                <option value="tugas">Tugas</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Judul *</label>
              <input
                type="text"
                value={form.judul}
                onChange={(e) => setForm((f) => ({ ...f, judul: e.target.value }))}
                placeholder="Contoh: RPS Bahasa Inggris"
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Deskripsi (opsional)</label>
              <textarea
                value={form.deskripsi}
                onChange={(e) => setForm((f) => ({ ...f, deskripsi: e.target.value }))}
                placeholder="Ringkasan atau penjelasan singkat materi"
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Pertemuan ke (opsional)</label>
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={form.pertemuanKe}
                  onChange={(e) => setForm((f) => ({ ...f, pertemuanKe: e.target.value }))}
                  placeholder="1–16"
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal (opsional)</label>
                <input
                  type="date"
                  value={form.tanggal}
                  onChange={(e) => setForm((f) => ({ ...f, tanggal: e.target.value }))}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Link (opsional)</label>
              <input
                type="url"
                value={form.link}
                onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
                placeholder="https://..."
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">File (opsional)</label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="w-full px-4 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-teal-500 text-white rounded-lg font-medium hover:bg-teal-600 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Simpan'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : list.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">
            {selectedJadwalId ? 'Belum ada RPS/materi/tugas untuk kelas ini.' : 'Pilih kelas untuk melihat atau menambah materi ajar.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-semibold text-slate-900">Daftar RPS / Materi / Tugas</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-100 text-left text-slate-700">
                  <th className="py-3 px-4">Jenis</th>
                  <th className="py-3 px-4">Judul</th>
                  <th className="py-3 px-4">Deskripsi</th>
                  <th className="py-3 px-4 w-24">Pert. ke</th>
                  <th className="py-3 px-4 w-28">Tanggal</th>
                  <th className="py-3 px-4 w-24">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {list.map((item: any) => {
                  const fileUrl = item.file?.url ? `${STRAPI_URL}${item.file.url}` : null;
                  const linkUrl = item.link || fileUrl;
                  const deskripsiShort = item.deskripsi
                    ? item.deskripsi.replace(/\s+/g, ' ').slice(0, 60) + (item.deskripsi.length > 60 ? '…' : '')
                    : '—';
                  const tanggalFormatted = item.tanggal
                    ? new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                    : '—';
                  return (
                    <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                      <td className="py-2 px-4">
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-teal-100 text-teal-700">
                          {jenisLabel[item.jenis] || item.jenis}
                        </span>
                      </td>
                      <td className="py-2 px-4 font-medium text-slate-900">{item.judul}</td>
                      <td className="py-2 px-4 text-slate-600 max-w-[200px] truncate" title={item.deskripsi || ''}>
                        {deskripsiShort}
                      </td>
                      <td className="py-2 px-4 text-slate-600">{item.pertemuanKe ?? '—'}</td>
                      <td className="py-2 px-4 text-slate-600">{tanggalFormatted}</td>
                      <td className="py-2 px-4">
                        {linkUrl ? (
                          <a
                            href={linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-teal-600 hover:underline"
                          >
                            <ExternalLink className="h-4 w-4" />
                            {item.file ? 'Unduh' : 'Link'}
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
