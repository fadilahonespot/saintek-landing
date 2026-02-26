'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getJadwalDosen, getAbsensiList, submitAbsensi, getTahunAkademikAktif } from '../../lib/api';
import { ClipboardCheck, Save, Loader2, Calendar, CheckCircle2, AlertTriangle } from 'lucide-react';
import { showToast } from '../../components/Toast';

// Map Strapi 'hari' enum value → JS Date.getDay() (0=Sun,1=Mon,...,6=Sat)
const HARI_TO_DAY: Record<string, number> = {
  senin: 1,
  selasa: 2,
  rabu: 3,
  kamis: 4,
  jumat: 5,
  sabtu: 6,
};

function getHariName(hari: string) {
  const map: Record<string, string> = {
    senin: 'Senin', selasa: 'Selasa', rabu: 'Rabu',
    kamis: 'Kamis', jumat: 'Jumat', sabtu: 'Sabtu',
  };
  return map[hari] ?? hari;
}

export default function DosenAbsensiPage() {
  const { user, token } = useAuth();
  const searchParams = useSearchParams();
  const [dosen, setDosen] = useState<any>(null);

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

  // Selected jadwal object (to get 'hari')
  const selectedJadwal = useMemo(
    () => jadwalList.find((j: any) => String(j.id) === selectedJadwalId) ?? null,
    [jadwalList, selectedJadwalId]
  );

  // Today string YYYY-MM-DD (local time)
  const todayStr = useMemo(() => {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  }, []);

  // Validation: is the selected date valid for this jadwal?
  const validationError = useMemo(() => {
    if (!selectedJadwal || !tanggal) return null;

    // Cannot pick a future date
    if (tanggal > todayStr) {
      return 'Tidak dapat mengisi absensi untuk tanggal yang akan datang.';
    }

    // The selected date's day of week must match the jadwal's 'hari'
    // Use local date parse: split YYYY-MM-DD to avoid timezone offset
    const [y, m, d] = tanggal.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const dayOfWeek = dateObj.getDay(); // 0=Sun, 1=Mon, ...
    const jadwalDay = HARI_TO_DAY[selectedJadwal.hari];

    if (dayOfWeek !== jadwalDay) {
      return `Kuliah ini dijadwalkan hari ${getHariName(selectedJadwal.hari)}. Tanggal yang dipilih bukan hari ${getHariName(selectedJadwal.hari)}.`;
    }

    return null;
  }, [selectedJadwal, tanggal, todayStr]);

  // Is absensi already submitted for this date? (all rows have a non-null status)
  const isAlreadyAbsen = useMemo(() => {
    if (!data || data.rows.length === 0) return false;
    return data.rows.every((row) => row.status !== null);
  }, [data]);

  // Read-only if date is NOT today, OR if absensi already submitted
  const isPastDate = tanggal < todayStr;
  const isReadOnly = isPastDate || isAlreadyAbsen;

  useEffect(() => {
    if (!token || !user?.username) return;
    getDosenByNidn(user.username, token).then(setDosen);
  }, [token, user?.username]);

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
    if (!dosen || !token || !selectedJadwalId || !tanggal || validationError) {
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
  }, [dosen, token, selectedJadwalId, tanggal, validationError]);

  useEffect(() => {
    if (selectedJadwalId && tanggal) loadAbsensi();
    else setData(null);
  }, [selectedJadwalId, tanggal, loadAbsensi]);

  const setStatus = (mahasiswaId: number, status: string) => {
    if (isReadOnly) return; // Lock if past date or already submitted
    setStatusEdits((prev) => ({ ...prev, [mahasiswaId]: status }));
  };

  const handleSave = async () => {
    if (!dosen || !token || !data) return;
    if (isReadOnly) {
      showToast(isAlreadyAbsen ? 'Absensi untuk tanggal ini sudah tersimpan.' : 'Tidak dapat mengisi absensi untuk tanggal yang sudah lewat.', 'error');
      return;
    }
    if (validationError) {
      showToast(validationError, 'error');
      return;
    }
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
      <div className="mb-10">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          Absensi <span className="text-teal-600">Mahasiswa</span>
        </h1>
        <p className="text-lg text-slate-500 font-medium mt-2">
          Kelola kehadiran mahasiswa per pertemuan perkuliahan Anda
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
                {j.matakuliah?.nama ?? j.displayName} {j.kelas ? `(${j.kelas})` : ''}{j.hari ? ` — ${getHariName(j.hari)}` : ''}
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
              max={todayStr}
              onChange={(e) => setTanggal(e.target.value)}
              className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
            />
          </div>
          {selectedJadwal?.hari && (
            <p className="text-xs text-slate-500 mt-1">
              Jadwal hari: <strong>{getHariName(selectedJadwal.hari)}</strong>
            </p>
          )}
        </div>
      </div>

      {/* Validation warning */}
      {validationError && (
        <div className="mb-4 flex items-start gap-3 px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : validationError ? (
        // Show nothing if validation fails
        null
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
                {data.jadwal?.tanggal} — {selectedJadwal ? getHariName(selectedJadwal.hari) : ''}
                {selectedJadwal?.jamMulai && ` • ${selectedJadwal.jamMulai}–${selectedJadwal.jamSelesai}`}
              </p>
            </div>

            {isReadOnly ? (
              /* Read-only badge */
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border ${isAlreadyAbsen
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-slate-100 border-slate-300 text-slate-600'
                }`}>
                <CheckCircle2 className="h-5 w-5" />
                {isAlreadyAbsen ? 'Absensi sudah tersimpan' : 'Absensi tidak dapat diubah'}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg font-medium hover:bg-teal-600 disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
                Simpan Absensi
              </button>
            )}
          </div>

          {/* Read-only notice */}
          {isReadOnly && (
            <div className={`px-4 py-2 border-b text-xs flex items-center gap-2 ${isAlreadyAbsen
              ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
              : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}>
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {isAlreadyAbsen
                ? 'Absensi pada tanggal ini sudah diisi. Data hanya untuk ditampilkan.'
                : 'Absensi hanya dapat diisi pada hari itu berlangsung. Tanggal ini sudah lewat.'}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-100 text-left text-slate-700">
                  <th className="py-3 px-4">No</th>
                  <th className="py-3 px-4">NIM</th>
                  <th className="py-3 px-4">Nama</th>
                  <th className="py-3 px-4 w-44">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, idx) => {
                  const mhsId = row.mahasiswa?.id ?? row.mahasiswa;
                  const current = statusEdits[mhsId] ?? row.status ?? 'hadir';
                  const statusColor =
                    current === 'hadir' ? 'text-emerald-700 bg-emerald-50 border-emerald-200' :
                      current === 'izin' ? 'text-amber-700 bg-amber-50 border-amber-200' :
                        'text-red-700 bg-red-50 border-red-200';
                  return (
                    <tr key={mhsId} className={`border-t border-slate-100 ${isReadOnly ? '' : 'hover:bg-slate-50/50'}`}>
                      <td className="py-2 px-4 text-slate-500">{idx + 1}</td>
                      <td className="py-2 px-4 font-medium">{row.mahasiswa?.nim ?? '-'}</td>
                      <td className="py-2 px-4">{row.mahasiswa?.nama ?? '-'}</td>
                      <td className="py-2 px-4">
                        {isReadOnly ? (
                          /* Read-only badge when locked */
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${statusColor}`}>
                            {current === 'hadir' ? 'Hadir' : current === 'izin' ? 'Izin' : 'Alfa'}
                          </span>
                        ) : (
                          <select
                            value={current}
                            onChange={(e) => setStatus(mhsId, e.target.value)}
                            className={`w-full px-2 py-1 border rounded text-sm ${statusColor}`}
                          >
                            <option value="hadir">Hadir</option>
                            <option value="izin">Izin</option>
                            <option value="alfa">Alfa</option>
                          </select>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
            {isAlreadyAbsen
              ? '✓ Absensi sudah tersimpan. Jika perlu koreksi, hubungi administrator.'
              : isPastDate
                ? 'ℹ Absensi hanya dapat diisi pada hari perkuliahan berlangsung (hari ini).'
                : 'Pastikan semua mahasiswa sudah ditandai sebelum menyimpan.'}
          </div>
        </div>
      )}
    </div>
  );
}
