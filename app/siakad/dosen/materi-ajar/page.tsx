'use client';

import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getMateriAjarJadwal, getMateriAjarList, createMateriAjar, updateMateriAjar, uploadFile, getMateriAjarStats, getTahunAkademikAktif, getAcademicInfo, getStrapiMediaUrl } from '../../lib/api';
import { showToast } from '../../components/Toast';
import * as XLSX from 'xlsx';
import { FileText, Plus, Loader2, ExternalLink, Star, MessageCircle, Pencil, Eye, EyeOff, Upload, Gamepad2, Trash2, CheckCircle2, List, X, Download, FileJson, FileSpreadsheet, Printer, ClipboardList, ArrowLeft } from 'lucide-react';
import MateriAjarRatingModal from '../../components/MateriAjarRatingModal';
import MateriAjarCommentsModal from '../../components/MateriAjarCommentsModal';
import MateriAjarDetailModal from '../../components/MateriAjarDetailModal';
import TugasSubmissionsModal from '../../components/TugasSubmissionsModal';
import { downloadFile } from '../../utils/download';
import QuizSubmissionsModal from '../../components/QuizSubmissionsModal';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

// ---------- Bulk Quiz Import Modal ----------
function BulkQuizImportModal({ onImport, onClose }: { onImport: (questions: any[], mode: 'append' | 'replace') => void; onClose: () => void }) {
  const [tab, setTab] = useState<'aiken' | 'excel'>('aiken');
  const [mode, setMode] = useState<'append' | 'replace'>('append');
  const [aikenText, setAikenText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAikenImport = () => {
    if (!aikenText.trim()) return showToast('Masukkan teks format Aiken', 'error');

    try {
      const lines = aikenText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      const parsed: any[] = [];
      let currentQ: any = null;

      for (const line of lines) {
        if (line.match(/^[A-Z][.)]\s/i)) {
          if (currentQ) currentQ.options.push(line.substring(2).trim());
        } else if (line.toUpperCase().startsWith('ANSWER:')) {
          if (currentQ) {
            const ansChar = line.split(':')[1].trim().toUpperCase();
            currentQ.correctAnswer = ansChar.charCodeAt(0) - 65;
            parsed.push(currentQ);
            currentQ = null;
          }
        } else {
          if (currentQ) parsed.push(currentQ);
          currentQ = {
            id: Math.random(),
            question: line,
            options: [],
            correctAnswer: 0
          };
        }
      }
      if (currentQ) parsed.push(currentQ);

      const valid = parsed.filter(q => q.question && q.options.length >= 2);
      if (valid.length === 0) throw new Error('Format Aiken tidak valid atau tidak ditemukan soal');

      onImport(valid, mode);
      showToast(`Berhasil mengimpor ${valid.length} soal`, 'success');
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Gagal mengurai format Aiken', 'error');
    }
  };

  const handleExcelImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws) as any[];

        const parsed = rows.map((r, idx) => {
          const options = [
            r['Opsi A'] || r['A'],
            r['Opsi B'] || r['B'],
            r['Opsi C'] || r['C'],
            r['Opsi D'] || r['D'],
            r['Opsi E'] || r['E']
          ].filter(o => o !== undefined && o !== '').map(o => String(o).trim());

          const ans = String(r['Kunci Jawaban'] || r['Kunci'] || r['Answer'] || 'A').toUpperCase();
          const correctIdx = ans.charCodeAt(0) - 65;

          return {
            id: Math.random() + idx,
            question: String(r['Pertanyaan'] || r['Question'] || '').trim(),
            options,
            correctAnswer: correctIdx >= 0 && correctIdx < options.length ? correctIdx : 0
          };
        }).filter(q => q.question && q.options.length >= 2);

        if (parsed.length === 0) throw new Error('File Excel kosong atau format tidak sesuai');
        onImport(parsed, mode);
        showToast(`Berhasil mengimpor ${parsed.length} soal`, 'success');
        onClose();
      } catch (err: any) {
        showToast(err.message || 'Gagal membaca file Excel', 'error');
      }
    };
    reader.readAsBinaryString(file);
  };

  const downloadTemplate = () => {
    const data = [
      { 'Pertanyaan': 'Contoh pertanyaan 1?', 'Opsi A': 'Jawaban A', 'Opsi B': 'Jawaban B', 'Opsi C': 'Jawaban C', 'Opsi D': 'Jawaban D', 'Kunci Jawaban': 'A' }
    ];
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Kuis');
    XLSX.writeFile(wb, 'Template_Bank_Soal_Kuis.xlsx');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-rose-50/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-500 text-white rounded-2xl shadow-lg shadow-rose-200">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 leading-tight">Bulk Import Bank Soal</h3>
              <p className="text-xs text-slate-500 font-medium">Unggah banyak soal sekaligus</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-rose-100 text-slate-400 hover:text-rose-600 rounded-full transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex p-1 bg-slate-100 rounded-2xl mb-6">
            <button
              onClick={() => setTab('aiken')}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${tab === 'aiken' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <FileJson className="h-4 w-4" /> Aiken Format (Teks)
            </button>
            <button
              onClick={() => setTab('excel')}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${tab === 'excel' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <FileSpreadsheet className="h-4 w-4" /> Excel / CSV
            </button>
          </div>

          <div className="flex items-center gap-3 p-3 bg-rose-50/50 rounded-2xl border border-rose-100 mb-6">
            <label className="text-[10px] font-black text-rose-900 uppercase tracking-widest ml-1">Mode Impor:</label>
            <div className="flex gap-2 flex-1">
              <button
                onClick={() => setMode('append')}
                className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all ${mode === 'append' ? 'bg-rose-500 text-white shadow-md shadow-rose-200' : 'bg-white text-slate-500 border border-slate-200'}`}
              >
                Tambah Ke Daftar (Merge)
              </button>
              <button
                onClick={() => setMode('replace')}
                className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all ${mode === 'replace' ? 'bg-rose-500 text-white shadow-md shadow-rose-200' : 'bg-white text-slate-500 border border-slate-200'}`}
              >
                Ganti Semua (Overwrite)
              </button>
            </div>
          </div>

          {tab === 'aiken' ? (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl">
                <h4 className="text-[10px] font-black text-amber-900 uppercase tracking-wider mb-1">Contoh Format Aiken (Teks)</h4>
                <pre className="text-[9px] font-mono text-amber-700 leading-relaxed bg-white/50 p-3 rounded-xl">
                  {`Pertanyaan kuis di sini?
A. Pilihan satu
B. Pilihan dua
C. Pilihan tiga
ANSWER: A`}
                </pre>
              </div>
              <textarea
                value={aikenText}
                onChange={(e) => setAikenText(e.target.value)}
                placeholder="Paste daftar soal format Aiken di sini..."
                rows={8}
                className="w-full bg-slate-50 border-2 border-slate-100 focus:border-rose-500 focus:bg-white rounded-2xl p-4 text-sm font-medium transition-all outline-none resize-none"
              />
              <button
                onClick={handleAikenImport}
                className="w-full py-4 bg-rose-600 text-white rounded-2xl font-black text-sm shadow-xl shadow-rose-200 hover:bg-rose-700 active:scale-95 transition-all"
              >
                Impor Sekarang
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="border-4 border-dashed border-slate-100 rounded-3xl p-10 text-center flex flex-col items-center gap-4 hover:border-rose-200 hover:bg-rose-50/30 transition-all cursor-pointer group" onClick={() => fileInputRef.current?.click()}>
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                  <FileSpreadsheet className="h-8 w-8 text-slate-300 group-hover:text-rose-500" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-700">Pilih File Excel Kuis</h4>
                  <p className="text-xs text-slate-400 mt-1">Gunakan template yang disediakan agar data terbaca</p>
                </div>
                <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx,.xls,.csv" onChange={handleExcelImport} />
                <button className="px-6 py-2 bg-white text-rose-600 rounded-xl text-xs font-black ring-1 ring-slate-100 group-hover:ring-rose-200 transition-all">Pilih Berkas</button>
              </div>

              <button
                onClick={downloadTemplate}
                className="w-full py-4 text-slate-500 hover:text-rose-600 font-bold text-xs flex items-center justify-center gap-2 border-2 border-dashed border-slate-100 rounded-2xl hover:bg-rose-50/50 hover:border-rose-100 transition-all"
              >
                <Download className="h-4 w-4" /> Unduh Template Excel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DosenMateriAjarPage() {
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
  const [activeConfig, setActiveConfig] = useState<{ tahunAkademik: string; semester: string } | null>(null);
  const [jadwalList, setJadwalList] = useState<any[]>([]);
  const [selectedJadwalId, setSelectedJadwalId] = useState<string>(() => searchParams.get('jadwalId') || '');
  const formRef = useRef<HTMLDivElement>(null);
  const [academicInfo, setAcademicInfo] = useState<any>(null);
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [form, setForm] = useState({
    jenis: 'materi',
    judul: '',
    deskripsi: '',
    pertemuanKe: '',
    tanggal: '',
    deadline: '',
    link: '',
    videoUrl: '',
    embedCode: '',
    questions: '',
    maxAttempts: '',
    quizDuration: '',
  });
  const [file, setFile] = useState<File | null>(null);
  const [isExistingFileRemoved, setIsExistingFileRemoved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statsMap, setStatsMap] = useState<Record<number, { average: number; ratingCount: number; commentCount: number }>>({});

  useEffect(() => {
    if (!token) return;
    getAcademicInfo(token).then((res) => {
      if (res.data) setAcademicInfo(res.data);
    });
  }, [token]);

  const handlePrintQuiz = () => {
    const questions = Array.isArray((form as any).questions)
      ? (form as any).questions
      : (() => {
        try {
          const parsed = JSON.parse((form as any).questions || '[]');
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      })();

    if (questions.length === 0) {
      showToast('Tidak ada pertanyaan untuk dicetak. Masukkan soal terlebih dahulu.', 'error');
      return;
    }

    if (!academicInfo) {
      showToast('Data akademik belum dimuat, silakan coba sesaat lagi.', 'info');
      return;
    }

    const selectedJadwal = jadwalList.find(j => String(j.id) === selectedJadwalId);
    const courseName = selectedJadwal?.matakuliah?.nama || 'Mata Kuliah';
    const classLabel = selectedJadwal?.kelas || '';
    const lecturerName = [dosen?.gelarDepan, dosen?.nama, dosen?.gelarBelakang].filter(Boolean).join(' ') || 'Dosen Pengampu';

    // Get faculty name from dosen data or fallback to academicInfo
    const faculty = dosen?.programs?.[0]?.faculty_rel || {};
    const namaFakultas = faculty.namaFakultas || academicInfo.namaFakultas || 'Fakultas ....................';
    const logoUrl = getStrapiMediaUrl(academicInfo.logoUrl) || "/Universitas_Saintek_Muhammadiyah.png";

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Cetak Soal Kuis - ${form.judul}</title>
          <style>
            @media print {
              @page { margin: 1cm 1.5cm; }
              .no-print { display: none; }
            }
            body { 
              font-family: 'Times New Roman', Times, serif; 
              color: #000; 
              padding: 0; 
              margin: 0;
              line-height: 1.4; 
            }
            .container { max-width: 850px; margin: 0 auto; padding: 10px; }
            
            /* Kop Surat Styles (Synced with Laporan Mengajar) */
            .kop-surat { 
              border-bottom: 4px double #000; 
              padding-bottom: 12px; 
              margin-bottom: 25px; 
              display: flex; 
              align-items: center; 
              gap: 20px;
            }
            .logo-img { 
              width: 90px; 
              height: 90px; 
              object-fit: contain;
              flex-shrink: 0;
            }
            .kop-text { text-align: center; flex: 1; pr: 20px; }
            .kop-text h1 { margin: 0; font-size: 19px; font-weight: bold; text-transform: uppercase; line-height: 1.2; }
            .kop-text h2 { margin: 2px 0; font-size: 17px; font-weight: bold; text-transform: uppercase; line-height: 1.2; }
            .kop-text .info { font-size: 10px; margin-top: 5px; font-family: sans-serif; color: #444; }
            
            /* Info Section */
            .info-section { 
              margin: 25px 0; 
              font-size: 14px;
              border-bottom: 1px solid #000;
              padding-bottom: 15px;
            }
            .info-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 8px 50px;
            }
            .info-item { display: flex; }
            .info-label { width: 120px; font-weight: bold; flex-shrink: 0; }
            .info-sep { margin: 0 8px; }
            
            .doc-title { 
              text-align: center; 
              font-size: 17px; 
              font-weight: bold; 
              text-decoration: underline; 
              margin-bottom: 25px; 
              text-transform: uppercase; 
              letter-spacing: 1px;
            }
            
            /* Questions */
            .questions-list { margin-top: 25px; }
            .question-block { margin-bottom: 22px; page-break-inside: avoid; }
            .question-header { display: flex; gap: 10px; font-weight: normal; margin-bottom: 8px; font-size: 15px; }
            .options-grid { 
              display: grid; 
              grid-template-columns: 1fr; 
              padding-left: 25px; 
              gap: 4px;
              font-size: 14px;
            }
            .option-item { display: flex; gap: 10px; }
            .option-mark { width: 20px; font-weight: bold; }
            
            footer {
              margin-top: 50px;
              display: flex;
              justify-content: space-between;
              font-size: 12px;
            }
            .signature-box { text-align: center; width: 250px; }
            .sig-space { height: 75px; }

            .instruction-box {
               font-style: italic; 
               font-size: 13px; 
               margin-bottom: 25px; 
               border: 1px dashed #000; 
               padding: 12px; 
               border-radius: 4px; 
               line-height: 1.5;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="kop-surat">
              <img src="${logoUrl}" alt="Logo" class="logo-img" />
              <div class="kop-text">
                <h1>${academicInfo.namaKampus}</h1>
                <h2>${namaFakultas}</h2>
                <div class="info">
                  <p>${academicInfo.alamat}</p>
                  <p>Telp: ${academicInfo.telepon} | Website: ${academicInfo.website} | Email: ${academicInfo.email}</p>
                </div>
              </div>
            </div>
            
            <div class="doc-title">LEMBAR SOAL KUIS MAHASISWA</div>
            
            <div class="info-section">
              <div class="info-grid">
                <div class="info-item">
                  <span class="info-label">Mata Kuliah</span>
                  <span class="info-sep">:</span>
                  <span>${courseName}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Pertemuan</span>
                  <span class="info-sep">:</span>
                  <span>Ke-${form.pertemuanKe || '-'}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Kelas</span>
                  <span class="info-sep">:</span>
                  <span>${classLabel || '-'}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Waktu</span>
                  <span class="info-sep">:</span>
                  <span>${form.quizDuration || '-'} Menit</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Dosen</span>
                  <span class="info-sep">:</span>
                  <span>${lecturerName}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Tahun / Sem.</span>
                  <span class="info-sep">:</span>
                  <span>${tahunAkademik} / ${semester.toUpperCase()}</span>
                </div>
              </div>
            </div>
            
            <div class="instruction-box">
              <strong>Petunjuk Umum:</strong><br>
              1. Bacalah basmalah sebelum mengerjakan.<br>
              2. Bacalah setiap butir pertanyaan dengan teliti.<br>
              3. Pilihlah satu jawaban yang paling benar dengan memberi tanda silang (X) atau lingkaran (O) pada huruf A, B, C, D atau E.<br>
              4. Kerjakan dengan jujur, mandiri, dan teliti.
            </div>
            
            <div class="questions-list">
              ${questions.map((q: any, idx: number) => `
                <div class="question-block">
                  <div class="question-header">
                    <span style="font-weight:bold">${idx + 1}.</span>
                    <span>${q.question}</span>
                  </div>
                  <div class="options-grid">
                    ${q.options.map((opt: string, oIdx: number) => `
                      <div class="option-item">
                        <span class="option-mark">${String.fromCharCode(65 + oIdx)}.</span>
                        <span>${opt}</span>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
            
            <footer style="page-break-inside: avoid;">
              <div>
                <em>Generated by SIAKAD Sistem - ${new Date().toLocaleDateString('id-ID')}</em>
              </div>
              <div class="signature-box">
                <p>${academicInfo.kota || 'Indonesia'}, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                <p>Dosen Pengampu,</p>
                <div class="sig-space"></div>
                <p><strong>(${lecturerName})</strong></p>
                <p>NIDN. ${dosen?.nidn || '.........'}</p>
              </div>
            </footer>
          </div>
          
          <script>
            window.onload = () => {
              window.print();
              // window.close(); // Optional: close tab after print dialog
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const handlePrintMateriAjar = () => {
    if (!list || list.length === 0) {
      showToast('Tidak ada daftar materi ajar untuk dicetak.', 'error');
      return;
    }

    if (!academicInfo) {
      showToast('Data akademik belum dimuat, silakan coba sesaat lagi.', 'info');
      return;
    }

    const selectedJadwal = jadwalList.find(j => (j.documentId || String(j.id)) === selectedJadwalId);
    const courseName = selectedJadwal?.matakuliah?.nama || 'Seluruh Mata Kuliah';
    const classLabel = selectedJadwal?.kelas || '';
    const lecturerName = [dosen?.gelarDepan, dosen?.nama, dosen?.gelarBelakang].filter(Boolean).join(' ') || 'Dosen Pengampu';

    const faculty = dosen?.programs?.[0]?.faculty_rel || {};
    const namaFakultas = faculty.namaFakultas || academicInfo.namaFakultas || 'Fakultas ....................';
    const logoUrl = getStrapiMediaUrl(academicInfo.logoUrl) || "/Universitas_Saintek_Muhammadiyah.png";

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Daftar Materi Ajar - ${courseName}</title>
          <style>
            @media print {
              @page { margin: 1cm 1.5cm; }
            }
            body { 
              font-family: 'Times New Roman', Times, serif; 
              color: #000; 
              padding: 0; 
              margin: 0;
              line-height: 1.4; 
            }
            .container { max-width: 850px; margin: 0 auto; padding: 10px; }
            
            .kop-surat { 
              border-bottom: 4px double #000; 
              padding-bottom: 12px; 
              margin-bottom: 25px; 
              display: flex; 
              align-items: center; 
              gap: 20px;
            }
            .logo-img { 
              width: 90px; 
              height: 90px; 
              object-fit: contain;
              flex-shrink: 0;
            }
            .kop-text { text-align: center; flex: 1; pr: 20px; }
            .kop-text h1 { margin: 0; font-size: 19px; font-weight: bold; text-transform: uppercase; line-height: 1.2; }
            .kop-text h2 { margin: 2px 0; font-size: 17px; font-weight: bold; text-transform: uppercase; line-height: 1.2; }
            .kop-text .info { font-size: 10px; margin-top: 5px; font-family: sans-serif; color: #444; }
            
            .info-section { 
              margin: 25px 0; 
              font-size: 14px;
              border-bottom: 1px solid #000;
              padding-bottom: 15px;
            }
            .info-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 8px 50px;
            }
            .info-item { display: flex; }
            .info-label { width: 120px; font-weight: bold; flex-shrink: 0; }
            .info-sep { margin: 0 8px; }
            
            .doc-title { 
              text-align: center; 
              font-size: 17px; 
              font-weight: bold; 
              text-decoration: underline; 
              margin-bottom: 25px; 
              text-transform: uppercase; 
            }
            
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 20px;
              font-size: 13px;
            }
            th, td {
              border: 1px solid #000;
              padding: 8px 10px;
              text-align: left;
            }
            th {
              background-color: #f5f5f5;
              text-align: center;
              font-weight: bold;
              text-transform: uppercase;
            }
            .text-center { text-align: center; }
            
            footer {
              margin-top: 50px;
              display: flex;
              justify-content: space-between;
              font-size: 12px;
            }
            .signature-box { text-align: center; width: 250px; }
            .sig-space { height: 75px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="kop-surat">
              <img src="${logoUrl}" alt="Logo" class="logo-img" />
              <div class="kop-text">
                <h1>${academicInfo.namaKampus}</h1>
                <h2>${namaFakultas}</h2>
                <div class="info">
                  <p>${academicInfo.alamat}</p>
                  <p>Telp: ${academicInfo.telepon} | Website: ${academicInfo.website} | Email: ${academicInfo.email}</p>
                </div>
              </div>
            </div>
            
            <div class="doc-title">LAPORAN REKAPITULASI MATERI AJAR & TUGAS</div>
            
            <div class="info-section">
              <div class="info-grid">
                <div class="info-item">
                  <span class="info-label">Mata Kuliah</span>
                  <span class="info-sep">:</span>
                  <span>${courseName}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Tahun / Sem.</span>
                  <span class="info-sep">:</span>
                  <span>${tahunAkademik} / ${semester.toUpperCase()}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Kelas</span>
                  <span class="info-sep">:</span>
                  <span>${classLabel || '-'}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Dosen</span>
                  <span class="info-sep">:</span>
                  <span>${lecturerName}</span>
                </div>
              </div>
            </div>
            
            <table>
              <thead>
                <tr>
                  <th style="width: 40px;">No</th>
                  <th style="width: 70px;">Pert.</th>
                  <th style="width: 80px;">Jenis</th>
                  <th>Judul / Topik Materi</th>
                  <th style="width: 100px;">Tgl Terbit</th>
                  <th style="width: 80px;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${list.sort((a, b) => (a.pertemuanKe || 0) - (b.pertemuanKe || 0)).map((item, idx) => {
      const releaseDate = item.tanggal ? new Date(item.tanggal) : null;
      const isPublished = !releaseDate || releaseDate <= new Date();
      return `
                    <tr>
                      <td class="text-center">${idx + 1}</td>
                      <td class="text-center">${item.pertemuanKe || '-'}</td>
                      <td class="text-center">${item.jenis.toUpperCase()}</td>
                      <td>${item.judul}</td>
                      <td class="text-center">${releaseDate ? releaseDate.toLocaleDateString('id-ID') : '-'}</td>
                      <td class="text-center">${isPublished ? 'TERBIT' : 'DRAFT'}</td>
                    </tr>
                  `;
    }).join('')}
              </tbody>
            </table>
            
            <footer style="page-break-inside: avoid;">
              <div>
                <em>Sistem Informasi Akademik - Dicetak pada: ${new Date().toLocaleDateString('id-ID')}</em>
              </div>
              <div class="signature-box">
                <p>${academicInfo.kota || 'Indonesia'}, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                <p>Dosen Pengampu,</p>
                <div class="sig-space"></div>
                <p><strong>(${lecturerName})</strong></p>
                <p>NIDN. ${dosen?.nidn || '.........'}</p>
              </div>
            </footer>
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const skipMateriLoadRef = useRef(!searchParams.get('jadwalId'));
  const [ratingModalItem, setRatingModalItem] = useState<{ id: number; judul: string } | null>(null);
  const [commentsModalItem, setCommentsModalItem] = useState<{ id: number; judul: string } | null>(null);
  const [detailModalItem, setDetailModalItem] = useState<any | null>(null);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [submissionsModalItem, setSubmissionsModalItem] = useState<any | null>(null);
  const [quizSubmissionsModalItem, setQuizSubmissionsModalItem] = useState<any | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [pagination, setPagination] = useState<{ page: number; pageSize: number; total: number; pageCount: number }>({
    page: 1,
    pageSize: 10,
    total: 0,
    pageCount: 0,
  });

  const setStatsFromResponse = useCallback(
    (data: Record<string | number, { average: number; ratingCount: number; commentCount: number }> | undefined) => {
      if (!data || typeof data !== 'object') {
        setStatsMap({});
        return;
      }
      const next: Record<number, { average: number; ratingCount: number; commentCount: number }> = {};
      for (const key of Object.keys(data)) {
        const val = data[key];
        if (val && typeof val.average === 'number') {
          const numKey = Number(key);
          if (!Number.isNaN(numKey)) next[numKey] = val;
        }
      }
      setStatsMap(next);
    },
    []
  );

  useEffect(() => {
    if (!token || !user?.username) {
      setDosen(null);
      setJadwalList([]);
      setList([]);
      setSelectedJadwalId('');
      setStatsMap({});
      return;
    }
    let cancelled = false;
    setDosen(null);
    setJadwalList([]);
    setList([]);
    getDosenByNidn(user.username, token).then((d) => {
      if (cancelled) return;
      setDosen(d);
      if (!d) setSelectedJadwalId('');
    });
    return () => { cancelled = true; };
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
      const res = await getMateriAjarJadwal(dosen.documentId || dosen.id, token, tahunAkademik, semester);
      setJadwalList(res.data || []);
    } catch {
      setJadwalList([]);
    }
  }, [dosen?.documentId, dosen?.id, token, tahunAkademik, semester]);

  useEffect(() => {
    if (dosen) loadJadwal();
  }, [dosen?.documentId, dosen?.id, loadJadwal]);

  useEffect(() => {
    const id = searchParams.get('jadwalId');
    if (id) {
      setSelectedJadwalId(id);
      skipMateriLoadRef.current = false;
    }
  }, [searchParams]);

  useEffect(() => {
    if (selectedJadwalId && jadwalList.length > 0) {
      const exists = jadwalList.some((j: any) => (j.documentId || String(j.id)) === selectedJadwalId);
      if (!exists) setSelectedJadwalId('');
    }
  }, [jadwalList, selectedJadwalId]);

  const loadMateri = useCallback(async () => {
    if (!dosen || !token) {
      setList([]);
      setStatsMap({});
      setPagination((p) => ({ ...p, total: 0, pageCount: 0 }));
      return;
    }
    setLoading(true);
    try {
      const res = await getMateriAjarList(
        dosen.documentId || dosen.id,
        token,
        selectedJadwalId || undefined,
        page,
        pageSize,
        tahunAkademik,
        semester
      );
      const data = res.data || [];
      setList(data);
      if (res.pagination) setPagination(res.pagination);
      const materiIds = data.map((m: any) => m.id).filter(Boolean);
      if (materiIds.length > 0) {
        try {
          const statsRes = await getMateriAjarStats(materiIds, token);
          setStatsFromResponse(statsRes.data);
        } catch {
          setStatsMap({});
        }
      } else {
        setStatsMap({});
      }
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat materi ajar', 'error');
      setList([]);
      setStatsMap({});
    } finally {
      setLoading(false);
    }
  }, [dosen?.documentId, dosen?.id, token, selectedJadwalId, page, pageSize, tahunAkademik, semester, setStatsFromResponse]);

  useEffect(() => {
    if (!dosen || !token) return;
    if (skipMateriLoadRef.current) return;
    loadMateri();
  }, [dosen?.documentId, dosen?.id, token, selectedJadwalId, page, loadMateri]);

  const autoOpenedMateriRef = useRef<string | null>(null);

  // Handle auto-open comment modal from query param (notification link)
  useEffect(() => {
    const materiIdFromParam = searchParams.get('materi');
    if (!materiIdFromParam) {
      autoOpenedMateriRef.current = null;
      return;
    }

    if (materiIdFromParam && list.length > 0 && autoOpenedMateriRef.current !== materiIdFromParam) {
      const item = list.find((m: any) => String(m.id) === materiIdFromParam);
      if (item) {
        setCommentsModalItem({ id: item.id, judul: item.judul });
        autoOpenedMateriRef.current = materiIdFromParam;
        // Scroll to the item if possible
        const el = document.getElementById(`materi-${item.id}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [searchParams, list]);

  const resetForm = () => {
    setForm({ jenis: 'materi', judul: '', deskripsi: '', pertemuanKe: '', tanggal: '', deadline: '', link: '', videoUrl: '', embedCode: '', questions: '', maxAttempts: '', quizDuration: '' });
    setFile(null);
    setIsExistingFileRemoved(false);
    setEditingItem(null);
  };

  const openEditForm = (item: any) => {
    try {
      const jadwalId = item.jadwal?.documentId || item.jadwal?.id || item.jadwal;
      setEditingItem(item);

      const formatDateTime = (dateStr: string | null) => {
        if (!dateStr) return '';
        try {
          const d = new Date(dateStr);
          if (isNaN(d.getTime())) return '';
          // Konversi ke local time untuk input datetime-local
          return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        } catch (e) {
          return '';
        }
      };

      setForm({
        jenis: item.jenis || 'materi',
        judul: item.judul || '',
        deskripsi: item.deskripsi || '',
        pertemuanKe: item.pertemuanKe != null ? String(item.pertemuanKe) : '',
        tanggal: formatDateTime(item.tanggal),
        deadline: formatDateTime(item.deadline),
        link: item.link || '',
        videoUrl: item.videoUrl || '',
        embedCode: item.embedCode || '',
        questions: item.questions ? (typeof item.questions === 'string' ? item.questions : JSON.stringify(item.questions, null, 2)) : '',
        maxAttempts: item.maxAttempts != null ? String(item.maxAttempts) : '',
        quizDuration: item.quizDuration != null ? String(item.quizDuration) : '',
      });
      setFile(null);
      setIsExistingFileRemoved(false);

      if (jadwalId) {
        setSelectedJadwalId(String(jadwalId));
        skipMateriLoadRef.current = false;
      }
      setShowForm(true);
      setDetailModalItem(null);

      // Scroll ke atas agar form terlihat (karena list di bawah)
      setTimeout(() => {
        if (formRef.current) {
          formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 100);
    } catch (err: any) {
      console.error('Error in openEditForm:', err);
      showToast('Gagal memuat data edit. Silakan coba lagi.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dosen || !token) return;
    if (!form.judul.trim()) {
      showToast('Judul wajib diisi', 'error');
      return;
    }
    if (!editingItem && !selectedJadwalId) {
      showToast('Pilih kelas terlebih dahulu', 'error');
      return;
    }
    // Unified validation for Create & Edit
    const hasLink = form.link.trim();
    const hasNewFile = !!file;
    const hasExistingFile = !!(editingItem?.file);
    const hasVideo = form.videoUrl.trim();
    const hasEmbed = form.embedCode.trim();

    const hasQuestions = form.jenis === 'kuis' && (
      Array.isArray((form as any).questions)
        ? (form as any).questions.length > 0
        : (form as any).questions && (form as any).questions.trim().length > 2
    );

    if (!hasLink && !hasNewFile && !hasExistingFile && !hasVideo && !hasEmbed && !hasQuestions) {
      // Assignments or Quizzes can be enough with description or questions
      if ((form.jenis !== 'tugas' && form.jenis !== 'kuis') || !form.deskripsi.trim()) {
        showToast('Isi link, unggah file, masukkan videoUrl/embedCode, atau isi kuis', 'error');
        return;
      }
    }
    setSubmitting(true);
    try {
      let parsedQuestions = null;
      if (form.jenis === 'kuis' && (form as any).questions) {
        try {
          parsedQuestions = typeof (form as any).questions === 'string'
            ? JSON.parse((form as any).questions)
            : (form as any).questions;

          if (!Array.isArray(parsedQuestions)) {
            throw new Error('Data pertanyaan harus berupa JSON Array ([...])');
          }

          // Additional internal validation for UI form
          for (let i = 0; i < parsedQuestions.length; i++) {
            const q = parsedQuestions[i];
            if (!q.question || !String(q.question).trim()) {
              throw new Error(`Pertanyaan ke-${i + 1} tidak boleh kosong`);
            }
            if (!q.options || q.options.length < 2) {
              throw new Error(`Pertanyaan ke-${i + 1} minimal harus memiliki 2 pilihan`);
            }
            if (q.options.some((opt: any) => !opt || !String(opt).trim())) {
              throw new Error(`Pilihan jawaban pada pertanyaan ke-${i + 1} tidak boleh ada yang kosong`);
            }
          }
        } catch (e: any) {
          showToast('Format JSON pertanyaan tidak valid: ' + e.message, 'error');
          setSubmitting(false);
          return;
        }
      }

      if (editingItem) {
        let fileId: number | null | undefined = undefined;
        if (file) {
          const up = await uploadFile(file, token);
          fileId = up.id;
        } else if (isExistingFileRemoved) {
          fileId = null;
        }

        await updateMateriAjar(dosen.documentId || dosen.id, editingItem.id, token, {
          jenis: form.jenis,
          judul: form.judul.trim(),
          deskripsi: form.deskripsi.trim() || null,
          pertemuanKe: form.pertemuanKe !== '' ? Number(form.pertemuanKe) : null,
          tanggal: form.tanggal || null,
          deadline: form.deadline || null,
          link: form.link.trim() || null,
          fileId,
          videoUrl: form.videoUrl.trim() || null,
          embedCode: form.embedCode.trim() || null,
          questions: parsedQuestions,
          maxAttempts: form.maxAttempts !== '' ? Number(form.maxAttempts) : null,
          quizDuration: form.quizDuration !== '' ? Number(form.quizDuration) : null,
        });
        showToast('Materi ajar berhasil diperbarui', 'success');
        resetForm();
        setShowForm(false);
        loadMateri();
      } else {
        let fileId: number | undefined;
        if (file) {
          const up = await uploadFile(file, token);
          fileId = up.id;
        }
        await createMateriAjar(dosen.documentId || dosen.id, token, {
          jadwalId: selectedJadwalId,
          jenis: form.jenis,
          judul: form.judul.trim(),
          deskripsi: form.deskripsi.trim() || null,
          pertemuanKe: form.pertemuanKe !== '' ? Number(form.pertemuanKe) : null,
          tanggal: form.tanggal || null,
          deadline: form.deadline || null,
          link: form.link.trim() || null,
          fileId,
          videoUrl: form.videoUrl.trim() || null,
          embedCode: form.embedCode.trim() || null,
          questions: parsedQuestions,
          maxAttempts: form.maxAttempts !== '' ? Number(form.maxAttempts) : null,
          quizDuration: form.quizDuration !== '' ? Number(form.quizDuration) : null,
        });
        showToast('Materi ajar berhasil ditambahkan', 'success');
        resetForm();
        setShowForm(false);
        loadMateri();
      }
    } catch (error: any) {
      showToast(error?.message || (editingItem ? 'Gagal memperbarui materi ajar' : 'Gagal menambah materi ajar'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const jenisLabel: Record<string, string> = { rps: 'RPS', materi: 'Materi', tugas: 'Tugas', kuis: 'Kuis' };


  const renderRatingStars = (item: any) => {
    const stats = statsMap[item.id];
    // Jika tidak ada ulasan, tetap tampilkan 5 bintang kosong (filled = 0)
    const average = stats?.average ?? 0;
    const count = stats?.ratingCount ?? 0;
    const filled = Math.min(5, Math.max(0, Math.round(average)));

    return (
      <button
        type="button"
        onClick={() => setRatingModalItem({ id: item.id, judul: item.judul })}
        className="inline-flex items-center gap-0.5 text-amber-500 hover:opacity-80 transition-opacity cursor-pointer group/stars"
        title={count > 0 ? `${average} dari ${count} ulasan — Klik untuk lihat ulasan` : 'Belum ada ulasan — Klik untuk beri ulasan'}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`h-4 w-4 transition-all ${i <= filled ? 'fill-amber-500' : 'fill-none text-slate-200 group-hover/stars:text-slate-300'}`}
          />
        ))}
        {count > 0 && <span className="ml-1 text-[10px] font-bold text-slate-400 group-hover/stars:text-teal-600">({count})</span>}
      </button>
    );
  };

  if (!dosen) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="mb-10">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          Materi <span className="text-teal-600">Ajar</span>
        </h1>
        <p className="text-lg text-slate-500 font-medium mt-2">
          Kelola rps, materi, dan tugas untuk mahasiswa Anda
        </p>
      </div>

      <div className="flex flex-wrap gap-4 p-5 rounded-3xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-slate-200/60 mb-6">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Tahun Akademik</label>
          <select
            value={tahunAkademik}
            onChange={(e) => {
              const v = e.target.value;
              setTahunAkademik(v);
              setSelectedJadwalId('');
              setList([]);
              setPage(1);
              skipMateriLoadRef.current = true;
              if (dosen && token) {
                getMateriAjarJadwal(dosen.documentId || dosen.id, token, v, semester).then((res) => setJadwalList(res.data || [])).catch(() => setJadwalList([]));
              }
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-50 border-0 text-slate-800 font-medium focus:ring-2 focus:ring-teal-500/30 focus:bg-white transition-all outline-none"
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
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Semester</label>
          <select
            value={semester}
            onChange={(e) => {
              const v = e.target.value;
              setSemester(v);
              setSelectedJadwalId('');
              setList([]);
              setPage(1);
              skipMateriLoadRef.current = true;
              if (dosen && token) {
                getMateriAjarJadwal(dosen.documentId || dosen.id, token, tahunAkademik, v).then((res) => setJadwalList(res.data || [])).catch(() => setJadwalList([]));
              }
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-50 border-0 text-slate-800 font-medium focus:ring-2 focus:ring-teal-500/30 focus:bg-white transition-all outline-none"
          >
            <option value="ganjil">Ganjil {activeConfig?.semester === 'ganjil' ? '(Aktif)' : ''}</option>
            <option value="genap">Genap {activeConfig?.semester === 'genap' ? '(Aktif)' : ''}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Kelas / Matakuliah</label>
          <select
            value={selectedJadwalId}
            onChange={(e) => {
              const v = e.target.value;
              setSelectedJadwalId(v);
              setPage(1);
              skipMateriLoadRef.current = false;
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-50 border-0 text-slate-800 font-medium focus:ring-2 focus:ring-teal-500/30 focus:bg-white transition-all outline-none min-w-[220px]"
          >
            <option value="">Semua kelas</option>
            {jadwalList.map((j: any) => (
              <option key={j.documentId || j.id} value={j.documentId || j.id}>
                {j.matakuliah?.nama ?? j.displayName} {j.kelas ? `(${j.kelas})` : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end gap-3">
          <button
            type="button"
            onClick={handlePrintMateriAjar}
            disabled={list.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-slate-700 rounded-xl font-semibold ring-1 ring-slate-200 hover:bg-slate-50 transition-all disabled:opacity-50"
          >
            <Printer className="h-5 w-5" />
            Cetak List
          </button>
          <button
            type="button"
            onClick={() => {
              if (!showForm) {
                setEditingItem(null);
                resetForm();
              }
              setShowForm((v) => !v);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-500 text-white rounded-xl font-semibold hover:bg-teal-600 shadow-md shadow-teal-500/25 transition-all"
          >
            <Plus className="h-5 w-5" />
            Tambah RPS/Materi/Tugas
          </button>
        </div>
      </div>

      {showForm && (
        <div ref={formRef} className="rounded-3xl bg-white p-7 mb-8 shadow-sm ring-1 ring-slate-200/60 border-t-4 border-teal-500 scroll-mt-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-bold text-slate-900">
              {editingItem ? 'Edit' : 'Tambah'} {form.jenis === 'rps' ? 'RPS' : form.jenis === 'tugas' ? 'Tugas' : 'Materi Ajar'}
            </h2>
            <button
              type="button"
              onClick={() => { resetForm(); setShowForm(false); }}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-slate-500 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all text-sm font-bold"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali
            </button>
          </div>
          {!editingItem && !selectedJadwalId && (
            <div className="mb-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              Pilih <strong>Kelas / Matakuliah</strong> di filter atas terlebih dahulu untuk menambah RPS/Materi/Tugas.
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Jenis</label>
              <select
                value={form.jenis}
                onChange={(e) => setForm((f) => ({ ...f, jenis: e.target.value }))}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              >
                <option value="rps">RPS</option>
                <option value="materi">Materi Ajar</option>
                <option value="tugas">Tugas</option>
                <option value="kuis">Kuis</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Judul {form.jenis === 'tugas' ? 'Tugas' : form.jenis === 'rps' ? 'RPS' : form.jenis === 'kuis' ? 'Kuis' : 'Materi'} *
              </label>
              <input
                type="text"
                value={form.judul}
                onChange={(e) => setForm((f) => ({ ...f, judul: e.target.value }))}
                placeholder={
                  form.jenis === 'rps' ? "Contoh: RPS Dasar-Dasar Pemrograman 2024" :
                    form.jenis === 'tugas' ? "Contoh: Tugas Mandiri - Implementasi Array" :
                      form.jenis === 'kuis' ? "Contoh: Kuis 01 - Dasar-Dasar Pemrograman" :
                        "Contoh: Materi 01 - Pengenalan React"
                }
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {form.jenis === 'tugas' ? 'Instruksi Tugas' : form.jenis === 'kuis' ? 'Petunjuk Kuis' : 'Deskripsi'} (opsional)
              </label>
              <textarea
                value={form.deskripsi}
                onChange={(e) => setForm((f) => ({ ...f, deskripsi: e.target.value }))}
                placeholder={
                  form.jenis === 'tugas' ? "Jelaskan instruksi pengerjaan tugas di sini..." :
                    form.jenis === 'kuis' ? "Berikan petunjuk atau aturan pengerjaan kuis..." :
                      "Ringkasan atau penjelasan singkat materi"
                }
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
            {form.jenis !== 'rps' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Pertemuan ke (opsional)</label>
                  <input
                    type="number"
                    min={1}
                    max={16}
                    value={form.pertemuanKe}
                    onChange={(e) => setForm((f) => ({ ...f, pertemuanKe: e.target.value }))}
                    placeholder="1–16"
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Jadwal Rilis (Otomatis)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.tanggal}
                    onChange={(e) => setForm((f) => ({ ...f, tanggal: e.target.value }))}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 text-sm"
                  />
                  <p className="text-[10px] text-slate-500 mt-1 italic">Kosongkan agar bisa langsung diakses mahasiswa</p>
                </div>
                {(form.jenis === 'tugas' || form.jenis === 'kuis') && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {form.jenis === 'kuis' ? 'Batas Pengerjaan (Deadline)' : 'Deadline / Batas Selesai'}
                    </label>
                    <input
                      type="datetime-local"
                      value={form.deadline}
                      onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                      className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 text-sm"
                    />
                  </div>
                )}
                {form.jenis === 'kuis' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Batas Maksimal Percobaan
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.maxAttempts}
                        onChange={(e) => setForm((f) => ({ ...f, maxAttempts: e.target.value }))}
                        placeholder="Misal: 1, 2, atau 3. Kosongkan jika tanpa batas"
                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Durasi Pengerjaan (Menit)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.quizDuration}
                        onChange={(e) => setForm((f) => ({ ...f, quizDuration: e.target.value }))}
                        placeholder="Durasi waktu kuis (misalnya 60). Kosongkan jika tanpa batas waktu"
                        className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  </>
                )}
              </div>
            )}
            {form.jenis !== 'kuis' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Link (opsional)</label>
                  <input
                    type="url"
                    value={form.link}
                    onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
                    placeholder="https://..."
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">File (opsional)</label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.mp4,.mp3"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300"
                  />
                  {editingItem?.file && !isExistingFileRemoved && (
                    <div className="mt-2 p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3">
                      <div className="p-2 bg-white rounded-lg shadow-sm">
                        <FileText className="h-4 w-4 text-teal-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">File Terunggah</p>
                        <p className="text-xs font-bold text-slate-700 truncate">
                          {editingItem.file.name}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <a
                          href={getStrapiMediaUrl(editingItem.file.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-black text-teal-600 hover:text-teal-700 uppercase tracking-widest bg-teal-50 px-2 py-1 rounded-md transition-colors"
                        >
                          Lihat
                        </a>
                        <button
                          type="button"
                          onClick={() => setIsExistingFileRemoved(true)}
                          className="text-[10px] font-black text-rose-600 hover:text-rose-700 uppercase tracking-widest bg-rose-50 px-2 py-1 rounded-md transition-colors"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  )}
                  {isExistingFileRemoved && (
                    <p className="mt-2 text-[10px] font-bold text-rose-500 italic flex items-center gap-1">
                      <Trash2 className="h-3 w-3" /> File lama akan dihapus setelah disimpan
                    </p>
                  )}
                </div>
              </>
            )}
            {form.jenis === 'materi' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Video / Link Konten (opsional)</label>
                  <input
                    type="url"
                    value={form.videoUrl}
                    onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
                    placeholder="YouTube, Vimeo, Google Form, Google Slides, CodePen, JSFiddle..."
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Video: YouTube, Vimeo. Konten interaktif: link Google Form, Google Slides, CodePen, JSFiddle (akan ditampilkan sebagai embed).
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Embed Code (opsional)</label>
                  <textarea
                    value={form.embedCode}
                    onChange={(e) => setForm((f) => ({ ...f, embedCode: e.target.value }))}
                    placeholder='Paste kode embed HTML (iframe), mis. dari H5P, atau embed dari platform lain...'
                    rows={3}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 font-mono text-sm"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Untuk H5P, kuis, atau konten yang menyediakan kode embed (iframe). Bisa paste langsung kode &lt;iframe&gt;...&lt;/iframe&gt;.
                  </p>
                </div>
              </>
            )}
            {form.jenis === 'kuis' && (
              <div className="bg-rose-50/50 p-6 rounded-2xl border border-rose-100 ring-4 ring-rose-500/5">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-rose-500 text-white rounded-lg">
                    <Gamepad2 className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-bold text-rose-900">Konfigurasi Pertanyaan Kuis</h3>
                  <div className="ml-auto flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePrintQuiz}
                      className="px-3 py-1.5 bg-white text-slate-600 rounded-xl text-xs font-black shadow-sm ring-1 ring-slate-200 hover:bg-slate-500 hover:text-white transition-all flex items-center gap-1.5"
                    >
                      <Printer className="h-3.5 w-3.5" /> Cetak Soal
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowBulkImport(true)}
                      className="px-3 py-1.5 bg-white text-rose-600 rounded-xl text-xs font-black shadow-sm ring-1 ring-rose-200 hover:bg-rose-500 hover:text-white transition-all flex items-center gap-1.5"
                    >
                      <Upload className="h-3.5 w-3.5" /> Bulk Import
                    </button>
                  </div>
                </div>

                <div className="space-y-6">
                  {(() => {
                    const questions = Array.isArray((form as any).questions)
                      ? (form as any).questions
                      : (() => {
                        try {
                          return JSON.parse((form as any).questions || '[]');
                        } catch {
                          return [];
                        }
                      })();

                    const updateQuestions = (newQs: any[]) => {
                      setForm((f: any) => ({ ...f, questions: newQs }));
                    };

                    const handleBulkImport = (newQs: any[]) => {
                      const currentQs = questions || [];
                      let lastId = currentQs.length > 0 ? Math.max(...currentQs.map((q: any) => q.id)) : 0;

                      const sanitized = newQs.map((q, idx) => ({
                        ...q,
                        id: lastId + idx + 1
                      }));

                      updateQuestions([...currentQs, ...sanitized]);
                    };

                    const addQuestion = () => {
                      const newId = questions.length > 0 ? Math.max(...questions.map((q: any) => q.id)) + 1 : 1;
                      updateQuestions([...questions, {
                        id: newId,
                        question: '',
                        options: ['', ''],
                        correctAnswer: 0
                      }]);
                    };

                    const removeQuestion = (index: number) => {
                      const newQs = [...questions];
                      newQs.splice(index, 1);
                      updateQuestions(newQs);
                    };

                    const updateQuestionField = (index: number, field: string, value: any) => {
                      const newQs = [...questions];
                      newQs[index] = { ...newQs[index], [field]: value };
                      updateQuestions(newQs);
                    };

                    const addOption = (qIndex: number) => {
                      const newQs = [...questions];
                      newQs[qIndex].options = [...newQs[qIndex].options, ''];
                      updateQuestions(newQs);
                    };

                    const removeOption = (qIndex: number, oIndex: number) => {
                      const newQs = [...questions];
                      if (newQs[qIndex].options.length <= 2) {
                        showToast('Minimal harus ada 2 pilihan jawaban', 'error');
                        return;
                      }
                      newQs[qIndex].options.splice(oIndex, 1);
                      if (newQs[qIndex].correctAnswer >= newQs[qIndex].options.length) {
                        newQs[qIndex].correctAnswer = 0;
                      }
                      updateQuestions(newQs);
                    };

                    const updateOption = (qIndex: number, oIndex: number, value: string) => {
                      const newQs = [...questions];
                      newQs[qIndex].options[oIndex] = value;
                      updateQuestions(newQs);
                    };

                    return (
                      <>
                        {questions.map((q: any, qIdx: number) => (
                          <div key={q.id} className="bg-white rounded-2xl border border-rose-100 p-6 shadow-sm relative group/q animate-in fade-in slide-in-from-top-2 duration-300">
                            <button
                              type="button"
                              onClick={() => removeQuestion(qIdx)}
                              className="absolute -top-3 -right-3 p-2 bg-white border border-rose-100 text-rose-500 rounded-full opacity-0 group-hover/q:opacity-100 transition-all hover:bg-rose-500 hover:text-white shadow-xl"
                              title="Hapus Pertanyaan"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>

                            <div className="flex items-start gap-4 mb-6">
                              <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center font-black shrink-0">
                                {qIdx + 1}
                              </div>
                              <div className="flex-1">
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Pertanyaan</label>
                                <textarea
                                  value={q.question}
                                  onChange={(e) => updateQuestionField(qIdx, 'question', e.target.value)}
                                  placeholder="Tuliskan pertanyaan kuis di sini..."
                                  className="w-full bg-slate-50 border-0 ring-1 ring-slate-100 focus:ring-2 focus:ring-rose-500 rounded-xl px-4 py-3 text-sm font-medium transition-all outline-none resize-none"
                                  rows={2}
                                />
                              </div>
                            </div>

                            <div className="space-y-3">
                              <div className="flex items-center justify-between px-1">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pilihan Jawaban</label>
                                <p className="text-[10px] text-rose-500 font-bold">*Pilih salah satu sebagai jawaban benar</p>
                              </div>

                              <div className="grid grid-cols-1 gap-3">
                                {q.options.map((opt: string, oIdx: number) => (
                                  <div key={oIdx} className="flex gap-2 group/opt items-center">
                                    <button
                                      type="button"
                                      onClick={() => updateQuestionField(qIdx, 'correctAnswer', oIdx)}
                                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${q.correctAnswer === oIdx
                                        ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200'
                                        : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                        }`}
                                    >
                                      {q.correctAnswer === oIdx ? <CheckCircle2 className="h-4 w-4" /> : <div className="h-2 w-2 rounded-full bg-current" />}
                                    </button>
                                    <input
                                      type="text"
                                      value={opt}
                                      onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                                      placeholder={`Pilihan ${String.fromCharCode(65 + oIdx)}`}
                                      className={`flex-1 h-10 px-4 rounded-lg text-sm font-medium transition-all outline-none ${q.correctAnswer === oIdx
                                        ? 'bg-emerald-50/50 ring-1 ring-emerald-200 focus:ring-2 focus:ring-emerald-500'
                                        : 'bg-slate-50 ring-1 ring-slate-100 focus:ring-2 focus:ring-rose-500'
                                        }`}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => removeOption(qIdx, oIdx)}
                                      className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                                      title="Hapus Pilihan"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                ))}
                              </div>

                              <button
                                type="button"
                                onClick={() => addOption(qIdx)}
                                className="w-full py-2 border-2 border-dashed border-slate-100 rounded-xl text-slate-400 hover:border-rose-200 hover:text-rose-500 hover:bg-rose-50/50 transition-all font-bold text-xs flex items-center justify-center gap-2"
                              >
                                <Plus className="h-3 w-3" /> Tambah Pilihan Jawaban
                              </button>
                            </div>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={addQuestion}
                          className="w-full py-6 border-2 border-dashed border-rose-200 rounded-2xl text-rose-500 hover:bg-rose-50/50 transition-all font-black text-sm flex flex-col items-center gap-2"
                        >
                          <div className="p-2 bg-rose-500 text-white rounded-full shadow-lg shadow-rose-200">
                            <Plus className="h-5 w-5" />
                          </div>
                          Tambah Pertanyaan Baru
                        </button>

                        <div className="mt-4 p-4 bg-white/60 rounded-2xl border border-rose-100 flex gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                            <List className="h-5 w-5" />
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-amber-900 uppercase">Tips Kuis Efektif</h4>
                            <p className="text-[10px] text-amber-700 font-medium leading-relaxed mt-1">
                              Berikan pertanyaan yang jelas dan pilihan jawaban yang tidak ambigu. Pastikan Anda telah menceklis tepat satu jawaban yang benar untuk setiap pertanyaan.
                            </p>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting || (!editingItem && !selectedJadwalId)}
                className="px-4 py-2 bg-teal-500 text-white rounded-lg font-medium hover:bg-teal-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : editingItem ? 'Simpan perubahan' : 'Simpan'}
              </button>
              <button
                type="button"
                onClick={() => { resetForm(); setShowForm(false); }}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </form>
        </div >
      )
      }

      {loading && (
        <div className="space-y-4 animate-pulse">
          <div className="flex items-center justify-between px-2 mb-2">
            <div className="h-4 w-32 bg-slate-200 rounded"></div>
          </div>
          <div className="bg-white rounded-3xl shadow-sm ring-1 ring-slate-200/60 overflow-hidden divide-y divide-slate-100">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 sm:p-6 flex flex-col lg:flex-row gap-5 lg:items-center">
                <div className="flex items-center gap-4 lg:w-48 shrink-0">
                  <div className="w-14 h-14 bg-slate-100 rounded-2xl"></div>
                  <div className="space-y-2">
                    <div className="h-3 w-12 bg-slate-100 rounded"></div>
                    <div className="h-4 w-20 bg-slate-100 rounded"></div>
                  </div>
                </div>
                <div className="flex-1 space-y-3">
                  <div className="h-5 w-3/4 bg-slate-100 rounded"></div>
                  <div className="h-4 w-1/2 bg-slate-50 rounded"></div>
                  <div className="flex gap-4">
                    <div className="h-4 w-20 bg-slate-50 rounded"></div>
                    <div className="h-4 w-20 bg-slate-50 rounded"></div>
                  </div>
                </div>
                <div className="flex gap-2 lg:ml-auto">
                  <div className="h-10 w-10 bg-slate-50 rounded-xl"></div>
                  <div className="h-10 w-10 bg-slate-50 rounded-xl"></div>
                  <div className="h-10 w-24 bg-slate-50 rounded-xl"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {
        !loading && list.length === 0 && (
          <div className="rounded-3xl bg-white/80 backdrop-blur shadow-sm ring-1 ring-slate-200/60 p-20 text-center">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center mx-auto mb-6 ring-1 ring-slate-200/50">
              <FileText className="h-12 w-12 text-slate-300" />
            </div>
            <p className="text-slate-600 font-bold text-lg max-w-md mx-auto leading-relaxed">
              {selectedJadwalId ? 'Belum ada RPS/materi/tugas untuk kelas ini. Klik tombol "Tambah" di atas untuk memulai.' : 'Silakan pilih kelas terlebih dahulu untuk mengelola materi ajar.'}
            </p>
          </div>
        )
      }

      {
        !loading && list.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-2 mb-2">
              <h2 className="font-bold text-slate-700 uppercase tracking-widest text-xs">Kelola Materi Ajar ({list.length})</h2>
            </div>
            <div className="bg-white rounded-3xl shadow-sm ring-1 ring-slate-200/60 overflow-hidden divide-y divide-slate-100">
              {list.map((item: any) => {
                const itemId = item.documentId || item.id;
                const fileUrl = item.file?.url ? getStrapiMediaUrl(item.file.url) : null;
                const linkUrl = item.link || fileUrl;
                const stats = statsMap[item.id];
                const commentCount = stats?.commentCount ?? 0;
                const deadlineDate = item.deadline ? new Date(item.deadline) : null;
                const isOverdue = item.jenis === 'tugas' && deadlineDate && deadlineDate < new Date();
                const releaseDate = item.tanggal ? new Date(item.tanggal) : null;
                const isPublished = !releaseDate || releaseDate <= new Date();

                return (
                  <div
                    key={item.id}
                    className={`group/item p-4 sm:p-6 transition-all hover:bg-slate-50/50 flex flex-col lg:flex-row gap-5 lg:items-center ${isOverdue ? 'bg-rose-50/20' : ''}`}
                  >
                    {/* Type & Meeting */}
                    <div className="flex items-center gap-4 lg:w-48 shrink-0">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover/item:scale-105 duration-300 ${item.jenis === 'tugas' ? 'bg-violet-50 text-violet-600 ring-1 ring-violet-200/50' :
                        item.jenis === 'rps' ? 'bg-teal-50 text-teal-600 ring-1 ring-teal-200/50' :
                          item.jenis === 'kuis' ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/50' :
                            'bg-blue-50 text-blue-600 ring-1 ring-blue-200/50'
                        }`}>
                        {item.jenis === 'kuis' ? <Gamepad2 className="h-7 w-7" /> : <FileText className="h-7 w-7" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-tight">PERT.</span>
                          <span className="text-sm font-black text-slate-700">{item.pertemuanKe ?? '-'}</span>
                        </div>
                        <div className="flex flex-col gap-1 mt-1">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider w-fit ${item.jenis === 'tugas' ? 'bg-violet-100 text-violet-700' :
                            item.jenis === 'rps' ? 'bg-teal-100 text-teal-700' :
                              item.jenis === 'kuis' ? 'bg-rose-100 text-rose-700' :
                                'bg-blue-100 text-blue-700'
                            }`}>
                            {jenisLabel[item.jenis] || item.jenis}
                          </span>
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider w-fit ${isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                            }`}>
                            {isPublished ? 'Terbit' : 'Belum Terbit'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => setDetailModalItem(item)}
                        className="text-left font-bold text-slate-900 hover:text-teal-600 transition-colors text-lg line-clamp-1 mb-1"
                      >
                        {item.judul}
                      </button>
                      <p className="text-sm text-slate-500 line-clamp-1 leading-relaxed italic pr-4">
                        {item.deskripsi || 'Tidak ada deskripsi'}
                      </p>

                      {/* Meta tags (Mobile) */}
                      <div className="mt-3 flex flex-wrap gap-2 lg:hidden">
                        <span className={`px-2 py-1 rounded text-[10px] font-bold ${isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                          {isPublished ? 'TERBIT' : 'BELUM TERBIT'}
                        </span>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded">
                          <MessageCircle className="h-3 w-3" />
                          {commentCount} DISKUSI
                        </div>
                        {item.jenis === 'tugas' && (
                          <div className={`px-2 py-1 rounded text-[10px] font-bold ${isOverdue ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                            DEADLINE: {deadlineDate ? deadlineDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '-'}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Stats & Schedule (Desktop) */}
                    <div className="hidden lg:flex flex-col items-end gap-2 w-48 shrink-0">
                      <div className="flex items-center gap-3">
                        <div className="flex shadow-sm ring-1 ring-slate-100 rounded-lg p-1 bg-white">
                          {renderRatingStars(item)}
                        </div>
                      </div>
                      {item.jenis === 'tugas' && (
                        <div className="text-right">
                          <p className={`text-[10px] font-black tracking-widest uppercase mb-0.5 ${isOverdue ? 'text-rose-500' : 'text-slate-400'}`}>
                            {isOverdue ? 'DEADLINE LEWAT' : 'DEADLINE'}
                          </p>
                          <p className={`text-xs font-black ${isOverdue ? 'text-rose-600' : 'text-slate-700'}`}>
                            {deadlineDate ? deadlineDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'}
                          </p>
                        </div>
                      )}
                      <div className="text-right">
                        <p className={`text-[10px] font-black tracking-widest uppercase mb-0.5 ${!isPublished ? 'text-amber-500' : 'text-slate-400'
                          }`}>
                          {isPublished ? 'TERBIT' : 'PENERBITAN'}
                        </p>
                        <p className={`text-xs font-black ${!isPublished ? 'text-amber-600' : 'text-slate-700'
                          }`}>
                          {item.tanggal ? new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : 'Segera'}
                          {!isPublished && ' (Terjadwal)'}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between lg:justify-end gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100 lg:w-80 shrink-0">
                      <div className="flex items-center gap-1.5 lg:hidden">
                        {renderRatingStars(item)}
                      </div>

                      <div className="flex items-center gap-2">
                        {(item.jenis === 'tugas' || item.jenis === 'kuis') && (
                          <button
                            type="button"
                            onClick={() => item.jenis === 'tugas' ? setSubmissionsModalItem(item) : setQuizSubmissionsModalItem(item)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-500 text-white hover:bg-orange-600 font-bold text-xs transition-all shadow-lg shadow-orange-500/20"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            Submissions
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          className="p-2.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-all group/edit"
                          title="Edit"
                        >
                          <Pencil className="h-4.5 w-4.5 group-hover/edit:rotate-12 transition-transform" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setCommentsModalItem({ id: item.id, judul: item.judul })}
                          className="p-2.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-teal-600 transition-all relative"
                          title="Diskusi"
                        >
                          <MessageCircle className="h-4.5 w-4.5" />
                          {commentCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-4 h-4 bg-teal-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white">
                              {commentCount}
                            </span>
                          )}
                        </button>

                        {linkUrl && (
                          <a
                            href={linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              if (item.file) {
                                e.preventDefault();
                                downloadFile(linkUrl, item.file.name);
                              }
                            }}
                            className="p-2.5 rounded-xl bg-teal-50 text-teal-600 hover:bg-teal-600 hover:text-white transition-all shadow-sm"
                            title={item.file ? 'Unduh File' : 'Buka Link'}
                          >
                            {item.file ? <Upload className="h-4.5 w-4.5 -rotate-180" /> : <ExternalLink className="h-4.5 w-4.5" />}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      }

      {
        !loading && list.length > 0 && pagination.pageCount > 0 && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white/80 backdrop-blur px-6 py-5 shadow-sm ring-1 ring-slate-200/60">
            <p className="text-sm text-slate-600">
              Menampilkan{' '}
              <span className="font-medium text-slate-800">
                {(pagination.page - 1) * pagination.pageSize + 1}–{Math.min(pagination.page * pagination.pageSize, pagination.total)}
              </span>{' '}
              dari <span className="font-medium text-slate-800">{pagination.total}</span> materi
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Sebelumnya
              </button>
              <span className="text-sm text-slate-600 px-2">
                Halaman {pagination.page} / {pagination.pageCount}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pagination.pageCount, p + 1))}
                disabled={pagination.page >= pagination.pageCount}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Selanjutnya
              </button>
            </div>
          </div>
        )
      }

      {
        ratingModalItem && (
          <MateriAjarRatingModal
            isOpen={!!ratingModalItem}
            onClose={() => setRatingModalItem(null)}
            materiAjarId={ratingModalItem.id}
            materiJudul={ratingModalItem.judul}
            mahasiswaId={null}
            token={token}
            onSuccess={() => loadMateri()}
          />
        )
      }

      {
        commentsModalItem && (
          <MateriAjarCommentsModal
            isOpen={!!commentsModalItem}
            onClose={() => setCommentsModalItem(null)}
            materiAjarId={commentsModalItem.id}
            materiJudul={commentsModalItem.judul}
            mahasiswaId={null}
            dosenId={dosen?.id ?? null}
            token={token}
            onSuccess={() => loadMateri()}
          />
        )
      }

      <MateriAjarDetailModal
        isOpen={!!detailModalItem}
        onClose={() => setDetailModalItem(null)}
        item={detailModalItem}
        strapiUrl={STRAPI_URL}
        variant="dosen"
        token={token}
        dosenId={dosen?.id}
        stats={detailModalItem ? statsMap[detailModalItem.id] : undefined}
        onOpenDiskusi={detailModalItem ? () => { setCommentsModalItem({ id: detailModalItem.id, judul: detailModalItem.judul }); setDetailModalItem(null); } : undefined}
        onOpenRating={detailModalItem ? () => { setRatingModalItem({ id: detailModalItem.id, judul: detailModalItem.judul }); setDetailModalItem(null); } : undefined}
        onDownload={detailModalItem ? () => { } : undefined}
        onEdit={detailModalItem ? () => { openEditForm(detailModalItem); setDetailModalItem(null); } : undefined}
      />

      {
        submissionsModalItem && dosen && token && (
          <TugasSubmissionsModal
            isOpen={!!submissionsModalItem}
            onClose={() => setSubmissionsModalItem(null)}
            materiAjar={submissionsModalItem}
            dosenId={dosen.id}
            token={token}
            strapiUrl={STRAPI_URL}
          />
        )
      }
      {
        quizSubmissionsModalItem && (
          <QuizSubmissionsModal
            isOpen={!!quizSubmissionsModalItem}
            onClose={() => setQuizSubmissionsModalItem(null)}
            materiAjar={quizSubmissionsModalItem}
            dosenId={dosen?.id as number}
            token={token as string}
            strapiUrl={STRAPI_URL}
          />
        )
      }

      {/* Bulk Import Modal */}
      {showBulkImport && (
        <BulkQuizImportModal
          onClose={() => setShowBulkImport(false)}
          onImport={(qs, mode) => {
            setForm((f: any) => {
              let currentQs: any[] = [];
              if (mode === 'append') {
                if (Array.isArray(f.questions)) {
                  currentQs = f.questions;
                } else if (typeof f.questions === 'string' && f.questions.trim() !== '') {
                  try {
                    currentQs = JSON.parse(f.questions);
                  } catch (e) {
                    currentQs = [];
                  }
                }
              }

              let lastId = 0;
              if (currentQs.length > 0) {
                const numericIds = currentQs.map(q => Number(q.id)).filter(id => !isNaN(id));
                lastId = numericIds.length > 0 ? Math.max(...numericIds) : 0;
              }

              const sanitized = qs.map((q, idx) => ({ ...q, id: lastId + idx + 1 }));
              return { ...f, questions: [...currentQs, ...sanitized] };
            });
          }}
        />
      )}
    </div >
  );
}
