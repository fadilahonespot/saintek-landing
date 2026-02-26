'use client';

import { useEffect, useLayoutEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Bell, BookOpen, FileText, ChevronDown, CheckCircle2, XCircle, FolderOpen, ClipboardList, MessageCircle, AtSign, BookMarked } from 'lucide-react';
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
const isDev = process.env.NODE_ENV === 'development';
import { formatDate } from '../utils/format';
import { showToast } from './Toast';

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
  type: 'comment_reply' | 'comment_mention' | 'tugas_submitted' | 'tugas_graded' | 'bimbingan_new' | 'bimbingan_reply';
  read: boolean;
  createdAt: string;
  materiAjar?: { id: number; judul?: string; jadwal?: { id: number } };
  comment?: { id: number; content?: string };
  actorMahasiswa?: { nama?: string; nim?: string };
  actorDosen?: { nama?: string; nidn?: string };
  bimbingan?: { id: number; catatan?: string };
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
  const [lastViewedAt, setLastViewedAt] = useState<number>(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const prevUnreadCountRef = useRef<number>(0);
  const mhsRef = useRef<any>(null);

  // Background Polling Fetch Notifications Logic
  useEffect(() => {
    if (!token) {
      setPendingKrsCount(0);
      return;
    }

    let cancelled = false;


    const fetchNotifications = async (isFullFetch = false, showLoading = false) => {
      if (showLoading) setLoading(true);
      try {
        if (isDosen && user?.username) {
          const dosen = await getDosenByNidn(user.username, token);
          if (cancelled || !dosen) return;

          // Dosen full vs light fetch
          if (isFullFetch) {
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
            setDiskusiNotifications(notifRes.data || []);
            setDiskusiUnreadCount(notifRes.unreadCount ?? 0);
          } else {
            // Light fetch hanya untuk notifikasi diskusi (badges)
            const notifRes = await getNotificationsDosen(dosen.id, token, { limit: 10 });
            if (cancelled) return;
            setDiskusiNotifications(notifRes.data || []);
            setDiskusiUnreadCount(notifRes.unreadCount ?? 0);
          }
        } else {
          // Mahasiswa logic
          if (!mhsRef.current) {
            const mhs = await getMahasiswaByUser(token);
            if (mhs) mhsRef.current = mhs;
          }
          const mhs = mhsRef.current;
          if (cancelled || !mhs) return;

          if (isFullFetch) {
            const [krsRes, pengumumanRes, materiAjarRes, notifRes] = await Promise.all([
              getKRSMahasiswa(mhs.id, token),
              getPengumuman(token, 5, 'mahasiswa'),
              getMateriAjarMahasiswa(mhs.id, token),
              getNotificationsMahasiswa(mhs.id, token, { limit: 10 }),
            ]);

            if (cancelled) return;
            setDiskusiNotifications(notifRes.data || []);
            setDiskusiUnreadCount(notifRes.unreadCount ?? 0);

            // Filter KRS & Materi
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

            setRecentKRSApprovals((krsRes.data || []).filter((krs: any) => {
              if (krs.statusKrs !== 'approved' && krs.statusKrs !== 'rejected') return false;
              const approvalDate = krs.tanggalApproval ? new Date(krs.tanggalApproval) : null;
              return approvalDate && approvalDate >= sevenDaysAgo;
            }).slice(0, 5));

            const materiAjarList = materiAjarRes.data || [];
            setRecentMateriAjar(materiAjarList.filter((m: any) => {
              const d = m.createdAt ? new Date(m.createdAt) : null;
              return m.jenis !== 'tugas' && d && d >= sevenDaysAgo;
            }).slice(0, 5));

            setRecentTugas(materiAjarList.filter((m: any) => {
              const d = m.createdAt ? new Date(m.createdAt) : null;
              return m.jenis === 'tugas' && d && d >= sevenDaysAgo;
            }).slice(0, 5));

            setRecentPengumuman(pengumumanRes.data || []);
          } else {
            // Light fetch Mahasiswa
            const notifRes = await getNotificationsMahasiswa(mhs.id, token, { limit: 10 });
            if (cancelled) return;
            setDiskusiNotifications(notifRes.data || []);
            setDiskusiUnreadCount(notifRes.unreadCount ?? 0);
          }
        }
      } catch (err) {
        if (isDev) console.warn('[Notifications] Fetch failed:', err);
      } finally {
        if (!cancelled && showLoading) setLoading(false);
      }
    };

    // Tracking unread count for toasts
    if (diskusiUnreadCount > prevUnreadCountRef.current) {
      const diff = diskusiUnreadCount - prevUnreadCountRef.current;
      const latest = diskusiNotifications.find(n => !n.read);
      if (latest && !open) {
        let msg = 'Anda memiliki notifikasi baru';
        if (latest.type === 'comment_reply') msg = 'Seseorang membalas komentar Anda';
        else if (latest.type === 'comment_mention') msg = 'Seseorang mengmention Anda';
        else if (latest.type === 'bimbingan_new') msg = 'Ada catatan bimbingan baru untuk Anda';
        else if (latest.type === 'bimbingan_reply') msg = 'Ada balasan catatan bimbingan untuk Anda';
        showToast(msg, 'info');
      }
    }
    prevUnreadCountRef.current = diskusiUnreadCount;

    // Initial Fetch (Full)
    fetchNotifications(true, true);

    // Refresh Full Data if menu is opened
    if (open) {
      fetchNotifications(true, false);
    }

    // Setup Polling Every 30 seconds (Light fetch only)
    const intervalId = setInterval(() => {
      fetchNotifications(false, false);
    }, 30000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [token, isDosen, user?.username, open]);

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

  useEffect(() => {
    // Load last viewed
    if (typeof window !== 'undefined' && user?.id) {
      const stored = localStorage.getItem(`siakad_notif_last_viewed_${user.id}`);
      if (stored) setLastViewedAt(parseInt(stored, 10));
    }
  }, [user?.id]);

  useEffect(() => {
    // Save last viewed when opened
    if (open && user?.id) {
      const now = Date.now();
      localStorage.setItem(`siakad_notif_last_viewed_${user.id}`, now.toString());
      setLastViewedAt(now);
    }
  }, [open, user?.id]);

  const countRecentUnread = (items: any[], dateField: string, fallbackField: string = 'createdAt') => {
    return items.filter(item => {
      const dateVal = item[dateField] || item[fallbackField];
      const date = new Date(dateVal || 0).getTime();
      return date > lastViewedAt;
    }).length;
  };

  const badgeCount = pendingKrsCount +
    countRecentUnread(recentKRSApprovals, 'tanggalApproval') +
    countRecentUnread(recentMateriAjar, 'createdAt') +
    countRecentUnread(recentTugas, 'createdAt') +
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
    } catch { }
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
    } catch { }
  };

  type UnifiedItem = { type: string; date: Date; data: any; id: string };
  const unifiedItems: UnifiedItem[] = [];

  if (!isDosen) {
    recentKRSApprovals.forEach(krs => unifiedItems.push({ type: 'krs', date: new Date(krs.tanggalApproval || krs.createdAt || 0), data: krs, id: `krs-${krs.id}` }));
    recentTugas.forEach(tugas => unifiedItems.push({ type: 'tugas', date: new Date(tugas.createdAt || 0), data: tugas, id: `tugas-${tugas.id}` }));
    recentMateriAjar.forEach(materi => unifiedItems.push({ type: 'materi', date: new Date(materi.createdAt || 0), data: materi, id: `materi-${materi.id}` }));
  }
  diskusiNotifications.forEach(n => unifiedItems.push({ type: 'diskusi', date: new Date(n.createdAt || 0), data: n, id: `diskusi-${n.id}` }));

  unifiedItems.sort((a, b) => b.date.getTime() - a.date.getTime());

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

                {/* Unified Notifications (sorted properly by time) for Mahasiswa & Dosen */}
                {unifiedItems.length > 0 && (
                  <div className="p-2 border-b border-slate-200">
                    <div className="flex items-center justify-between px-2 py-1 mb-2">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        Aktivitas & Notifikasi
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
                    {unifiedItems.map((item) => {
                      if (item.type === 'krs') {
                        const krs = item.data;
                        const isApproved = krs.statusKrs === 'approved';
                        return (
                          <Link
                            key={item.id}
                            href="/siakad/krs"
                            onClick={() => setOpen(false)}
                            className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 mb-1"
                          >
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isApproved ? 'bg-emerald-100' : 'bg-red-100'}`}>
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
                      }

                      if (item.type === 'tugas') {
                        const tugas = item.data;
                        return (
                          <Link
                            key={item.id}
                            href="/siakad/materi-ajar"
                            onClick={() => setOpen(false)}
                            className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 mb-1"
                          >
                            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                              <ClipboardList className="h-4 w-4 text-blue-600" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-slate-900 line-clamp-1">
                                Tugas Baru: {tugas.judul}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {tugas.jadwal?.matakuliah?.nama || 'Mata kuliah'} • {tugas.createdAt ? formatDate(tugas.createdAt) : '-'}
                              </p>
                            </div>
                          </Link>
                        );
                      }

                      if (item.type === 'materi') {
                        const materi = item.data;
                        return (
                          <Link
                            key={item.id}
                            href="/siakad/materi-ajar"
                            onClick={() => setOpen(false)}
                            className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 mb-1"
                          >
                            <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center flex-shrink-0">
                              <FolderOpen className="h-4 w-4 text-teal-600" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-slate-900 line-clamp-1">
                                Materi Baru: {materi.judul}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {materi.jadwal?.matakuliah?.nama || 'Mata kuliah'} • {materi.createdAt ? formatDate(materi.createdAt) : '-'}
                              </p>
                            </div>
                          </Link>
                        );
                      }

                      if (item.type === 'diskusi') {
                        const n = item.data;
                        const actorName = n.actorMahasiswa?.nama ?? n.actorMahasiswa?.nim ?? n.actorDosen?.nama ?? n.actorDosen?.nidn ?? 'Someone';
                        const isReply = n.type === 'comment_reply';
                        const isMention = n.type === 'comment_mention';
                        const isTugasSubmitted = n.type === 'tugas_submitted';
                        const isTugasGraded = n.type === 'tugas_graded';
                        const materiId = n.materiAjar?.id ?? (n as any).materiAjar;

                        let message = '';
                        let Icon = MessageCircle;

                        if (isReply) {
                          message = `${actorName} membalas komentar Anda${n.materiAjar?.judul ? ` di "${n.materiAjar.judul}"` : ''}`;
                          Icon = MessageCircle;
                        } else if (isMention) {
                          message = `${actorName} mengmention Anda${n.materiAjar?.judul ? ` di "${n.materiAjar.judul}"` : ''}`;
                          Icon = AtSign;
                        } else if (isTugasSubmitted) {
                          message = `${actorName} telah mengumpulkan tugas${n.materiAjar?.judul ? ` "${n.materiAjar.judul}"` : ''}`;
                          Icon = ClipboardList;
                        } else if (isTugasGraded) {
                          message = `${actorName} telah menilai tugas Anda${n.materiAjar?.judul ? ` "${n.materiAjar.judul}"` : ''}`;
                          Icon = CheckCircle2;
                        } else if (n.type === 'bimbingan_new') {
                          message = `${actorName} mengajukan catatan bimbingan baru`;
                          Icon = BookMarked;
                        } else if (n.type === 'bimbingan_reply') {
                          message = `${actorName} membalas catatan bimbingan Anda`;
                          Icon = CheckCircle2;
                        }

                        return (
                          <Link
                            key={item.id}
                            href={(n.type === 'bimbingan_new' || n.type === 'bimbingan_reply') ? (isDosen ? '/siakad/dosen/bimbingan' : '/siakad/bimbingan') : (materiId ? (isDosen ? `/siakad/dosen/materi-ajar?materi=${materiId}${n.materiAjar?.jadwal?.id ? `&jadwalId=${n.materiAjar.jadwal.id}` : ''}` : `/siakad/materi-ajar?materi=${materiId}`) : (isDosen ? '/siakad/dosen/materi-ajar' : '/siakad/materi-ajar'))}
                            onClick={() => {
                              setOpen(false);
                              if (!n.read) handleMarkDiskusiRead(n.id);
                            }}
                            className={`flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 mb-1 ${!n.read ? 'bg-teal-50/50' : ''}`}
                          >
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isTugasSubmitted || isTugasGraded ? 'bg-sky-100' : 'bg-teal-100'}`}>
                              <Icon className={`h-4 w-4 ${isTugasSubmitted || isTugasGraded ? 'text-sky-600' : 'text-teal-600'}`} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-slate-900 line-clamp-2">
                                {message}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {formatDate(n.createdAt)}
                              </p>
                            </div>
                          </Link>
                        );
                      }

                      return null;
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
