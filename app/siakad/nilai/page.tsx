'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getTranskrip, getIPK, getIPS } from '../lib/api';
import { FileText, Award, GraduationCap, TrendingUp, Info, MessageSquareQuote } from 'lucide-react';
import { showToast } from '../components/Toast';
import { SkeletonTable } from '../components/SkeletonLoader';
import type { Nilai } from '../types';

export default function NilaiPage() {
  const { token } = useAuth();
  const [mahasiswaId, setMahasiswaId] = useState<number | null>(null);
  const [transkrip, setTranskrip] = useState<Nilai[]>([]);
  const [ipk, setIpk] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterTahunAkademik, setFilterTahunAkademik] = useState<string>('');
  const [filterSemester, setFilterSemester] = useState<string>('');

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

        // Load transkrip
        const transkripRes = await getTranskrip(mhs.id, token);
        setTranskrip(transkripRes.data?.nilai || []);

        // Load IPK
        try {
          const ipkRes = await getIPK(mhs.id, token);
          setIpk(ipkRes.data?.ipk ?? null);
        } catch {
          // IPK mungkin belum ada
        }
      } catch (error: any) {
        showToast(error?.message || 'Gagal memuat data nilai', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [token]);

  const getGradeColor = (grade: string) => {
    const colors: Record<string, string> = {
      A: 'bg-green-100 text-green-700',
      A_MINUS: 'bg-green-100 text-green-700',
      B_PLUS: 'bg-blue-100 text-blue-700',
      B: 'bg-blue-100 text-blue-700',
      B_MINUS: 'bg-blue-100 text-blue-700',
      C_PLUS: 'bg-yellow-100 text-yellow-700',
      C: 'bg-yellow-100 text-yellow-700',
      C_MINUS: 'bg-orange-100 text-orange-700',
      D: 'bg-red-100 text-red-700',
      E: 'bg-red-100 text-red-700',
    };
    return colors[grade] || 'bg-slate-100 text-slate-700';
  };

  const formatGrade = (grade: string) => {
    const gradeMap: Record<string, string> = {
      A: 'A',
      A_MINUS: 'A-',
      B_PLUS: 'B+',
      B: 'B',
      B_MINUS: 'B-',
      C_PLUS: 'C+',
      C: 'C',
      C_MINUS: 'C-',
      D: 'D',
      E: 'E',
    };
    return gradeMap[grade] || grade;
  };

  if (loading) {
    return (
      <div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Nilai</h1>
          <p className="text-slate-600 mt-2">Daftar nilai akademik Anda</p>
        </div>
        <SkeletonTable rows={8} />
      </div>
    );
  }

  // Group by semester
  const groupedBySemester: Record<string, { nilai: any[]; ips: number | null }> = {};
  transkrip.forEach((nilai) => {
    const key = `${nilai.tahunAkademik || '-'} - ${nilai.semester || '-'}`;
    if (!groupedBySemester[key]) {
      groupedBySemester[key] = { nilai: [], ips: null };
    }
    groupedBySemester[key].nilai.push(nilai);
  });

  // Daftar unik untuk filter dropdown
  const tahunAkademikOptions = Array.from(
    new Set(transkrip.map((n) => n.tahunAkademik).filter(Boolean))
  ).sort() as string[];
  const semesterOptions = Array.from(
    new Set(transkrip.map((n) => n.semester).filter(Boolean))
  ).filter((s) => s === 'ganjil' || s === 'genap');

  // Filter tampilan
  const filteredGroups = Object.entries(groupedBySemester).filter(([key]) => {
    const [ta, sem] = key.split(' - ');
    if (filterTahunAkademik && ta !== filterTahunAkademik) return false;
    if (filterSemester && sem !== filterSemester) return false;
    return true;
  });

  return (
    <div>
      <div className="mb-10">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          Hasil <span className="text-teal-600">Studi</span>
        </h1>
        <p className="text-lg text-slate-500 font-medium mt-2">Lihat capaian akademik dan transkrip nilai Anda</p>
      </div>

      {/* IPK Card */}
      {ipk !== null && (
        <div className="bg-gradient-to-br from-teal-500 to-cyan-500 rounded-xl p-6 mb-8 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-teal-100 mb-2">Indeks Prestasi Kumulatif</p>
              <p className="text-4xl font-bold">{ipk.toFixed(2)}</p>
            </div>
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
              <Award className="h-8 w-8" />
            </div>
          </div>
        </div>
      )}

      {/* Info Grade */}
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 mb-6">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-slate-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-900 mb-2">Konversi Grade ke Bobot</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2 text-xs">
              <div className="flex items-center gap-1">
                <span className="px-2 py-0.5 rounded bg-green-100 text-green-700 font-medium">A</span>
                <span className="text-slate-600">= 4.0</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="px-2 py-0.5 rounded bg-green-100 text-green-700 font-medium">A-</span>
                <span className="text-slate-600">= 3.7</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-medium">B+</span>
                <span className="text-slate-600">= 3.3</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-medium">B</span>
                <span className="text-slate-600">= 3.0</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-medium">B-</span>
                <span className="text-slate-600">= 2.7</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="px-2 py-0.5 rounded bg-yellow-100 text-yellow-700 font-medium">C+</span>
                <span className="text-slate-600">= 2.3</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="px-2 py-0.5 rounded bg-yellow-100 text-yellow-700 font-medium">C</span>
                <span className="text-slate-600">= 2.0</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-700 font-medium">C-</span>
                <span className="text-slate-600">= 1.7</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 font-medium">D</span>
                <span className="text-slate-600">= 1.0</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 font-medium">E</span>
                <span className="text-slate-600">= 0</span>
              </div>
            </div>
            <p className="text-xs text-slate-600 mt-2">
              <strong>IPS</strong> = Σ(Bobot × SKS) / Σ(SKS) per semester • <strong>IPK</strong> = Σ(Bobot × SKS) / Σ(SKS) semua semester
            </p>
          </div>
        </div>
      </div>

      {/* Transkrip */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Transkrip Nilai
          </h2>
          {transkrip.length > 0 && (tahunAkademikOptions.length > 0 || semesterOptions.length > 0) && (
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={filterTahunAkademik}
                onChange={(e) => setFilterTahunAkademik(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="">Semua tahun</option>
                {tahunAkademikOptions.map((ta) => (
                  <option key={ta} value={ta}>{ta}</option>
                ))}
              </select>
              <select
                value={filterSemester}
                onChange={(e) => setFilterSemester(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="">Semua semester</option>
                {semesterOptions.map((s) => (
                  <option key={s} value={s}>{s === 'ganjil' ? 'Ganjil' : 'Genap'}</option>
                ))}
              </select>
            </div>
          )}
        </div>
        {transkrip.length === 0 ? (
          <div className="p-12 text-center">
            <GraduationCap className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600">Belum ada nilai yang tercatat</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredGroups.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                Tidak ada nilai untuk filter yang dipilih. Coba ubah tahun akademik atau semester.
              </div>
            ) : (
              filteredGroups.map(([semester, semesterData]) => {
                const nilaiList = semesterData.nilai;
                // Hitung IPS untuk semester ini
                let totalBobot = 0;
                let totalSks = 0;

                nilaiList.forEach((nilai) => {
                  if (nilai.bobot !== null && nilai.bobot !== undefined && nilai.matakuliah?.sks) {
                    totalBobot += nilai.bobot * nilai.matakuliah.sks;
                    totalSks += nilai.matakuliah.sks;
                  }
                });

                const ips = totalSks > 0 ? (totalBobot / totalSks).toFixed(2) : null;

                return (
                  <div key={semester} className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-slate-900">{semester}</h3>
                      {ips && (
                        <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-lg border border-teal-200">
                          <TrendingUp className="h-5 w-5 text-teal-600" />
                          <div>
                            <p className="text-xs text-slate-600">Indeks Prestasi Semester</p>
                            <p className="text-lg font-bold text-teal-700">{ips}</p>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-slate-50 border-b border-slate-200">
                          <tr>
                            <th className="px-4 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">Kode</th>
                            <th className="px-4 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">Mata Kuliah</th>
                            <th className="px-4 py-3 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">SKS</th>
                            <th className="px-4 py-3 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tugas</th>
                            <th className="px-4 py-3 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">UTS</th>
                            <th className="px-4 py-3 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">UAS</th>
                            <th className="px-4 py-3 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">Akhir</th>
                            <th className="px-4 py-3 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">Grade</th>
                            <th className="px-4 py-3 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bobot</th>
                            <th className="px-4 py-3 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {nilaiList.map((nilai, idx) => (
                            <tr key={nilai.id ?? `kosong-${nilai.matakuliah?.id}-${nilai.tahunAkademik}-${nilai.semester}-${idx}`} className="hover:bg-slate-50/80 transition-colors">
                              <td className="px-4 py-4 text-slate-600 font-mono text-xs">{nilai.matakuliah?.kode || '-'}</td>
                              <td className="px-4 py-4">
                                <p className="font-bold text-slate-800 text-sm">{nilai.matakuliah?.nama || '-'}</p>
                                {nilai.keterangan && (
                                  <div className="flex items-start gap-1.5 mt-1.5 bg-teal-50/40 p-2 rounded-lg border border-teal-100/50">
                                    <MessageSquareQuote className="h-3.5 w-3.5 text-teal-600 mt-0.5 flex-shrink-0" />
                                    <p className="text-[11px] text-teal-700 italic leading-relaxed">
                                      &ldquo;{nilai.keterangan}&rdquo;
                                    </p>
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-4 text-slate-600 text-center text-sm">{nilai.matakuliah?.sks || 0}</td>
                              <td className="px-4 py-4 text-slate-600 text-center font-medium text-sm">{nilai.nilaiTugas ?? '-'}</td>
                              <td className="px-4 py-4 text-slate-600 text-center font-medium text-sm">{nilai.nilaiUts ?? '-'}</td>
                              <td className="px-4 py-4 text-slate-600 text-center font-medium text-sm">{nilai.nilaiUas ?? '-'}</td>
                              <td className="px-4 py-4 text-teal-600 text-center font-black text-sm">{nilai.nilaiAkhir ?? '-'}</td>
                              <td className="px-4 py-4 text-center">
                                {(nilai.grade || nilai.statusNilai === 'kosong') && (
                                  <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-black shadow-sm ring-1 ring-inset ring-black/5 ${getGradeColor(nilai.grade || 'E')}`}>
                                    {formatGrade(nilai.grade || 'E')}
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-4 text-slate-600 text-center font-medium text-sm">{nilai.bobot ?? '-'}</td>
                              <td className="px-4 py-4 text-center">
                                <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${nilai.statusNilai === 'final' ? 'bg-green-100 text-green-700' : nilai.statusNilai === 'kosong' ? 'bg-amber-100 text-amber-700' : 'bg-yellow-100 text-yellow-700'
                                  }`}>
                                  {nilai.statusNilai === 'final' ? 'Final' : nilai.statusNilai === 'kosong' ? 'Kosong' : 'Proses'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
