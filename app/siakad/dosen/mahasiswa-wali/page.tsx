'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getMahasiswaWali, lepasMahasiswaWali, getAcademicInfo, getStrapiMediaUrl } from '../../lib/api';
import { Users, UserMinus, Printer, Loader2 } from 'lucide-react';
import { showToast } from '../../components/Toast';

export default function DosenMahasiswaWaliPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<number | null>(null);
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

  useEffect(() => {
    if (token) {
      getAcademicInfo(token).then((res) => {
        if (res.data) setAcademicInfo(res.data);
      });
    }
  }, [token]);

  const handlePrint = () => {
    if (!dosen || list.length === 0) {
      showToast('Tidak ada data mahasiswa untuk dicetak', 'error');
      return;
    }
    setPrinting(true);

    try {
      const nip = dosen.nidn || '-';
      const facultyName = academicInfo?.namaFakultas || 'Sains dan Teknologi';
      const campusName = academicInfo?.namaKampus || 'Universitas Saintek Muhammadiyah';
      const logoUrl = getStrapiMediaUrl(academicInfo?.logoUrl) || "/Universitas_Saintek_Muhammadiyah.png";

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Daftar Mahasiswa Wali</title>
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
            .title p { margin: 5px 0; font-size: 12pt; }

            .info-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 11pt; }
            .info-table td { padding: 4px 8px; vertical-align: top; border: none; }
            .info-table td:first-child { width: 120px; }
            .info-table td:nth-child(2) { width: 10px; }

            .data-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 10pt; }
            .data-table th, .data-table td { border: 1px solid #000; padding: 8px; vertical-align: top; }
            .data-table th { background-color: #f3f4f6 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            
            .text-center { text-align: center; }

            .footer { position: relative; margin-top: 50px; font-size: 11pt; page-break-inside: avoid; }
            .signature { float: right; width: 300px; text-align: left; }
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
            <h3>DAFTAR MAHASISWA WALI</h3>
            <p>Periode Cetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>

          <table class="info-table">
            <tr>
              <td>Nama Dosen</td>
              <td>:</td>
              <td><strong>${dosen.nama || '-'}</strong></td>
            </tr>
            <tr>
              <td>NIDN</td>
              <td>:</td>
              <td>${nip}</td>
            </tr>
          </table>

          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 5%;" class="text-center">No</th>
                <th style="width: 15%;">NIM</th>
                <th style="width: 25%;">Nama Mahasiswa</th>
                <th style="width: 20%;">Program Studi</th>
                <th style="width: 10%;" class="text-center">Semester</th>
                <th style="width: 10%;" class="text-center">IPK</th>
                <th style="width: 15%;" class="text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((m, index) => {
        const programName = m.program?.name || m.program?.nama || '-';
        return `
                <tr>
                  <td class="text-center">${index + 1}</td>
                  <td>${m.nim || '-'}</td>
                  <td>${m.nama || '-'}</td>
                  <td>${programName}</td>
                  <td class="text-center">${m.semester != null ? m.semester : '-'}</td>
                  <td class="text-center">${m.ipk != null ? m.ipk.toFixed(2) : '-'}</td>
                  <td class="text-center">${(m.statusMahasiswa || 'Aktif').toUpperCase()}</td>
                </tr>
              `}).join('')}
            </tbody>
          </table>

          <div class="footer clearfix">
            <div class="signature">
              <p>${academicInfo?.kota || 'Surabaya'}, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br/>Dosen Wali,</p>
              <br/><br/><br/>
              <p><strong>${dosen.nama || '-'}</strong><br/>NIDN. ${nip}</p>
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
        printWindow?.document.write(htmlContent);
        printWindow?.document.close();
      } else {
        showToast('Gagal membuka jendela cetak. Pastikan popup diblokir.', 'error');
      }
    } catch (e: any) {
      showToast('Terjadi kesalahan saat mencetak', 'error');
    } finally {
      setPrinting(false);
    }
  };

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
      <div className="mb-10 text-center md:text-left flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Daftar <span className="text-teal-600">Mahasiswa Wali</span>
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl">
            Data diambil dari tabel mahasiswa. Sistem sinkronisasi berjalan otomatis ketika mengubah dosen wali di data master.
          </p>
        </div>

        {list.length > 0 && (
          <button
            onClick={handlePrint}
            disabled={printing}
            className="group relative inline-flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-700 rounded-xl shadow-sm overflow-hidden transition-all hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 shrink-0"
          >
            {printing ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Printer className="h-5 w-5 group-hover:text-teal-600 transition-colors" />
            )}
            <span className="font-semibold">Cetak Laporan</span>
          </button>
        )}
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
