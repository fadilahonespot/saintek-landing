'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getMahasiswaPerMatakuliah } from '../../lib/api';
import { BookOpen, Users, Calendar } from 'lucide-react';
import { showToast } from '../../components/Toast';

const HARI: Record<string, string> = {
  senin: 'Senin', selasa: 'Selasa', rabu: 'Rabu', kamis: 'Kamis', jumat: 'Jumat', sabtu: 'Sabtu',
};

export default function DosenMahasiswaPerMatakuliahPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [tahunAkademik, setTahunAkademik] = useState('2025/2026');
  const [semester, setSemester] = useState('ganjil');
  const [list, setList] = useState<Array<{ jadwal: any; matakuliah: any; mahasiswa: any[] }>>([]);
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    if (!token || !user?.username) return;
    setLoading(true);
    try {
      const d = await getDosenByNidn(user.username, token);
      if (!d) {
        setLoading(false);
        return;
      }
      setDosen(d);
      const res = await getMahasiswaPerMatakuliah(d.id, token, tahunAkademik, semester);
      setList(res.data || []);
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat data', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, user?.username, tahunAkademik, semester]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const formatTime = (t: string) => (t ? t.substring(0, 5) : '-');

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Mahasiswa per Matakuliah</h1>
        <p className="text-slate-600 mt-2">
          Daftar mahasiswa yang mengambil matakuliah yang Anda ampu (dari KRS yang disetujui)
        </p>
      </div>

      <div className="flex flex-wrap gap-4 mb-6">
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
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : list.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <BookOpen className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Tidak ada kelas untuk periode ini</p>
          <p className="text-sm text-slate-500 mt-2">Pilih tahun akademik dan semester lain.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((item) => {
            const jadwalId = item.jadwal?.id;
            const isExpanded = expandedId === jadwalId;
            const mhs = item.mahasiswa || [];
            return (
              <div
                key={jadwalId}
                className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : jadwalId)}
                  className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-teal-100 flex items-center justify-center">
                      <BookOpen className="h-6 w-6 text-teal-600" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">
                        {item.matakuliah?.nama ?? item.jadwal?.displayName ?? '-'}
                      </h2>
                      <p className="text-sm text-slate-600">
                        {item.matakuliah?.kode} • {item.jadwal?.ruangan} • Kelas {item.jadwal?.kelas || 'A'}
                        {' • '}{HARI[item.jadwal?.hari] ?? item.jadwal?.hari} {formatTime(item.jadwal?.jamMulai)}-{formatTime(item.jadwal?.jamSelesai)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-sm text-slate-600">
                      <Users className="h-5 w-5" />
                      {mhs.length} mahasiswa
                    </span>
                    <span className={`transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}>▼</span>
                  </div>
                </button>
                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/50">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-slate-600 border-b border-slate-200">
                          <th className="py-3 px-4">NIM</th>
                          <th className="py-3 px-4">Nama</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mhs.length === 0 ? (
                          <tr>
                            <td colSpan={2} className="py-6 px-4 text-center text-slate-500">
                              Belum ada mahasiswa yang disetujui KRS-nya
                            </td>
                          </tr>
                        ) : (
                          mhs.map((m: any) => (
                            <tr key={m.id} className="border-b border-slate-100 hover:bg-white/50">
                              <td className="py-3 px-4 font-medium text-slate-900">{m.nim ?? '-'}</td>
                              <td className="py-3 px-4 text-slate-700">{m.nama ?? '-'}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
