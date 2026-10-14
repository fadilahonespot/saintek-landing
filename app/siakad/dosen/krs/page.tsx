'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getKRSByDosenWali, approveKRS, rejectKRS, getStrapiMediaUrl, getAcademicInfo } from '../../lib/api';
import { ClipboardCheck, User, BookOpen, Check, X, Loader2, Printer } from 'lucide-react';
import { showToast } from '../../components/Toast';

export default function DosenKRSPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [krsList, setKrsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTahunAkademik, setFilterTahunAkademik] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [actingId, setActingId] = useState<number | null>(null);
  const [rejectModal, setRejectModal] = useState<{ krs: any; catatan: string } | null>(null);
  const [academicInfo, setAcademicInfo] = useState<any>(null);
  const [printing, setPrinting] = useState(false);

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
        filterSemester || undefined,
        activeTab === 'pending' ? 'pending' : 'approved,rejected'
      );
      // Extra sanity check in frontend: ensure we only display the items belonging to the active tab
      let validItems = res.data || [];
      if (activeTab === 'pending') {
        validItems = validItems.filter(x => x.statusKrs === 'pending');
      } else {
        validItems = validItems.filter(x => x.statusKrs === 'approved' || x.statusKrs === 'rejected');
      }
      setKrsList(validItems);
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat KRS', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [token, user?.username, filterTahunAkademik, filterSemester, activeTab]);

  useEffect(() => {
    if (token) {
      getAcademicInfo(token).then((res) => {
        if (res.data) setAcademicInfo(res.data);
      });
    }
  }, [token]);

  const handlePrint = () => {
    if (krsList.length === 0 || activeTab !== 'history') {
      showToast('Tidak ada data riwayat persetujuan untuk dicetak', 'error');
      return;
    }
    setPrinting(true);

    try {
      const facultyName = academicInfo?.namaFakultas || 'Sains dan Teknologi';
      const campusName = academicInfo?.namaKampus || 'Universitas Saintek Muhammadiyah';
      const logoUrl = getStrapiMediaUrl(academicInfo?.logoUrl) || "/Universitas_Saintek_Muhammadiyah.png";

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Riwayat Persetujuan KRS Mahasiswa</title>
          <style>
            @page { size: A4 portrait; margin: 2cm; }
            body { font-family: 'Times New Roman', Times, serif; color: #000; line-height: 1.5; }
            .kop-surat { display: flex; align-items: center; border-bottom: 3px solid #000; padding-bottom: 15px; margin-bottom: 3px; }
            .kop-surat-inner { border-bottom: 1px solid #000; margin-bottom: 20px; }
            .logo { width: 90px; height: 90px; object-fit: contain; margin-right: 20px; }
            .kop-text { flex: 1; text-align: center; }
            .kop-text h2 { margin: 0; font-size: 14pt; font-weight: normal; text-transform: uppercase; }
            .kop-text h1 { margin: 5px 0; font-size: 16pt; font-weight: bold; text-transform: uppercase; }
            .kop-text p { margin: 2px 0; font-size: 10pt; font-family: Arial, sans-serif; }
            
            .title { text-align: center; margin: 20px 0; }
            .title h3 { margin: 0; font-size: 14pt; text-decoration: underline; }
            .title p { margin: 5px 0; font-size: 11pt; }

            .info-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 11pt; }
            .info-table td { padding: 4px 8px; vertical-align: top; border: none; }
            .info-table td:first-child { width: 150px; }
            .info-table td:nth-child(2) { width: 10px; }

            .data-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 10pt; }
            .data-table th, .data-table td { border: 1px solid #000; padding: 8px; vertical-align: top; }
            .data-table th { background-color: #f3f4f6 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

            .status-approved { color: #059669; font-weight: bold; }
            .status-rejected { color: #dc2626; font-weight: bold; }

            .footer { position: relative; margin-top: 50px; font-size: 11pt; page-break-inside: avoid; }
            .signature { float: right; width: 300px; text-align: center; }
            .clearfix::after { content: ""; clear: both; display: table; }
          </style>
        </head>
        <body>
          <div class="kop-surat-inner">
            <div class="kop-surat">
              <img src="${logoUrl}" alt="Logo" class="logo" onerror="this.style.display='none';" />
              <div class="kop-text">
                <h2>${facultyName}</h2>
                <h1>${campusName}</h1>
                <p>${academicInfo?.alamat || '-'}</p>
                <p>Telp: ${academicInfo?.telepon || '-'} | Web: ${academicInfo?.website || '-'} | Email: ${academicInfo?.email || '-'}</p>
              </div>
            </div>
          </div>

          <div class="title">
            <h3>LAPORAN RIWAYAT PERSETUJUAN KRS</h3>
            <p>
               Periode ${filterSemester ? filterSemester.charAt(0).toUpperCase() + filterSemester.slice(1) : 'Semua'} 
               Tahun Akademik ${filterTahunAkademik || 'Semua'}
            </p>
          </div>

          <table class="info-table">
            <tr>
              <td>Nama Dosen Wali</td>
              <td>:</td>
              <td><strong>${dosen?.nama || '-'}</strong></td>
            </tr>
            <tr>
              <td>NIDN</td>
              <td>:</td>
              <td>${dosen?.nidn || '-'}</td>
            </tr>
          </table>

          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 5%; text-align: center;">No</th>
                <th style="width: 20%;">Waktu Persetujuan</th>
                <th style="width: 20%;">Mahasiswa</th>
                <th style="width: 30%;">Mata Kuliah</th>
                <th style="width: 10%;">T/S</th>
                <th style="width: 15%;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${krsList.map((item, index) => {
        return `
                <tr>
                  <td style="text-align: center;">${index + 1}</td>
                  <td>${item.tanggalApproval ? new Date(item.tanggalApproval).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : new Date(item.updatedAt).toLocaleDateString('id-ID')}</td>
                  <td>
                    <strong>${getNamaMahasiswa(item.mahasiswa)}</strong><br/>
                    <small>NIM: ${getNimMahasiswa(item.mahasiswa)}</small>
                  </td>
                  <td>
                    <strong>${item.matakuliah?.nama || '-'}</strong><br/>
                    <small>${item.matakuliah?.sks || 0} SKS</small><br/>
                    ${item.jadwal && typeof item.jadwal === 'object' ? `
                      <div style="margin-top: 4px; border-top: 1px solid #ccc; padding-top: 4px;">
                        <small><strong>Kelas:</strong> ${(item.jadwal as any).kelas || '-'}</small><br/>
                        <small><strong>Waktu:</strong> ${(item.jadwal as any).hari || '-'}, ${((item.jadwal as any).jamMulai || '').substring(0, 5)} - ${((item.jadwal as any).jamSelesai || '').substring(0, 5)}</small><br/>
                        <small><strong>Ruang:</strong> ${(item.jadwal as any).ruangan || 'TBA'}</small>
                      </div>
                    ` : '<small><i>Data jadwal tidak tersedia</i></small>'}
                  </td>
                  <td>${item.tahunAkademik || '-'}<br/>${item.semester || '-'}</td>
                  <td>
                    <span class="${item.statusKrs === 'approved' ? 'status-approved' : 'status-rejected'}">
                      ${item.statusKrs === 'approved' ? 'Disetujui' : 'Ditolak'}
                    </span>
                    ${item.catatan ? `<br/><small><i>"${item.catatan}"</i></small>` : ''}
                  </td>
                </tr>
              `}).join('')}
            </tbody>
          </table>

          <div class="footer clearfix">
            <div class="signature">
              <p>${academicInfo?.kota || 'Surabaya'}, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br/>Dosen Wali,</p>
              <br/><br/><br/>
              <p><strong>${dosen?.nama || '-'}</strong><br/>NIDN. ${dosen?.nidn || '-'}</p>
            </div>
          </div>

          <script>
            window.onload = function() { 
              setTimeout(function() {
                window.print(); 
                window.close();
              }, 500);
            };
          </script>
        </body>
        </html>
      `;

      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
      } else {
        showToast('Gagal membuka jendela cetak. Pastikan popup diblokir.', 'error');
      }
    } catch (e: any) {
      showToast('Terjadi kesalahan saat mencetak', 'error');
    } finally {
      setPrinting(false);
    }
  };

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
        <div className="mb-10">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
            Persetujuan <span className="text-teal-600">KRS</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium mt-2">Kelola rencana studi mahasiswa wali Anda</p>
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
          {activeTab === 'history' && krsList.length > 0 && (
            <button
              onClick={handlePrint}
              disabled={printing}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-lg shadow-sm font-semibold hover:bg-slate-50 transition-colors disabled:opacity-50 shrink-0"
            >
              {printing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Printer className="h-4 w-4" />
              )}
              <span>Cetak Laporan</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-4 mb-6 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${activeTab === 'pending'
            ? 'border-teal-500 text-teal-600'
            : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
        >
          Menunggu Persetujuan
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${activeTab === 'history'
            ? 'border-teal-500 text-teal-600'
            : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
        >
          Riwayat Persetujuan
        </button>
      </div>

      {krsList.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <ClipboardCheck className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">
            {activeTab === 'pending' ? 'Tidak ada KRS yang menunggu persetujuan' : 'Belum ada riwayat persetujuan KRS'}
          </p>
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
                        {krs.jadwal && typeof krs.jadwal === 'object' && (
                          <div className="mt-2 text-sm bg-slate-50 p-2 rounded border border-slate-100">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-slate-800">
                                Kelas {(krs.jadwal as any).kelas || '-'}
                              </p>
                              {(krs.jadwal as any).sesi && (
                                <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold border ${
                                  ((krs.jadwal as any).sesi === 'sesi_2' || (krs.jadwal as any).sesi === '2') ? 'bg-purple-100 text-purple-700 border-purple-200' : (krs.jadwal as any).sesi === 'penuh' ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-sky-100 text-sky-700 border-sky-200'
                                }`}>
                                  {((krs.jadwal as any).sesi === 'sesi_2' || (krs.jadwal as any).sesi === '2') ? 'Sesi 2' : (krs.jadwal as any).sesi === 'penuh' ? 'Penuh' : 'Sesi 1'}
                                </span>
                              )}
                            </div>
                            <p className="text-slate-600 text-xs mt-0.5">
                              Dosen: {typeof (krs.jadwal as any).dosen === 'object' && (krs.jadwal as any).dosen ? ((krs.jadwal as any).dosen?.nama) : 'TBD'}
                            </p>
                            <p className="text-slate-500 text-xs mt-0.5 capitalize">
                              {(krs.jadwal as any).hari || '-'}, {((krs.jadwal as any).jamMulai || '').substring(0, 5)} - {((krs.jadwal as any).jamSelesai || '').substring(0, 5)}
                            </p>
                            <p className="text-slate-500 text-xs mt-0.5">
                              Ruang: {(krs.jadwal as any).ruangan || 'TBA'}
                            </p>
                          </div>
                        )}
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
                    {activeTab === 'pending' ? (
                      <>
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
                      </>
                    ) : (
                      <div className="text-right">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold ${krs.statusKrs === 'approved' ? 'bg-teal-50 text-teal-700' :
                          krs.statusKrs === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700'
                          }`}>
                          {krs.statusKrs === 'approved' ? <Check className="h-4 w-4" /> :
                            krs.statusKrs === 'rejected' ? <X className="h-4 w-4" /> : null}
                          {krs.statusKrs === 'approved' ? 'Disetujui' :
                            krs.statusKrs === 'rejected' ? 'Ditolak' : 'Pending'}
                        </span>
                        {krs.tanggalApproval && (
                          <p className="text-[10px] text-slate-400 mt-1 uppercase font-bold text-right">
                            {new Date(krs.tanggalApproval).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        )}
                        {krs.catatan && (
                          <p className="mt-2 text-xs text-slate-500 italic max-w-xs break-words text-right">
                            "{krs.catatan}"
                          </p>
                        )}
                      </div>
                    )}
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
