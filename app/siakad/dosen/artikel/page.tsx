'use client';

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getDosenByNidn, getArticles, deleteArticle, getCategories, getArticleCommentCount, getDosenArticlesStats } from '../../lib/api';
import { FileText, Plus, Search, Filter, MoreVertical, Pencil, Trash2, Eye, Calendar, User, Tag, Loader2, AlertCircle, MessageSquare, CheckCircle, PenTool, BarChart3, MessageCircle } from 'lucide-react';
import { showToast } from '../../components/Toast';
import Link from 'next/link';
import ArticleCommentsModal from '../../components/ArticleCommentsModal';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

function CommentBadge({ article, token, onClick }: { article: any, token: string | null, onClick: () => void }) {
    const [count, setCount] = useState<number | null>(null);

    useEffect(() => {
        let mounted = true;
        if (article?.documentId && token) {
            getArticleCommentCount(article.documentId, token)
                .then((c) => { if (mounted) setCount(c); })
                .catch(() => { if (mounted) setCount(0); });
        }
        return () => { mounted = false; };
    }, [article?.documentId, token]);

    return (
        <button
            onClick={onClick}
            className="p-2 rounded-xl bg-slate-50 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-all flex items-center gap-1.5"
            title="Komentar"
        >
            <MessageSquare className="h-4 w-4" />
            {count !== null && count > 0 && (
                <span className="text-xs font-bold font-mono bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-md min-w-[20px] text-center">
                    {count}
                </span>
            )}
        </button>
    );
}

export default function DosenArtikelPage() {
    const { user, token } = useAuth();
    const [dosen, setDosen] = useState<any>(null);
    const [articles, setArticles] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
    const [categories, setCategories] = useState<any[]>([]);
    const [selectedCategory, setSelectedCategory] = useState('');
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState<any>(null);
    const [selectedArticleForComment, setSelectedArticleForComment] = useState<any>(null);
    const [blogStats, setBlogStats] = useState({ total: 0, published: 0, draft: 0, comments: 0, views: 0 });
    const [loadingStats, setLoadingStats] = useState(true);

    useEffect(() => {
        if (!token || !user?.username) return;
        getDosenByNidn(user.username, token).then(setDosen);
        getCategories(token).then(res => setCategories(res.data || []));
    }, [token, user?.username]);

    const loadStats = async () => {
        if (!dosen || !token) return;
        setLoadingStats(true);
        try {
            const stats = await getDosenArticlesStats(token, dosen.nidn);
            setBlogStats(stats);
        } catch (error) {
            console.error('Failed to load blog stats', error);
        } finally {
            setLoadingStats(false);
        }
    };

    useEffect(() => {
        if (dosen) loadStats();
    }, [dosen]);

    const loadArticles = async () => {
        if (!dosen || !token) return;
        setLoading(true);
        try {
            const res = await getArticles(token, {
                author: `dosen:${dosen.nidn}`,
                status: statusFilter,
                category: selectedCategory || undefined,
                search: search || undefined,
                page,
                pageSize: 10
            });
            setArticles(res.data || []);
            setPagination(res.meta.pagination);
        } catch (error: any) {
            showToast(error.message || 'Gagal memuat artikel', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (dosen) loadArticles();
    }, [dosen, statusFilter, selectedCategory, page]);

    // Debounced search
    useEffect(() => {
        if (!dosen) return;
        const timer = setTimeout(() => {
            setPage(1);
            loadArticles();
        }, 500);
        return () => clearTimeout(timer);
    }, [search]);

    const handleDelete = async (id: number) => {
        if (!confirm('Apakah Anda yakin ingin menghapus artikel ini?')) return;
        try {
            await deleteArticle(id, token!);
            showToast('Artikel berhasil dihapus', 'success');
            loadArticles();
        } catch (error: any) {
            showToast(error.message || 'Gagal menghapus artikel', 'error');
        }
    };

    if (!dosen && loading) {
        return (
            <div className="flex justify-center py-12">
                <Loader2 className="h-10 w-10 text-teal-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen pb-12">
            <div className="mb-10 text-center md:text-left flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
                        Blog & <span className="text-teal-600">Artikel</span>
                    </h1>
                    <p className="text-lg text-slate-600 max-w-2xl">
                        Kelola tulisan, opini, dan materi edukasi Anda untuk dibagikan ke mahasiswa.
                    </p>
                </div>
                <Link
                    href="/siakad/dosen/artikel/tulis"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-teal-600 text-white rounded-xl font-semibold hover:bg-teal-700 shadow-lg shadow-teal-200 transition-all active:scale-95 shrink-0"
                >
                    <Plus className="h-5 w-5" />
                    <span>Tulis Artikel Baru</span>
                </Link>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                {[
                    { label: 'Total Artikel', value: blogStats.total, icon: FileText, color: 'indigo' },
                    { label: 'Diterbitkan', value: blogStats.published, icon: CheckCircle, color: 'emerald' },
                    { label: 'Draft', value: blogStats.draft, icon: PenTool, color: 'amber' },
                    { label: 'Total Dibaca', value: blogStats.views, icon: Eye, color: 'blue' },
                    { label: 'Komentar', value: blogStats.comments, icon: MessageCircle, color: 'teal' },
                ].map((s, i) => (
                    <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                        <div className={`h-12 w-12 rounded-xl bg-${s.color}-50 flex items-center justify-center`}>
                            <s.icon className={`h-6 w-6 text-${s.color}-500`} />
                        </div>
                        <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{s.label}</p>
                            <p className="text-2xl font-bold text-slate-900 leading-none mt-1">{loadingStats ? '...' : s.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6 flex flex-wrap gap-4 items-center">
                <div className="relative flex-1 min-w-[240px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search articles..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border-0 focus:ring-2 focus:ring-teal-500 transition-all outline-none"
                    />
                </div>

                <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-slate-400" />
                    <select
                        value={statusFilter}
                        onChange={(e) => { setStatusFilter(e.target.value as any); setPage(1); }}
                        className="bg-slate-50 border-0 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-teal-500 outline-none"
                    >
                        <option value="all">Semua Status</option>
                        <option value="published">Diterbitkan</option>
                        <option value="draft">Draft</option>
                    </select>
                </div>

                <select
                    value={selectedCategory}
                    onChange={(e) => { setSelectedCategory(e.target.value); setPage(1); }}
                    className="bg-slate-50 border-0 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-teal-500 outline-none"
                >
                    <option value="">Semua Kategori</option>
                    {categories.map((cat: any) => (
                        <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                </select>
            </div>

            {loading ? (
                <div className="flex justify-center py-12">
                    <Loader2 className="h-10 w-10 text-teal-500 animate-spin" />
                </div>
            ) : articles.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FileText className="h-8 w-8 text-slate-400" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-1">Belum ada artikel</h3>
                    <p className="text-slate-500 mb-6">Mulai bagikan ilmu dan pemikiran Anda ke mahasiswa.</p>
                    <Link
                        href="/siakad/dosen/artikel/tulis"
                        className="text-teal-600 font-bold hover:underline"
                    >
                        Buat artikel pertama Anda &rarr;
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {articles.map((article: any) => (
                        <div key={article.id} className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl hover:shadow-slate-200/50 hover:border-teal-100 transition-all flex flex-col">
                            {/* Cover Image Placeholder or Real */}
                            <div className="aspect-video bg-slate-100 relative overflow-hidden">
                                {article.coverImage ? (
                                    <img
                                        src={article.coverImage.startsWith('http') ? article.coverImage : `${STRAPI_URL}${article.coverImage}`}
                                        alt={article.title}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                                        <FileText className="h-12 w-12" />
                                    </div>
                                )}
                                <div className="absolute top-3 left-3 flex gap-2">
                                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${article.publishedAt ? 'bg-teal-500 text-white' : 'bg-amber-100 text-amber-700'
                                        }`}>
                                        {article.publishedAt ? 'Published' : 'Draft'}
                                    </span>
                                </div>
                            </div>

                            <div className="p-5 flex-1 flex flex-col">
                                <div className="flex items-center gap-3 text-[11px] text-slate-400 mb-3 font-medium uppercase tracking-wider">
                                    <div className="flex items-center gap-1">
                                        <Calendar className="h-3 w-3" />
                                        {new Date(article.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Tag className="h-3 w-3" />
                                        {article.categories?.[0]?.name || 'Uncategorized'}
                                    </div>
                                </div>

                                <h3 className="font-bold text-slate-900 mb-2 line-clamp-2 min-h-[3rem] group-hover:text-teal-600 transition-colors">
                                    {article.title}
                                </h3>

                                <p className="text-sm text-slate-500 line-clamp-3 mb-6 flex-1">
                                    {article.excerpt || (article.content ? article.content.replace(/<[^>]*>?/gm, '').substring(0, 150) + '...' : 'Tidak ada ringkasan...')}
                                </p>

                                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                                    <div className="flex gap-2">
                                        <Link
                                            href={`/siakad/dosen/artikel/edit/${article.slug}`}
                                            className="p-2 rounded-xl bg-slate-50 text-slate-600 hover:bg-teal-50 hover:text-teal-600 transition-all"
                                            title="Edit"
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </Link>
                                        <button
                                            onClick={() => handleDelete(article.id)}
                                            className="p-2 rounded-xl bg-slate-50 text-slate-600 hover:bg-red-50 hover:text-red-600 transition-all"
                                            title="Hapus"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                        <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 text-slate-600" title="Dibaca">
                                            <Eye className="h-4 w-4" />
                                            <span className="text-xs font-bold font-mono">{article.views || 0}</span>
                                        </div>
                                        <CommentBadge
                                            article={article}
                                            token={token}
                                            onClick={() => setSelectedArticleForComment(article)}
                                        />
                                    </div>

                                    <Link
                                        href={`/blog/${article.slug}`}
                                        target="_blank"
                                        className="inline-flex items-center gap-1 text-sm font-bold text-teal-600 hover:underline"
                                    >
                                        View <Eye className="h-4 w-4" />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Pagination */}
            {pagination && pagination.pageCount > 1 && (
                <div className="mt-12 flex justify-center gap-2">
                    {Array.from({ length: pagination.pageCount }).map((_, i) => (
                        <button
                            key={i}
                            onClick={() => setPage(i + 1)}
                            className={`w-10 h-10 rounded-xl font-bold transition-all ${page === i + 1
                                ? 'bg-teal-500 text-white shadow-lg shadow-teal-500/30'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                        >
                            {i + 1}
                        </button>
                    ))}
                </div>
            )}

            {selectedArticleForComment && dosen && user && token && (
                <ArticleCommentsModal
                    isOpen={!!selectedArticleForComment}
                    onClose={() => setSelectedArticleForComment(null)}
                    articleDocumentId={selectedArticleForComment.documentId}
                    articleTitle={selectedArticleForComment.title}
                    dosenName={dosen.nama}
                    dosenEmail={user.email}
                    token={token}
                />
            )}
        </div>
    );
}
