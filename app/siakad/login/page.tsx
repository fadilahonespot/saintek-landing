'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../contexts/AuthContext';
import { getDosenByNidn } from '../lib/api';
import { GraduationCap, LogIn, AlertCircle, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(identifier, password);
    
    if (result.success) {
      const roleName = result.user?.role?.name?.toLowerCase();
      let isDosen = roleName === 'dosen';
      if (!isDosen && result.user?.username && result.token) {
        try {
          const dosen = await getDosenByNidn(result.user.username, result.token);
          if (dosen) isDosen = true;
        } catch {
          // ignore
        }
      }
      if (isDosen) {
        if (typeof window !== 'undefined') window.localStorage.setItem('siakad_role', 'dosen');
        router.push('/siakad/dosen/dashboard');
      } else {
        if (typeof window !== 'undefined') window.localStorage.setItem('siakad_role', 'mahasiswa');
        router.push('/siakad/dashboard');
      }
    } else {
      setError(result.error || 'Login gagal');
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center login-tech-campus-bg px-4 overflow-hidden relative">
      {/* Campus building background - subtle layer */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-[0.1] blur-[2px]"
        style={{ backgroundImage: "url('/gedung-depan.jpg')" }}
        aria-hidden
      />
      <div className="relative z-10 w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 mb-4">
              <GraduationCap className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Portal SIAKAD</h1>
            <p className="text-slate-600 mt-2">Masuk dengan NIM/NIDN dan password Anda</p>
          </div>

          {/* Error message */}
          {error && (
            <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="identifier" className="block text-sm font-medium text-slate-700 mb-2">
                NIM / NIDN / Email
              </label>
              <input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                placeholder="Masukkan NIM atau email"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-4 pr-12 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="Masukkan password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-semibold rounded-lg hover:from-teal-600 hover:to-cyan-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Memproses...
                </>
              ) : (
                <>
                  <LogIn className="h-5 w-5" />
                  Masuk
                </>
              )}
            </button>
          </form>

          {/* Info */}
          <div className="mt-6 p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-600 text-center">
              <strong>Catatan:</strong> Mahasiswa: NIM; Dosen: NIDN. Password default adalah NIM/NIDN. Anda bisa meresetnya setelah login.
              <br />
              Silakan hubungi admin jika lupa password atau mengalami masalah login.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
