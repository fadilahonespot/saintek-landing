'use client';

import { useEffect, useLayoutEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Bell, BookOpen, FileText, ChevronDown, CheckCircle2, XCircle, FolderOpen, ClipboardList, MessageCircle, AtSign } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  getMahasiswaByUser,
  getKRSMahasiswa,
  getPengumuman,
  getDosenByNidn,
  getKRSByDosenWali,
  getMateriAjarMahasiswa,
  getNotificationsMahasiswa,
  getNotificationsDosen,
  markNotificationReadMahasiswa,
  markNotificationReadDosen,
  markAllNotificationsReadMahasiswa,
  markAllNotificationsReadDosen,
} from '../lib/api';
import { formatDate } from '../utils/format';

interface KRSNotification {
  id: number;
  matakuliah?: { nama: string; kode: string };
  statusKrs: string;
  tanggalApproval?: string;
  createdAt?: string;
}

interface MateriAjarNotification {
  id: number;
  judul: string;
  jenis: 'rps' | 'materi' | 'tugas';
  createdAt?: string;
  jadwal?: {
    id: number;
    matakuliah?: { nama: string; kode: string };
  };
}

interface DiskusiNotification {
  id: number;
  type: 'comment_reply' | 'comment_mention';
  read: boolean;
  createdAt: string;
  materiAjar?: { id: number; judul?: string };
  comment?: { id: number; content?: string };
  actorMahasiswa?: { nama?: string; nim?: string };
  actorDosen?: { nama?: string; nidn?: string };
}

export default function NotificationsDropdown() {
  const { token, user, isDosen } = useAuth();
  const [open, setOpen] = useState(false);
  const [pendingKrsCount, setPendingKrsCount] = useState(0);
  const [recentPengumuman, setRecentPengumuman] = useState<Array<{ id: number; title: string; slug?: string; publishedAt: string }>>([]);
  const [recentKRSApprovals, setRecentKRSApprovals] = useState<KRSNotification[]>([]); // Untuk mahasiswa: KRS yang baru disetujui/ditolak
  const [recentMateriAjar, setRecentMateriAjar] = useState<MateriAjarNotification[]>([]); // Untuk mahasiswa: Materi ajar baru
  const [recentTugas, setRecentTugas] = useState<MateriAjarNotification[]>([]); // Untuk mahasiswa: Tugas baru
  const [diskusiNotifications, setDiskusiNotifications] = useState<DiskusiNotification[]>([]);
  const [diskusiUnreadCount, setDiskusiUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Badge: load pending KRS count on mount (hanya untuk dosen: KRS mahasiswa wali menunggu persetujuan)
  useEffect(() => {
    if (!token || !isDosen) {
      setPendingKrsCount(0);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        if (user?.username) {
          const dosen = await getDosenByNidn(user.username, token);
          if (cancelled || !dosen) return;
          const krsRes = await getKRSByDosenWali(dosen.id, token);
          if (cancelled) return;
          const list = krsRes.data || [];
          const pending = list.filter((k: any) => k.statusKrs === 'pending');
          setPendingKrsCount(pending.length);
        }
      } catch {
        if (!cancelled) setPendingKrsCount(0);
      }
    })();
    return () => { cancelled = true; };
  }, [token, isDosen, user?.username]);

  // Dropdown: load full data when opened
  useEffect(() => {
    if (!token || !open) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        if (isDosen && user?.username) {
          // Untuk dosen: load KRS pending, pengumuman, notifikasi diskusi
          const dosen = await getDosenByNidn(user.username, token);
          if (cancelled || !dosen) {
            setLoading(false);
            return;
          }
          const [krsRes, pengumumanRes, notifRes] = await Promise.all([
            getKRSByDosenWali(dosen.id, token),
            getPengumuman(token, 5, 'dosen'),
            getNotificationsDosen(dosen.id, token, { limit: 10 }),
          ]);
          if (cancelled) return;
          const list = krsRes.data || [];
          const pending = list.filter((k: any) => k.statusKrs === 'pending');
          setPendingKrsCount(pending.length);
          setRecentPengumuman(pengumumanRes.data || []);
          setRecentKRSApprovals([]);
          setDiskusiNotifications(notifRes.data || []);
          setDiskusiUnreadCount(notifRes.unreadCount ?? 0);
        } else {
          // Untuk mahasiswa: load pengumuman, KRS approval, materi ajar baru, dan tugas baru
          const mhs = await getMahasiswaByUser(token);
          if (cancelled || !mhs) {
            setLoading(false);
            return;
          }
          
          const [krsRes, pengumumanRes, materiAjarRes, notifRes] = await Promise.all([
            getKRSMahasiswa(mhs.id, token),
            getPengumuman(token, 5, 'mahasiswa'),
            getMateriAjarMahasiswa(mhs.id, token),
            getNotificationsMahasiswa(mhs.id, token, { limit: 10 }),
          ]);

          if (cancelled) return;
          setDiskusiNotifications(notifRes.data || []);
          setDiskusiUnreadCount(notifRes.unreadCount ?? 0);
          
          // Filter KRS yang baru disetujui/ditolak dalam 7 hari terakhir
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          
          const recentApprovals = (krsRes.data || []).filter((krs: any) => {
            if (krs.statusKrs !== 'approved' && krs.statusKrs !== 'rejected') return false;
            const approvalDate = krs.tanggalApproval ? new Date(krs.tanggalApproval) : null;
            if (!approvalDate) return false;
            return approvalDate >= sevenDaysAgo;
          }).slice(0, 5); // Maksimal 5 notifikasi terbaru
          
          // Filter materi ajar baru (dalam 7 hari terakhir)
          const materiAjarList = materiAjarRes.data || [];
          const recentMateri = materiAjarList.filter((materi: any) => {
            if (materi.jenis === 'tugas') return false; // Tugas dipisah
            const createdDate = materi.createdAt ? new Date(materi.createdAt) : null;
            if (!createdDate) return false;
            return createdDate >= sevenDaysAgo;
          }).slice(0, 5); // Maksimal 5 notifikasi terbaru
          
          // Filter tugas baru (dalam 7 hari terakhir)
          const recentTugasList = materiAjarList.filter((materi: any) => {
            if (materi.jenis !== 'tugas') return false;
            const createdDate = materi.createdAt ? new Date(materi.createdAt) : null;
            if (!createdDate) return false;
            return createdDate >= sevenDaysAgo;
          }).slice(0, 5); // Maksimal 5 notifikasi terbaru
          
          setPendingKrsCount(0); // Tidak ada notifikasi KRS pending untuk mahasiswa
          setRecentPengumuman(pengumumanRes.data || []);
          setRecentKRSApprovals(recentApprovals);
          setRecentMateriAjar(recentMateri);
          setRecentTugas(recentTugasList);
        }
        } catch {
        if (!cancelled) {
          setPendingKrsCount(0);
          setRecentPengumuman([]);
          setRecentKRSApprovals([]);
          setRecentMateriAjar([]);
          setRecentTugas([]);
          setDiskusiNotifications([]);
          setDiskusiUnreadCount(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [token, open, isDosen, user?.username]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        dropdownRef.current && !dropdownRef.current.contains(target) &&
        triggerRef.current && !triggerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [open]);

  // Update dropdown position when open (for portal/fixed positioning)
  useLayoutEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const updatePosition = () => {
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setDropdownStyle({ top: rect.bottom + 4, left: rect.left });
    };
    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
      setDropdownStyle(null);
    };
  }, [open]);

  const badgeCount = pendingKrsCount +
    recentKRSApprovals.length +
    recentMateriAjar.length +
    recentTugas.length +
    diskusiUnreadCount;

  const handleMarkDiskusiRead = async (notifId: number) => {
    if (!token) return;
    try {
      if (isDosen && user?.username) {
        const dosen = await getDosenByNidn(user.username, token);
        if (dosen) {
          await markNotificationReadDosen(dosen.id, notifId, token);
          setDiskusiNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
          setDiskusiUnreadCount((c) => Math.max(0, c - 1));
        }
      } else {
        const mhs = await getMahasiswaByUser(token);
        if (mhs) {
          await markNotificationReadMahasiswa(mhs.id, notifId, token);
          setDiskusiNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
          setDiskusiUnreadCount((c) => Math.max(0, c - 1));
        }
      }
    } catch {}
  };

  const handleMarkAllDiskusiRead = async () => {
    if (!token) return;
    try {
      if (isDosen && user?.username) {
        const dosen = await getDosenByNidn(user.username, token);
        if (dosen) {
          await markAllNotificationsReadDosen(dosen.id, token);
          setDiskusiNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          setDiskusiUnreadCount(0);
        }
      } else {
        const mhs = await getMahasiswaByUser(token);
        if (mhs) {
          await markAllNotificationsReadMahasiswa(mhs.id, token);
          setDiskusiNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          setDiskusiUnreadCount(0);
        }
      }
    } catch {}
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
        aria-label="Notifikasi"
      >
        <Bell className="h-5 w-5" />
        {badgeCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-amber-500 text-white text-xs font-medium">
            {badgeCount > 99 ? '99+' : badgeCount}
          </span>
        )}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && typeof document !== 'undefined' && dropdownStyle && createPortal(
        <div
          ref={dropdownRef}
          className="fixed w-80 max-h-[min(360px,calc(100vh-12rem))] overflow-hidden bg-white border border-slate-200 rounded-xl shadow-lg z-[100] flex flex-col"
          style={{ top: dropdownStyle.top, left: dropdownStyle.left }}
        >
          <div className="p-3 border-b border-slate-200 bg-slate-50 shrink-0">
            <h3 className="font-semibold text-slate-900">Notifikasi</h3>
          </div>
          <div className="overflow-y-auto flex-1 min-h-0">
            {loading ? (
              <div className="p-4 text-center text-slate-500 text-sm">Memuat...</div>
            ) : (
              <>
                {/* Notifikasi KRS Pending untuk Dosen */}
                {badgeCount > 0 && isDosen && pendingKrsCount > 0 && (
                  <Link
                    href="/siakad/dosen/krs"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 p-3 hover:bg-teal-50 border-b border-slate-100"
                  >
                    <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <BookOpen className="h-5 w-5 text-amber-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900">
                        {pendingKrsCount} KRS mahasiswa wali menunggu persetujuan
                      </p>
                      <p className="text-sm text-slate-500">Klik untuk melihat</p>
                    </div>
                  </Link>
                )}

                {/* Notifikasi KRS Approval untuk Mahasiswa */}
                {!isDosen && recentKRSApprovals.length > 0 && (
                  <div className="p-2 border-b border-slate-200">
                    <p className="px-2 py-1 text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">
                      Persetujuan KRS
                    </p>
                    {recentKRSApprovals.map((krs) => {
                      const isApproved = krs.statusKrs === 'approved';
                      return (
                        <Link
                          key={krs.id}
                          href="/siakad/krs"
                          onClick={() => setOpen(false)}
                          className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 mb-1"
                        >
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            isApproved ? 'bg-emerald-100' : 'bg-red-100'
                          }`}>
                            {isApproved ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-600" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-900 line-clamp-1">
                              {krs.matakuliah?.nama || 'KRS'} {isApproved ? 'disetujui' : 'ditolak'}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {krs.tanggalApproval ? formatDate(krs.tanggalApproval) : formatDate(krs.createdAt || '')}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {/* Notifikasi Tugas Baru untuk Mahasiswa */}
                {!isDosen && recentTugas.length > 0 && (
                  <div className="p-2 border-b border-slate-200">
                    <p className="px-2 py-1 text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">
                      Tugas Baru
                    </p>
                    {recentTugas.map((tugas) => (
                      <Link
                        key={tugas.id}
                        href="/siakad/materi-ajar"
                        onClick={() => setOpen(false)}
                        className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 mb-1"
                      >
                        <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                          <ClipboardList className="h-4 w-4 text-blue-600" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-900 line-clamp-1">
                            {tugas.judul}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {tugas.jadwal?.matakuliah?.nama || 'Mata kuliah'} • {tugas.createdAt ? formatDate(tugas.createdAt) : '-'}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {/* Notifikasi Materi Ajar Baru untuk Mahasiswa */}
                {!isDosen && recentMateriAjar.length > 0 && (
                  <div className="p-2 border-b border-slate-200">
                    <p className="px-2 py-1 text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">
                      Materi Ajar Baru
                    </p>
                    {recentMateriAjar.map((materi) => (
                      <Link
                        key={materi.id}
                        href="/siakad/materi-ajar"
                        onClick={() => setOpen(false)}
                        className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 mb-1"
                      >
                        <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center flex-shrink-0">
                          <FolderOpen className="h-4 w-4 text-teal-600" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-900 line-clamp-1">
                            {materi.judul}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {materi.jadwal?.matakuliah?.nama || 'Mata kuliah'} • {materi.createdAt ? formatDate(materi.createdAt) : '-'}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {/* Notifikasi Diskusi (balasan & mention) - Mahasiswa & Dosen */}
                {diskusiNotifications.length > 0 && (
                  <div className="p-2 border-b border-slate-200">
                    <div className="flex items-center justify-between px-2 py-1 mb-2">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        Diskusi
                      </p>
                      {diskusiUnreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllDiskusiRead}
                          className="text-xs text-teal-600 hover:underline"
                        >
                          Tandai semua dibaca
                        </button>
                      )}
                    </div>
                    {diskusiNotifications.map((n) => {
                      const actorName = n.actorMahasiswa?.nama ?? n.actorMahasiswa?.nim ?? n.actorDosen?.nama ?? n.actorDosen?.nidn ?? 'Someone';
                      const isReply = n.type === 'comment_reply';
                      const materiId = n.materiAjar?.id ?? (n as any).materiAjar;
                      return (
                        <Link
                          key={n.id}
                          href={materiId ? (isDosen ? `/siakad/dosen/materi-ajar?materi=${materiId}` : `/siakad/materi-ajar?materi=${materiId}`) : (isDosen ? '/siakad/dosen/materi-ajar' : '/siakad/materi-ajar')}
                          onClick={() => {
                            setOpen(false);
                            if (!n.read) handleMarkDiskusiRead(n.id);
                          }}
                          className={`flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 mb-1 ${!n.read ? 'bg-teal-50/50' : ''}`}
                        >
                          <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center flex-shrink-0">
                            {isReply ? (
                              <MessageCircle className="h-4 w-4 text-teal-600" />
                            ) : (
                              <AtSign className="h-4 w-4 text-teal-600" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-900 line-clamp-2">
                              {isReply ? `${actorName} membalas komentar Anda` : `${actorName} mengmention Anda`}
                              {n.materiAjar?.judul ? ` di "${n.materiAjar.judul}"` : ''}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {formatDate(n.createdAt)}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {/* Pengumuman Terbaru */}
                {recentPengumuman.length > 0 && (
                  <div className="p-2">
                    <p className="px-2 py-1 text-xs font-medium text-slate-500 uppercase tracking-wide">
                      Pengumuman terbaru
                    </p>
                    {recentPengumuman.map((p) => (
                      <Link
                        key={p.id}
                        href={p.slug ? `/siakad/${isDosen ? 'dosen/' : ''}pengumuman/${p.slug}` : (isDosen ? '/siakad/dosen/pengumuman' : '/siakad/pengumuman')}
                        onClick={() => setOpen(false)}
                        className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50"
                      >
                        <FileText className="h-4 w-4 text-slate-400 mt-0.5 flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-900 line-clamp-2">{p.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{formatDate(p.publishedAt)}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
                
                {!loading && badgeCount === 0 && (
                  <div className="p-6 text-center text-slate-500 text-sm">
                    Tidak ada notifikasi baru
                  </div>
                )}
              </>
            )}
          </div>
          <div className="p-2 border-t border-slate-200 bg-slate-50 shrink-0">
            <Link
              href={isDosen ? '/siakad/dosen/pengumuman' : '/siakad/pengumuman'}
              onClick={() => setOpen(false)}
              className="block text-center text-sm font-medium text-teal-600 hover:text-teal-700"
            >
              Lihat semua pengumuman
            </Link>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
