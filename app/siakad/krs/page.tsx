'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getKRSMahasiswa, validateKRS, ajukanKRS, getMatakuliah, getTahunAkademikAktif } from '../lib/api';
import { BookOpen, Plus, AlertCircle } from 'lucide-react';
import { showToast } from '../components/Toast';
import { useConfirm } from '../hooks/useConfirm';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { formatDate, formatStatusKRS } from '../utils/format';
import type { KRS } from '../types';

export default function KRSPage() {
  const { token } = useAuth();
  const confirm = useConfirm();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [mahasiswa, setMahasiswa] = useState<any>(null); // Simpan data mahasiswa lengkap
  const [krsList, setKrsList] = useState<KRS[]>([]);
  const [matakuliahList, setMatakuliahList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    tahunAkademik: '',
    semester: 'ganjil',
    matakuliahIds: [] as number[],
  });
  const [tahunAkademikAktif, setTahunAkademikAktif] = useState<string>('');
  const [validationResult, setValidationResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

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
        setMahasiswa(mhs); // Simpan data mahasiswa lengkap untuk filter

        // Load KRS
        const krsRes = await getKRSMahasiswa(mhs.id, token);
        setKrsList(krsRes.data || []);

        // Load tahun akademik aktif
        try {
          const configRes = await getTahunAkademikAktif(token);
          if (configRes.data?.tahunAkademik) {
            setTahunAkademikAktif(configRes.data.tahunAkademik);
            // Set default tahun akademik jika form masih kosong
            if (!formData.tahunAkademik) {
              setFormData(prev => ({ ...prev, tahunAkademik: configRes.data.tahunAkademik }));
            }
            if (!formData.semester) {
              setFormData(prev => ({ ...prev, semester: configRes.data.semester }));
            }
          }
        } catch (err) {
          console.error('Error loading tahun akademik:', err);
        }
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat data KRS', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [token]);

  // Load mata kuliah saat tahun akademik dan semester sudah diisi
  useEffect(() => {
    async function loadMatakuliah() {
      if (!token || !formData.tahunAkademik || !formData.semester || !mahasiswa) {
        setMatakuliahList([]);
        return;
      }

      try {
        // Dapatkan programId dan semester mahasiswa untuk filter
        const programId = mahasiswa.program?.id || mahasiswa.program;
        const semesterMahasiswa = mahasiswa.semester || 1; // Semester mahasiswa saat ini
        
        console.log('[KRS Page] Loading matakuliah with filters:', {
          tahunAkademik: formData.tahunAkademik,
          semester: formData.semester,
          programId,
          semesterMahasiswa,
        });
        
        const mkRes = await getMatakuliah(token, {
          statusMatakuliah: 'aktif',
          tahunAkademik: formData.tahunAkademik,
          semester: formData.semester,
          hanyaYangAdaJadwal: true, // Hanya yang punya jadwal aktif
          programId: programId, // Filter berdasarkan program/jurusan mahasiswa
          semesterMahasiswa: semesterMahasiswa, // Filter berdasarkan semester matakuliah
        });
        
        console.log('[KRS Page] Matakuliah response:', mkRes);
        const mkList = mkRes.data || [];
        console.log('[KRS Page] Matakuliah list:', mkList);
        setMatakuliahList(mkList);
        
        if (mkList.length === 0) {
          console.warn('[KRS Page] Tidak ada mata kuliah yang ditemukan dengan jadwal aktif untuk semester ini.');
        } else {
          console.log(`[KRS Page] Successfully loaded ${mkList.length} matakuliah`);
        }
      } catch (mkError: any) {
        console.error('[KRS Page] Error loading mata kuliah:', mkError);
        setMatakuliahList([]);
      }
    }

    if (showForm) {
      loadMatakuliah();
    }
  }, [token, formData.tahunAkademik, formData.semester, showForm, mahasiswa]);

  const handleValidate = async () => {
    if (!mahasiswaId || !token || formData.matakuliahIds.length === 0 || !formData.tahunAkademik) {
      alert('Lengkapi semua field');
      return;
    }

    try {
      const result = await validateKRS(
        {
          mahasiswaId,
          matakuliahIds: formData.matakuliahIds,
          tahunAkademik: formData.tahunAkademik,
          semester: formData.semester as 'ganjil' | 'genap',
        },
        token
      );
      setValidationResult(result.data);
    } catch (error: any) {
      showToast(error?.message || 'Validasi gagal', 'error');
    }
  };

  const handleSubmit = useCallback(async () => {
    if (!mahasiswaId || !token || formData.matakuliahIds.length === 0 || !formData.tahunAkademik) {
      showToast('Lengkapi semua field', 'error');
      return;
    }

    const confirmed = await confirm.confirm({
      title: 'Konfirmasi Pengajuan KRS',
      message: `Apakah Anda yakin ingin mengajukan ${formData.matakuliahIds.length} mata kuliah untuk semester ${formData.semester === 'ganjil' ? 'Ganjil' : 'Genap'} ${formData.tahunAkademik}?`,
      confirmText: 'Ya, Ajukan',
      cancelText: 'Batal',
      type: 'info',
    });

    if (!confirmed) return;

    setSubmitting(true);
    try {
      const result = await ajukanKRS(
        {
          mahasiswaId,
          matakuliahIds: formData.matakuliahIds,
          tahunAkademik: formData.tahunAkademik,
          semester: formData.semester as 'ganjil' | 'genap',
        },
        token
      );

      if (result.data?.success) {
        showToast(`KRS berhasil diajukan (${result.data.krsEntries?.length ?? 0} mata kuliah)`, 'success');
        setShowForm(false);
        setFormData({ tahunAkademik: '', semester: 'ganjil', matakuliahIds: [] });
        setValidationResult(null);
        const krsRes = await getKRSMahasiswa(mahasiswaId, token);
        setKrsList(krsRes.data || []);
      } else {
        showToast((result.data?.errors || ['Gagal']).join(', '), 'error');
      }
    } catch (error: any) {
      showToast(error?.message || 'Pengajuan gagal', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [mahasiswaId, token, formData, confirm]);

  // Memoize sorted KRS list (terbaru ke terlama berdasarkan createdAt)
  const sortedKRS = useMemo(() => {
    return [...krsList].sort((a, b) => {
      // Sort by createdAt descending (terbaru ke terlama)
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA; // Descending order
    });
  }, [krsList]);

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

  return (
    <>
      <ConfirmDialog
        isOpen={confirm.isOpen}
        title={confirm.title}
        message={confirm.message}
        confirmText={confirm.confirmText}
        cancelText={confirm.cancelText}
        type={confirm.type}
        onConfirm={() => confirm.onConfirm?.()}
        onCancel={() => confirm.onCancel?.()}
      />
      <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Kartu Rencana Studi</h1>
          <p className="text-slate-600 mt-2">Lihat dan ajukan KRS Anda</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-semibold rounded-lg hover:from-teal-600 hover:to-cyan-600 transition-all"
        >
          <Plus className="h-5 w-5" />
          Ajukan KRS
        </button>
      </div>

      {/* Form pengajuan */}
      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Form Pengajuan KRS</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Tahun Akademik</label>
              <input
                type="text"
                value={formData.tahunAkademik}
                onChange={(e) => setFormData({ ...formData, tahunAkademik: e.target.value })}
                placeholder={tahunAkademikAktif || "Contoh: 2025/2026"}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              {tahunAkademikAktif && (
                <p className="text-xs text-slate-500 mt-1">Format: {tahunAkademikAktif}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Semester</label>
              <select
                value={formData.semester}
                onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="ganjil">Ganjil</option>
                <option value="genap">Genap</option>
              </select>
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-2">Mata Kuliah</label>
            {!formData.tahunAkademik || !formData.semester ? (
              <div className="p-4 rounded-lg border border-blue-200 bg-blue-50">
                <p className="text-sm text-blue-800">
                  <strong>Isi Tahun Akademik dan Semester terlebih dahulu</strong>
                  <br />
                  Setelah diisi, daftar mata kuliah yang tersedia akan muncul.
                </p>
              </div>
            ) : matakuliahList.length === 0 ? (
              <div className="p-4 rounded-lg border border-yellow-200 bg-yellow-50">
                <p className="text-sm text-yellow-800">
                  <strong>Tidak ada mata kuliah ditemukan dengan jadwal aktif.</strong>
                  <br />
                  Pastikan:
                  <ul className="list-disc list-inside mt-2">
                    <li>Ada mata kuliah yang sudah di-publish di Strapi dengan status "aktif"</li>
                    <li>Ada jadwal kuliah yang sudah dibuat untuk tahun akademik {formData.tahunAkademik} semester {formData.semester === 'ganjil' ? 'Ganjil' : 'Genap'}</li>
                    <li>Jadwal memiliki status "aktif" dan sudah di-publish</li>
                  </ul>
                </p>
              </div>
            ) : (
              <div className="max-h-48 overflow-y-auto border border-slate-300 rounded-lg p-3">
                {matakuliahList.map((mk) => (
                <label key={mk.id} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.matakuliahIds.includes(mk.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setFormData({ ...formData, matakuliahIds: [...formData.matakuliahIds, mk.id] });
                      } else {
                        setFormData({ ...formData, matakuliahIds: formData.matakuliahIds.filter((id) => id !== mk.id) });
                      }
                    }}
                    className="rounded"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">{mk.nama}</p>
                    <p className="text-sm text-slate-600">{mk.kode} • {mk.sks} SKS</p>
                  </div>
                </label>
              ))}
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleValidate}
              className="px-4 py-2 bg-slate-100 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition-colors"
            >
              Validasi
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-4 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-semibold rounded-lg hover:from-teal-600 hover:to-cyan-600 transition-all disabled:opacity-50"
            >
              {submitting ? 'Mengajukan...' : 'Ajukan KRS'}
            </button>
          </div>
          {validationResult && (
            <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
              <p className="font-medium mb-2">Hasil Validasi:</p>
              <p className="text-sm">Valid: {validationResult.valid ? 'Ya' : 'Tidak'}</p>
              {validationResult.errors?.length > 0 && (
                <div className="mt-2 text-sm text-red-600">
                  <p className="font-medium">Error:</p>
                  <ul className="list-disc list-inside">
                    {validationResult.errors.map((e: string, i: number) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>
              )}
              {validationResult.warnings?.length > 0 && (
                <div className="mt-2 text-sm text-yellow-600">
                  <p className="font-medium">Peringatan:</p>
                  <ul className="list-disc list-inside">
                    {validationResult.warnings.map((w: string, i: number) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Daftar KRS */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-xl font-semibold text-slate-900">Daftar KRS</h2>
        </div>
        {krsList.length === 0 ? (
          <div className="p-12 text-center">
            <BookOpen className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600">Belum ada KRS yang diajukan</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">Mata Kuliah</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">Tahun / Semester</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">Tanggal Pengajuan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {sortedKRS.map((krs) => (
                  <tr key={krs.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900">
                        {typeof krs.matakuliah === 'object' && krs.matakuliah ? (krs.matakuliah as { nama?: string }).nama : '-'}
                      </p>
                      <p className="text-sm text-slate-600">
                        {typeof krs.matakuliah === 'object' && krs.matakuliah
                          ? `${(krs.matakuliah as { kode?: string }).kode || ''} • ${(krs.matakuliah as { sks?: number }).sks ?? 0} SKS`
                          : ''}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {krs.tahunAkademik} / {krs.semester}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={krs.statusKrs} />
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {krs.createdAt ? formatDate(krs.createdAt) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
    </>
  );
}
