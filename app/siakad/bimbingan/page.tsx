'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getBimbinganByMahasiswa, getStrapiMediaUrl, getAcademicInfo, createBimbingan } from '../lib/api';
import { BookMarked, Calendar, User, MessageSquare, Info, ShieldCheck, Printer, Loader2, Plus, X, Tag, FileText, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { showToast } from '../components/Toast';

const TOPIK_LABELS: Record<string, string> = {
  krs: 'KRS',
  skripsi: 'Skripsi',
  pkl: 'PKL / Magang',
  konsultasi_umum: 'Konsultasi Umum',
  lainnya: 'Lainnya'
};

const STATUS_COLORS: Record<string, string> = {
  menunggu: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  dibaca: 'bg-blue-100 text-blue-800 border-blue-200',
  revisi: 'bg-red-100 text-red-800 border-red-200',
  disetujui: 'bg-green-100 text-green-800 border-green-200',
  selesai: 'bg-slate-100 text-slate-800 border-slate-200'
};

export default function BimbinganMahasiswaPage() {
  const { user, token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [academicInfo, setAcademicInfo] = useState<any>(null);
  const [printing, setPrinting] = useState(false);
  const [mahasiswaData, setMahasiswaData] = useState<any>(null);

  // Form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    topikBimbingan: 'konsultasi_umum',
    subjek: '',
    catatan: '',
  });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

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
      setMahasiswaData(mhs);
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

  useEffect(() => {
    if (token) {
      getAcademicInfo(token).then((res) => {
        if (res.data) setAcademicInfo(res.data);
      });
    }
  }, [token]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      const validFiles = newFiles.filter(f => f.size <= 5 * 1024 * 1024); // 5MB limit
      if (validFiles.length < newFiles.length) {
        showToast('Beberapa file terabaikan karena lebih dari 5MB', 'error');
      }
      setSelectedFiles(prev => [...prev, ...validFiles].slice(0, 3)); // Max 3 files
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !mahasiswaData || !form.subjek.trim() || !form.catatan.trim()) {
      showToast('Subjek dan Pesan wajib diisi', 'error');
      return;
    }

    const dosenWaliId = mahasiswaData.dosenWali?.id || mahasiswaData.dosenWali;
    if (!dosenWaliId) {
      showToast('Anda belum memiliki Dosen Wali. Hubungi Admin.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      let fileIds: number[] = [];

      // Upload files if any
      if (selectedFiles.length > 0) {
        for (const file of selectedFiles) {
          try {
            const uploaded = await import('../lib/api').then(m => m.uploadFile(file, token));
            if (Array.isArray(uploaded) && uploaded.length > 0) {
              fileIds.push(uploaded[0].id);
            } else if (uploaded && uploaded.id) {
              fileIds.push(uploaded.id);
            }
          } catch (fileErr: any) {
            showToast(`Gagal upload file ${file.name}: ${fileErr.message}`, 'error');
          }
        }
      }

      await createBimbingan(token, {
        dosenId: dosenWaliId,
        mahasiswaId: mahasiswaData.id,
        tanggal: new Date().toISOString().split('T')[0],
        topikBimbingan: form.topikBimbingan,
        subjek: form.subjek,
        catatan: form.catatan,
        fileLampiran: fileIds.length > 0 ? fileIds : undefined
      });

      showToast('Pengajuan bimbingan berhasil dikirim', 'success');
      setIsModalOpen(false);
      setForm({ topikBimbingan: 'konsultasi_umum', subjek: '', catatan: '' });
      setSelectedFiles([]);
      loadData(); // Refresh list
    } catch (error: any) {
      showToast(error?.message || 'Gagal mengirim pengajuan', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrint = () => {
    // ... Implementasi print disederhanakan untuk contoh
    if (!mahasiswaData || list.length === 0) {
      showToast('Tidak ada data bimbingan untuk dicetak', 'error');
      return;
    }
    setPrinting(true);
    // Print Logic (Retained from original roughly)
    setTimeout(() => {
      window.print();
      setPrinting(false);
    }, 1000);
  };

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
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-500 font-medium animate-pulse">Memuat data bimbingan...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 print:p-0 print:max-w-none">
      <div className="mb-10 text-center md:text-left flex flex-col md:flex-row md:items-center justify-between gap-6 print:hidden">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Bimbingan <span className="text-teal-600">Akademik</span>
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl">
            Ajukan sesi bimbingan, pantau respons, dan kelola riwayat akademik Anda bersama Dosen Wali.
          </p>
        </div>

        <div className="flex gap-3 justify-center print:hidden">
          {list.length > 0 && (
            <button
              onClick={handlePrint}
              disabled={printing}
              className="group relative inline-flex items-center justify-center gap-2 px-5 py-3 bg-white border border-slate-200 text-slate-700 rounded-xl shadow-sm hover:bg-slate-50 disabled:opacity-50 shrink-0"
            >
              {printing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Printer className="h-5 w-5" />}
              <span className="font-semibold hidden sm:inline">Cetak</span>
            </button>
          )}
          <button
            onClick={() => setIsModalOpen(true)}
            className="group relative inline-flex items-center gap-2 px-6 py-3 bg-teal-600 text-white rounded-xl shadow-lg shadow-teal-200 hover:bg-teal-700 active:scale-95 transition-all"
          >
            <Plus className="h-5 w-5" />
            <span className="font-semibold">Ajukan Bimbingan</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="mb-8 p-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 shadow-sm print:hidden">
          <Info className="h-6 w-6 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-amber-800 font-medium">{errorMessage}</div>
        </div>
      )}

      {/* Info Card - Dosen Wali */}
      {mahasiswaData?.dosenWali && (
        <div className="bg-gradient-to-br from-teal-500 to-cyan-600 rounded-3xl p-6 mb-10 text-white shadow-xl shadow-teal-100 flex flex-col md:flex-row items-center justify-between gap-6 print:hidden">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 overflow-hidden">
              {mahasiswaData.dosenWali.foto ? (
                <img src={getStrapiMediaUrl(mahasiswaData.dosenWali.foto)} alt="Dosen" className="w-full h-full object-cover" />
              ) : (
                <ShieldCheck className="h-8 w-8 text-white" />
              )}
            </div>
            <div>
              <p className="text-teal-50 font-semibold uppercase tracking-wider text-xs">Dosen Pembimbing Akademik</p>
              <h2 className="text-xl font-bold">{getNamaDosen(mahasiswaData.dosenWali)}</h2>
            </div>
          </div>
          <div className="px-5 py-2.5 bg-white/20 backdrop-blur-md rounded-xl border border-white/30 text-sm font-bold">
            {list.length} Total Pengajuan
          </div>
        </div>
      )}

      {list.length === 0 && !errorMessage ? (
        <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 p-20 text-center flex flex-col items-center">
          <div className="w-24 h-24 rounded-full bg-slate-50 flex items-center justify-center mb-8">
            <BookMarked className="h-12 w-12 text-slate-300" />
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mb-2">Belum Ada Pengajuan</h3>
          <p className="text-slate-500 max-w-sm mb-6 text-lg">
            Mulai ajukan konsultasi, draf skripsi, atau pertanyaan seputar KRS ke Dosen Wali Anda.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-6 py-3 bg-teal-50 text-teal-700 font-bold rounded-xl hover:bg-teal-100 transition-colors"
          >
            Buat Pengajuan Perdana
          </button>
        </div>
      ) : list.length > 0 ? (
        <div className="space-y-6 relative print:hidden">
          <div className="absolute left-6 md:left-8 top-8 bottom-8 w-0.5 bg-slate-100 hidden sm:block print:hidden" />

          {list.map((b, idx) => {
            const statusType = b.statusPengajuan || 'menunggu';
            const isMenunggu = statusType === 'menunggu' || statusType === 'dibaca';

            return (
              <div
                key={b.id}
                className="relative pl-0 sm:pl-16 group animate-in fade-in slide-in-from-bottom-5 duration-500 print:pl-0 print:mb-8 print:break-inside-avoid"
                style={{ animationDelay: `${idx * 100}ms` }}
              >
                <div className={`absolute left-6 md:left-8 top-10 -ml-1.5 w-3 h-3 rounded-full border-4 ring-4 ring-white hidden sm:block print:hidden ${isMenunggu ? 'bg-yellow-500 border-yellow-50' : 'bg-teal-500 border-teal-50'
                  }`} />

                <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 print:shadow-none print:border-slate-300 print:rounded-2xl print:p-6 print:hover-none print:-translate-y-0">

                  {/* Header Item */}
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-xs font-bold uppercase tracking-wider rounded-lg flex items-center gap-1.5">
                          <Tag className="h-3 w-3" />
                          {TOPIK_LABELS[b.topikBimbingan || 'konsultasi_umum']}
                        </span>
                        <span className={`px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-lg border flex items-center gap-1.5 ${STATUS_COLORS[statusType] || STATUS_COLORS['menunggu']}`}>
                          {statusType === 'menunggu' && <Clock className="h-3 w-3" />}
                          {statusType === 'revisi' && <AlertCircle className="h-3 w-3" />}
                          {statusType === 'disetujui' && <CheckCircle2 className="h-3 w-3" />}
                          {statusType}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 leading-tight">
                        {b.subjek || 'Konsultasi Akademik'}
                      </h3>
                      <div className="flex items-center gap-2 text-slate-500 text-sm mt-2 font-medium">
                        <Calendar className="h-4 w-4" />
                        Diajukan: {formatDate(b.tanggal || b.createdAt)}
                      </div>
                    </div>
                  </div>

                  {/* Body Isi Surat */}
                  <div className="space-y-4">
                    {/* Pesan Mahasiswa */}
                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 print:bg-white print:border-slate-200 print:rounded-xl">
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">Pesan Anda</p>
                      <p className="text-slate-700 leading-relaxed font-medium whitespace-pre-wrap">
                        {b.catatan}
                      </p>
                      {b.fileLampiran?.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap gap-2 print:hidden">
                          {b.fileLampiran.map((file: any) => (
                            <a
                              key={file.id}
                              href={getStrapiMediaUrl(file.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-teal-600 hover:bg-teal-50 transition-colors"
                            >
                              <FileText className="h-4 w-4" />
                              <span className="max-w-[150px] truncate">{file.name}</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Balasan Dosen */}
                    {(b.balasanDosen || (b.fileBalasan && b.fileBalasan.length > 0)) ? (
                      <div className="bg-teal-50/50 rounded-2xl p-5 border border-teal-100 relative overflow-hidden print:bg-white print:border-slate-200 print:rounded-xl print:overflow-visible">
                        <div className="absolute top-0 left-0 w-1 h-full bg-teal-400 print:hidden" />
                        <div className="flex items-center gap-3 mb-3">
                          {b.dosen?.foto ? (
                            <img src={getStrapiMediaUrl(b.dosen.foto)} alt="Dosen" className="w-8 h-8 rounded-full object-cover print:hidden" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center print:hidden"><User className="h-4 w-4 text-teal-600" /></div>
                          )}
                          <p className="text-sm font-bold text-teal-800 uppercase tracking-wide print:text-slate-800">
                            Tanggapan {getNamaDosen(b.dosen)}
                          </p>
                        </div>
                        {b.balasanDosen && (
                          <p className="text-slate-800 leading-relaxed font-medium whitespace-pre-wrap pl-11 mb-2 print:pl-0">
                            {b.balasanDosen}
                          </p>
                        )}
                        {b.fileBalasan?.length > 0 && (
                          <div className="mt-4 pt-4 border-t border-teal-200/50 flex flex-wrap gap-2 pl-11 print:hidden">
                            {b.fileBalasan.map((file: any) => (
                              <a
                                key={file.id}
                                href={getStrapiMediaUrl(file.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-teal-200 rounded-lg text-sm text-teal-700 hover:bg-teal-50 transition-colors shadow-sm"
                              >
                                <FileText className="h-4 w-4" />
                                <span className="max-w-[150px] truncate">{file.name}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 pl-2 opacity-50">
                        <Clock className="h-4 w-4 text-slate-400" />
                        <p className="text-sm italic text-slate-400">Belum ada tanggapan dari dosen wali.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Print Only View: Formal Table */}
      <div className="hidden print:block bg-white w-full text-slate-900 mt-0">
        {/* Formal Header Section */}
        <div className="flex items-center gap-6 border-b-4 border-double border-slate-900 pb-4 mb-6 mx-4">
          <img
            src={academicInfo?.logoUrl ? getStrapiMediaUrl(academicInfo.logoUrl) : "/Universitas_Saintek_Muhammadiyah.png"}
            alt="Logo"
            className="w-20 h-20 object-contain"
          />
          <div className="flex-1 text-center pr-20">
            <h2 className="text-xl font-bold uppercase leading-tight text-slate-900 mt-2">{academicInfo?.namaKampus || 'UNIVERSITAS SAINTEK MUHAMMADIYAH'}</h2>
            <h3 className="text-lg font-bold uppercase leading-tight text-slate-800">Riwayat Bimbingan Akademik</h3>
            <div className="text-[10px] mt-1 font-sans text-slate-600 leading-normal">
              <p>{academicInfo?.alamat}</p>
              <p>Telp: {academicInfo?.telepon} | Website: {academicInfo?.website} | Email: {academicInfo?.email}</p>
            </div>
          </div>
        </div>

        <div className="mb-6 px-4 text-sm mt-4">
          <table className="w-full">
            <tbody>
              <tr>
                <td className="w-[18%] font-semibold py-1">Nama Mahasiswa</td>
                <td className="w-[32%] py-1">: {mahasiswaData?.nama}</td>
                <td className="w-[18%] font-semibold py-1">Nama Dosen Wali</td>
                <td className="w-[32%] py-1">: {mahasiswaData?.dosenWali ? getNamaDosen(mahasiswaData.dosenWali) : '-'}</td>
              </tr>
              <tr>
                <td className="w-[18%] font-semibold py-1">NIM</td>
                <td className="w-[32%] py-1">: {mahasiswaData?.nim}</td>
                <td className="w-[18%] font-semibold py-1">NIDN</td>
                <td className="w-[32%] py-1">: {mahasiswaData?.dosenWali?.nidn || '-'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="px-4">
          <table className="w-full text-sm border-collapse border border-slate-800">
            <thead className="bg-slate-100">
              <tr className="text-left text-slate-900 border-b border-slate-800">
                <th className="py-2.5 px-3 border-r border-slate-800 w-[5%] text-center">No</th>
                <th className="py-2.5 px-3 border-r border-slate-800 w-[15%]">Tanggal</th>
                <th className="py-2.5 px-3 border-r border-slate-800 w-[25%]">Subjek / Topik</th>
                <th className="py-2.5 px-3 border-r border-slate-800 w-[40%]">Pesan & Balasan</th>
                <th className="py-2.5 px-3 border-slate-800 text-center w-[15%]">Status</th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-5 italic text-slate-500">Tidak ada data bimbingan</td>
                </tr>
              ) : (
                list.map((b, idx) => (
                  <tr key={`print-${b.id}`} className="border-b border-slate-800 break-inside-avoid">
                    <td className="py-3 px-3 border-r border-slate-800 text-center align-top">{idx + 1}</td>
                    <td className="py-3 px-3 border-r border-slate-800 align-top whitespace-nowrap">{formatDate(b.tanggal || b.createdAt)}</td>
                    <td className="py-3 px-3 border-r border-slate-800 align-top">
                      <div className="text-[10px] uppercase font-bold text-slate-600 tracking-wider mb-1">{TOPIK_LABELS[b.topikBimbingan || 'konsultasi_umum']}</div>
                      <div className="font-semibold text-slate-900">{b.subjek}</div>
                    </td>
                    <td className="py-3 px-3 border-r border-slate-800 align-top">
                      <div className="mb-2">
                        <span className="font-bold text-[10px] text-slate-500 uppercase">PESAN SAYA:</span> <br />
                        <span className="whitespace-pre-wrap">{b.catatan}</span>
                      </div>
                      <div className="pt-2 border-t border-slate-200">
                        <span className="font-bold text-[10px] text-slate-500 uppercase">BALASAN DOSEN:</span> <br />
                        <span className="whitespace-pre-wrap italic">{b.balasanDosen || 'Belum ada tanggapan'}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 border-slate-800 text-center align-top uppercase text-xs font-bold">{b.statusPengajuan}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-10 mt-12 px-10 pb-10 text-sm">
          <div className="text-center"></div>
          <div className="text-center">
            <p>{academicInfo?.kota || 'Kota'}, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <p className="font-semibold mb-2 mt-1">Dicetak Oleh,</p>
            <div className="h-24 flex items-center justify-center mb-2">
              <div className="h-24" />
            </div>
            <p className="font-bold underline uppercase">{mahasiswaData?.nama || '__________________________'}</p>
            <p>NIM. {mahasiswaData?.nim || '....................................'}</p>
          </div>
        </div>
      </div>

      {/* Modal Buat Pengajuan */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300 my-auto">
            <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between sticky top-0 z-10">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">Buat Pengajuan Bimbingan</h2>
                <p className="text-sm text-slate-500 mt-1">Sampaikan pesan atau draf dokumen ke dosen wali Anda.</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Topik Bimbingan</label>
                  <select
                    value={form.topikBimbingan}
                    onChange={(e) => setForm(f => ({ ...f, topikBimbingan: e.target.value }))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 font-medium"
                  >
                    {Object.entries(TOPIK_LABELS).map(([val, label]) => (
                      <option key={val} value={val}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Subjek / Judul</label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    placeholder="Contoh: Revisi Bab 1 Skripsi"
                    value={form.subjek}
                    onChange={(e) => setForm(f => ({ ...f, subjek: e.target.value }))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Pesan / Penjelasan Singkat</label>
                <textarea
                  required
                  rows={5}
                  value={form.catatan}
                  onChange={(e) => setForm(f => ({ ...f, catatan: e.target.value }))}
                  placeholder="Ceritakan detail masalah atau hal yang ingin dikonsultasikan..."
                  className="w-full px-4 py-4 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 transition-colors resize-none font-medium"
                />
              </div>

              <div className="p-5 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 text-center relative">
                <div className="w-12 h-12 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <FileText className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-slate-700">Lampirkan File (Opsional)</p>
                <p className="text-xs text-slate-500 mt-1 mb-3">Upload PDF atau Gambar (Maks 5MB)</p>

                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  title="Pilih file lampiran"
                />

                <button type="button" className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-50 pointer-events-none">
                  Pilih File...
                </button>
              </div>

              {selectedFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-500 uppercase">File Terpilih ({selectedFiles.length}/3):</p>
                  <div className="flex flex-col gap-2">
                    {selectedFiles.map((file, idx) => (
                      <div key={idx} className="flex items-center justify-between px-3 py-2 bg-white border border-slate-200 rounded-lg">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <FileText className="h-4 w-4 text-teal-600 shrink-0" />
                          <span className="text-sm text-slate-700 truncate">{file.name}</span>
                          <span className="text-xs text-slate-400 shrink-0">({(file.size / 1024 / 1024).toFixed(1)} MB)</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          className="p-1 text-slate-400 hover:text-red-500 rounded-md hover:bg-red-50 ml-2"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 flex gap-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-4 rounded-2xl font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-4 bg-teal-600 text-white rounded-2xl font-bold shadow-lg shadow-teal-100 hover:bg-teal-700 disabled:opacity-50 transition-all"
                >
                  {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
                  Kirim Pengajuan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
