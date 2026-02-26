'use client';

import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { getDosenByNidn } from '../lib/api';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';
const isDev = typeof process !== 'undefined' && process.env.NODE_ENV === 'development';

interface User {
  id: number;
  username: string;
  email: string;
  role?: { id: number; name: string };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string; user?: User; token?: string }>;
  logout: () => void;
  isLoading: boolean;
  isDosen: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [roleByCheck, setRoleByCheck] = useState<'dosen' | 'mahasiswa' | null>(null);
  const roleCheckDone = useRef(false);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setRoleByCheck(null);
    roleCheckDone.current = false;
    localStorage.removeItem('siakad_token');
    localStorage.removeItem('siakad_user');
    localStorage.removeItem('siakad_role');
  }, []);

  useEffect(() => {
    const handler = () => {
      logout();
      router.push('/siakad/login');
    };
    window.addEventListener('siakad:unauthorized', handler);
    return () => window.removeEventListener('siakad:unauthorized', handler);
  }, [logout, router]);

  useEffect(() => {
    // Load dari localStorage saat mount
    const storedToken = localStorage.getItem('siakad_token');
    const storedUser = localStorage.getItem('siakad_user');

    if (storedToken && storedUser) {
      setToken(storedToken);
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('siakad_token');
        localStorage.removeItem('siakad_user');
      }
    }

    // Finalize loading if no token found or everything loaded
    if (!storedToken || !storedUser) {
      setIsLoading(false);
    } else if (typeof window !== 'undefined' && localStorage.getItem('siakad_role')) {
      // Small delay to ensure state updates (setUser, setToken) are processed
      // before setIsLoading(false) triggers PortalLayout's redirect check.
      const timer = setTimeout(() => setIsLoading(false), 50);
      return () => clearTimeout(timer);
    }
  }, []);

  // Jika sudah login tapi siakad_role belum ada (e.g. buka langsung /siakad/dashboard), cek via API
  useEffect(() => {
    if (!user?.username || !token || roleCheckDone.current || typeof window === 'undefined') return;
    const existingRole = localStorage.getItem('siakad_role');
    if (existingRole) {
      if (existingRole === 'dosen') setRoleByCheck('dosen');
      else setRoleByCheck('mahasiswa');
      roleCheckDone.current = true;
      setIsLoading(false);
      return;
    }
    roleCheckDone.current = true;
    getDosenByNidn(user.username, token)
      .then((dosen) => {
        if (dosen) {
          localStorage.setItem('siakad_role', 'dosen');
          setRoleByCheck('dosen');
        } else {
          localStorage.setItem('siakad_role', 'mahasiswa');
          setRoleByCheck('mahasiswa');
        }
      })
      .catch(() => {
        localStorage.setItem('siakad_role', 'mahasiswa');
        setRoleByCheck('mahasiswa');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [user?.username, token]);

  const login = async (identifier: string, password: string) => {
    try {
      if (isDev) console.log('[Auth] Login attempt:', identifier?.substring(0, 8) + '...');

      const res = await fetch(`${STRAPI_URL}/api/auth/local`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (isDev) console.error('Login failed:', res.status, data.error);

        // Tampilkan error detail untuk debugging
        let errorMsg = 'Login gagal';
        if (data.error) {
          if (typeof data.error === 'string') {
            errorMsg = data.error;
          } else if (data.error.message) {
            errorMsg = data.error.message;
          } else {
            errorMsg = JSON.stringify(data.error);
          }
        } else if (data.message) {
          errorMsg = data.message;
        }

        // Pesan error yang lebih ramah pengguna
        if (res.status === 400) {
          if (errorMsg.includes('Invalid identifier') || errorMsg.includes('Invalid credentials') || errorMsg.includes('identifier') || errorMsg.includes('password')) {
            errorMsg = 'NIM/NIDN atau password yang Anda masukkan salah. Silakan coba lagi.';
          } else {
            errorMsg = `Gagal masuk. Periksa kembali data yang dimasukkan.`;
          }
        } else if (res.status === 403) {
          errorMsg = 'Akun Anda belum aktif atau sedang tidak dapat diakses. Silakan hubungi Admin.';
        } else if (res.status === 429) {
          errorMsg = 'Terlalu banyak percobaan login. Harap tunggu beberapa saat sebelum mencoba kembali.';
        }

        return { success: false, error: errorMsg };
      }

      const { jwt, user: userData } = data;
      if (isDev) console.log('[Auth] Login OK:', userData?.username, 'role:', userData?.role?.name);

      // Simpan data dasar
      setToken(jwt);
      setUser(userData);
      localStorage.setItem('siakad_token', jwt);
      localStorage.setItem('siakad_user', JSON.stringify(userData));

      // Deteksi role secara instan saat login berhasil
      let detectedRole: 'dosen' | 'mahasiswa' = 'mahasiswa';
      const roleName = userData?.role?.name?.toLowerCase();

      if (roleName === 'dosen') {
        detectedRole = 'dosen';
      } else {
        // Jika role di Strapi tidak eksplisit 'dosen', cek database siakad via API
        try {
          const dosenData = await getDosenByNidn(userData.username, jwt);
          if (dosenData) detectedRole = 'dosen';
        } catch (e) {
          console.warn('[Auth] Role check failed, fallback to mahasiswa:', e);
        }
      }

      localStorage.setItem('siakad_role', detectedRole);
      setRoleByCheck(detectedRole);
      roleCheckDone.current = true;

      return { success: true, user: userData, token: jwt };
    } catch (error: any) {
      if (isDev) console.error('[Auth] Login error:', error);
      return { success: false, error: error.message || 'Terjadi kesalahan saat menghubungi server' };
    }
  };

  // Dosen: dari role JWT, dari localStorage, atau dari hasil cek API saat load
  const isDosen = Boolean(
    (user?.role?.name && user.role.name.toLowerCase() === 'dosen') ||
    (typeof window !== 'undefined' && localStorage.getItem('siakad_role') === 'dosen') ||
    roleByCheck === 'dosen'
  );

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading, isDosen }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
