'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { GraduationCap, LayoutDashboard, BookOpen, FileText, LogOut, User, Calendar, Bell, Download, Menu, X, ClipboardCheck, Users, BookMarked, FileCheck, ClipboardList, BarChart3, FolderOpen, Folder, Clipboard, Info } from 'lucide-react';
import Link from 'next/link';
import NotificationsDropdown from './components/NotificationsDropdown';
import Toast from './components/Toast';
import { ErrorBoundary } from './components/ErrorBoundary';

const MAHASISWA_NAV = [
  { href: '/siakad/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/siakad/krs', icon: BookOpen, label: 'KRS' },
  { href: '/siakad/jadwal', icon: Calendar, label: 'Jadwal' },
  { href: '/siakad/materi-ajar', icon: Folder, label: 'RPS / Materi Ajar' },
  { href: '/siakad/absensi', icon: Clipboard, label: 'Absensi' },
  { href: '/siakad/nilai', icon: FileText, label: 'Nilai' },
  { href: '/siakad/bimbingan', icon: BookMarked, label: 'Bimbingan' },
  { href: '/siakad/pengumuman', icon: Bell, label: 'Pengumuman' },
  { href: '/siakad/dokumen', icon: Download, label: 'Dokumen' },
  { href: '/siakad/profile', icon: User, label: 'Profil' },
];

const DOSEN_NAV = [
  { href: '/siakad/dosen/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/siakad/dosen/jadwal', icon: Calendar, label: 'Jadwal Mengajar' },
  { href: '/siakad/dosen/absensi', icon: ClipboardList, label: 'Absensi' },
  { href: '/siakad/dosen/krs', icon: ClipboardCheck, label: 'Persetujuan KRS' },
  { href: '/siakad/dosen/mahasiswa-wali', icon: Users, label: 'Daftar Mahasiswa Wali' },
  { href: '/siakad/dosen/mahasiswa-per-matakuliah', icon: BookOpen, label: 'Mahasiswa per Matakuliah' },
  { href: '/siakad/dosen/input-nilai', icon: FileText, label: 'Input Nilai' },
  { href: '/siakad/dosen/materi-ajar', icon: FolderOpen, label: 'RPS / Materi Ajar' },
  { href: '/siakad/dosen/laporan-mengajar', icon: BarChart3, label: 'Laporan Mengajar' },
  { href: '/siakad/dosen/bimbingan', icon: BookMarked, label: 'Bimbingan' },
  { href: '/siakad/dosen/surat-keterangan-mengajar', icon: FileCheck, label: 'Surat Keterangan Mengajar' },
  { href: '/siakad/dosen/artikel', icon: FileText, label: 'Blog / Artikel' },
  { href: '/siakad/dosen/pengumuman', icon: Bell, label: 'Pengumuman' },
  { href: '/siakad/dosen/profile', icon: User, label: 'Profil' },
];

import { getAcademicInfo, getStrapiMediaUrl } from './lib/api';

function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, isLoading, isDosen, token } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [academicInfo, setAcademicInfo] = useState<any>(null);

  useEffect(() => {
    if (!token) return;
    getAcademicInfo(token)
      .then((res) => {
        if (res.data) setAcademicInfo(res.data);
      })
      .catch(() => { });
  }, [token]);

  const isPublicPage = pathname === '/siakad/login' || pathname === '/siakad/lupa-password';
  const isDosenArea = pathname?.startsWith('/siakad/dosen');

  useEffect(() => {
    if (!isLoading && !user && !isPublicPage) {
      router.push('/siakad/login');
    }
  }, [user, isLoading, pathname, router, isPublicPage]);

  useEffect(() => {
    if (isLoading || !user || isPublicPage) return;

    const isSharedPage = pathname === '/siakad/about';

    if (isDosen && !isDosenArea && !isSharedPage) {
      // Dosen berada di area mahasiswa, pindahkan ke area dosen (kecuali halaman shared)
      router.replace('/siakad/dosen/dashboard');
    } else if (!isDosen && isDosenArea) {
      // Mahasiswa berada di area dosen, pindahkan ke area mahasiswa
      router.replace('/siakad/dashboard');
    }
  }, [isDosen, pathname, router, isLoading, user, isDosenArea, isPublicPage]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Memuat...</p>
        </div>
      </div>
    );
  }

  if (!user && !isPublicPage) {
    return null;
  }

  if (isPublicPage) {
    return <>{children}</>;
  }

  const handleLogout = () => {
    logout();
    router.push('/siakad/login');
  };

  const navItems = isDosenArea ? DOSEN_NAV : MAHASISWA_NAV;

  const closeSidebar = () => setSidebarOpen(false);

  const campusLogo = academicInfo?.logo ? getStrapiMediaUrl(academicInfo.logo) : academicInfo?.logoUrl;
  const campusName = academicInfo?.namaKampus || 'SIAKAD';

  const sidebarContent = (
    <>
      <div className="p-6 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-white border border-slate-100 flex items-center justify-center p-1 shadow-sm shrink-0">
            {campusLogo ? (
              <img src={campusLogo} alt={campusName} className="w-full h-full object-contain" />
            ) : (
              <div className="w-full h-full rounded bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-white" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-slate-900 truncate">{campusName}</h1>
            <p className="text-[10px] font-semibold text-teal-600 uppercase tracking-wider">{isDosenArea ? 'Portal Dosen' : 'Portal Mahasiswa'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={closeSidebar}
          className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Tutup menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="px-4 py-2 border-b border-slate-200">
        <NotificationsDropdown />
      </div>
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={closeSidebar}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-teal-50 text-teal-700 font-medium' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="p-4 border-t border-slate-200">
        <div className="flex items-center gap-3 mb-2 px-4 py-2 rounded-lg bg-slate-50">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center">
            <User className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">{user?.username}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
        </div>
        <Link
          href="/siakad/about"
          onClick={closeSidebar}
          className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-colors mb-1 ${pathname === '/siakad/about' ? 'bg-teal-50 text-teal-700 font-medium' : 'text-slate-700 hover:bg-slate-50'
            }`}
        >
          <Info className="h-5 w-5" />
          <span>Tentang Aplikasi</span>
        </Link>
        <button
          onClick={() => { handleLogout(); closeSidebar(); }}
          className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-slate-700 hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <LogOut className="h-5 w-5" />
          <span>Keluar</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <Toast />
      {/* Mobile: overlay backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-20 md:hidden"
          onClick={closeSidebar}
          aria-hidden
        />
      )}
      {/* Sidebar: desktop selalu tampil, mobile sebagai drawer */}
      <aside
        className={`
          fixed left-0 top-0 h-screen w-64 bg-white border-r border-slate-200 flex flex-col z-30 overflow-y-auto
          transition-transform duration-200 ease-out
          md:translate-x-0 print:hidden
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {sidebarContent}
      </aside>

      {/* Main: mobile ada tombol menu */}
      <main className="md:ml-64 min-h-screen print:ml-0">
        <div className="sticky top-0 z-10 md:hidden flex items-center gap-3 px-4 py-3 bg-white border-b border-slate-200 print:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Buka menu"
          >
            <Menu className="h-6 w-6" />
          </button>
          <span className="font-semibold text-slate-900">SIAKAD</span>
        </div>
        <div className="p-4 md:p-8">
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </div>
      </main>
    </div>
  );
}

export default function SiakadLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <PortalLayout>{children}</PortalLayout>
    </AuthProvider>
  );
}
