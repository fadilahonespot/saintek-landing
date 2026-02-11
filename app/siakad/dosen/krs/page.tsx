'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getKRSByDosenWali, approveKRS, rejectKRS } from '../../lib/api';
import { ClipboardCheck, User, BookOpen, Check, X, Loader2 } from 'lucide-react';
import { showToast } from '../../components/Toast';

export default function DosenKRSPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [krsList, setKrsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTahunAkademik, setFilterTahunAkademik] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [actingId, setActingId] = useState<number | null>(null);
  const [rejectModal, setRejectModal] = useState<{ krs: any; catatan: string } | null>(null);

  const loadData = async () => {
    if (!token || !user?.username) return;
    try {
      const d = await getDosenByNidn(user.username, token);
      if (!d) {
        setLoading(false);
        return;
      }
      setDosen(d);
      const res = await getKRSByDosenWali(
        d.id,
        token,
        filterTahunAkademik || undefined,
        filterSemester || undefined
      );
      setKrsList(res.data || []);
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat KRS', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [token, user?.username, filterTahunAkademik, filterSemester]);

  const handleApprove = async (krs: any) => {
    if (!token || !dosen) return;
    setActingId(krs.id);
    try {
      await approveKRS(krs.id, dosen.id, token);
      showToast('KRS berhasil disetujui', 'success');
      setKrsList((prev) => prev.filter((x) => x.id !== krs.id));
    } catch (error: any) {
      showToast(error?.message || 'Gagal menyetujui KRS', 'error');
    } finally {
      setActingId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectModal || !token || !dosen) return;
    const { krs, catatan } = rejectModal;
    setActingId(krs.id);
    try {
      await rejectKRS(krs.id, dosen.id, catatan, token);
      showToast('KRS ditolak', 'success');
      setKrsList((prev) => prev.filter((x) => x.id !== krs.id));
      setRejectModal(null);
    } catch (error: any) {
      showToast(error?.message || 'Gagal menolak KRS', 'error');
    } finally {
      setActingId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const getNamaMahasiswa = (m: any) => {
    if (!m) return '-';
    if (typeof m === 'object') return m.nama ?? m.nim ?? '-';
    return String(m);
  };

  const getNimMahasiswa = (m: any) => {
    if (!m) return '-';
    if (typeof m === 'object') return m.nim ?? '-';
    return '-';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Memuat KRS...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Persetujuan KRS</h1>
          <p className="text-slate-600 mt-2">KRS mahasiswa wali yang menunggu persetujuan</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={filterTahunAkademik}
            onChange={(e) => setFilterTahunAkademik(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">Semua Tahun</option>
            <option value="2024/2025">2024/2025</option>
            <option value="2025/2026">2025/2026</option>
            <option value="2026/2027">2026/2027</option>
          </select>
          <select
            value={filterSemester}
            onChange={(e) => setFilterSemester(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">Semua Semester</option>
            <option value="ganjil">Ganjil</option>
            <option value="genap">Genap</option>
          </select>
        </div>
      </div>

      {krsList.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <ClipboardCheck className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Tidak ada KRS yang menunggu persetujuan</p>
        </div>
      ) : (
        <div className="space-y-4">
          {krsList.map((krs) => {
            const isActing = actingId === krs.id;
            return (
              <div
                key={krs.id}
                className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-lg bg-teal-100 flex items-center justify-center">
                        <BookOpen className="h-5 w-5 text-teal-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">
                          {krs.matakuliah?.nama || '-'}
                        </h3>
                        <p className="text-sm text-slate-600">
                          {krs.matakuliah?.kode || '-'} • {krs.matakuliah?.sks ?? 0} SKS
                          {' • '}{krs.tahunAkademik} / {krs.semester}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3 text-sm text-slate-600">
                      <User className="h-4 w-4" />
                      <span>{getNamaMahasiswa(krs.mahasiswa)}</span>
                      <span className="text-slate-400">•</span>
                      <span>NIM: {getNimMahasiswa(krs.mahasiswa)}</span>
                    </div>
                    {krs.tanggalPengajuan && (
                      <p className="text-xs text-slate-500 mt-1">
                        Diajukan: {formatDate(krs.tanggalPengajuan)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleApprove(krs)}
                      disabled={isActing}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 disabled:opacity-50 text-sm font-medium"
                    >
                      {isActing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      Setujui
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectModal({ krs, catatan: '' })}
                      disabled={isActing}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 text-sm font-medium"
                    >
                      <X className="h-4 w-4" />
                      Tolak
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tolak */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Tolak KRS</h3>
            <p className="text-sm text-slate-600 mb-4">
              Mahasiswa: {getNamaMahasiswa(rejectModal.krs.mahasiswa)} – {rejectModal.krs.matakuliah?.nama}
            </p>
            <label className="block text-sm font-medium text-slate-700 mb-2">Alasan / Catatan (wajib)</label>
            <textarea
              value={rejectModal.catatan}
              onChange={(e) => setRejectModal((prev) => prev ? { ...prev, catatan: e.target.value } : null)}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 focus:border-transparent mb-4"
              rows={3}
              placeholder="Masukkan alasan penolakan..."
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModal(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={!rejectModal.catatan.trim() || actingId !== null}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50"
              >
                Tolak KRS
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
