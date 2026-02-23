'use client';

import { useEffect, useState, useRef, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../../contexts/AuthContext';
import { getDosenByNidn, updateDosenProfile, uploadFile } from '../../../lib/api';
import { User, Phone, Camera, ArrowLeft, AlertCircle, BookOpen, UserCircle, Briefcase } from 'lucide-react';
import { showToast } from '../../../components/Toast';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

export default function EditDosenProfilePage() {
    const { token, user } = useAuth();
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [dosen, setDosen] = useState<any>(null);
    const [form, setForm] = useState({
        telepon: '',
        gelarDepan: '',
        gelarBelakang: '',
        jenisKelamin: '',
        bidangKeahlian: '',
    });
    const [fotoPreview, setFotoPreview] = useState<string | null>(null);
    const [fotoFile, setFotoFile] = useState<File | null>(null);

    useEffect(() => {
        async function load() {
            if (!token || !user?.username) return;
            try {
                const d = await getDosenByNidn(user.username, token);
                if (!d) {
                    setLoading(false);
                    return;
                }
                setDosen(d);
                setForm({
                    telepon: d?.telepon ?? '',
                    gelarDepan: d?.gelarDepan ?? '',
                    gelarBelakang: d?.gelarBelakang ?? '',
                    jenisKelamin: d?.jenisKelamin ?? '',
                    bidangKeahlian: d?.bidangKeahlian ?? '',
                });
                if (d?.foto?.url) {
                    setFotoPreview(d.foto.url.startsWith('http') ? d.foto.url : `${STRAPI_URL}${d.foto.url}`);
                }
            } catch (e: any) {
                showToast(e?.message || 'Gagal memuat profil', 'error');
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [token, user?.username]);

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
            const payload: any = {
                telepon: form.telepon || undefined,
                gelarDepan: form.gelarDepan || undefined,
                gelarBelakang: form.gelarBelakang || undefined,
                jenisKelamin: form.jenisKelamin || undefined,
                bidangKeahlian: form.bidangKeahlian || undefined,
            };
            if (fotoId != null) payload.foto = fotoId;
            await updateDosenProfile(token, payload);
            showToast('Profil berhasil disimpan', 'success');
            router.push('/siakad/dosen/profile');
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

    if (!dosen) {
        return (
            <div className="text-center py-12">
                <p className="text-slate-600 mb-4">Data dosen tidak ditemukan.</p>
                <Link href="/siakad/dosen/profile" className="text-teal-600 hover:underline">Kembali ke Profil</Link>
            </div>
        );
    }

    return (
        <div>
            <div className="mb-8">
                <Link href="/siakad/dosen/profile" className="inline-flex items-center gap-2 text-teal-600 hover:text-teal-700 text-sm font-medium mb-4">
                    <ArrowLeft className="h-4 w-4" />
                    Kembali ke Profil
                </Link>
                <h1 className="text-3xl font-bold text-slate-900">Edit Profil Dosen</h1>
                <p className="text-slate-600 mt-2">Ubah informasi profil Anda</p>
            </div>

            <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
                {error && (
                    <div className="p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                        <p className="text-sm text-red-800">{error}</p>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Foto */}
                    <div className="md:col-span-1">
                        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm sticky top-6 text-center">
                            <h3 className="text-lg font-semibold text-slate-900 mb-6 flex items-center justify-center gap-2">
                                <Camera className="h-5 w-5 text-teal-600" />
                                Foto Profil
                            </h3>
                            <div className="relative inline-block group mb-6">
                                <div className="w-40 h-40 rounded-full overflow-hidden bg-slate-100 border-4 border-slate-50 shadow-inner flex items-center justify-center mx-auto">
                                    {fotoPreview ? (
                                        <img src={fotoPreview} alt="Preview" className="w-full h-full object-cover" />
                                    ) : (
                                        <UserCircle className="h-24 w-24 text-slate-300" />
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="absolute bottom-1 right-1 p-2.5 bg-teal-600 text-white rounded-full shadow-lg hover:bg-teal-700 transition-all border-2 border-white"
                                >
                                    <Camera className="h-5 w-5" />
                                </button>
                            </div>
                            <p className="text-xs text-slate-500">Gunakan foto formal dengan format JPG/PNG</p>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleFotoChange}
                                className="hidden"
                            />
                        </div>
                    </div>

                    {/* Form Fields */}
                    <div className="md:col-span-2 space-y-6">
                        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                            <h3 className="text-lg font-semibold text-slate-900 mb-6 flex items-center gap-2 border-b border-slate-100 pb-3">
                                <User className="h-5 w-5 text-teal-600" />
                                Informasi Utama
                            </h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">Gelar Depan</label>
                                    <input
                                        type="text"
                                        value={form.gelarDepan}
                                        onChange={(e) => setForm((f) => ({ ...f, gelarDepan: e.target.value }))}
                                        className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
                                        placeholder="Contoh: Dr."
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">Gelar Belakang</label>
                                    <input
                                        type="text"
                                        value={form.gelarBelakang}
                                        onChange={(e) => setForm((f) => ({ ...f, gelarBelakang: e.target.value }))}
                                        className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
                                        placeholder="Contoh: S.Kom, M.Kom"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 mb-2">Jenis Kelamin</label>
                                    <select
                                        value={form.jenisKelamin}
                                        onChange={(e) => setForm((f) => ({ ...f, jenisKelamin: e.target.value }))}
                                        className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    >
                                        <option value="">Pilih Jenis Kelamin</option>
                                        <option value="L">Laki-laki</option>
                                        <option value="P">Perempuan</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                            <h3 className="text-lg font-semibold text-slate-900 mb-6 flex items-center gap-2 border-b border-slate-100 pb-3">
                                <Phone className="h-5 w-5 text-teal-600" />
                                Kontak
                            </h3>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">No. HP / Telepon</label>
                                    <input
                                        type="text"
                                        value={form.telepon}
                                        onChange={(e) => setForm((f) => ({ ...f, telepon: e.target.value }))}
                                        className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
                                        placeholder="08xxxxxxxxxx"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                            <h3 className="text-lg font-semibold text-slate-900 mb-6 flex items-center gap-2 border-b border-slate-100 pb-3">
                                <Briefcase className="h-5 w-5 text-teal-600" />
                                Akademik
                            </h3>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">Bidang Keahlian</label>
                                <textarea
                                    value={form.bidangKeahlian}
                                    onChange={(e) => setForm((f) => ({ ...f, bidangKeahlian: e.target.value }))}
                                    rows={3}
                                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    placeholder="Deskripsikan bidang keahlian Anda..."
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 pt-4">
                            <Link
                                href="/siakad/dosen/profile"
                                className="px-8 py-3 border border-slate-300 rounded-xl text-slate-700 font-semibold hover:bg-slate-50 transition-all flex-1 text-center"
                            >
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-8 py-3 bg-teal-600 text-white font-semibold rounded-xl hover:bg-teal-700 disabled:opacity-50 transition-all shadow-md shadow-teal-100 flex-1"
                            >
                                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                            </button>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
}
