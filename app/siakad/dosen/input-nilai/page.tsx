'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getJadwalDosen, getNilaiInputList, submitNilai } from '../../lib/api';
import { FileText, Save, Loader2 } from 'lucide-react';
import { showToast } from '../../components/Toast';

// 30% Tugas + 30% UTS + 40% UAS (sama dengan backend)
function hitungNilaiAkhir(tugas: number, uts: number, uas: number): number {
  return Math.round((tugas * 0.3 + uts * 0.3 + uas * 0.4) * 100) / 100;
}

function nilaiToGrade(nilai: number): string {
  if (nilai >= 85) return 'A';
  if (nilai >= 80) return 'A-';
  if (nilai >= 75) return 'B+';
  if (nilai >= 70) return 'B';
  if (nilai >= 65) return 'B-';
  if (nilai >= 60) return 'C+';
  if (nilai >= 55) return 'C';
  if (nilai >= 50) return 'C-';
  if (nilai >= 40) return 'D';
  return 'E';
}

export default function DosenInputNilaiPage() {
  const { user, token } = useAuth();
  const [dosen, setDosen] = useState<any>(null);
  const [tahunAkademik, setTahunAkademik] = useState('2025/2026');
  const [semester, setSemester] = useState('ganjil');
  const [jadwalList, setJadwalList] = useState<any[]>([]);
  const [selectedJadwalId, setSelectedJadwalId] = useState<string>('');
  const [data, setData] = useState<{ jadwal: any; rows: any[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [edits, setEdits] = useState<Record<number, { nilaiTugas?: string; nilaiUts?: string; nilaiUas?: string; statusNilai?: string }>>({});

  useEffect(() => {
    if (!token || !user?.username) return;
    getDosenByNidn(user.username, token).then(setDosen);
  }, [token, user?.username]);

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

  const loadNilai = useCallback(async () => {
    if (!dosen || !token || !selectedJadwalId) {
      setData(null);
      return;
    }
    setLoading(true);
    try {
      const res = await getNilaiInputList(dosen.id, token, Number(selectedJadwalId));
      setData(res.data);
      setEdits({});
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat data', 'error');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [dosen, token, selectedJadwalId]);

  useEffect(() => {
    if (selectedJadwalId) loadNilai();
    else setData(null);
  }, [selectedJadwalId, loadNilai]);

  const setEdit = (mahasiswaId: number, field: string, value: string) => {
    setEdits((prev) => ({
      ...prev,
      [mahasiswaId]: {
        ...prev[mahasiswaId],
        [field]: value === '' ? undefined : value,
      },
    }));
  };

  const handleSave = async (row: any) => {
    if (!dosen || !token) return;
    const mhsId = row.mahasiswa?.id ?? row.mahasiswa;
    const mkId = row.matakuliah?.id ?? row.matakuliah;
    const e = edits[mhsId] || {};
    const nilaiTugas = e.nilaiTugas !== undefined ? parseFloat(e.nilaiTugas) : row.nilai?.nilaiTugas;
    const nilaiUts = e.nilaiUts !== undefined ? parseFloat(e.nilaiUts) : row.nilai?.nilaiUts;
    const nilaiUas = e.nilaiUas !== undefined ? parseFloat(e.nilaiUas) : row.nilai?.nilaiUas;
    const statusNilai = e.statusNilai ?? row.nilai?.statusNilai;
    if (nilaiTugas === undefined && nilaiUts === undefined && nilaiUas === undefined && !statusNilai) {
      showToast('Isi minimal satu komponen nilai (Tugas/UTS/UAS) atau status', 'error');
      return;
    }
    setSavingId(mhsId);
    try {
      await submitNilai(dosen.id, token, {
        mahasiswaId: mhsId,
        matakuliahId: mkId,
        tahunAkademik: row.tahunAkademik,
        semester: row.semester,
        ...(nilaiTugas !== undefined && { nilaiTugas }),
        ...(nilaiUts !== undefined && { nilaiUts }),
        ...(nilaiUas !== undefined && { nilaiUas }),
        ...(statusNilai && { statusNilai }),
      });
      showToast('Nilai berhasil disimpan', 'success');
      setEdits((prev) => {
        const next = { ...prev };
        delete next[mhsId];
        return next;
      });
      loadNilai();
    } catch (error: any) {
      showToast(error?.message || 'Gagal menyimpan', 'error');
    } finally {
      setSavingId(null);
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
        <h1 className="text-3xl font-bold text-slate-900">Input Nilai</h1>
        <p className="text-slate-600 mt-2">
          Isi nilai (Tugas, UTS, UAS) untuk matakuliah yang Anda ampu. Nilai akhir dan grade dihitung otomatis.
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
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !data ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Pilih tahun, semester, dan kelas untuk menampilkan daftar mahasiswa.</p>
        </div>
      ) : data.rows.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <p className="text-slate-600">Belum ada mahasiswa di kelas ini (KRS yang disetujui).</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-semibold text-slate-900">{data.jadwal?.matakuliah?.nama ?? data.jadwal?.displayName}</h2>
            <p className="text-sm text-slate-600">{data.jadwal?.tahunAkademik} / {data.jadwal?.semester}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-100 text-left text-slate-700">
                  <th className="py-3 px-4">NIM</th>
                  <th className="py-3 px-4">Nama</th>
                  <th className="py-3 px-4 w-24">Tugas</th>
                  <th className="py-3 px-4 w-24">UTS</th>
                  <th className="py-3 px-4 w-24">UAS</th>
                  <th className="py-3 px-4 w-24">Akhir</th>
                  <th className="py-3 px-4 w-20">Grade</th>
                  <th className="py-3 px-4 w-28">Status</th>
                  <th className="py-3 px-4 w-24">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => {
                  const mhsId = row.mahasiswa?.id ?? row.mahasiswa;
                  const e = edits[mhsId] || {};
                  const n = row.nilai;
                  const tugas = e.nilaiTugas !== undefined ? e.nilaiTugas : (n?.nilaiTugas != null ? String(n.nilaiTugas) : '');
                  const uts = e.nilaiUts !== undefined ? e.nilaiUts : (n?.nilaiUts != null ? String(n.nilaiUts) : '');
                  const uas = e.nilaiUas !== undefined ? e.nilaiUas : (n?.nilaiUas != null ? String(n.nilaiUas) : '');
                  const status = e.statusNilai ?? n?.statusNilai ?? '';
                  const isSaving = savingId === mhsId;
                  // Nilai numerik untuk kalkulasi real-time (pakai nilai edit atau nilai tersimpan)
                  const t = tugas !== '' ? parseFloat(tugas) : (n?.nilaiTugas ?? null);
                  const u = uts !== '' ? parseFloat(uts) : (n?.nilaiUts ?? null);
                  const ua = uas !== '' ? parseFloat(uas) : (n?.nilaiUas ?? null);
                  const hasInput = t != null || u != null || ua != null;
                  const nilaiAkhirRealtime = hasInput ? hitungNilaiAkhir(Number(t ?? 0), Number(u ?? 0), Number(ua ?? 0)) : null;
                  const gradeRealtime = nilaiAkhirRealtime != null ? nilaiToGrade(nilaiAkhirRealtime) : null;
                  const displayAkhir = nilaiAkhirRealtime != null ? nilaiAkhirRealtime.toFixed(2) : (n?.nilaiAkhir != null ? Number(n.nilaiAkhir).toFixed(2) : '-');
                  const displayGrade = gradeRealtime ?? (n?.grade ? String(n.grade).replace('_MINUS', '-').replace('_PLUS', '+') : '-');
                  return (
                    <tr key={mhsId} className="border-t border-slate-100 hover:bg-slate-50/50">
                      <td className="py-2 px-4 font-medium">{row.mahasiswa?.nim ?? '-'}</td>
                      <td className="py-2 px-4">{row.mahasiswa?.nama ?? '-'}</td>
                      <td className="py-2 px-4">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={0.01}
                          value={tugas}
                          onChange={(ev) => setEdit(mhsId, 'nilaiTugas', ev.target.value)}
                          className="w-full px-2 py-1 border border-slate-300 rounded text-center"
                        />
                      </td>
                      <td className="py-2 px-4">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={0.01}
                          value={uts}
                          onChange={(ev) => setEdit(mhsId, 'nilaiUts', ev.target.value)}
                          className="w-full px-2 py-1 border border-slate-300 rounded text-center"
                        />
                      </td>
                      <td className="py-2 px-4">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={0.01}
                          value={uas}
                          onChange={(ev) => setEdit(mhsId, 'nilaiUas', ev.target.value)}
                          className="w-full px-2 py-1 border border-slate-300 rounded text-center"
                        />
                      </td>
                      <td className="py-2 px-4 text-slate-600">{displayAkhir}</td>
                      <td className="py-2 px-4 font-medium">{displayGrade}</td>
                      <td className="py-2 px-4">
                        <select
                          value={status}
                          onChange={(ev) => setEdit(mhsId, 'statusNilai', ev.target.value)}
                          className="w-full px-2 py-1 border border-slate-300 rounded text-center text-sm"
                        >
                          <option value="">-</option>
                          <option value="proses">Proses</option>
                          <option value="final">Final</option>
                        </select>
                      </td>
                      <td className="py-2 px-4">
                        <button
                          type="button"
                          onClick={() => handleSave(row)}
                          disabled={isSaving}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-teal-500 text-white rounded text-xs font-medium hover:bg-teal-600 disabled:opacity-50"
                        >
                          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                          Simpan
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 space-y-1">
            <p><strong>Nilai akhir</strong> = 30% Tugas + 30% UTS + 40% UAS. Akhir dan grade dihitung otomatis saat diisi (realtime) dan disimpan ke server saat klik Simpan.</p>
            <p><strong>Konversi grade:</strong> A (≥85), A− (≥80), B+ (≥75), B (≥70), B− (≥65), C+ (≥60), C (≥55), C− (≥50), D (≥40), E (&lt;40).</p>
          </div>
        </div>
      )}
    </div>
  );
}
