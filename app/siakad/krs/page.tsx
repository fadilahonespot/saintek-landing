'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getKRSMahasiswa, validateKRS, ajukanKRS, getMatakuliah, getTahunAkademikAktif, getTranskrip, getDeadlineNilaiConfig, getKrsPengaturanConfig } from '../lib/api';
import { BookOpen, Plus, AlertCircle } from 'lucide-react';
import { showToast } from '../components/Toast';
import { useConfirm } from '../hooks/useConfirm';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { formatDate, formatStatusKRS, getPeriodeSemester } from '../utils/format';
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
    jadwalIds: [] as number[],
  });
  const [tahunAkademikAktif, setTahunAkademikAktif] = useState<string>('');
  const [semesterInfo, setSemesterInfo] = useState<{ periodeMulai: string, periodeAkhir: string } | null>(null);
  const [validationResult, setValidationResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failedCourses, setFailedCourses] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'reguler' | 'mengulang'>('reguler');
  const [isKrsOpen, setIsKrsOpen] = useState<boolean>(false);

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
          const [configRes, transkripRes, krsConfigRes] = await Promise.all([
            getTahunAkademikAktif(token),
            getTranskrip(mhs.id, token),
            getKrsPengaturanConfig(token),
          ]);

          if (configRes.data?.tahunAkademik) {
            setTahunAkademikAktif(configRes.data.tahunAkademik);

            // Fetch period info (dynamic)
            const sem = configRes.data.semester || 'ganjil';
            getDeadlineNilaiConfig(token, configRes.data.tahunAkademik, sem).then((res) => {
              if (res.data) {
                setSemesterInfo({
                  periodeMulai: res.data.periodeMulai,
                  periodeAkhir: res.data.periodeAkhir
                });
              }
            });

            // Set default tahun akademik jika form masih kosong
            if (!formData.tahunAkademik) {
              setFormData(prev => ({ ...prev, tahunAkademik: configRes.data.tahunAkademik }));
            }
            if (!formData.semester) {
              setFormData(prev => ({ ...prev, semester: configRes.data.semester }));
            }
          }

          if (transkripRes.data?.nilai) {
            // Target semester yang sedang dibuka untuk KRS (sudah tersedia di krsConfigRes)
            const targetTA = krsConfigRes.data?.targetTahunAkademik;
            const targetSem = krsConfigRes.data?.targetSemester;

            // Filter mata kuliah yang nilainya rendah (D, E, C-) dengan dua syarat ketat:
            //   1. statusNilai harus 'final' atau 'kosong' (E otomatis saat deadline terlewat)
            //      → nilai 'proses' (dosen belum selesai input) TIDAK masuk daftar mengulang
            //   2. Bukan berasal dari semester yang SEDANG aktif untuk KRS
            //      → mencegah nilai semester ini (yang mungkin belum rampung) ikut masuk
            const failed = (transkripRes.data.nilai as any[]).filter(n => {
              const isGradeBuruk = ['D', 'E', 'C_MINUS'].includes(n.grade);
              const isNilaiFinalAtauKosong = n.statusNilai === 'final' || n.statusNilai === 'kosong';
              const bukanSemesterTarget =
                !targetTA || !targetSem ||
                !(n.tahunAkademik === targetTA && n.semester === targetSem);
              return isGradeBuruk && isNilaiFinalAtauKosong && bukanSemesterTarget;
            });
            setFailedCourses(failed);
          }

          if (krsConfigRes.data && krsConfigRes.data.tanggalMulai && krsConfigRes.data.tanggalSelesai) {
            const config = krsConfigRes.data;
            const now = new Date();
            const mulai = new Date(config.tanggalMulai);
            const selesai = new Date(config.tanggalSelesai);

            const isOpen = now >= mulai && now <= selesai;
            setIsKrsOpen(isOpen);

            // Jika jendela KRS aktif, timpa default Tahun/Semester ke target KRS yang pasti
            if (isOpen) {
              setFormData(prev => ({
                ...prev,
                tahunAkademik: config.targetTahunAkademik,
                semester: config.targetSemester
              }));
            }
          } else {
            // Jika data pengaturan KRS kosong dari server, anggap tertutup demi keamanan
            setIsKrsOpen(false);
          }
        } catch (err) {
          console.error('Error loading config/transkrip:', err);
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
    if (!mahasiswaId || !token || formData.jadwalIds.length === 0 || !formData.tahunAkademik) {
      alert('Pilih kelas terlebih dahulu');
      return;
    }

    try {
      const result = await validateKRS(
        {
          mahasiswaId,
          jadwalIds: formData.jadwalIds,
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
    if (!mahasiswaId || !token || formData.jadwalIds.length === 0 || !formData.tahunAkademik) {
      showToast('Pilih jadwal kelas terlebih dahulu', 'error');
      return;
    }

    setSubmitting(true);
    let valResult;
    try {
      // Jalankan validasi terlebih dahulu
      const v = await validateKRS({
        mahasiswaId,
        jadwalIds: formData.jadwalIds,
        tahunAkademik: formData.tahunAkademik,
        semester: formData.semester as 'ganjil' | 'genap',
      }, token);

      valResult = v.data;
      setValidationResult(valResult);

      if (!valResult.valid) {
        showToast('Validasi gagal, silakan cek error di bawah', 'error');
        setSubmitting(false);
        return;
      }
    } catch (error: any) {
      showToast(error?.message || 'Validasi gagal di server', 'error');
      setSubmitting(false);
      return;
    }

    setSubmitting(false);

    // Prompt Confirm jika validasi success
    const confirmed = await confirm.confirm({
      title: 'Konfirmasi Pengajuan KRS',
      message: `Apakah Anda yakin ingin mengajukan jadwal kelas untuk ${formData.jadwalIds.length} mata kuliah pada semester ${formData.semester === 'ganjil' ? 'Ganjil' : 'Genap'} ${formData.tahunAkademik}?`,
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
          jadwalIds: formData.jadwalIds,
          tahunAkademik: formData.tahunAkademik,
          semester: formData.semester as 'ganjil' | 'genap',
        },
        token
      );

      if (result.data?.success) {
        showToast(`KRS berhasil diajukan (${result.data.krsEntries?.length ?? 0} kelas)`, 'success');
        setShowForm(false);
        setFormData({ tahunAkademik: '', semester: 'ganjil', jadwalIds: [] });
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

  // Gabungkan info failed courses dengan jadwal yang tersedia semester ini
  const offeredFailed = useMemo(() => {
    return failedCourses.filter(fc =>
      matakuliahList.some(mk => mk.id === (fc.matakuliah?.id || fc.matakuliah))
    ).map(fc => {
      const liveMk = matakuliahList.find(mk => mk.id === (fc.matakuliah?.id || fc.matakuliah));
      return { ...fc, liveMk };
    });
  }, [failedCourses, matakuliahList]);

  const displayedMatakuliah = activeTab === 'reguler' ? matakuliahList : offeredFailed.map(f => f.liveMk);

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
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
              Kartu Rencana <span className="text-teal-600">Studi</span>
            </h1>
            <p className="text-lg text-slate-500 font-medium mt-2">Lihat dan ajukan rencana studi semester Anda</p>
            {tahunAkademikAktif && formData.semester && (
              <p className="text-sm text-slate-500 mt-1">
                {tahunAkademikAktif} • Semester {formData.semester === 'ganjil' ? 'Ganjil' : 'Genap'}
                {semesterInfo && ` — Periode: ${semesterInfo.periodeMulai} s.d. ${semesterInfo.periodeAkhir}`}
              </p>
            )}
          </div>
          {isKrsOpen ? (
            <button
              onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-semibold rounded-lg hover:from-teal-600 hover:to-cyan-600 transition-all"
            >
              <Plus className="h-5 w-5" />
              Ajukan KRS
            </button>
          ) : (
            <div className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-700 font-semibold rounded-lg border border-rose-200">
              <AlertCircle className="h-5 w-5" />
              Masa Pengisian KRS Ditutup
            </div>
          )}
        </div>

        {!isKrsOpen && (
          <div className="mb-6 rounded-lg bg-orange-50 border border-orange-200 p-4 shadow-sm flex items-start gap-4">
            <div className="bg-orange-100 p-2 rounded-full mt-0.5">
              <AlertCircle className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <h3 className="text-orange-900 font-semibold text-sm">Informasi KRS</h3>
              <p className="text-orange-800 text-sm mt-1">Saat ini jadwal pengisian Kartu Rencana Studi (KRS) sedang ditutup. Anda hanya dapat melihat histori pengajuan KRS Anda. Silakan hubungi bagian BAAK jika dirasa ada kekeliruan jadwal kalender akademik.</p>
            </div>
          </div>
        )}

        {/* Form pengajuan */}
        {(showForm && isKrsOpen) && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Form Pengajuan KRS</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Tahun Akademik</label>
                <input
                  type="text"
                  value={formData.tahunAkademik}
                  disabled
                  placeholder="Contoh: 2024/2025"
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 bg-slate-100 text-slate-500 cursor-not-allowed focus:outline-none"
                />
                {formData.tahunAkademik && (
                  <p className="text-xs text-slate-500 mt-1">Berdasarkan pengaturan KRS aktif: {formData.tahunAkademik}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Semester</label>
                <select
                  value={formData.semester}
                  disabled
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 bg-slate-100 text-slate-500 cursor-not-allowed focus:outline-none"
                >
                  <option value="ganjil">Ganjil</option>
                  <option value="genap">Genap</option>
                </select>
              </div>
            </div>
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-slate-700">Pilih Mata Kuliah</label>
                <div className="flex bg-slate-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setActiveTab('reguler')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${activeTab === 'reguler' ? 'bg-white text-teal-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    Reguler
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('mengulang')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-all flex items-center gap-1 ${activeTab === 'mengulang' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    Mengulang
                    {offeredFailed.length > 0 && (
                      <span className="flex h-2 w-2 rounded-full bg-orange-500 animate-pulse"></span>
                    )}
                  </button>
                </div>
              </div>

              {!formData.tahunAkademik || !formData.semester ? (
                <div className="p-4 rounded-lg border border-blue-200 bg-blue-50">
                  <p className="text-sm text-blue-800">
                    <strong>Isi Tahun Akademik dan Semester terlebih dahulu</strong>
                    <br />
                    Setelah diisi, daftar mata kuliah yang tersedia akan muncul.
                  </p>
                </div>
              ) : displayedMatakuliah.length === 0 ? (
                <div className="p-4 rounded-lg border border-yellow-200 bg-yellow-50">
                  <p className="text-sm text-yellow-800">
                    {activeTab === 'mengulang' ? (
                      <>
                        <strong>Tidak ada beban mata kuliah mengulang.</strong>
                        <br />
                        Mata kuliah yang pernah Anda ambil dengan nilai kurang (D/E) tidak tersedia untuk diambil kembali pada jadwal semester ini.
                      </>
                    ) : (
                      <>
                        <strong>Belum ada mata kuliah yang ditawarkan.</strong>
                        <br />
                        Saat ini belum ada mata kuliah atau jadwal kuliah yang tersedia untuk Anda pada semester ini.
                        Silakan hubungi bagian Administrasi Akademik (BAAK).
                      </>
                    )}
                  </p>
                </div>
              ) : (
                <div className="max-h-[500px] overflow-y-auto border border-slate-300 rounded-lg p-3 space-y-4">
                  {displayedMatakuliah.map((mk) => {
                    const isFailedCourse = failedCourses.some(fc => (fc.matakuliah?.id || fc.matakuliah) === mk.id);
                    const jadwals = mk.jadwals || [];

                    return (
                      <div key={mk.id} className="border border-slate-200 rounded-lg overflow-hidden">
                        <div className="bg-slate-50 p-3 flex justify-between items-start border-b border-slate-200">
                          <div>
                            <p className="font-semibold text-slate-900">{mk.nama}</p>
                            <p className="text-xs text-slate-500 font-mono mt-0.5">{mk.kode} • {mk.sks} SKS • Semester {mk.semester || '-'}</p>
                          </div>
                          {isFailedCourse && (
                            <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-[10px] font-bold rounded-full uppercase tracking-wider border border-orange-200 mt-1">
                              Perbaikan Nilai
                            </span>
                          )}
                        </div>
                        <div className="p-2 bg-white">
                          {jadwals.length === 0 ? (
                            <p className="text-xs text-slate-500 p-2 italic">Tidak ada jadwal kelas tersedia.</p>
                          ) : (
                            <div className="space-y-2">
                              {jadwals.map((j: any) => {
                                const isChecked = formData.jadwalIds.includes(j.id);
                                const isPenuh = j.terisi >= (j.kapasitas || 40);
                                const dosenName = typeof j.dosen === 'object' ? (j.dosen?.nama) : 'TBD';

                                return (
                                  <label key={j.id} className={`flex items-start gap-3 p-3 border rounded-lg transition-all ${isChecked ? 'bg-teal-50 border-teal-200' : 'hover:bg-slate-50 border-slate-200'} ${isPenuh && !isChecked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                                    <input
                                      type="checkbox"
                                      disabled={isPenuh && !isChecked}
                                      checked={isChecked}
                                      onChange={(e) => {
                                        if (e.target.checked) {
                                          // Hanya satu jadwal per matakuliah yang bisa dipilih di frontend
                                          // Filter out pilihan jadwal lain untuk mk ini
                                          const otherJadwalsForThisMk = jadwals.map((jx: any) => jx.id).filter((jid: any) => jid !== j.id);
                                          let updatedJadwals = formData.jadwalIds.filter(id => !otherJadwalsForThisMk.includes(id));

                                          setFormData({
                                            ...formData,
                                            jadwalIds: [...updatedJadwals, j.id]
                                          });
                                        } else {
                                          setFormData({
                                            ...formData,
                                            jadwalIds: formData.jadwalIds.filter((id) => id !== j.id)
                                          });
                                        }
                                      }}
                                      className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 mt-0.5"
                                    />
                                    <div className="flex-1 text-sm">
                                      <div className="flex justify-between items-center mb-1">
                                        <div className="flex items-center gap-2">
                                          <p className="font-semibold text-slate-800">Kelas {j.kelas || '-'}</p>
                                          {j.sesi && (
                                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                                              (j.sesi === 'sesi_2' || j.sesi === '2') ? 'bg-purple-50 text-purple-700 border-purple-200' : j.sesi === 'penuh' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-sky-50 text-sky-700 border-sky-200'
                                            }`}>
                                              {(j.sesi === 'sesi_2' || j.sesi === '2') ? 'Sesi 2' : j.sesi === 'penuh' ? 'Penuh' : 'Sesi 1'}
                                            </span>
                                          )}
                                        </div>
                                        <span className={`text-xs px-2 py-0.5 rounded-full ${isPenuh ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                          {isPenuh ? 'Penuh' : `Sisa ${Math.max(0, (j.kapasitas || 40) - (j.terisi || 0))} kursi`}
                                        </span>
                                      </div>
                                      <p className="text-slate-600">Dosen: {dosenName}</p>
                                      <p className="text-slate-500 text-xs mt-1 capitalize">{j.hari || '-'}, {j.jamMulai ? j.jamMulai.substring(0, 5) : '-'} - {j.jamSelesai ? j.jamSelesai.substring(0, 5) : '-'} • Ruang: {j.ruangan || 'TBA'}</p>
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="flex gap-3 mt-4">
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="px-4 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-semibold rounded-lg hover:from-teal-600 hover:to-cyan-600 transition-all disabled:opacity-50"
              >
                {submitting ? 'Memproses...' : 'Ajukan KRS'}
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
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">Mata Kuliah / Kelas</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">Dosen & Waktu</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">Tgl Pengajuan</th>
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
                        {krs.jadwal && typeof krs.jadwal === 'object' && (
                          <div className="mt-1 pt-1 border-t border-slate-100 flex items-center gap-1.5 flex-wrap">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-800">
                              Kelas: {(krs.jadwal as any).kelas || '-'}
                            </span>
                            {(krs.jadwal as any).sesi && (
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
                                ((krs.jadwal as any).sesi === 'sesi_2' || (krs.jadwal as any).sesi === '2') ? 'bg-purple-50 text-purple-700 border-purple-200' : (krs.jadwal as any).sesi === 'penuh' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-sky-50 text-sky-700 border-sky-200'
                              }`}>
                                {((krs.jadwal as any).sesi === 'sesi_2' || (krs.jadwal as any).sesi === '2') ? 'Sesi 2' : (krs.jadwal as any).sesi === 'penuh' ? 'Penuh' : 'Sesi 1'}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {krs.jadwal && typeof krs.jadwal === 'object' ? (
                          <div className="text-sm">
                            <p className="text-slate-800 font-medium">
                              {typeof (krs.jadwal as any).dosen === 'object' && (krs.jadwal as any).dosen ? ((krs.jadwal as any).dosen?.nama) : 'TBD'}
                            </p>
                            <p className="text-slate-500 text-xs mt-0.5 capitalize">
                              {(krs.jadwal as any).hari || '-'}, {((krs.jadwal as any).jamMulai || '').substring(0, 5)} - {((krs.jadwal as any).jamSelesai || '').substring(0, 5)}
                            </p>
                            <p className="text-slate-500 text-xs mt-0.5">
                              Ruang: {(krs.jadwal as any).ruangan || 'TBA'}
                            </p>
                          </div>
                        ) : (
                          <span className="text-sm text-slate-400 italic">Data jadwal tidak tersedia</span>
                        )}
                        <p className="text-xs text-slate-400 mt-2">{krs.tahunAkademik} / {krs.semester}</p>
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
