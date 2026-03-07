'use client';

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getSuratKeteranganMengajar, getTahunAkademikAktif, getAcademicInfo, getStrapiMediaUrl } from '../../lib/api';
import { FileCheck, Printer, Loader2 } from 'lucide-react';
import { showToast } from '../../components/Toast';

const HARI_LABELS: Record<string, string> = {
  senin: 'Senin', selasa: 'Selasa', rabu: 'Rabu', kamis: 'Kamis', jumat: 'Jumat', sabtu: 'Sabtu',
};

export default function SuratKeteranganMengajarPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [academicInfo, setAcademicInfo] = useState<any>(null);

  // Generate daftar tahun akademik otomatis (5 tahun ke belakang)
  const availableYears = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const activeStart = currentMonth >= 8 ? currentYear : currentYear - 1;

    const years = [];
    for (let i = 0; i >= -5; i--) {
      const start = activeStart + i;
      years.push(`${start}/${start + 1}`);
    }
    return years;
  }, []);

  const [tahunAkademik, setTahunAkademik] = useState('');
  const [semester, setSemester] = useState('');
  const [activeConfig, setActiveConfig] = useState<{ tahunAkademik: string; semester: string } | null>(null);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [nomorUrut, setNomorUrut] = useState('...');

  const toRoman = (num: number) => {
    const roman: Record<string, number> = { M: 1000, CM: 900, D: 500, CD: 400, C: 100, XC: 90, L: 50, XL: 40, X: 10, IX: 9, V: 5, IV: 4, I: 1 };
    let res = '';
    for (const key in roman) {
      while (num >= roman[key]) {
        res += key;
        num -= roman[key];
      }
    }
    return res;
  };

  const romanMonth = useMemo(() => toRoman(new Date().getMonth() + 1), []);
  const currentYear = new Date().getFullYear();

  const formatJabatan = (text: string) => {
    if (!text) return 'Dosen Tetap';
    return text
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  useEffect(() => {
    if (!token || !user?.username) return;
    getDosenByNidn(user.username, token).then(setDosen);
  }, [token, user?.username]);

  // Load active academic config & academic info
  useEffect(() => {
    if (!token) return;
    getTahunAkademikAktif(token).then((res) => {
      if (res.data) {
        setActiveConfig(res.data);
        if (!tahunAkademik) setTahunAkademik(res.data.tahunAkademik);
        if (!semester) setSemester(res.data.semester);
      }
    });
    getAcademicInfo(token).then((res) => {
      if (res.data) setAcademicInfo(res.data);
    });
  }, [token]);

  const handleGenerate = async () => {
    if (!dosen || !token) return;
    setLoading(true);
    setData(null);
    try {
      const res = await getSuratKeteranganMengajar(dosen.documentId || dosen.id, token, tahunAkademik, semester);
      setData(res.data);
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatTime = (t: string) => (t ? t.substring(0, 5) : '-');
  const gelar = [data?.dosen?.gelarDepan, data?.dosen?.nama, data?.dosen?.gelarBelakang].filter(Boolean).join(' ');

  const faculty = data?.dosen?.programs?.[0]?.faculty_rel || {};
  const namaFakultas = faculty.namaFakultas || 'Fakultas ....................';
  const namaDekan = faculty.namaDekan || '__________________________';
  const nidnDekan = faculty.nidnDekan || '....................................';

  return (
    <div>
      <div className="print:hidden">
        <div className="mb-10">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
            Surat <span className="text-teal-600">Keterangan</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium mt-2">Generate surat keterangan beban mengajar resmi Anda</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm mb-8">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Pilih Semester</h2>
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tahun Akademik</label>
              <select
                value={tahunAkademik}
                onChange={(e) => setTahunAkademik(e.target.value)}
                className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 bg-white"
              >
                {!tahunAkademik && <option value="">Memuat...</option>}
                {availableYears.map(year => (
                  <option key={year} value={year}>
                    {year} {activeConfig?.tahunAkademik === year ? '(Aktif)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Semester</label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="ganjil">Ganjil {activeConfig?.semester === 'ganjil' ? '(Aktif)' : ''}</option>
                <option value="genap">Genap {activeConfig?.semester === 'genap' ? '(Aktif)' : ''}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">No. Urut Surat</label>
              <input
                type="text"
                value={nomorUrut}
                onChange={(e) => setNomorUrut(e.target.value)}
                placeholder="Contoh: 001"
                className="w-32 px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 bg-white"
              />
            </div>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileCheck className="h-5 w-5" />}
              {loading ? 'Memuat...' : 'Tampilkan'}
            </button>
          </div>
        </div>
      </div>

      {data && academicInfo && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden print:border-0 print:shadow-none">
          <div className="p-6 print:p-0 print:border-0 font-serif" id="surat-keterangan-mengajar">
            {/* Formal Header Section */}
            <div className="hidden print:flex items-center gap-6 border-b-4 border-double border-slate-900 pb-4 mb-8">
              <img
                src={getStrapiMediaUrl(academicInfo.logoUrl) || "/Universitas_Saintek_Muhammadiyah.png"}
                alt="Logo"
                className="w-24 h-24 object-contain"
              />
              <div className="flex-1 text-center pr-24"> {/* pr-24 to balance the logo width for centering */}
                <h2 className="text-2xl font-bold uppercase leading-tight text-slate-900">{academicInfo.namaKampus}</h2>
                <h3 className="text-xl font-bold uppercase leading-tight text-slate-800">{namaFakultas}</h3>
                <div className="text-[11px] mt-2 font-sans text-slate-600 leading-normal">
                  <p>{academicInfo.alamat}</p>
                  <p>Telp: {academicInfo.telepon} | Website: {academicInfo.website} | Email: {academicInfo.email}</p>
                </div>
              </div>
            </div>

            <div className="text-center mb-8">
              <h2 className="text-xl font-bold text-slate-900 underline underline-offset-8 uppercase tracking-widest">SURAT KETERANGAN MENGAJAR</h2>
              <p className="text-slate-700 font-medium mt-4">
                Nomor: {nomorUrut}/SKM/{faculty.kodeFakultas || (faculty.namaFakultas ? faculty.namaFakultas.split(' ').map((w: string) => w[0]).join('') : 'FTIK')}-UMS/{romanMonth}/{currentYear}
              </p>
            </div>

            <div className="space-y-6 text-slate-800 leading-relaxed max-w-4xl mx-auto px-4 print:px-0 text-[15px]">
              <p className="indent-8 text-justify">
                Dekan {namaFakultas} {academicInfo.namaKampus}, dengan ini menerangkan bahwa:
              </p>

              <div className="ml-8 space-y-1.5 border-l-2 border-slate-100 pl-6 py-1 print:border-0">
                <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-x-4">
                  <span className="font-semibold text-slate-600">Nama Lengkap</span>
                  <span className="font-bold text-slate-900">: {gelar || data.dosen?.nama}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-x-4">
                  <span className="font-semibold text-slate-600">NIDN / NIK</span>
                  <span>: {data.dosen?.nidn || '-'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-x-4">
                  <span className="font-semibold text-slate-600">Jabatan</span>
                  <span className="capitalize">: {formatJabatan(data.dosen?.jabatanFungsional)}</span>
                </div>
              </div>

              <p>
                Adalah benar-benar Dosen pada {namaFakultas} yang pada Semester <strong className="capitalize">{data.semester === 'ganjil' ? 'Ganjil' : 'Genap'}</strong> Tahun Akademik <strong>{data.tahunAkademik}</strong> mengampu mata kuliah sebagai berikut:
              </p>

              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full border-collapse border border-slate-900 text-[13px]">
                  <thead>
                    <tr className="bg-slate-50 uppercase">
                      <th className="border border-slate-900 py-2 px-2 w-10">No</th>
                      <th className="border border-slate-900 py-2 px-4 text-left">Mata Kuliah</th>
                      <th className="border border-slate-900 py-2 px-4 w-12 text-center">SKS</th>
                      <th className="border border-slate-900 py-2 px-4 text-center">Kelas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.jadwal.map((j: any, idx: number) => (
                      <tr key={j.id}>
                        <td className="border border-slate-900 py-1.5 px-2 text-center">{idx + 1}</td>
                        <td className="border border-slate-900 py-1.5 px-4 font-medium">{j.matakuliah?.nama}</td>
                        <td className="border border-slate-900 py-1.5 px-4 text-center">{j.matakuliah?.sks}</td>
                        <td className="border border-slate-900 py-1.5 px-4 text-center font-bold tracking-wider">{j.kelas || 'A'}</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-bold">
                      <td colSpan={2} className="border border-slate-900 py-2 px-4 text-right">TOTAL SKS</td>
                      <td className="border border-slate-900 py-2 px-4 text-center">
                        {data.jadwal.reduce((sum: number, j: any) => sum + (j.matakuliah?.sks || 0), 0)}
                      </td>
                      <td className="border border-slate-900 bg-white"></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="pt-4">
                Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.
              </p>
            </div>

            {/* Signature Section (Formal Layout) */}
            <div className="mt-16 print:mt-12 grid grid-cols-1 sm:grid-cols-2 gap-12 sm:gap-0 px-4 print:px-0">
              <div className="text-center sm:text-left sm:pl-12 order-2 sm:order-1">
                {/* Empty line to align with date on the right */}
                <p className="invisible hidden print:block">&nbsp;</p>
                <p className="mb-2">Ketua Program Studi,</p>
                <div className="h-24 flex items-center justify-center sm:justify-start mb-2">
                  {data.dosen.programs?.[0]?.ttdKaprodi ? (
                    <img src={getStrapiMediaUrl(data.dosen.programs?.[0]?.ttdKaprodi)} className="h-24 object-contain" alt="TTD Kaprodi" />
                  ) : (
                    <div className="h-24" />
                  )}
                </div>
                <div className="space-y-1">
                  <p className="font-bold underline uppercase">{data.dosen.programs?.[0]?.namaKaprodi || '__________________________'}</p>
                  <p className="text-sm">NIDN. {data.dosen.programs?.[0]?.nidnKaprodi || '....................................'}</p>
                </div>
              </div>
              <div className="text-center sm:text-right sm:pr-12 order-1 sm:order-2 text-[15px]">
                <p>{academicInfo.kota}, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                <p className="mb-2 font-medium">Dekan,</p>
                <div className="h-24 flex items-center justify-center sm:justify-end mb-2">
                  {faculty?.ttdDekan ? (
                    <img src={getStrapiMediaUrl(faculty.ttdDekan)} className="h-24 object-contain" alt="TTD Dekan" />
                  ) : (
                    <div className="h-24" />
                  )}
                </div>
                <div className="space-y-1">
                  <p className="font-bold underline uppercase">{namaDekan}</p>
                  <p className="text-sm">NIDN. {nidnDekan}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 bg-slate-50 border-t border-slate-200 print:hidden flex justify-end">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-teal-500 text-white rounded-xl font-semibold hover:bg-teal-600 shadow-lg shadow-teal-500/20 transition-all hover:-translate-y-0.5"
            >
              <Printer className="h-5 w-5" />
              Cetak / Save PDF
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
