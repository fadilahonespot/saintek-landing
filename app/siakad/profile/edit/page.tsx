'use client';

import { useEffect, useState, useRef, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContext';
import { getMahasiswaByUser, updateMahasiswaProfile, uploadFile } from '../../lib/api';
import { User, Phone, MapPin, Calendar, Camera, ArrowLeft, AlertCircle } from 'lucide-react';
import { showToast } from '../../components/Toast';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

export default function EditProfilePage() {
  const { token } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [mahasiswa, setMahasiswa] = useState<any>(null);
  const [form, setForm] = useState({
    telepon: '',
    alamat: '',
    jenisKelamin: 'L',
    tempatLahir: '',
    tanggalLahir: '',
  });
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [fotoFile, setFotoFile] = useState<File | null>(null);

  useEffect(() => {
    async function load() {
      if (!token) return;
      try {
        const mhs = await getMahasiswaByUser(token);
        if (!mhs) {
          setLoading(false);
          return;
        }
        const storedUser = localStorage.getItem('siakad_user');
        if (!storedUser) {
          setLoading(false);
          return;
        }
        const userData = JSON.parse(storedUser);
        const res = await fetch(
          `${STRAPI_URL}/api/siakad/mahasiswa/by-nim/${encodeURIComponent(userData.username)}`,
          {
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          }
        );
        if (res.ok) {
          const data = await res.json();
          const m = data.data;
          setMahasiswa(m);
          setForm({
            telepon: m?.telepon ?? '',
            alamat: m?.alamat ?? '',
            jenisKelamin: m?.jenisKelamin ?? 'L',
            tempatLahir: m?.tempatLahir ?? '',
            tanggalLahir: m?.tanggalLahir ? m.tanggalLahir.split('T')[0] : '',
          });
          if (m?.foto?.url) {
            setFotoPreview(m.foto.url.startsWith('http') ? m.foto.url : `${STRAPI_URL}${m.foto.url}`);
          }
        }
      } catch (e: any) {
        showToast(e?.message || 'Gagal memuat profil', 'error');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  const handleFotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setFotoFile(file);
    const url = URL.createObjectURL(file);
    setFotoPreview(url);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) return;
    setSaving(true);
    try {
      let fotoId: number | undefined;
      if (fotoFile) {
        const up = await uploadFile(fotoFile, token);
        fotoId = up.id;
      }
      const payload: Parameters<typeof updateMahasiswaProfile>[1] = {
        telepon: form.telepon || undefined,
        alamat: form.alamat || undefined,
        jenisKelamin: form.jenisKelamin,
        tempatLahir: form.tempatLahir || undefined,
        tanggalLahir: form.tanggalLahir || undefined,
      };
      if (fotoId != null) payload.foto = fotoId;
      await updateMahasiswaProfile(token, payload);
      showToast('Profil berhasil disimpan', 'success');
      router.push('/siakad/profile');
    } catch (err: any) {
      setError(err?.message || 'Gagal menyimpan profil');
      showToast(err?.message || 'Gagal menyimpan profil', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Memuat...</p>
        </div>
      </div>
    );
  }

  if (!mahasiswa) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600 mb-4">Data mahasiswa tidak ditemukan.</p>
        <Link href="/siakad/profile" className="text-teal-600 hover:underline">Kembali ke Profil</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <Link href="/siakad/profile" className="inline-flex items-center gap-2 text-teal-600 hover:text-teal-700 text-sm font-medium mb-4">
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Profil
        </Link>
        <h1 className="text-3xl font-bold text-slate-900">Edit Profil</h1>
        <p className="text-slate-600 mt-2">Ubah foto, nomor HP, alamat, jenis kelamin, dan tempat tanggal lahir</p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        {error && (
          <div className="p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Foto */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Camera className="h-5 w-5 text-teal-600" />
            Foto Profil
          </h3>
          <div className="flex items-center gap-6">
            <div className="w-28 h-28 rounded-full overflow-hidden bg-slate-100 border-2 border-slate-200 flex items-center justify-center">
              {fotoPreview ? (
                <img src={fotoPreview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <User className="h-12 w-12 text-slate-400" />
              )}
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFotoChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 text-sm font-medium"
              >
                Pilih foto
              </button>
              {fotoFile && (
                <p className="text-xs text-slate-500 mt-2">{fotoFile.name}</p>
              )}
            </div>
          </div>
        </div>

        {/* Telepon */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            <Phone className="inline h-4 w-4 mr-2 text-slate-400" />
            No. HP / Telepon
          </label>
          <input
            type="text"
            value={form.telepon}
            onChange={(e) => setForm((f) => ({ ...f, telepon: e.target.value }))}
            maxLength={20}
            className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
            placeholder="08xxxxxxxxxx"
          />
        </div>

        {/* Alamat */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            <MapPin className="inline h-4 w-4 mr-2 text-slate-400" />
            Alamat
          </label>
          <textarea
            value={form.alamat}
            onChange={(e) => setForm((f) => ({ ...f, alamat: e.target.value }))}
            rows={3}
            className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
            placeholder="Alamat lengkap"
          />
        </div>

        {/* Jenis Kelamin */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            <User className="inline h-4 w-4 mr-2 text-slate-400" />
            Jenis Kelamin
          </label>
          <select
            value={form.jenisKelamin}
            onChange={(e) => setForm((f) => ({ ...f, jenisKelamin: e.target.value }))}
            className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="L">Laki-laki</option>
            <option value="P">Perempuan</option>
          </select>
        </div>

        {/* Tempat & Tanggal Lahir */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-teal-600" />
            Tempat & Tanggal Lahir
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Tempat Lahir</label>
              <input
                type="text"
                value={form.tempatLahir}
                onChange={(e) => setForm((f) => ({ ...f, tempatLahir: e.target.value }))}
                maxLength={100}
                className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="Kota / Kabupaten"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Tanggal Lahir</label>
              <input
                type="date"
                value={form.tanggalLahir}
                onChange={(e) => setForm((f) => ({ ...f, tanggalLahir: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Link
            href="/siakad/profile"
            className="px-6 py-2.5 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>
    </div>
  );
}
