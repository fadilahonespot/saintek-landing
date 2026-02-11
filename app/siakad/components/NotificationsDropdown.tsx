'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { Bell, BookOpen, FileText, ChevronDown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getMahasiswaByUser, getKRSMahasiswa, getPengumuman, getDosenByNidn, getKRSByDosenWali } from '../lib/api';

export default function NotificationsDropdown() {
  const { token, user, isDosen } = useAuth();
  const [open, setOpen] = useState(false);
  const [pendingKrsCount, setPendingKrsCount] = useState(0);
  const [recentPengumuman, setRecentPengumuman] = useState<Array<{ id: number; title: string; slug?: string; publishedAt: string }>>([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Badge: load pending KRS count on mount (mahasiswa: KRS saya; dosen: KRS mahasiswa wali menunggu persetujuan)
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        if (isDosen && user?.username) {
          const dosen = await getDosenByNidn(user.username, token);
          if (cancelled || !dosen) return;
          const krsRes = await getKRSByDosenWali(dosen.id, token);
          if (cancelled) return;
          const list = krsRes.data || [];
          const pending = list.filter((k: any) => k.statusKrs === 'pending');
          setPendingKrsCount(pending.length);
        } else {
          const mhs = await getMahasiswaByUser(token);
          if (cancelled || !mhs) return;
          const krsRes = await getKRSMahasiswa(mhs.id, token);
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
          const dosen = await getDosenByNidn(user.username, token);
          if (cancelled || !dosen) {
            setLoading(false);
            return;
          }
          const [krsRes, pengumumanRes] = await Promise.all([
            getKRSByDosenWali(dosen.id, token),
            getPengumuman(token, 5, 'dosen'),
          ]);
          if (cancelled) return;
          const list = krsRes.data || [];
          const pending = list.filter((k: any) => k.statusKrs === 'pending');
          setPendingKrsCount(pending.length);
          setRecentPengumuman(pengumumanRes.data || []);
        } else {
          const mhs = await getMahasiswaByUser(token);
          if (cancelled || !mhs) {
            setLoading(false);
            return;
          }
          const [krsRes, pengumumanRes] = await Promise.all([
            getKRSMahasiswa(mhs.id, token),
            getPengumuman(token, 5, 'mahasiswa'),
          ]);
          if (cancelled) return;
          const list = krsRes.data || [];
          const pending = list.filter((k: any) => k.statusKrs === 'pending');
          setPendingKrsCount(pending.length);
          setRecentPengumuman(pengumumanRes.data || []);
        }
      } catch {
        if (!cancelled) {
          setPendingKrsCount(0);
          setRecentPengumuman([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [token, open, isDosen, user?.username]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [open]);

  const badgeCount = pendingKrsCount;
  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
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

      {open && (
        <div className="absolute left-0 top-full mt-1 w-80 max-h-[360px] overflow-hidden bg-white border border-slate-200 rounded-xl shadow-lg z-50 flex flex-col">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <h3 className="font-semibold text-slate-900">Notifikasi</h3>
          </div>
          <div className="overflow-y-auto flex-1">
            {loading ? (
              <div className="p-4 text-center text-slate-500 text-sm">Memuat...</div>
            ) : (
              <>
                {badgeCount > 0 && (
                  <Link
                    href={isDosen ? '/siakad/dosen/krs' : '/siakad/krs'}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 p-3 hover:bg-teal-50 border-b border-slate-100"
                  >
                    <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <BookOpen className="h-5 w-5 text-amber-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900">
                        {isDosen
                          ? `${pendingKrsCount} KRS mahasiswa wali menunggu persetujuan`
                          : `${pendingKrsCount} KRS menunggu persetujuan`}
                      </p>
                      <p className="text-sm text-slate-500">Klik untuk melihat</p>
                    </div>
                  </Link>
                )}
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
                {!loading && badgeCount === 0 && recentPengumuman.length === 0 && (
                  <div className="p-6 text-center text-slate-500 text-sm">
                    Tidak ada notifikasi baru
                  </div>
                )}
              </>
            )}
          </div>
          <div className="p-2 border-t border-slate-200 bg-slate-50">
            <Link
              href={isDosen ? '/siakad/dosen/pengumuman' : '/siakad/pengumuman'}
              onClick={() => setOpen(false)}
              className="block text-center text-sm font-medium text-teal-600 hover:text-teal-700"
            >
              Lihat semua pengumuman
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
