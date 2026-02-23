'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '../../../../contexts/AuthContext';
import {
    getDosenByNidn,
    getCategories,
    createArticle,
    updateArticle,
    getArticleBySlug,
    uploadFile
} from '../../../../lib/api';
import { showToast } from '../../../../components/Toast';
import {
    ArrowLeft,
    Save,
    Image as ImageIcon,
    Type,
    AlignLeft,
    Tag as TagIcon,
    Loader2,
    Eye,
    Send,
    AlertCircle
} from 'lucide-react';
import Link from 'next/link';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

export default function TulisArtikelPage() {
    const { user, token } = useAuth();
    const router = useRouter();
    const params = useParams();
    const isEdit = !!params.slug;

    const [dosen, setDosen] = useState<any>(null);
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
    const [coverImage, setCoverImage] = useState<string>('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [status, setStatus] = useState<'draft' | 'published'>('draft');
    const [articleId, setArticleId] = useState<string | number | null>(null);

    useEffect(() => {
        async function init() {
            if (!token || !user?.username) return;

            try {
                const [d, cats] = await Promise.all([
                    getDosenByNidn(user.username, token),
                    getCategories(token)
                ]);

                setDosen(d);
                setCategories(cats.data || []);

                if (isEdit) {
                    const article = await getArticleBySlug(params.slug as string, token);
                    if (article) {
                        // Strapi 5 memerlukan documentId untuk update, bukan ID numerik
                        setArticleId(article.documentId || article.id);
                        setTitle(article.title || '');
                        setContent(article.content || '');
                        setSelectedCategories(article.categories?.map((c: any) => c.id) || []);
                        setCoverImage(article.coverImage || '');
                        setStatus(article.publishedAt ? 'published' : 'draft');
                    }
                }
            } catch (err) {
                showToast('Gagal memuat data', 'error');
            } finally {
                setLoading(false);
            }
        }
        init();
    }, [token, user?.username, isEdit, params.slug]);

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Preview
        const reader = new FileReader();
        reader.onloadend = () => {
            setCoverImage(reader.result as string);
        };
        reader.readAsDataURL(file);
        setImageFile(file);
    };

    const generateSlug = (text: string) => {
        return text
            .toLowerCase()
            .replace(/[^\w ]+/g, '')
            .replace(/ +/g, '-');
    };

    const handleSubmit = async (e: React.FormEvent, targetStatus?: 'draft' | 'published') => {
        e.preventDefault();
        if (!dosen || !token) return;

        if (!title.trim()) {
            showToast('Judul wajib diisi', 'error');
            return;
        }

        setSubmitting(true);
        try {
            let finalCoverImage = coverImage;
            if (imageFile) {
                const up = await uploadFile(imageFile, token);
                finalCoverImage = up.url;
            }

            const slug = generateSlug(title);

            const articleData = {
                title,
                slug,
                content,
                author: `dosen:${dosen.nidn}`,
                categories: selectedCategories,
                coverImage: finalCoverImage,
                publishedAt: (targetStatus || status) === 'published' ? new Date().toISOString() : null
            };

            if (isEdit && articleId) {
                await updateArticle(articleId, token, articleData);
                showToast('Artikel berhasil diperbarui', 'success');
            } else {
                await createArticle(token, articleData);
                showToast('Artikel berhasil dibuat', 'success');
            }

            router.push('/siakad/dosen/artikel');
        } catch (error: any) {
            showToast(error.message || 'Gagal menyimpan artikel', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <Loader2 className="h-10 w-10 text-teal-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen pb-20">
            <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link
                        href="/siakad/dosen/artikel"
                        className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">{isEdit ? 'Edit Artikel' : 'Tulis Artikel Baru'}</h1>
                        <p className="text-slate-500 text-sm">Bagikan pengetahuan Anda kepada komunitas.</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={(e) => handleSubmit(e, 'draft')}
                        disabled={submitting}
                        className="px-5 py-2.5 border border-slate-200 bg-white text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition-all flex items-center gap-2"
                    >
                        {submitting && status === 'draft' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        Save Draft
                    </button>
                    <button
                        onClick={(e) => handleSubmit(e, 'published')}
                        disabled={submitting}
                        className="px-5 py-2.5 bg-teal-500 text-white rounded-xl font-bold hover:bg-teal-600 shadow-lg shadow-teal-500/25 transition-all flex items-center gap-2"
                    >
                        {submitting && status === 'published' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                        {isEdit ? 'Update Article' : 'Publish Now'}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <div className="space-y-6">
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                                    <Type className="h-3 w-3" /> Judul Artikel
                                </label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Masukkan judul yang menarik..."
                                    className="w-full px-0 py-2 border-0 border-b-2 border-slate-100 focus:border-teal-500 text-2xl font-bold text-slate-900 outline-none transition-all placeholder:text-slate-200"
                                />
                                {title && (
                                    <p className="text-[10px] text-slate-400 mt-2 font-mono">
                                        Slug: <span className="text-teal-600">/blog/{generateSlug(title)}</span>
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                                    <AlignLeft className="h-3 w-3" /> Konten Utama
                                </label>
                                {/* 
                  KARENA KITA TIDAK INGIN MENGINSTAL PACKAGE BARU (CKEDITOR), 
                  KITA GUNAKAN TEXTAREA DENGAN STYLING YANG BAGUS.
                  USER BISA MENGGUNAKAN HTML ATAU TEXT BIASA.
                */}
                                <textarea
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    placeholder="Tuliskan isi artikel Anda di sini..."
                                    rows={15}
                                    className="w-full px-4 py-4 rounded-xl bg-slate-50 border-0 focus:ring-2 focus:ring-teal-500 outline-none transition-all font-serif text-lg leading-relaxed text-slate-700"
                                />
                                <p className="text-[10px] text-slate-400 mt-2 italic">
                                    * Mendukung format teks biasa atau tag HTML dasar.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sidebar Settings */}
                <div className="space-y-6">
                    {/* Cover Image */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <ImageIcon className="h-3 w-3" /> Cover Image
                        </label>

                        <div className="relative aspect-video rounded-xl bg-slate-50 border-2 border-dashed border-slate-200 overflow-hidden group">
                            {coverImage ? (
                                <>
                                    <img
                                        src={coverImage.startsWith('data:') || coverImage.startsWith('http') ? coverImage : `${STRAPI_URL}${coverImage}`}
                                        alt="Preview"
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <label className="px-4 py-2 bg-white text-slate-900 rounded-lg font-bold text-sm cursor-pointer hover:bg-slate-100 transition-all">
                                            Ganti Gambar
                                            <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                                        </label>
                                    </div>
                                </>
                            ) : (
                                <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-100 transition-all">
                                    <ImageIcon className="h-10 w-10 text-slate-300 mb-2" />
                                    <span className="text-xs font-bold text-slate-400">Pilih Gambar Sampul</span>
                                    <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                                </label>
                            )}
                        </div>
                        <p className="text-[10px] text-slate-400 mt-3 italic text-center">
                            Rekomendasi ukuran: 1200 x 630 px (Aspek 16:9)
                        </p>
                    </div>

                    {/* Categories */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <TagIcon className="h-3 w-3" /> Kategori
                        </label>

                        <div className="flex flex-wrap gap-2">
                            {categories.map((cat) => {
                                const isSelected = selectedCategories.includes(cat.id);
                                return (
                                    <button
                                        key={cat.id}
                                        onClick={() => {
                                            setSelectedCategories(prev =>
                                                isSelected ? prev.filter(id => id !== cat.id) : [...prev, cat.id]
                                            );
                                        }}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${isSelected
                                            ? 'bg-teal-500 border-teal-500 text-white shadow-md shadow-teal-500/20'
                                            : 'bg-white border-slate-200 text-slate-600 hover:border-teal-200 hover:text-teal-600'
                                            }`}
                                    >
                                        {cat.name}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Tips */}
                    <div className="bg-teal-50 rounded-2xl border border-teal-100 p-6">
                        <h4 className="flex items-center gap-2 text-teal-700 font-bold text-sm mb-3">
                            <AlertCircle className="h-4 w-4" /> Tips Menulis
                        </h4>
                        <ul className="text-xs text-teal-600/80 space-y-2 leading-relaxed italic">
                            <li>• Gunakan judul yang kuat dan deskriptif.</li>
                            <li>• Berikan excerpt yang menggugah rasa penasaran.</li>
                            <li>• Sisipkan gambar cover yang berkualitas tinggi.</li>
                            <li>• Bagikan ke mahasiswa Anda setelah diterbitkan!</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}
