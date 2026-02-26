'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getMahasiswaWali, getBimbinganByDosen, updateBimbingan, deleteBimbingan, getStrapiMediaUrl, getAcademicInfo, uploadFile } from '../../lib/api';
import { BookMarked, Calendar, User, Search, Trash2, Pencil, X, CheckCircle2, MessageSquare, Filter, Printer, Loader2, Tag, FileText, Clock, AlertCircle } from 'lucide-react';
import { showToast } from '../../components/Toast';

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

export default function DosenBimbinganPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [mahasiswaWaliList, setMahasiswaWaliList] = useState<any[]>([]);
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterMahasiswaId, setFilterMahasiswaId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  // Modal Respond
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeItem, setActiveItem] = useState<any>(null);

  const [form, setForm] = useState({
    balasanDosen: '',
    statusPengajuan: 'menunggu'
  });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [existingFiles, setExistingFiles] = useState<any[]>([]);

  const [academicInfo, setAcademicInfo] = useState<any>(null);
  const [printing, setPrinting] = useState(false);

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

  useEffect(() => {
    if (token) {
      getAcademicInfo(token).then((res) => {
        if (res.data) setAcademicInfo(res.data);
      });
    }
  }, [token]);

  const handlePrint = () => {
    if (!dosen || filteredAndSearchedList.length === 0) {
      showToast('Tidak ada data bimbingan untuk dicetak', 'error');
      return;
    }
    setPrinting(true);
    setTimeout(() => {
      window.print();
      setPrinting(false);
    }, 1000);
  };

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

  const removeExistingFile = (idToRemove: number) => {
    setExistingFiles(prev => prev.filter(f => f.id !== idToRemove));
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeItem) return;

    setSubmitting(true);
    try {
      let fileIds: number[] = existingFiles.map((f: any) => f.id);

      // Upload new files if any
      if (selectedFiles.length > 0) {
        for (const file of selectedFiles) {
          try {
            const uploaded = await uploadFile(file, token);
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

      await updateBimbingan(token, activeItem.id, {
        balasanDosen: form.balasanDosen,
        statusPengajuan: form.statusPengajuan,
        fileBalasan: fileIds.length > 0 ? fileIds : undefined
      });
      showToast('Tanggapan berhasil dikirim', 'success');
      closeModal();
      loadData();
    } catch (error: any) {
      showToast(error?.message || 'Gagal menyimpan tanggapan', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!token || !window.confirm('Hapus riwayat pengajuan ini?')) return;
    try {
      await deleteBimbingan(token, id);
      showToast('Riwayat dihapus', 'success');
      loadData();
    } catch (error: any) {
      showToast(error?.message || 'Gagal menghapus', 'error');
    }
  };

  const openModal = async (item: any) => {
    setActiveItem(item);
    setForm({
      balasanDosen: item.balasanDosen || '',
      statusPengajuan: item.statusPengajuan || 'menunggu',
    });
    setExistingFiles(item.fileBalasan || []);
    setSelectedFiles([]);
    setShowModal(true);

    // Auto-update status to "dibaca" if it's currently "menunggu"
    if (item.statusPengajuan === 'menunggu' && token) {
      try {
        await updateBimbingan(token, item.id, { statusPengajuan: 'dibaca' });
        // Optionally trigger soft silent fetch here if needed, or rely on next manual refresh
      } catch (e) {
        // Silent ignore
      }
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setActiveItem(null);
    setExistingFiles([]);
    setSelectedFiles([]);
  };

  const formatDate = (d: string) => {
    try {
      return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch {
      return d;
    }
  };

  const filteredAndSearchedList = useMemo(() => {
    return list.filter(item => {
      const studentName = (item.mahasiswa?.nama || '').toLowerCase();
      const studentNim = (item.mahasiswa?.nim || '').toLowerCase();
      const subjectText = (item.subjek || '').toLowerCase();
      const content = (item.catatan || '').toLowerCase();
      const query = searchQuery.toLowerCase();

      const matchSearch = studentName.includes(query) || studentNim.includes(query) || subjectText.includes(query) || content.includes(query);
      const matchStatus = filterStatus ? item.statusPengajuan === filterStatus : true;

      return matchSearch && matchStatus;
    });
  }, [list, searchQuery, filterStatus]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-medium animate-pulse">Memuat data pengajuan mahasiswa...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 print:p-0 print:max-w-none">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 print:hidden">
        <div className="space-y-1">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
            Inbox <span className="text-teal-600">Bimbingan</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium">
            Tinjau dan berikan tanggapan untuk pengajuan bimbingan dari mahasiswa perwalian Anda.
          </p>
        </div>
        <div className="flex gap-3 print:hidden">
          <button
            onClick={handlePrint}
            disabled={printing || filteredAndSearchedList.length === 0}
            className="group relative inline-flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-700 rounded-xl shadow-sm overflow-hidden transition-all hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50"
          >
            {printing ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Printer className="h-5 w-5" />
            )}
            <span className="font-semibold">Cetak Laporan</span>
          </button>
        </div>
      </div>

      {/* Filters & Search section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 print:hidden">
        <div className="lg:col-span-2 relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Cari nama, NIM, atau isi pengajuan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-11 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all shadow-sm"
          />
        </div>

        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <User className="h-5 w-5 text-slate-400" />
          </div>
          <select
            value={filterMahasiswaId}
            onChange={(e) => setFilterMahasiswaId(e.target.value)}
            className="block w-full pl-11 pr-10 py-3.5 bg-white border border-slate-200 rounded-2xl text-slate-900 appearance-none focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all shadow-sm"
          >
            <option value="">Semua Mahasiswa</option>
            {mahasiswaWaliList.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nim} - {m.nama}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
            <Filter className="h-4 w-4 text-slate-400" />
          </div>
        </div>

        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <AlertCircle className="h-5 w-5 text-slate-400" />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="block w-full pl-11 pr-10 py-3.5 bg-white border border-slate-200 rounded-2xl text-slate-900 appearance-none focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all shadow-sm"
          >
            <option value="">Semua Status</option>
            <option value="menunggu">Menunggu</option>
            <option value="dibaca">Dibaca</option>
            <option value="revisi">Revisi</option>
            <option value="disetujui">Disetujui</option>
            <option value="selesai">Selesai</option>
          </select>
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
            <Filter className="h-4 w-4 text-slate-400" />
          </div>
        </div>
      </div>

      {/* List results */}
      {filteredAndSearchedList.length === 0 ? (
        <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 p-20 text-center flex flex-col items-center">
          <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center mb-6">
            <BookMarked className="h-10 w-10 text-slate-300" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Tidak Ada Kotak Masuk</h3>
          <p className="text-slate-500 max-w-sm mb-8">
            {searchQuery || filterStatus ? `Tidak ada hasil untuk pencarian yang dipilih.` : 'Belum ada mahasiswa yang mengajukan bimbingan.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6 print:hidden border-slate-200">
          {filteredAndSearchedList.map((b) => {
            const statusType = b.statusPengajuan || 'menunggu';
            const isMenunggu = statusType === 'menunggu';

            return (
              <div
                key={b.id}
                className={`flex flex-col bg-white rounded-3xl border overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${isMenunggu ? 'border-teal-300 ring-2 ring-teal-50' : 'border-slate-200'} print:shadow-none print:border-slate-300 print:rounded-2xl print:break-inside-avoid print:hover:-translate-y-0`}
              >
                <div className="p-6 flex-1 print:p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-600 shadow-inner overflow-hidden border border-teal-100 shrink-0 print:hidden">
                        {b.mahasiswa?.foto ? (
                          <img
                            src={getStrapiMediaUrl(b.mahasiswa.foto)}
                            alt={b.mahasiswa.nama}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="h-6 w-6" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 line-clamp-1">{b.mahasiswa?.nama || b.mahasiswa?.nim}</h4>
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDate(b.tanggal || b.createdAt)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider rounded-md border flex items-center gap-1">
                        {TOPIK_LABELS[b.topikBimbingan || 'konsultasi_umum']}
                      </span>
                      <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md border flex items-center gap-1 ${STATUS_COLORS[statusType] || STATUS_COLORS['menunggu']}`}>
                        {statusType}
                      </span>
                    </div>
                    <h5 className="font-bold text-slate-800 text-lg line-clamp-2 leading-tight">
                      {b.subjek || 'Topik tidak disebutkan'}
                    </h5>
                  </div>

                  <div className="relative mt-4">
                    <div className="absolute -left-3 top-0 w-1 h-full bg-slate-100 rounded-full" />
                    <p className="text-slate-600 leading-relaxed italic text-sm line-clamp-3 pl-2">
                      &ldquo;{b.catatan}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between print:hidden">
                  <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                    {b.fileLampiran && b.fileLampiran.length > 0 ? (
                      <><FileText className="h-3.5 w-3.5 text-teal-500" /> {b.fileLampiran.length} Lampiran</>
                    ) : (
                      "0 Lampiran"
                    )}
                  </span>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDelete(b.id)}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                      title="Hapus"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => openModal(b)}
                      className="px-4 py-2 bg-teal-600 text-white font-bold rounded-xl text-sm hover:bg-teal-700 transition-colors shadow-sm shadow-teal-200"
                    >
                      Tanggapi
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
            <h3 className="text-lg font-bold uppercase leading-tight text-slate-800">Laporan Riwayat Bimbingan Akademik / Perwalian</h3>
            <div className="text-[10px] mt-1 font-sans text-slate-600 leading-normal">
              <p>{academicInfo?.alamat}</p>
              <p>Telp: {academicInfo?.telepon} | Website: {academicInfo?.website} | Email: {academicInfo?.email}</p>
            </div>
          </div>
        </div>

        <div className="mb-6 px-4 text-sm mt-4">
          <table className="w-1/2">
            <tbody>
              <tr><td className="w-36 font-semibold py-1">Nama Dosen Wali</td><td>: {dosen?.nama}</td></tr>
              <tr><td className="w-36 font-semibold py-1">NIDN</td><td>: {dosen?.nidn || '-'}</td></tr>
            </tbody>
          </table>
        </div>

        <div className="px-4">
          <table className="w-full text-sm border-collapse border border-slate-800">
            <thead className="bg-slate-100">
              <tr className="text-left text-slate-900 border-b border-slate-800">
                <th className="py-2.5 px-3 border-r border-slate-800 w-[5%] text-center">No</th>
                <th className="py-2.5 px-3 border-r border-slate-800 w-[15%]">Tanggal</th>
                <th className="py-2.5 px-3 border-r border-slate-800 w-[20%]">Mahasiswa</th>
                <th className="py-2.5 px-3 border-r border-slate-800 w-[20%]">Subjek / Topik</th>
                <th className="py-2.5 px-3 border-r border-slate-800 w-[30%]">Pesan & Balasan</th>
                <th className="py-2.5 px-3 border-slate-800 text-center w-[10%]">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSearchedList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-5 italic text-slate-500">Tidak ada data bimbingan</td>
                </tr>
              ) : (
                filteredAndSearchedList.map((b, idx) => (
                  <tr key={`print-${b.id}`} className="border-b border-slate-800 break-inside-avoid">
                    <td className="py-3 px-3 border-r border-slate-800 text-center align-top">{idx + 1}</td>
                    <td className="py-3 px-3 border-r border-slate-800 align-top whitespace-nowrap">{formatDate(b.tanggal || b.createdAt)}</td>
                    <td className="py-3 px-3 border-r border-slate-800 align-top">
                      <div className="font-bold">{b.mahasiswa?.nama}</div>
                      <div className="text-xs text-slate-600 mt-1">{b.mahasiswa?.nim}</div>
                    </td>
                    <td className="py-3 px-3 border-r border-slate-800 align-top">
                      <div className="text-[10px] uppercase font-bold text-slate-600 tracking-wider mb-1">{TOPIK_LABELS[b.topikBimbingan || 'konsultasi_umum']}</div>
                      <div className="font-semibold text-slate-900">{b.subjek}</div>
                    </td>
                    <td className="py-3 px-3 border-r border-slate-800 align-top">
                      <div className="mb-2">
                        <span className="font-bold text-[10px] text-slate-500 uppercase">MHS:</span> <br />
                        <span className="whitespace-pre-wrap">{b.catatan}</span>
                      </div>
                      <div className="pt-2 border-t border-slate-200">
                        <span className="font-bold text-[10px] text-slate-500 uppercase">DSN:</span> <br />
                        <span className="whitespace-pre-wrap italic">{b.balasanDosen || '-'}</span>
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
            <p className="font-semibold mb-2 mt-1">Dosen Wali / Pembimbing Akademik,</p>
            <div className="h-24 flex items-center justify-center mb-2">
              <div className="h-24" />
            </div>
            <p className="font-bold underline uppercase">{dosen?.nama || '__________________________'}</p>
            <p>NIDN. {dosen?.nidn || '....................................'}</p>
          </div>
        </div>
      </div>

      {/* Modern Modal Respond */}
      {showModal && activeItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div
            className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">Beri Tanggapan</h2>
                <p className="text-sm font-medium text-slate-500 mt-1">
                  Kepada: <strong className="text-teal-700">{activeItem.mahasiswa?.nama} ({activeItem.mahasiswa?.nim})</strong>
                </p>
              </div>
              <button
                onClick={closeModal}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-8 pb-0">
              {/* Original Msg Box */}
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 mb-6">
                <div className="flex items-center gap-2 mb-3 border-b border-slate-200 pb-3">
                  <span className="px-2 py-0.5 bg-white text-slate-600 text-[10px] font-bold uppercase tracking-wider rounded-md border">
                    {TOPIK_LABELS[activeItem.topikBimbingan || 'konsultasi_umum']}
                  </span>
                  <h3 className="font-bold text-slate-800 flex-1 truncate">{activeItem.subjek || 'Subjek'}</h3>
                </div>
                <p className="text-slate-700 font-medium text-sm whitespace-pre-wrap mb-4">
                  {activeItem.catatan}
                </p>

                {activeItem.fileLampiran?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap gap-2">
                    {activeItem.fileLampiran.map((file: any) => (
                      <a
                        key={file.id}
                        href={getStrapiMediaUrl(file.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-teal-600 hover:bg-teal-50 transition-colors shadow-sm"
                      >
                        <FileText className="h-4 w-4" />
                        <span className="truncate max-w-[200px]">{file.name}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <form onSubmit={handleUpdate} className="p-8 pt-0 space-y-6">

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2.5 flex items-center justify-between">
                  Balasan / Arahan Dosen
                </label>
                <textarea
                  value={form.balasanDosen}
                  onChange={(e) => setForm((f) => ({ ...f, balasanDosen: e.target.value }))}
                  required
                  rows={5}
                  className="w-full px-5 py-4 rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 transition-all font-medium resize-none shadow-inner"
                  placeholder="Ketik balasan Anda di sini terkait pengajuan mahasiswa tersebut..."
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2.5">Perbarui Status</label>
                <select
                  value={form.statusPengajuan}
                  onChange={(e) => setForm((f) => ({ ...f, statusPengajuan: e.target.value }))}
                  className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 transition-all font-medium mb-6"
                >
                  <option value="menunggu">Menunggu</option>
                  <option value="dibaca">Sudah Dibaca / Proses</option>
                  <option value="revisi">Revisi Diperlukan</option>
                  <option value="disetujui">Disetujui / ACC</option>
                  <option value="selesai">Selesai</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2.5">Lampirkan File Balasan (Opsional)</label>
                <div className="p-5 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 text-center relative">
                  <div className="w-10 h-10 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-2">
                    <FileText className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-bold text-slate-700">Pilih Dokumen Balasan</p>
                  <p className="text-xs text-slate-500 mt-1 mb-3">PDF/Gambar Maks 5MB (Maks 3 file)</p>

                  <input
                    type="file"
                    multiple
                    accept="image/*,.pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    title="Pilih file lampiran balasan"
                  />

                  <button type="button" className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-600 shadow-sm hover:bg-slate-50 pointer-events-none">
                    Pilih File...
                  </button>
                </div>

                {(selectedFiles.length > 0 || existingFiles.length > 0) && (
                  <div className="space-y-2 mt-4">
                    <p className="text-xs font-bold text-slate-500 uppercase">File Terlampir ({selectedFiles.length + existingFiles.length}/3):</p>
                    <div className="flex flex-col gap-2">
                      {existingFiles.map((file, idx) => (
                        <div key={`existing-${file.id}`} className="flex items-center justify-between px-3 py-2 bg-white border border-slate-200 rounded-lg shadow-sm">
                          <div className="flex items-center gap-2 overflow-hidden">
                            <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                            <a href={getStrapiMediaUrl(file.url)} target="_blank" rel="noopener noreferrer" className="text-sm text-teal-600 hover:underline truncate">{file.name}</a>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeExistingFile(file.id)}
                            className="p-1 text-slate-400 hover:text-red-500 rounded-md hover:bg-red-50 ml-2"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                      {selectedFiles.map((file, idx) => (
                        <div key={`new-${idx}`} className="flex items-center justify-between px-3 py-2 bg-white border border-slate-200 rounded-lg shadow-sm">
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
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-6 py-4 rounded-2xl font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-4 bg-teal-600 text-white rounded-2xl font-bold shadow-lg shadow-teal-100 hover:bg-teal-700 disabled:opacity-50 active:scale-[0.98] transition-all"
                >
                  {submitting && <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  {submitting ? 'Menyimpan...' : 'Kirim Tanggapan & Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
