'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getJadwalDosen, getAbsensiList, submitAbsensi, getTahunAkademikAktif } from '../../lib/api';
import { ClipboardCheck, Save, Loader2, Calendar } from 'lucide-react';
import { showToast } from '../../components/Toast';

export default function DosenAbsensiPage() {
  const { user, token } = useAuth();
  const searchParams = useSearchParams();
  const [dosen, setDosen] = useState<any>(null);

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

  const [tahunAkademik, setTahunAkademik] = useState(() => searchParams.get('tahunAkademik') || '');
  const [semester, setSemester] = useState(() => searchParams.get('semester') || '');
  const [jadwalList, setJadwalList] = useState<any[]>([]);
  const [selectedJadwalId, setSelectedJadwalId] = useState<string>(() => searchParams.get('jadwalId') || '');
  const [tanggal, setTanggal] = useState(() => {
    const fromUrl = searchParams.get('tanggal');
    if (fromUrl && /^\d{4}-\d{2}-\d{2}$/.test(fromUrl)) return fromUrl;
    const d = new Date();
    return d.toISOString().slice(0, 10);
  });
  const [activeConfig, setActiveConfig] = useState<{ tahunAkademik: string; semester: string } | null>(null);
  const [data, setData] = useState<{ jadwal: any; rows: Array<{ mahasiswa: any; status: string | null }> } | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusEdits, setStatusEdits] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!token || !user?.username) return;
    getDosenByNidn(user.username, token).then(setDosen);
  }, [token, user?.username]);

  // Load active academic config
  useEffect(() => {
    if (!token) return;
    getTahunAkademikAktif(token).then((res) => {
      if (res.data) {
        setActiveConfig(res.data);
        if (!tahunAkademik) setTahunAkademik(res.data.tahunAkademik);
        if (!semester) setSemester(res.data.semester);
      }
    });
  }, [token]);

  const loadJadwal = useCallback(async () => {
    if (!dosen || !token) return;
    try {
      const res = await getJadwalDosen(dosen.id, token, tahunAkademik, semester);
      setJadwalList(res.data || []);
      if (!selectedJadwalId && res.data?.length) {
        setSelectedJadwalId(String((res.data[0] as any).id));
      }
    } catch {
      setJadwalList([]);
    }
  }, [dosen, token, tahunAkademik, semester]);

  useEffect(() => {
    loadJadwal();
  }, [loadJadwal]);

  const loadAbsensi = useCallback(async () => {
    if (!dosen || !token || !selectedJadwalId || !tanggal) {
      setData(null);
      return;
    }
    setLoading(true);
    try {
      const res = await getAbsensiList(dosen.id, token, Number(selectedJadwalId), tanggal);
      setData(res.data);
      setStatusEdits({});
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat absensi', 'error');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [dosen, token, selectedJadwalId, tanggal]);

  useEffect(() => {
    if (selectedJadwalId && tanggal) loadAbsensi();
    else setData(null);
  }, [selectedJadwalId, tanggal, loadAbsensi]);

  const setStatus = (mahasiswaId: number, status: string) => {
    setStatusEdits((prev) => ({ ...prev, [mahasiswaId]: status }));
  };

  const handleSave = async () => {
    if (!dosen || !token || !data) return;
    const items = data.rows.map((row) => {
      const mhsId = row.mahasiswa?.id ?? row.mahasiswa;
      const status = statusEdits[mhsId] ?? row.status ?? 'hadir';
      return { mahasiswaId: mhsId, status };
    });
    setSaving(true);
    try {
      await submitAbsensi(dosen.id, token, {
        jadwalId: Number(selectedJadwalId),
        tanggal,
        items,
      });
      showToast('Absensi berhasil disimpan', 'success');
      loadAbsensi();
    } catch (error: any) {
      showToast(error?.message || 'Gagal menyimpan', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!dosen) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Absensi Perkuliahan</h1>
        <p className="text-slate-600 mt-2">
          Tandai hadir/izin/alfa per pertemuan per kelas. Pilih jadwal dan tanggal pertemuan.
        </p>
      </div>

      <div className="flex flex-wrap gap-4 mb-6">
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
          <label className="block text-sm font-medium text-slate-700 mb-1">Kelas / Matakuliah</label>
          <select
            value={selectedJadwalId}
            onChange={(e) => setSelectedJadwalId(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 min-w-[240px]"
          >
            <option value="">Pilih kelas</option>
            {jadwalList.map((j: any) => (
              <option key={j.id} value={j.id}>
                {j.matakuliah?.nama ?? j.displayName} {j.kelas ? `(${j.kelas})` : ''}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal Pertemuan</label>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-slate-500" />
            <input
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !data ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <ClipboardCheck className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Pilih kelas dan tanggal untuk menampilkan daftar mahasiswa.</p>
        </div>
      ) : data.rows.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <p className="text-slate-600">Belum ada mahasiswa di kelas ini (KRS yang disetujui).</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-slate-900">{data.jadwal?.matakuliah?.nama ?? data.jadwal?.displayName}</h2>
              <p className="text-sm text-slate-600">
                {data.jadwal?.tanggal} — Pertemuan
              </p>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg font-medium hover:bg-teal-600 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
              Simpan Absensi
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-100 text-left text-slate-700">
                  <th className="py-3 px-4">No</th>
                  <th className="py-3 px-4">NIM</th>
                  <th className="py-3 px-4">Nama</th>
                  <th className="py-3 px-4 w-40">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, idx) => {
                  const mhsId = row.mahasiswa?.id ?? row.mahasiswa;
                  const current = statusEdits[mhsId] ?? row.status ?? 'hadir';
                  return (
                    <tr key={mhsId} className="border-t border-slate-100 hover:bg-slate-50/50">
                      <td className="py-2 px-4 text-slate-500">{idx + 1}</td>
                      <td className="py-2 px-4 font-medium">{row.mahasiswa?.nim ?? '-'}</td>
                      <td className="py-2 px-4">{row.mahasiswa?.nama ?? '-'}</td>
                      <td className="py-2 px-4">
                        <select
                          value={current}
                          onChange={(e) => setStatus(mhsId, e.target.value)}
                          className="w-full px-2 py-1 border border-slate-300 rounded text-sm"
                        >
                          <option value="hadir">Hadir</option>
                          <option value="izin">Izin</option>
                          <option value="alfa">Alfa</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
