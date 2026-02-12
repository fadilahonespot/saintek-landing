'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getKRSMahasiswa, getTranskrip, getIPK } from '../lib/api';
import { Download, FileText, Award, GraduationCap, Printer, FileCheck } from 'lucide-react';

export default function DokumenPage() {
  const { token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [mahasiswa, setMahasiswa] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloadLoading, setDownloadLoading] = useState<'khs' | 'transkrip' | 'surat' | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<string>('');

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

        // Load detail mahasiswa
        const storedUser = localStorage.getItem('siakad_user');
        if (storedUser) {
          const userData = JSON.parse(storedUser);
          try {
            const mahasiswaRes = await fetch(
              `${process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337'}/api/siakad/mahasiswa/by-nim/${encodeURIComponent(userData.username)}`,
              {
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              }
            );
            
            if (mahasiswaRes.ok) {
              const data = await mahasiswaRes.json();
              setMahasiswa(data.data);
            }
          } catch (err) {
            console.error('Error loading mahasiswa detail:', err);
          }
        }
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [token]);

  const handleDownloadKHS = async () => {
    if (!mahasiswaId || !token || !selectedSemester) {
      alert('Pilih semester terlebih dahulu');
      return;
    }

    const [tahunAkademik, semester] = selectedSemester.split('|');
    setDownloadLoading('khs');
    
    try {
      const krsRes = await getKRSMahasiswa(mahasiswaId, token, tahunAkademik, semester);
      const transkripRes = await getTranskrip(mahasiswaId, token);
      
      const nilaiSemester = transkripRes.data?.nilai?.filter((n: any) => 
        n.tahunAkademik === tahunAkademik && n.semester === semester
      ) || [];

      const htmlContent = generateKHSHTML(mahasiswa, nilaiSemester, tahunAkademik, semester);
      const ok = printDocument(htmlContent, `KHS_${mahasiswa?.nim}_${tahunAkademik}_${semester}`);
      if (!ok) alert('Popup blocker mungkin mencegah jendela print. Silakan izinkan popup untuk situs ini.');
    } catch (error) {
      console.error('Error generating KHS:', error);
      alert('Gagal membuat KHS');
    } finally {
      setDownloadLoading(null);
    }
  };

  const handleDownloadTranskrip = async () => {
    if (!mahasiswaId || !token) return;

    setDownloadLoading('transkrip');
    try {
      const transkripRes = await getTranskrip(mahasiswaId, token);
      const ipkRes = await getIPK(mahasiswaId, token);
      
      const htmlContent = generateTranskripHTML(mahasiswa, transkripRes.data?.nilai || [], ipkRes.data?.ipk || 0);
      const ok = printDocument(htmlContent, `Transkrip_${mahasiswa?.nim}`);
      if (!ok) alert('Popup blocker mungkin mencegah jendela print. Silakan izinkan popup untuk situs ini.');
    } catch (error) {
      console.error('Error generating Transkrip:', error);
      alert('Gagal membuat Transkrip');
    } finally {
      setDownloadLoading(null);
    }
  };

  const handleDownloadSuratKeterangan = () => {
    if (!mahasiswa) return;

    setDownloadLoading('surat');
    try {
      const htmlContent = generateSuratKeteranganHTML(mahasiswa);
      const ok = printDocument(htmlContent, `Surat_Keterangan_Aktif_${mahasiswa?.nim}`);
      if (!ok) alert('Popup blocker mungkin mencegah jendela print. Silakan izinkan popup untuk situs ini.');
    } finally {
      setDownloadLoading(null);
    }
  };

  const printDocument = (htmlContent: string, _filename: string): boolean => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return false;
    
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    
    setTimeout(() => {
      printWindow.print();
    }, 250);
    return true;
  };

  const generateKHSHTML = (mhs: any, nilaiList: any[], tahunAkademik: string, semester: string) => {
    // Calculate IPS
    let totalBobot = 0;
    let totalSks = 0;
    nilaiList.forEach((nilai) => {
      if (nilai.bobot !== null && nilai.bobot !== undefined && nilai.matakuliah?.sks) {
        totalBobot += nilai.bobot * nilai.matakuliah.sks;
        totalSks += nilai.matakuliah.sks;
      }
    });
    const ips = totalSks > 0 ? (totalBobot / totalSks).toFixed(2) : '0.00';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>KHS - ${mhs?.nim}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .header h1 { margin: 0; font-size: 24px; }
          .header h2 { margin: 5px 0; font-size: 18px; color: #666; }
          .info { margin-bottom: 20px; }
          .info table { width: 100%; border-collapse: collapse; }
          .info td { padding: 8px; border-bottom: 1px solid #ddd; }
          .info td:first-child { font-weight: bold; width: 150px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { padding: 10px; text-align: left; border: 1px solid #ddd; }
          th { background-color: #f5f5f5; font-weight: bold; }
          .footer { margin-top: 30px; text-align: right; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>KARTU HASIL STUDI (KHS)</h1>
          <h2>Semester ${semester === 'ganjil' ? 'Ganjil' : 'Genap'} ${tahunAkademik}</h2>
        </div>
        <div class="info">
          <table>
            <tr><td>NIM</td><td>${mhs?.nim || '-'}</td></tr>
            <tr><td>Nama</td><td>${mhs?.nama || '-'}</td></tr>
            <tr><td>Program Studi</td><td>${typeof mhs?.program === 'object' ? (mhs.program.name || mhs.program.nama || '-') : mhs?.program || '-'}</td></tr>
            <tr><td>Semester</td><td>${mhs?.semester || '-'}</td></tr>
          </table>
        </div>
        <table>
          <thead>
            <tr>
              <th>No</th>
              <th>Kode</th>
              <th>Mata Kuliah</th>
              <th>SKS</th>
              <th>Nilai</th>
              <th>Grade</th>
              <th>Bobot</th>
            </tr>
          </thead>
          <tbody>
            ${nilaiList.map((nilai, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${nilai.matakuliah?.kode || '-'}</td>
                <td>${nilai.matakuliah?.nama || '-'}</td>
                <td>${nilai.matakuliah?.sks || 0}</td>
                <td>${nilai.nilaiAkhir || '-'}</td>
                <td>${nilai.grade || '-'}</td>
                <td>${nilai.bobot || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3" style="text-align: right; font-weight: bold;">IPS: ${ips}</td>
              <td style="font-weight: bold;">${totalSks}</td>
              <td colspan="3"></td>
            </tr>
          </tfoot>
        </table>
        <div class="footer">
          <p>Dicetak pada: ${new Date().toLocaleDateString('id-ID')}</p>
        </div>
      </body>
      </html>
    `;
  };

  const generateTranskripHTML = (mhs: any, nilaiList: any[], ipk: number) => {
    // Group by semester
    const groupedBySemester: Record<string, any[]> = {};
    nilaiList.forEach((nilai) => {
      const key = `${nilai.tahunAkademik || '-'}|${nilai.semester || '-'}`;
      if (!groupedBySemester[key]) groupedBySemester[key] = [];
      groupedBySemester[key].push(nilai);
    });

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Transkrip Nilai - ${mhs?.nim}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .header h1 { margin: 0; font-size: 24px; }
          .info { margin-bottom: 20px; }
          .info table { width: 100%; border-collapse: collapse; }
          .info td { padding: 8px; border-bottom: 1px solid #ddd; }
          .info td:first-child { font-weight: bold; width: 150px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; margin-bottom: 30px; }
          th, td { padding: 10px; text-align: left; border: 1px solid #ddd; }
          th { background-color: #f5f5f5; font-weight: bold; }
          .semester-header { background-color: #e5e5e5; font-weight: bold; }
          .footer { margin-top: 30px; text-align: center; }
          .ipk { font-size: 20px; font-weight: bold; color: #059669; margin: 20px 0; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>TRANSKRIP NILAI</h1>
        </div>
        <div class="info">
          <table>
            <tr><td>NIM</td><td>${mhs?.nim || '-'}</td></tr>
            <tr><td>Nama</td><td>${mhs?.nama || '-'}</td></tr>
            <tr><td>Program Studi</td><td>${typeof mhs?.program === 'object' ? (mhs.program.name || mhs.program.nama || '-') : mhs?.program || '-'}</td></tr>
            <tr><td>Tahun Masuk</td><td>${mhs?.tahunMasuk || '-'}</td></tr>
          </table>
        </div>
        ${Object.entries(groupedBySemester).map(([key, nilaiSemester]) => {
          const [tahunAkademik, semester] = key.split('|');
          let totalBobot = 0;
          let totalSks = 0;
          nilaiSemester.forEach((nilai) => {
            if (nilai.bobot !== null && nilai.bobot !== undefined && nilai.matakuliah?.sks) {
              totalBobot += nilai.bobot * nilai.matakuliah.sks;
              totalSks += nilai.matakuliah.sks;
            }
          });
          const ips = totalSks > 0 ? (totalBobot / totalSks).toFixed(2) : '0.00';
          
          return `
            <h3>Semester ${semester === 'ganjil' ? 'Ganjil' : 'Genap'} ${tahunAkademik}</h3>
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Kode</th>
                  <th>Mata Kuliah</th>
                  <th>SKS</th>
                  <th>Nilai</th>
                  <th>Grade</th>
                  <th>Bobot</th>
                </tr>
              </thead>
              <tbody>
                ${nilaiSemester.map((nilai, idx) => `
                  <tr>
                    <td>${idx + 1}</td>
                    <td>${nilai.matakuliah?.kode || '-'}</td>
                    <td>${nilai.matakuliah?.nama || '-'}</td>
                    <td>${nilai.matakuliah?.sks || 0}</td>
                    <td>${nilai.nilaiAkhir || '-'}</td>
                    <td>${nilai.grade || '-'}</td>
                    <td>${nilai.bobot || '-'}</td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="3" style="text-align: right; font-weight: bold;">IPS: ${ips}</td>
                  <td style="font-weight: bold;">${totalSks}</td>
                  <td colspan="3"></td>
                </tr>
              </tfoot>
            </table>
          `;
        }).join('')}
        <div class="ipk" style="text-align: center;">
          IPK: ${ipk.toFixed(2)}
        </div>
        <div class="footer">
          <p>Dicetak pada: ${new Date().toLocaleDateString('id-ID')}</p>
        </div>
      </body>
      </html>
    `;
  };

  const generateSuratKeteranganHTML = (mhs: any) => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Surat Keterangan Aktif - ${mhs?.nim}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; line-height: 1.8; }
          .header { text-align: center; margin-bottom: 40px; }
          .header h1 { margin: 0; font-size: 18px; font-weight: bold; text-decoration: underline; }
          .content { text-align: justify; margin-bottom: 30px; }
          .info { margin: 20px 0; }
          .info table { width: 100%; border-collapse: collapse; }
          .info td { padding: 5px; }
          .info td:first-child { width: 200px; }
          .footer { margin-top: 50px; text-align: right; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>SURAT KETERANGAN AKTIF</h1>
          <p>Nomor: SKA/${mhs?.nim}/${new Date().getFullYear()}</p>
        </div>
        <div class="content">
          <p>Yang bertanda tangan di bawah ini, menerangkan bahwa:</p>
          <div class="info">
            <table>
              <tr><td>NIM</td><td>: ${mhs?.nim || '-'}</td></tr>
              <tr><td>Nama</td><td>: ${mhs?.nama || '-'}</td></tr>
              <tr><td>Program Studi</td><td>: ${typeof mhs?.program === 'object' ? (mhs.program.name || mhs.program.nama || '-') : mhs?.program || '-'}</td></tr>
              <tr><td>Semester</td><td>: ${mhs?.semester || '-'}</td></tr>
              <tr><td>Status</td><td>: ${mhs?.statusMahasiswa === 'aktif' ? 'Aktif' : mhs?.statusMahasiswa || 'Aktif'}</td></tr>
            </table>
          </div>
          <p>Adalah benar mahasiswa aktif di Universitas Saintek Muhammadiyah pada tahun akademik ${new Date().getFullYear()}/${new Date().getFullYear() + 1}.</p>
          <p>Surat keterangan ini dibuat untuk keperluan yang bersangkutan.</p>
        </div>
        <div class="footer">
          <p>${new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          <br><br><br>
          <p>Ketua Program Studi</p>
        </div>
      </body>
      </html>
    `;
  };

  // Get available semesters from KRS
  const [availableSemesters, setAvailableSemesters] = useState<string[]>([]);

  useEffect(() => {
    async function loadSemesters() {
      if (!mahasiswaId || !token) return;
      
      try {
        const krsRes = await getKRSMahasiswa(mahasiswaId, token);
        const semesters = new Set<string>();
        krsRes.data?.forEach((krs: any) => {
          if (krs.statusKrs === 'approved') {
            semesters.add(`${krs.tahunAkademik}|${krs.semester}`);
          }
        });
        setAvailableSemesters(Array.from(semesters).sort().reverse());
      } catch (error) {
        console.error('Error loading semesters:', error);
      }
    }
    
    if (mahasiswaId) {
      loadSemesters();
    }
  }, [mahasiswaId, token]);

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
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Download Dokumen</h1>
        <p className="text-slate-600 mt-2">Unduh dokumen akademik Anda</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* KHS */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-lg bg-teal-100 flex items-center justify-center">
              <FileText className="h-6 w-6 text-teal-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Kartu Hasil Studi</h3>
              <p className="text-sm text-slate-600">KHS per semester</p>
            </div>
          </div>
          <div className="mb-4">
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="">Pilih Semester</option>
              {availableSemesters.map((sem) => {
                const [tahunAkademik, semester] = sem.split('|');
                return (
                  <option key={sem} value={sem}>
                    {semester === 'ganjil' ? 'Ganjil' : 'Genap'} {tahunAkademik}
                  </option>
                );
              })}
            </select>
          </div>
          <button
            onClick={handleDownloadKHS}
            disabled={!selectedSemester || downloadLoading !== null}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-teal-500 text-white font-medium rounded-lg hover:bg-teal-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {downloadLoading === 'khs' ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <Download className="h-5 w-5" />
                Download KHS
              </>
            )}
          </button>
        </div>

        {/* Transkrip */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-lg bg-cyan-100 flex items-center justify-center">
              <GraduationCap className="h-6 w-6 text-cyan-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Transkrip Nilai</h3>
              <p className="text-sm text-slate-600">Transkrip lengkap</p>
            </div>
          </div>
          <p className="text-sm text-slate-600 mb-4">
            Unduh transkrip nilai lengkap beserta IPK
          </p>
          <button
            onClick={handleDownloadTranskrip}
            disabled={downloadLoading !== null}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-cyan-500 text-white font-medium rounded-lg hover:bg-cyan-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {downloadLoading === 'transkrip' ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <Download className="h-5 w-5" />
                Download Transkrip
              </>
            )}
          </button>
        </div>

        {/* Surat Keterangan */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-lg bg-emerald-100 flex items-center justify-center">
              <FileCheck className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Surat Keterangan</h3>
              <p className="text-sm text-slate-600">Surat keterangan aktif</p>
            </div>
          </div>
          <p className="text-sm text-slate-600 mb-4">
            Unduh surat keterangan aktif mahasiswa
          </p>
          <button
            onClick={handleDownloadSuratKeterangan}
            disabled={downloadLoading !== null}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-emerald-500 text-white font-medium rounded-lg hover:bg-emerald-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {downloadLoading === 'surat' ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <Download className="h-5 w-5" />
                Download Surat
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
