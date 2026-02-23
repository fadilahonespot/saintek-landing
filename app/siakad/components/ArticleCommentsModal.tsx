'use client';

import { useEffect, useState, useRef } from 'react';
import { X, MessageCircle, Send } from 'lucide-react';
import {
    getArticleComments,
    createArticleComment,
} from '../lib/api';
import { showToast } from './Toast';

interface ArticleCommentsModalProps {
    isOpen: boolean;
    onClose: () => void;
    articleDocumentId: string;
    articleTitle: string;
    dosenName: string;
    dosenEmail: string;
    token: string | null;
    onSuccess?: () => void;
}

function formatDate(dateStr: string) {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Baru saja';
    if (diffMins < 60) return `${diffMins} menit lalu`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} jam lalu`;
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function getAuthorInitials(name: string): string {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    if (parts.length === 1 && parts[0].length >= 1) return parts[0].slice(0, 2).toUpperCase();
    return '?';
}

function CommentAvatar({ name, isDosen }: { name: string; isDosen: boolean }) {
    const initials = getAuthorInitials(name);
    return (
        <span
            className={`w-10 h-10 text-sm rounded-full flex items-center justify-center flex-shrink-0 font-semibold ring-2 ring-white shadow ${isDosen ? 'bg-indigo-100 text-indigo-700' : 'bg-teal-100 text-teal-700'
                }`}
            title={name}
        >
            {initials}
        </span>
    );
}

export default function ArticleCommentsModal({
    isOpen,
    onClose,
    articleDocumentId,
    articleTitle,
    dosenName,
    dosenEmail,
    token,
    onSuccess,
}: ArticleCommentsModalProps) {
    const [comments, setComments] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [content, setContent] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const loadComments = async () => {
        if (!token || !articleDocumentId) return;
        setLoading(true);
        try {
            const res = await getArticleComments(articleDocumentId, token);
            setComments(res.data || []);
        } catch (error: any) {
            showToast(error?.message || 'Gagal memuat komentar', 'error');
            setComments([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && articleDocumentId && token) {
            loadComments();
        }
    }, [isOpen, articleDocumentId, token]);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
            setContent('');
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    const canPost = Boolean(dosenName && dosenEmail && token);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim() || !token) return;

        setSubmitting(true);
        try {
            await createArticleComment(
                {
                    articleDocumentId,
                    authorName: dosenName,
                    authorEmail: dosenEmail,
                    content: content.trim(),
                },
                token
            );
            showToast('Komentar berhasil ditambahkan', 'success');
            setContent('');
            loadComments();
            onSuccess?.();
        } catch (error: any) {
            showToast(error?.message || 'Gagal menambah komentar', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
            <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col">
                <div className="flex items-center justify-between p-4 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                        <MessageCircle className="h-5 w-5 text-teal-600" />
                        <h3 className="font-semibold text-slate-900">Komentar Artikel</h3>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                        aria-label="Tutup"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <p className="px-4 pb-2 text-sm text-slate-600 truncate pt-2" title={articleTitle}>
                    {articleTitle}
                </p>
                <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[200px]">
                    {loading ? (
                        <div className="flex justify-center py-8">
                            <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : comments.length === 0 ? (
                        <div className="text-center py-8 text-slate-500">
                            <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                            <p>Belum ada komentar.</p>
                        </div>
                    ) : (
                        comments.map((comment) => {
                            const name = comment.authorName || 'Anonim';
                            // Check if author matches this dosen
                            const isDosen = comment.authorEmail === dosenEmail || name === dosenName;

                            return (
                                <div key={comment.id} className="space-y-2">
                                    <div className="bg-slate-50 rounded-lg p-3 flex gap-3">
                                        <CommentAvatar name={name} isDosen={isDosen} />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-medium text-slate-900 text-sm">{name}</span>
                                                    {isDosen && (
                                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-700">
                                                            Anda
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-xs text-slate-500">{formatDate(comment.createdAt)}</span>
                                            </div>
                                            <p className="text-slate-700 text-sm whitespace-pre-wrap">
                                                {comment.content}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
                {canPost && (
                    <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200">
                        <div className="flex gap-2 relative">
                            <div className="flex-1 relative">
                                <textarea
                                    ref={textareaRef}
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    placeholder="Tulis balasan atau komentar..."
                                    rows={2}
                                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 text-sm resize-none outline-none"
                                    disabled={submitting}
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={!content.trim() || submitting}
                                className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 self-end"
                            >
                                {submitting ? (
                                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                ) : (
                                    <Send className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
