'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getSuratKeteranganMengajar } from '../../lib/api';
import { FileCheck, Printer, Loader2 } from 'lucide-react';
import { showToast } from '../../components/Toast';

const HARI_LABELS: Record<string, string> = {
  senin: 'Senin', selasa: 'Selasa', rabu: 'Rabu', kamis: 'Kamis', jumat: 'Jumat', sabtu: 'Sabtu',
};

export default function SuratKeteranganMengajarPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [tahunAkademik, setTahunAkademik] = useState('2025/2026');
  const [semester, setSemester] = useState('ganjil');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token || !user?.username) return;
    getDosenByNidn(user.username, token).then(setDosen);
  }, [token, user?.username]);

  const handleGenerate = async () => {
    if (!dosen || !token) return;
    setLoading(true);
    setData(null);
    try {
      const res = await getSuratKeteranganMengajar(dosen.id, token, tahunAkademik, semester);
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

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Surat Keterangan Mengajar</h1>
        <p className="text-slate-600 mt-2">Generate daftar matakuliah yang diampu per semester</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm mb-8 print:hidden">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Pilih Semester</h2>
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tahun Akademik</label>
            <select
              value={tahunAkademik}
              onChange={(e) => setTahunAkademik(e.target.value)}
              className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
            >
              <option value="2024/2025">2024/2025</option>
              <option value="2025/2026">2025/2026</option>
              <option value="2026/2027">2026/2027</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Semester</label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
            >
              <option value="ganjil">Ganjil</option>
              <option value="genap">Genap</option>
            </select>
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

      {data && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 print:p-8 print:border-0" id="surat-keterangan-mengajar">
            <div className="text-center mb-8">
              <h2 className="text-xl font-bold text-slate-900">SURAT KETERANGAN MENGAJAR</h2>
              <p className="text-slate-600 mt-1">Tahun Akademik {data.tahunAkademik} - Semester {data.semester === 'ganjil' ? 'Ganjil' : 'Genap'}</p>
            </div>
            <p className="text-slate-700 mb-4">
              Yang bertanda tangan di bawah ini menerangkan bahwa:
            </p>
            <div className="mb-6 ml-6">
              <p><strong>Nama</strong> : {gelar || data.dosen?.nama}</p>
              <p><strong>NIDN</strong> : {data.dosen?.nidn}</p>
            </div>
            <p className="text-slate-700 mb-4">
              Pada semester tersebut di atas mengampu mata kuliah sebagai berikut:
            </p>
            <table className="w-full border border-slate-300 text-sm">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-3 py-2 text-left">No</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Mata Kuliah</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Kode</th>
                  <th className="border border-slate-300 px-3 py-2 text-center">SKS</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Hari</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Jam</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Ruangan</th>
                </tr>
              </thead>
              <tbody>
                {data.jadwal?.length ? data.jadwal.map((j: any, i: number) => (
                  <tr key={j.id}>
                    <td className="border border-slate-300 px-3 py-2">{i + 1}</td>
                    <td className="border border-slate-300 px-3 py-2">{j.matakuliah?.nama ?? '-'}</td>
                    <td className="border border-slate-300 px-3 py-2">{j.matakuliah?.kode ?? '-'}</td>
                    <td className="border border-slate-300 px-3 py-2 text-center">{j.matakuliah?.sks ?? '-'}</td>
                    <td className="border border-slate-300 px-3 py-2">{HARI_LABELS[j.hari] ?? j.hari}</td>
                    <td className="border border-slate-300 px-3 py-2">{formatTime(j.jamMulai)} - {formatTime(j.jamSelesai)}</td>
                    <td className="border border-slate-300 px-3 py-2">{j.ruangan ?? '-'}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={7} className="border border-slate-300 px-3 py-4 text-center text-slate-500">
                      Tidak ada jadwal mengajar untuk periode ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <p className="text-slate-600 text-sm mt-6">
              Demikian surat keterangan ini dibuat untuk dapat dipergunakan sebagaimana mestinya.
            </p>
          </div>
          <div className="p-4 border-t border-slate-200 print:hidden">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600"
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
