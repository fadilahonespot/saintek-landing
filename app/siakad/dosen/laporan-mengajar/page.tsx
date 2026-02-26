'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getLaporanMengajar, getTahunAkademikAktif, getAcademicInfo, getStrapiMediaUrl } from '../../lib/api';
import { FileText, BookOpen, Users, Printer } from 'lucide-react';
import { showToast } from '../../components/Toast';

export default function DosenLaporanMengajarPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [academicInfo, setAcademicInfo] = useState<any>(null);
  const [data, setData] = useState<{
    dosen?: any;
    rows: Array<{
      jadwalId: number;
      matakuliah: any;
      displayName: string;
      tahunAkademik: string;
      semester: string;
      kelas: string;
      sks: number;
      jumlahMahasiswa: number;
    }>;
    totalSks: number;
    totalMatakuliah: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);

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

  const loadLaporan = useCallback(async () => {
    if (!dosen || !token || !tahunAkademik || !semester) return;
    setLoading(true);
    try {
      const res = await getLaporanMengajar(dosen.id, token, tahunAkademik, semester);
      setData(res.data);
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat laporan', 'error');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [dosen, token, tahunAkademik, semester]);

  useEffect(() => {
    if (dosen) loadLaporan();
  }, [dosen, loadLaporan]);

  const handlePrint = () => {
    window.print();
  };

  const faculty = data?.dosen?.programs?.[0]?.faculty_rel || {};
  const namaFakultas = faculty.namaFakultas || 'Fakultas ....................';
  const namaDekan = faculty.namaDekan || '__________________________';
  const nidnDekan = faculty.nidnDekan || '....................................';

  if (!dosen) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="print:p-0">
      {/* Page Header (Screen only) */}
      <div className="mb-8 flex justify-between items-start print:hidden">
        <div className="mb-10">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
            Laporan <span className="text-teal-600">Mengajar</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium mt-2">
            Ringkasan beban mengajar dan jumlah mahasiswa per semester
          </p>
        </div>
        <button
          onClick={handlePrint}
          disabled={!data || loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 disabled:opacity-50 transition-colors shadow-md shadow-teal-500/20"
        >
          <Printer className="h-5 w-5" />
          Cetak / Save PDF
        </button>
      </div>

      {/* Filter (Screen only) */}
      <div className="flex flex-wrap gap-4 mb-6 print:hidden">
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
      </div>

      {loading ? (
        <div className="flex justify-center py-12 print:hidden">
          <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data && academicInfo ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden print:border-0 print:shadow-none">
          {/* Formal Header Section */}
          <div className="hidden print:flex items-center gap-6 border-b-4 border-double border-slate-900 pb-4 mb-8 mx-4 mt-6 print:mx-0">
            <img
              src={getStrapiMediaUrl(academicInfo.logoUrl) || "/Universitas_Saintek_Muhammadiyah.png"}
              alt="Logo"
              className="w-20 h-20 object-contain"
            />
            <div className="flex-1 text-center pr-20">
              <h2 className="text-xl font-bold uppercase leading-tight text-slate-900">{academicInfo.namaKampus}</h2>
              <h3 className="text-lg font-bold uppercase leading-tight text-slate-800">{namaFakultas}</h3>
              <div className="text-[10px] mt-2 font-sans text-slate-600 leading-normal">
                <p>{academicInfo.alamat}</p>
                <p>Telp: {academicInfo.telepon} | Website: {academicInfo.website} | Email: {academicInfo.email}</p>
              </div>
            </div>
          </div>

          <div className="p-4 border-b border-slate-200 bg-slate-50 print:bg-transparent print:border-0 print:text-center print:mb-6">
            <h2 className="font-bold text-slate-900 text-lg uppercase print:text-xl">Laporan Kegiatan Mengajar Dosen</h2>
            <p className="text-sm text-slate-600 print:text-slate-900 print:font-medium">
              Tahun Akademik {tahunAkademik} — Semester {semester === 'ganjil' ? 'Ganjil' : 'Genap'}
            </p>
          </div>

          {/* Lecturer Info (Print only) */}
          <div className="hidden print:grid grid-cols-2 gap-y-2 mb-6 px-4 text-sm">
            <div className="flex gap-2">
              <span className="w-32 font-semibold">Nama Dosen</span>
              <span>: {[dosen.gelarDepan, dosen.nama, dosen.gelarBelakang].filter(Boolean).join(' ')}</span>
            </div>
            <div className="flex gap-2">
              <span className="w-32 font-semibold">NIDN / NIK</span>
              <span>: {dosen.nidn || '-'}</span>
            </div>
            <div className="flex gap-2">
              <span className="w-32 font-semibold">Program Studi</span>
              <span>: {data.dosen.programs?.[0]?.name || data.dosen.programs?.[0]?.nama || '-'}</span>
            </div>
            <div className="flex gap-2">
              <span className="w-32 font-semibold">Jabatan</span>
              <span>: {formatJabatan(dosen.jabatanFungsional)}</span>
            </div>
          </div>

          {/* Quick Stats (Screen only) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 print:hidden">
            <div className="bg-teal-50 rounded-xl border border-teal-100 p-4 flex items-center gap-3">
              <BookOpen className="h-6 w-6 text-teal-600" />
              <div>
                <p className="text-2xl font-bold text-slate-900">{data.totalMatakuliah}</p>
                <p className="text-sm text-slate-600">Matakuliah</p>
              </div>
            </div>
            <div className="bg-cyan-50 rounded-xl border border-cyan-100 p-4 flex items-center gap-3">
              <FileText className="h-6 w-6 text-cyan-600" />
              <div>
                <p className="text-2xl font-bold text-slate-900">{data.totalSks}</p>
                <p className="text-sm text-slate-600">Total SKS</p>
              </div>
            </div>
            <div className="bg-amber-50 rounded-xl border border-amber-100 p-4 flex items-center gap-3">
              <Users className="h-6 w-6 text-amber-600" />
              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {data.rows.reduce((sum, r) => sum + (r.jumlahMahasiswa || 0), 0)}
                </p>
                <p className="text-sm text-slate-600">Total Mahasiswa</p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto px-4 pb-6">
            <table className="w-full text-sm border-collapse print:border print:border-slate-400">
              <thead>
                <tr className="bg-slate-100 text-left text-slate-700 print:bg-slate-50 print:border-b print:border-slate-400">
                  <th className="py-3 px-4 border-b border-slate-200 print:border-r print:border-slate-400">No</th>
                  <th className="py-3 px-4 border-b border-slate-200 print:border-r print:border-slate-400">Mata Kuliah / Kelas</th>
                  <th className="py-3 px-4 border-b border-slate-200 print:border-r print:border-slate-400 text-center">SKS</th>
                  <th className="py-3 px-4 border-b border-slate-200 text-center">Jml. Mahasiswa</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r, idx) => (
                  <tr key={r.jadwalId} className="border-t border-slate-100 hover:bg-slate-50/50 print:border-b print:border-slate-400">
                    <td className="py-2.5 px-4 text-slate-500 print:text-slate-900 print:border-r print:border-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-medium print:border-r print:border-slate-400">
                      <div>{r.matakuliah?.nama ?? r.displayName}</div>
                      <div className="text-xs text-slate-500 font-normal print:text-slate-800">Kelas: {r.kelas || '-'}</div>
                    </td>
                    <td className="py-2.5 px-4 text-center print:border-r print:border-slate-400">{r.sks}</td>
                    <td className="py-2.5 px-4 text-center">{r.jumlahMahasiswa}</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold print:bg-transparent">
                  <td colSpan={2} className="py-3 px-4 text-right pr-10 print:border-r print:border-slate-400 text-slate-700 print:text-slate-900">TOTAL BEBAN MENGAJAR</td>
                  <td className="py-3 px-4 text-center print:border-r print:border-slate-400">{data.totalSks}</td>
                  <td className="py-3 px-4 text-center">{data.rows.reduce((sum, r) => sum + (r.jumlahMahasiswa || 0), 0)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Signature Section (Print only) */}
          <div className="hidden print:grid grid-cols-2 gap-10 mt-12 px-10 pb-10 text-sm">
            <div className="text-center">
              <p>Mengetahui,</p>
              <p className="font-semibold mb-2">Ketua Program Studi</p>
              <div className="h-24 flex items-center justify-center mb-2">
                {data.dosen.programs?.[0]?.ttdKaprodi ? (
                  <img src={getStrapiMediaUrl(data.dosen.programs?.[0]?.ttdKaprodi)} className="h-24 object-contain" alt="TTD Kaprodi" />
                ) : (
                  <div className="h-24" />
                )}
              </div>
              <p className="font-bold underline">{data.dosen.programs?.[0]?.namaKaprodi || '__________________________'}</p>
              <p>NIDN. {data.dosen.programs?.[0]?.nidnKaprodi || '....................................'}</p>
            </div>
            <div className="text-center">
              <p>{academicInfo.kota}, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p className="font-semibold mb-2">Dekan,</p>
              <div className="h-24 flex items-center justify-center mb-2">
                {faculty?.ttdDekan ? (
                  <img src={getStrapiMediaUrl(faculty.ttdDekan)} className="h-24 object-contain" alt="TTD Dekan" />
                ) : (
                  <div className="h-24" />
                )}
              </div>
              <p className="font-bold underline uppercase">{namaDekan}</p>
              <p>NIDN. {nidnDekan}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm print:hidden">
          <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Tidak ada data laporan untuk filter yang dipilih.</p>
        </div>
      )}
    </div>
  );
}
