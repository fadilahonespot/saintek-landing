'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getMateriAjarMahasiswa } from '../lib/api';
import { FileText, ExternalLink, BookOpen, Calendar } from 'lucide-react';
import { showToast } from '../components/Toast';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

export default function MateriAjarPage() {
  const { token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [tahunAkademik, setTahunAkademik] = useState('2025/2026');
  const [semester, setSemester] = useState('ganjil');
  const [selectedJadwalId, setSelectedJadwalId] = useState<string>('');
  const [list, setList] = useState<any[]>([]);
  const [jadwalList, setJadwalList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadMahasiswa() {
      if (!token) return;
      try {
        const mhs = await getMahasiswaByUser(token);
        if (mhs) setMahasiswaId(mhs.id);
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat data mahasiswa', 'error');
      }
    }
    loadMahasiswa();
  }, [token]);

  const loadMateri = useCallback(async () => {
    if (!mahasiswaId || !token) {
      setList([]);
      setJadwalList([]);
      return;
    }
    setLoading(true);
    try {
      const res = await getMateriAjarMahasiswa(
        mahasiswaId,
        token,
        tahunAkademik,
        semester,
        selectedJadwalId ? Number(selectedJadwalId) : undefined
      );
      setList(res.data || []);
      setJadwalList(res.jadwalList || []);
      if (!selectedJadwalId && res.jadwalList?.length) {
        setSelectedJadwalId(String((res.jadwalList[0] as any).id));
      }
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat materi ajar', 'error');
      setList([]);
      setJadwalList([]);
    } finally {
      setLoading(false);
    }
  }, [mahasiswaId, token, tahunAkademik, semester, selectedJadwalId]);

  useEffect(() => {
    if (mahasiswaId) loadMateri();
  }, [mahasiswaId, loadMateri]);

  const jenisLabel: Record<string, string> = { rps: 'RPS', materi: 'Materi', tugas: 'Tugas' };

  // Group by jadwal/matakuliah
  const groupedByJadwal = new Map<number, any[]>();
  for (const item of list) {
    const jadwalId = item.jadwal?.id ?? item.jadwal;
    if (jadwalId) {
      if (!groupedByJadwal.has(jadwalId)) {
        groupedByJadwal.set(jadwalId, []);
      }
      groupedByJadwal.get(jadwalId)!.push(item);
    }
  }

  if (!mahasiswaId) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">RPS / Materi Ajar</h1>
        <p className="text-slate-600 mt-2">
          RPS, materi ajar, dan tugas untuk matakuliah yang Anda ambil.
        </p>
      </div>

      <div className="flex flex-wrap gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tahun Akademik</label>
          <select
            value={tahunAkademik}
            onChange={(e) => {
              setTahunAkademik(e.target.value);
              setSelectedJadwalId('');
            }}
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
            onChange={(e) => {
              setSemester(e.target.value);
              setSelectedJadwalId('');
            }}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
          >
            <option value="ganjil">Ganjil</option>
            <option value="genap">Genap</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Matakuliah (opsional)</label>
          <select
            value={selectedJadwalId}
            onChange={(e) => setSelectedJadwalId(e.target.value)}
            className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 min-w-[240px]"
          >
            <option value="">Semua matakuliah</option>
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
      ) : list.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">
            {selectedJadwalId
              ? 'Belum ada RPS/materi/tugas untuk matakuliah ini.'
              : 'Belum ada RPS/materi/tugas untuk semester yang dipilih.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {Array.from(groupedByJadwal.entries()).map(([jadwalId, items]) => {
            const jadwal = jadwalList.find((j: any) => j.id === jadwalId) || items[0]?.jadwal;
            const matakuliah = jadwal?.matakuliah;
            return (
              <div key={jadwalId} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50">
                  <div className="flex items-center gap-2 mb-1">
                    <BookOpen className="h-5 w-5 text-teal-600" />
                    <h2 className="font-semibold text-slate-900">
                      {matakuliah?.nama ?? jadwal?.displayName ?? 'Matakuliah'}
                    </h2>
                  </div>
                  <p className="text-sm text-slate-600">
                    {jadwal?.kelas && `Kelas ${jadwal.kelas} • `}
                    {jadwal?.tahunAkademik} — Semester {jadwal?.semester === 'ganjil' ? 'Ganjil' : 'Genap'}
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-100 text-left text-slate-700">
                        <th className="py-3 px-4">Jenis</th>
                        <th className="py-3 px-4">Judul</th>
                        <th className="py-3 px-4">Deskripsi</th>
                        <th className="py-3 px-4 w-24">Pert. ke</th>
                        <th className="py-3 px-4 w-28">Tanggal</th>
                        <th className="py-3 px-4 w-24">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item: any) => {
                        const fileUrl = item.file?.url ? `${STRAPI_URL}${item.file.url}` : null;
                        const linkUrl = item.link || fileUrl;
                        const deskripsiShort = item.deskripsi
                          ? item.deskripsi.replace(/\s+/g, ' ').slice(0, 60) + (item.deskripsi.length > 60 ? '…' : '')
                          : '—';
                        const tanggalFormatted = item.tanggal
                          ? new Date(item.tanggal).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '—';
                        return (
                          <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                            <td className="py-2 px-4">
                              <span className="px-2 py-0.5 rounded text-xs font-medium bg-teal-100 text-teal-700">
                                {jenisLabel[item.jenis] || item.jenis}
                              </span>
                            </td>
                            <td className="py-2 px-4 font-medium text-slate-900">{item.judul}</td>
                            <td className="py-2 px-4 text-slate-600 max-w-[200px] truncate" title={item.deskripsi || ''}>
                              {deskripsiShort}
                            </td>
                            <td className="py-2 px-4 text-slate-600">{item.pertemuanKe ?? '—'}</td>
                            <td className="py-2 px-4 text-slate-600">{tanggalFormatted}</td>
                            <td className="py-2 px-4">
                              {linkUrl ? (
                                <a
                                  href={linkUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-teal-600 hover:underline"
                                >
                                  <ExternalLink className="h-4 w-4" />
                                  {item.file ? 'Unduh' : 'Link'}
                                </a>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
