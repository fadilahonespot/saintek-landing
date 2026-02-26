'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { X, MessageCircle, Send, Reply, AtSign } from 'lucide-react';
import {
  getMateriAjarComments,
  getMateriAjarMentionables,
  createMateriAjarCommentMahasiswa,
  createMateriAjarCommentDosen,
} from '../lib/api';
import { showToast } from './Toast';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

interface MateriAjarCommentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  materiAjarId: number;
  materiJudul: string;
  mahasiswaId: number | null;
  dosenId: number | null;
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

function getAuthorName(comment: any): string {
  if (comment.dosen) {
    const d = comment.dosen;
    return d.nama ?? d.nidn ?? 'Dosen';
  }
  if (comment.mahasiswa) {
    const m = comment.mahasiswa;
    return m.nama ?? m.nim ?? 'Mahasiswa';
  }
  return 'Anonim';
}

function getAuthorRole(comment: any): 'dosen' | 'mahasiswa' | null {
  if (comment.dosen) return 'dosen';
  if (comment.mahasiswa) return 'mahasiswa';
  return null;
}

function RoleBadge({ comment }: { comment: any }) {
  const role = getAuthorRole(comment);
  if (!role) return null;
  const isDosen = role === 'dosen';
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${isDosen
        ? 'bg-indigo-100 text-indigo-700'
        : 'bg-teal-100 text-teal-700'
        }`}
    >
      {isDosen ? 'Dosen' : 'Mahasiswa'}
    </span>
  );
}

function getAuthorPhotoUrl(comment: any): string | null {
  const person = comment.dosen ?? comment.mahasiswa;
  if (!person?.foto) return null;
  const url = person.foto?.url ?? (typeof person.foto === 'string' ? person.foto : null);
  if (!url) return null;
  return url.startsWith('http') ? url : `${STRAPI_URL.replace(/\/$/, '')}${url.startsWith('/') ? '' : '/'}${url}`;
}

function getAuthorInitials(comment: any): string {
  const name = getAuthorName(comment);
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  if (parts.length === 1 && parts[0].length >= 1) return parts[0].slice(0, 2).toUpperCase();
  return '?';
}

function CommentAvatar({ comment, size = 'md' }: { comment: any; size?: 'sm' | 'md' }) {
  const photoUrl = getAuthorPhotoUrl(comment);
  const initials = getAuthorInitials(comment);
  const sizeCls = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={getAuthorName(comment)}
        className={`${sizeCls} rounded-full object-cover flex-shrink-0 ring-2 ring-white shadow`}
      />
    );
  }
  return (
    <span
      className={`${sizeCls} rounded-full bg-teal-100 text-teal-700 flex items-center justify-center flex-shrink-0 font-semibold ring-2 ring-white shadow`}
      title={getAuthorName(comment)}
    >
      {initials}
    </span>
  );
}

type MentionOption = { id: number; nama: string; type: 'mahasiswa' | 'dosen' };

function renderContentWithMentions(text: string, mentionedMahasiswa?: any[], mentionedDosen?: any[]) {
  if (!text) return null;
  const names = new Set<string>();
  (mentionedMahasiswa || []).forEach((m: any) => names.add((m?.nama ?? m?.nim ?? '').trim()));
  (mentionedDosen || []).forEach((d: any) => names.add((d?.nama ?? d?.nidn ?? '').trim()));
  // Pakai daftar nama untuk split: hanya @Nama yang exact match yang di-highlight, agar " test diskusi" tidak ikut hijau
  const namesList = Array.from(names).filter(Boolean);
  const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex =
    namesList.length > 0
      ? new RegExp(`(@${namesList.map(escapeRegex).join('|')})`, 'gi')
      : null;
  const parts = regex ? text.split(regex) : [text];
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('@')) {
          const name = part.slice(1).trim();
          // Hanya exact match (case-insensitive) agar tidak seluruh kalimat ke-block
          const isMention = namesList.some((n) => n.toLowerCase() === name.toLowerCase());
          if (isMention) {
            return (
              <span key={i} className="font-medium text-teal-700 bg-teal-50 px-1 rounded">
                {part}
              </span>
            );
          }
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

export default function MateriAjarCommentsModal({
  isOpen,
  onClose,
  materiAjarId,
  materiJudul,
  mahasiswaId,
  dosenId = null,
  token,
  onSuccess,
}: MateriAjarCommentsModalProps) {
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState('');
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mentionables, setMentionables] = useState<{ mahasiswa: { id: number; nama: string; nim?: string }[]; dosen: { id: number; nama: string; nidn?: string }[] }>({ mahasiswa: [], dosen: [] });
  const [mentionedMahasiswaIds, setMentionedMahasiswaIds] = useState<number[]>([]);
  const [mentionedDosenIds, setMentionedDosenIds] = useState<number[]>([]);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionIndex, setMentionIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isMyComment = useCallback(
    (c: any) => {
      if (mahasiswaId && c.mahasiswa) {
        const id = c.mahasiswa.id ?? c.mahasiswa;
        return Number(id) === Number(mahasiswaId);
      }
      if (dosenId && c.dosen) {
        const id = c.dosen.id ?? c.dosen;
        return Number(id) === Number(dosenId);
      }
      return false;
    },
    [mahasiswaId, dosenId]
  );

  const allMentions: MentionOption[] = [
    ...mentionables.mahasiswa.map((m) => ({ id: m.id, nama: m.nama || m.nim || '', type: 'mahasiswa' as const })),
    ...mentionables.dosen.map((d) => ({ id: d.id, nama: d.nama || d.nidn || '', type: 'dosen' as const })),
  ].filter((m) => !mentionQuery || m.nama.toLowerCase().includes(mentionQuery.toLowerCase()));

  const loadComments = async () => {
    if (!token || !materiAjarId) return;
    setLoading(true);
    try {
      const res = await getMateriAjarComments(materiAjarId, token);
      setComments(res.data || []);
    } catch (error: any) {
      showToast(error?.message || 'Gagal memuat komentar', 'error');
      setComments([]);
    } finally {
      setLoading(false);
    }
  };

  const loadMentionables = useCallback(async () => {
    if (!token || !materiAjarId) return;
    try {
      const res = await getMateriAjarMentionables(materiAjarId, token);
      setMentionables(res.data || { mahasiswa: [], dosen: [] });
    } catch {
      setMentionables({ mahasiswa: [], dosen: [] });
    }
  }, [token, materiAjarId]);

  useEffect(() => {
    if (isOpen && materiAjarId && token) {
      loadComments();
      loadMentionables();
    }
  }, [isOpen, materiAjarId, token, loadMentionables]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
      setContent('');
      setReplyingTo(null);
      setMentionedMahasiswaIds([]);
      setMentionedDosenIds([]);
      setMentionOpen(false);
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const insertMention = (opt: MentionOption) => {
    const before = content.slice(0, content.lastIndexOf('@'));
    const after = content.slice(content.length);
    const newContent = `${before}@${opt.nama} ${after}`;
    setContent(newContent);
    if (opt.type === 'mahasiswa') {
      setMentionedMahasiswaIds((prev) => (prev.includes(opt.id) ? prev : [...prev, opt.id]));
    } else {
      setMentionedDosenIds((prev) => (prev.includes(opt.id) ? prev : [...prev, opt.id]));
    }
    setMentionOpen(false);
    setMentionQuery('');
    setMentionIndex(0);
    textareaRef.current?.focus();
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const v = e.target.value;
    setContent(v);
    const cursorPos = e.target.selectionStart ?? v.length;
    const textBeforeCursor = v.slice(0, cursorPos);
    const lastAt = textBeforeCursor.lastIndexOf('@');
    if (lastAt !== -1) {
      const afterAt = textBeforeCursor.slice(lastAt + 1);
      if (!/\s/.test(afterAt)) {
        setMentionQuery(afterAt);
        setMentionOpen(true);
        setMentionIndex(0);
        return;
      }
    }
    setMentionOpen(false);
  };

  const canPost = Boolean((mahasiswaId ?? dosenId) && token);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !token) return;
    if (mahasiswaId) {
      setSubmitting(true);
      try {
        await createMateriAjarCommentMahasiswa(mahasiswaId, materiAjarId, token, {
          content: content.trim(),
          parentCommentId: replyingTo ?? undefined,
          mentionedMahasiswaIds: mentionedMahasiswaIds.length ? mentionedMahasiswaIds : undefined,
          mentionedDosenIds: mentionedDosenIds.length ? mentionedDosenIds : undefined,
        });
        showToast('Komentar berhasil ditambahkan', 'success');
        setContent('');
        setReplyingTo(null);
        setMentionedMahasiswaIds([]);
        setMentionedDosenIds([]);
        loadComments();
        onSuccess?.();
      } catch (error: any) {
        showToast(error?.message || 'Gagal menambah komentar', 'error');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    if (dosenId) {
      setSubmitting(true);
      try {
        await createMateriAjarCommentDosen(dosenId, materiAjarId, token, {
          content: content.trim(),
          parentCommentId: replyingTo ?? undefined,
          mentionedMahasiswaIds: mentionedMahasiswaIds.length ? mentionedMahasiswaIds : undefined,
          mentionedDosenIds: mentionedDosenIds.length ? mentionedDosenIds : undefined,
        });
        showToast('Komentar berhasil ditambahkan', 'success');
        setContent('');
        setReplyingTo(null);
        setMentionedMahasiswaIds([]);
        setMentionedDosenIds([]);
        loadComments();
        onSuccess?.();
      } catch (error: any) {
        showToast(error?.message || 'Gagal menambah komentar', 'error');
      } finally {
        setSubmitting(false);
      }
    }
  };

  const rootComments = comments.filter((c) => !c.parentComment || !c.parentComment.id);
  const getReplies = (parentId: number) => comments.filter((c) => (c.parentComment?.id ?? c.parentComment) === parentId);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-teal-600" />
            <h3 className="font-semibold text-slate-900">Diskusi</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="px-4 pb-2 text-sm text-slate-600 truncate" title={materiJudul}>
          {materiJudul}
        </p>
        <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[200px]">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>Belum ada komentar. Mulai diskusi!</p>
            </div>
          ) : (
            rootComments.map((comment) => (
              <div key={comment.id} className="space-y-2">
                <div className="bg-slate-50 rounded-lg p-3 flex gap-3">
                  <CommentAvatar comment={comment} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-slate-900 text-sm">{getAuthorName(comment)}</span>
                        <RoleBadge comment={comment} />
                      </div>
                      <span className="text-xs text-slate-500">{formatDate(comment.createdAt)}</span>
                    </div>
                    <p className="text-slate-700 text-sm whitespace-pre-wrap">
                      {renderContentWithMentions(
                        comment.content,
                        comment.mentionedMahasiswa,
                        comment.mentionedDosen
                      ) || comment.content}
                    </p>
                    {canPost && !isMyComment(comment) && (
                      <button
                        type="button"
                        onClick={() => {
                          const author = getAuthorName(comment);
                          setReplyingTo(comment.id);
                          // Auto-insert mention if not already there
                          if (!content.includes(`@${author}`)) {
                            const newContent = `@${author} ${content}`.trim();
                            setContent(newContent);
                            // Track mention ID
                            const role = getAuthorRole(comment);
                            const authorId = comment.mahasiswa?.id ?? comment.mahasiswa ?? comment.dosen?.id ?? comment.dosen;
                            if (authorId) {
                              if (role === 'mahasiswa') {
                                setMentionedMahasiswaIds((prev) => (prev.includes(authorId) ? prev : [...prev, authorId]));
                              } else if (role === 'dosen') {
                                setMentionedDosenIds((prev) => (prev.includes(authorId) ? prev : [...prev, authorId]));
                              }
                            }
                          }
                          textareaRef.current?.focus();
                        }}
                        className="mt-2 text-xs text-teal-600 hover:underline inline-flex items-center gap-1"
                      >
                        <Reply className="h-3 w-3" />
                        Balas
                      </button>
                    )}
                  </div>
                </div>
                {getReplies(comment.id).map((reply) => (
                  <div key={reply.id} className="ml-4 pl-3 border-l-2 border-teal-200 bg-slate-50/80 rounded-r-lg p-3 flex gap-3">
                    <CommentAvatar comment={reply} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-slate-900 text-sm">{getAuthorName(reply)}</span>
                          <RoleBadge comment={reply} />
                        </div>
                        <span className="text-xs text-slate-500">{formatDate(reply.createdAt)}</span>
                      </div>
                      <p className="text-slate-700 text-sm whitespace-pre-wrap">
                        {renderContentWithMentions(
                          reply.content,
                          reply.mentionedMahasiswa,
                          reply.mentionedDosen
                        ) || reply.content}
                      </p>
                      {canPost && !isMyComment(reply) && (
                        <button
                          type="button"
                          onClick={() => {
                            const author = getAuthorName(reply);
                            const parentId = reply.parentComment?.id ?? reply.parentComment ?? comment.id;
                            setReplyingTo(parentId);
                            if (!content.includes(`@${author}`)) {
                              const newContent = `@${author} ${content}`.trim();
                              setContent(newContent);
                              const role = getAuthorRole(reply);
                              const authorId = reply.mahasiswa?.id ?? reply.mahasiswa ?? reply.dosen?.id ?? reply.dosen;
                              if (authorId) {
                                if (role === 'mahasiswa') {
                                  setMentionedMahasiswaIds((prev) => (prev.includes(authorId) ? prev : [...prev, authorId]));
                                } else if (role === 'dosen') {
                                  setMentionedDosenIds((prev) => (prev.includes(authorId) ? prev : [...prev, authorId]));
                                }
                              }
                            }
                            textareaRef.current?.focus();
                          }}
                          className="mt-2 text-xs text-teal-600 hover:underline inline-flex items-center gap-1"
                        >
                          <Reply className="h-3 w-3" />
                          Balas
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
        {canPost && (
          <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200">
            {replyingTo && (
              <p className="text-xs text-slate-500 mb-2">
                Membalas komentar —{' '}
                <button type="button" onClick={() => setReplyingTo(null)} className="text-teal-600 hover:underline">
                  Batal
                </button>
              </p>
            )}
            <div className="flex gap-2 relative">
              <div className="flex-1 relative">
                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={handleContentChange}
                  onBlur={() => setTimeout(() => setMentionOpen(false), 150)}
                  placeholder="Tulis komentar... ketik @ untuk mention"
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 text-sm resize-none"
                  disabled={submitting}
                />
                {mentionOpen && allMentions.length > 0 && (
                  <div className="absolute bottom-full left-0 right-0 mb-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-40 overflow-y-auto z-10">
                    <p className="px-2 py-1 text-xs text-slate-500 border-b flex items-center gap-1">
                      <AtSign className="h-3 w-3" />
                      Pilih untuk mention (akan dapat notifikasi)
                    </p>
                    {allMentions.slice(0, 10).map((opt, i) => (
                      <button
                        key={`${opt.type}-${opt.id}`}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          insertMention(opt);
                        }}
                        className={`w-full text-left px-3 py-2 text-sm hover:bg-teal-50 ${i === mentionIndex ? 'bg-teal-50' : ''}`}
                      >
                        <span className="font-medium">{opt.nama}</span>
                        <span className="text-slate-500 ml-1 text-xs">({opt.type === 'dosen' ? 'Dosen' : 'Mahasiswa'})</span>
                      </button>
                    ))}
                  </div>
                )}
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
