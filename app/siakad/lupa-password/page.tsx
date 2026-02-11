'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337';

export default function LupaPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${STRAPI_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSent(true);
      } else {
        setError(data?.error?.message || data?.message || 'Gagal mengirim link reset. Cek email atau hubungi admin.');
      }
    } catch (err: any) {
      setError(err?.message || 'Koneksi gagal. Periksa URL backend.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 via-white to-cyan-50 px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
          <Link
            href="/siakad/login"
            className="inline-flex items-center gap-2 text-slate-600 hover:text-teal-600 text-sm font-medium mb-6"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke login
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Lupa Password</h1>
          <p className="text-slate-600 text-sm mb-6">
            Masukkan email terdaftar. Jika ada, Anda akan menerima link untuk mengatur ulang password.
          </p>

          {sent ? (
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-emerald-800">Email terkirim</p>
                <p className="text-sm text-emerald-700 mt-1">
                  Cek inbox (dan folder spam) untuk link reset password. Link biasanya berlaku 1 jam.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="email@contoh.ac.id"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-teal-600 text-white font-semibold rounded-lg hover:bg-teal-700 disabled:opacity-50"
              >
                {loading ? 'Mengirim...' : 'Kirim link reset password'}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-slate-500">
            Belum punya akun? Hubungi admin kampus untuk pendaftaran.
          </p>
        </div>
      </div>
    </div>
  );
}
