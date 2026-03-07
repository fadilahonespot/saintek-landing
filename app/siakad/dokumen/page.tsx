'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getKRSMahasiswa, getTranskrip, getIPK, getAcademicInfo, getStrapiMediaUrl } from '../lib/api';
import { Download, FileText, Award, GraduationCap, Printer, FileCheck } from 'lucide-react';

export default function DokumenPage() {
  const { token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [mahasiswa, setMahasiswa] = useState<any>(null);
  const [academicInfo, setAcademicInfo] = useState<any>(null);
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
        setMahasiswa(mhs);

        // Load academic info secara paralel
        getAcademicInfo(token).then(res => {
          if (res.data) setAcademicInfo(res.data);
        }).catch(() => { });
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

  const formatGrade = (grade: string) => {
    if (!grade) return '-';
    return grade.replace('_MINUS', '-').replace('_PLUS', '+');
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
    const faculty = mhs?.program?.faculty_rel || {};
    const namaFakultas = faculty.namaFakultas || 'Sains dan Teknologi';
    const logoUrl = getStrapiMediaUrl(academicInfo?.logoUrl) || "/Universitas_Saintek_Muhammadiyah.png";

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>KHS - ${mhs?.nim}</title>
        <style>
          body { font-family: 'Times New Roman', Times, serif; padding: 40px; color: #000; }
          .kop-surat { display: flex; align-items: center; gap: 20px; border-bottom: 4px double #000; pb: 10px; margin-bottom: 30px; }
          .kop-surat img { width: 80px; height: 80px; object-fit: contain; }
          .kop-surat .text { flex: 1; text-align: center; }
          .kop-surat h2 { margin: 0; font-size: 18pt; text-transform: uppercase; }
          .kop-surat h3 { margin: 2px 0; font-size: 16pt; text-transform: uppercase; }
          .kop-surat p { margin: 2px 0; font-size: 9pt; font-family: Arial, sans-serif; }
          
          .header { text-align: center; margin-bottom: 30px; }
          .header h1 { margin: 0; font-size: 14pt; text-decoration: underline; font-weight: bold; }
          .header p { margin: 5px 0; font-size: 11pt; font-weight: bold; }
          
          .info { margin-bottom: 20px; font-size: 11pt; }
          .info table { width: 100%; border-collapse: collapse; }
          .info td { padding: 4px 0; border: none; }
          .info td:first-child { width: 140px; }
          
          .content-table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10pt; }
          .content-table th, .content-table td { padding: 8px; border: 1px solid #000; }
          .content-table th { background-color: #f2f2f2; text-align: center; font-weight: bold; }
          .content-table td.center { text-align: center; }
          
          .footer { margin-top: 40px; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
          .signature { text-align: center; font-size: 11pt; }
          .signature .space { height: 96px; display: flex; align-items: center; justify-content: center; }
          .signature .space img { max-height: 96px; object-fit: contain; }
          .signature .name { font-weight: bold; text-decoration: underline; }
          
          @media print { 
            body { padding: 0; }
            @page { margin: 2cm; }
          }
        </style>
      </head>
      <body>
        <div class="kop-surat">
          <img src="${logoUrl}" alt="Logo">
          <div class="text">
            <h2>${academicInfo?.namaKampus || 'Universitas Saintek Muhammadiyah'}</h2>
            <h3>${namaFakultas}</h3>
            <p>${academicInfo?.alamat || '-'}</p>
            <p>Telp: ${academicInfo?.telepon || '-'} | Website: ${academicInfo?.website || '-'} | Email: ${academicInfo?.email || '-'}</p>
          </div>
        </div>

        <div className="header">
          <h1>KARTU HASIL STUDI (KHS)</h1>
          <p>Tahun Akademik ${tahunAkademik} — Semester ${semester === 'ganjil' ? 'Ganjil' : 'Genap'}</p>
        </div>

        <div class="info">
          <table>
            <tr><td>NAMA</td><td>: ${mhs?.nama || '-'}</td></tr>
            <tr><td>NIM</td><td>: ${mhs?.nim || '-'}</td></tr>
            <tr><td>PROGRAM STUDI</td><td>: ${typeof mhs?.program === 'object' ? (mhs.program.name || mhs.program.nama || '-') : mhs?.program || '-'}</td></tr>
          </table>
        </div>

        <table class="content-table">
          <thead>
            <tr>
              <th width="5%">No</th>
              <th width="12%">Kode</th>
              <th>Mata Kuliah</th>
              <th width="6%">SKS</th>
              <th width="7%">Tugas</th>
              <th width="7%">UTS</th>
              <th width="7%">UAS</th>
              <th width="7%">Akhir</th>
              <th width="7%">Grade</th>
              <th width="7%">Bobot</th>
            </tr>
          </thead>
          <tbody>
            ${nilaiList.length > 0 ? nilaiList.map((nilai, idx) => `
              <tr>
                <td class="center">${idx + 1}</td>
                <td class="center">${nilai.matakuliah?.kode || '-'}</td>
                <td>${nilai.matakuliah?.nama || '-'}</td>
                <td class="center">${nilai.matakuliah?.sks || 0}</td>
                <td class="center">${nilai.nilaiTugas ?? '-'}</td>
                <td class="center">${nilai.nilaiUts ?? '-'}</td>
                <td class="center">${nilai.nilaiUas ?? '-'}</td>
                <td class="center">${nilai.nilaiAkhir || '-'}</td>
                <td class="center">${formatGrade(nilai.grade)}</td>
                <td class="center">${nilai.bobot || '-'}</td>
              </tr>
            `).join('') : '<tr><td colspan="10" class="center">Belum ada data nilai</td></tr>'}
          </tbody>
          <tfoot>
            <tr style="font-weight: bold; background-color: #f9f9f9;">
              <td colspan="3" style="text-align: right;">Total SKS & Indeks Prestasi Semester (IPS)</td>
              <td class="center">${totalSks}</td>
              <td colspan="5"></td>
              <td class="center">${ips}</td>
            </tr>
          </tfoot>
        </table>

        <div class="footer">
          <div class="signature">
            <p>Mengetahui,</p>
            <p>Ketua Program Studi</p>
            <div class="space">
              ${mhs?.program?.ttdKaprodi ? `<img src="${getStrapiMediaUrl(mhs.program.ttdKaprodi)}" alt="TTD">` : ''}
            </div>
            <p class="name">${mhs?.program?.namaKaprodi || '____________________'}</p>
            <p>NIDN. ${mhs?.program?.nidnKaprodi || '....................'}</p>
          </div>
          <div class="signature">
            <p>${academicInfo?.kota || 'Jakarta'}, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <p>Dekan,</p>
            <div class="space">
              ${faculty.ttdDekan ? `<img src="${getStrapiMediaUrl(faculty.ttdDekan)}" alt="TTD">` : ''}
            </div>
            <p class="name">${faculty.namaDekan || '____________________'}</p>
            <p>NIDN. ${faculty.nidnDekan || '....................'}</p>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  const generateTranskripHTML = (mhs: any, nilaiList: any[], ipk: number) => {
    const groupedBySemester: Record<string, any[]> = {};
    nilaiList.forEach((nilai) => {
      const key = `${nilai.tahunAkademik || '-'}|${nilai.semester || '-'}`;
      if (!groupedBySemester[key]) groupedBySemester[key] = [];
      groupedBySemester[key].push(nilai);
    });

    const sortedSemesters = Object.keys(groupedBySemester).sort();
    const faculty = mhs?.program?.faculty_rel || {};
    const namaFakultas = faculty.namaFakultas || 'Sains dan Teknologi';
    const logoUrl = getStrapiMediaUrl(academicInfo?.logoUrl) || "/Universitas_Saintek_Muhammadiyah.png";

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Transkrip Nilai - ${mhs?.nim}</title>
        <style>
          body { font-family: 'Times New Roman', Times, serif; padding: 40px; color: #000; }
          .kop-surat { display: flex; align-items: center; gap: 20px; border-bottom: 4px double #000; pb: 10px; margin-bottom: 30px; }
          .kop-surat img { width: 80px; height: 80px; object-fit: contain; }
          .kop-surat .text { flex: 1; text-align: center; }
          .kop-surat h2 { margin: 0; font-size: 18pt; text-transform: uppercase; }
          .kop-surat h3 { margin: 2px 0; font-size: 16pt; text-transform: uppercase; }
          .kop-surat p { margin: 2px 0; font-size: 9pt; font-family: Arial, sans-serif; }
          
          .header { text-align: center; margin-bottom: 30px; }
          .header h1 { margin: 0; font-size: 15pt; text-decoration: underline; font-weight: bold; text-transform: uppercase; }
          
          .info { margin-bottom: 20px; font-size: 11pt; }
          .info table { width: 100%; border-collapse: collapse; }
          .info td { padding: 4px 0; border: none; }
          .info td:first-child { width: 140px; }
          
          .semester-title { font-size: 11pt; font-weight: bold; margin-top: 20px; border-bottom: 1px solid #000; display: inline-block; }
          
          .content-table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 9pt; }
          .content-table th, .content-table td { padding: 6px; border: 1px solid #000; }
          .content-table th { background-color: #f2f2f2; text-align: center; font-weight: bold; }
          .content-table td.center { text-align: center; }
          
          .ipk-section { margin-top: 30px; padding: 10px; border: 2px solid #000; display: inline-block; font-size: 12pt; font-weight: bold; text-align: center; width: 100%; }
          
          .footer { margin-top: 40px; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
          .signature { text-align: center; font-size: 11pt; }
          .signature .space { height: 96px; display: flex; align-items: center; justify-content: center; }
          .signature .space img { max-height: 96px; object-fit: contain; }
          .signature .name { font-weight: bold; text-decoration: underline; }
          
          @media print { body { padding: 0; } @page { margin: 1.5cm; } }
        </style>
      </head>
      <body>
        <div class="kop-surat">
          <img src="${logoUrl}" alt="Logo">
          <div class="text">
            <h2>${academicInfo?.namaKampus || 'Universitas Saintek Muhammadiyah'}</h2>
            <h3>${namaFakultas}</h3>
            <p>${academicInfo?.alamat || '-'}</p>
            <p>Telp: ${academicInfo?.telepon || '-'} | Website: ${academicInfo?.website || '-'} | Email: ${academicInfo?.email || '-'}</p>
          </div>
        </div>

        <div class="header">
          <h1>TRANSKRIP NILAI AKADEMIK</h1>
        </div>

        <div class="info">
          <table>
            <tr><td>NAMA</td><td>: ${mhs?.nama || '-'}</td></tr>
            <tr><td>NIM</td><td>: ${mhs?.nim || '-'}</td></tr>
            <tr><td>PROGRAM STUDI</td><td>: ${typeof mhs?.program === 'object' ? (mhs.program.name || mhs.program.nama || '-') : mhs?.program || '-'}</td></tr>
            <tr><td>TAHUN MASUK</td><td>: ${mhs?.tahunMasuk || '-'}</td></tr>
          </table>
        </div>

        ${sortedSemesters.map((key) => {
      const [tahunAkademik, semester] = key.split('|');
      const nilaiSemester = groupedBySemester[key];
      let totalBobot = 0;
      let totalSks = 0;
      nilaiSemester.forEach((nilai) => {
        if (nilai.bobot !== null && nilai.bobot !== undefined && nilai.matakuliah?.sks) {
          totalSks += nilai.matakuliah.sks;
          totalBobot += nilai.bobot * nilai.matakuliah.sks;
        }
      });
      const ips = totalSks > 0 ? (totalBobot / totalSks).toFixed(2) : '0.00';

      return `
            <div class="semester-title">SEMESTER ${semester === 'ganjil' ? 'GANJIL' : 'GENAP'} ${tahunAkademik}</div>
            <table class="content-table">
              <thead>
                <tr>
                  <th width="5%">No</th>
                  <th width="12%">Kode</th>
                  <th>Mata Kuliah</th>
                  <th width="6%">SKS</th>
                  <th width="7%">Tugas</th>
                  <th width="7%">UTS</th>
                  <th width="7%">UAS</th>
                  <th width="7%">Akhir</th>
                  <th width="7%">Grade</th>
                  <th width="7%">Bobot</th>
                </tr>
              </thead>
              <tbody>
                ${nilaiSemester.map((nilai, idx) => `
                  <tr>
                    <td class="center">${idx + 1}</td>
                    <td class="center">${nilai.matakuliah?.kode || '-'}</td>
                    <td>${nilai.matakuliah?.nama || '-'}</td>
                    <td class="center">${nilai.matakuliah?.sks || 0}</td>
                    <td class="center">${nilai.nilaiTugas ?? '-'}</td>
                    <td class="center">${nilai.nilaiUts ?? '-'}</td>
                    <td class="center">${nilai.nilaiUas ?? '-'}</td>
                    <td class="center">${nilai.nilaiAkhir || '-'}</td>
                    <td class="center">${formatGrade(nilai.grade)}</td>
                    <td class="center">${nilai.bobot || '-'}</td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr style="font-weight: bold; background-color: #f9f9f9;">
                  <td colspan="3" style="text-align: right;">IPS: ${ips}</td>
                  <td class="center">${totalSks}</td>
                  <td colspan="6"></td>
                </tr>
              </tfoot>
            </table>
          `;
    }).join('')}

        <div class="ipk-section">
          INDEKS PRESTASI KUMULATIF (IPK): ${ipk.toFixed(2)}
        </div>

        <div class="footer">
          <div class="signature">
            <p>Mengetahui,</p>
            <p>Ketua Program Studi</p>
            <div class="space">
              ${mhs?.program?.ttdKaprodi ? `<img src="${getStrapiMediaUrl(mhs.program.ttdKaprodi)}" alt="TTD">` : ''}
            </div>
            <p class="name">${mhs?.program?.namaKaprodi || '____________________'}</p>
            <p>NIDN. ${mhs?.program?.nidnKaprodi || '....................'}</p>
          </div>
          <div class="signature">
            <p>${academicInfo?.kota || 'Jakarta'}, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <p>Dekan,</p>
            <div class="space">
              ${faculty.ttdDekan ? `<img src="${getStrapiMediaUrl(faculty.ttdDekan)}" alt="TTD">` : ''}
            </div>
            <p class="name">${faculty.namaDekan || '____________________'}</p>
            <p>NIDN. ${faculty.nidnDekan || '....................'}</p>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  const generateSuratKeteranganHTML = (mhs: any) => {
    const faculty = mhs?.program?.faculty_rel || {};
    const namaFakultas = faculty.namaFakultas || 'Sains dan Teknologi';
    const logoUrl = getStrapiMediaUrl(academicInfo?.logoUrl) || "/Universitas_Saintek_Muhammadiyah.png";
    const currentYear = new Date().getFullYear();

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Surat Keterangan Aktif - ${mhs?.nim}</title>
        <style>
          body { font-family: 'Times New Roman', Times, serif; padding: 40px; color: #000; line-height: 1.6; }
          .kop-surat { display: flex; align-items: center; gap: 20px; border-bottom: 4px double #000; pb: 10px; margin-bottom: 40px; }
          .kop-surat img { width: 85px; height: 85px; object-fit: contain; }
          .kop-surat .text { flex: 1; text-align: center; }
          .kop-surat h2 { margin: 0; font-size: 18pt; text-transform: uppercase; }
          .kop-surat h3 { margin: 2px 0; font-size: 16pt; text-transform: uppercase; }
          .kop-surat p { margin: 2px 0; font-size: 9pt; font-family: Arial, sans-serif; }
          
          .header { text-align: center; margin-bottom: 40px; }
          .header h1 { margin: 0; font-size: 16pt; text-decoration: underline; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; }
          .header p { margin: 5px 0; font-size: 11pt; font-family: Arial, sans-serif; }
          
          .content { text-align: justify; margin: 30px; font-size: 12pt; }
          .indent { text-indent: 40px; }
          
          .info-table { border-collapse: collapse; margin: 25px 50px; }
          .info-table td { padding: 6px; }
          .info-table td:first-child { width: 180px; font-weight: bold; }
          
          .footer { margin-top: 60px; margin-right: 50px; text-align: right; font-size: 12pt; }
          .signature-box { display: inline-block; text-align: center; min-width: 250px; }
          .signature-space { height: 90px; display: flex; align-items: center; justify-content: center; }
          .signature-space img { max-height: 90px; object-fit: contain; }
          .name { font-weight: bold; text-decoration: underline; }
          
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="kop-surat">
          <img src="${logoUrl}" alt="Logo">
          <div class="text">
            <h2>${academicInfo?.namaKampus || 'Universitas Saintek Muhammadiyah'}</h2>
            <h3>${namaFakultas}</h3>
            <p>${academicInfo?.alamat || '-'}</p>
            <p>Telp: ${academicInfo?.telepon || '-'} | Website: ${academicInfo?.website || '-'} | Email: ${academicInfo?.email || '-'}</p>
          </div>
        </div>

        <div class="header">
          <h1>SURAT KETERANGAN MAHASISWA AKTIF</h1>
          <p>Nomor: SKA/${mhs?.nim}/USM/${currentYear}</p>
        </div>

        <div class="content">
          <p class="indent">Yang bertanda tangan di bawah ini, Dekan ${namaFakultas} ${academicInfo?.namaKampus || 'Universitas Saintek Muhammadiyah'}, dengan ini menyatakan bahwa:</p>
          
          <table class="info-table">
            <tr><td>NAMA LENGKAP</td><td>: ${mhs?.nama || '-'}</td></tr>
            <tr><td>NIM</td><td>: ${mhs?.nim || '-'}</td></tr>
            <tr><td>PROGRAM STUDI</td><td>: ${typeof mhs?.program === 'object' ? (mhs.program.name || mhs.program.nama || '-') : mhs?.program || '-'}</td></tr>
            <tr><td>SEMESTER</td><td>: ${mhs?.semester || '-'}</td></tr>
            <tr><td>TAHUN AKADEMIK</td><td>: ${currentYear}/${currentYear + 1}</td></tr>
            <tr><td>STATUS</td><td>: MAHASISWA AKTIF</td></tr>
          </table>

          <p class="indent">Adalah benar mahasiswa yang terdaftar dan sedang mengikuti kegiatan akademik pada tahun berjalan. Demikian surat keterangan ini diberikan agar dapat dipergunakan sebagaimana mestinya.</p>
        </div>

        <div class="footer">
          <div class="signature-box">
            <p>${academicInfo?.kota || 'Jakarta'}, ${new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
            <p>Dekan,</p>
            <div class="signature-space">
              ${faculty.ttdDekan ? `<img src="${getStrapiMediaUrl(faculty.ttdDekan)}" alt="TTD">` : ''}
            </div>
            <p class="name">${faculty.namaDekan || '____________________'}</p>
            <p>NIDN. ${faculty.nidnDekan || '....................'}</p>
          </div>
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
      <div className="mb-10">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          Download <span className="text-teal-600">Dokumen</span>
        </h1>
        <p className="text-lg text-slate-500 font-medium mt-2">Unduh berkas administrasi dan hasil studi Anda</p>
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
