'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Mail, KeyRound, AlertTriangle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If already logged in, redirect straight to dashboard
  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      router.push('/admin/dashboard');
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || 'Kombinasi email atau password salah');
      }

      // Store token
      localStorage.setItem('admin_token', data.access_token);
      
      // Redirect to admin dashboard
      router.push('/admin/dashboard');
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || 'Gagal menghubungi server backend.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex flex-col justify-center items-center p-4 selection:bg-indigo-500/30 selection:text-indigo-200">
      
      {/* Back Button */}
      <Link 
        href="/" 
        className="absolute top-6 left-6 inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-slate-200 transition-colors duration-200 group"
      >
        <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-1" />
        Kembali ke Dashboard Publik
      </Link>

      <div className="w-full max-w-md bg-slate-900/40 backdrop-blur-lg border border-slate-800/80 rounded-3xl p-8 md:p-10 shadow-2xl relative overflow-hidden">
        
        {/* Glow accent lights */}
        <div className="absolute -right-12 -top-12 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-12 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Form Header */}
        <div className="text-center mb-8">
          <div className="inline-flex bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 p-4 rounded-2xl mb-4 shadow-[0_0_20px_rgba(99,102,241,0.15)]">
            <Lock className="w-6 h-6 animate-pulse" />
          </div>
          <h2 className="text-2xl font-black text-slate-100 tracking-tight">Portal Manajemen</h2>
          <p className="text-xs font-semibold text-slate-500 mt-1.5">Silakan masuk menggunakan akun admin terdaftar</p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 bg-rose-500/10 border border-rose-500/20 rounded-2xl p-4 text-xs font-bold text-rose-400 flex items-center gap-3">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Email input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Alamat Email</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
              <input 
                type="email"
                required
                placeholder="admin@parking.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950/50 border border-slate-800/80 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-3 pl-12 pr-4 text-sm text-slate-200 placeholder:text-slate-600 outline-none transition-all duration-300 focus:shadow-[0_0_15px_rgba(99,102,241,0.1)]"
              />
            </div>
          </div>

          {/* Password input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Kata Sandi</label>
            <div className="relative">
              <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
              <input 
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-950/50 border border-slate-800/80 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-3 pl-12 pr-4 text-sm text-slate-200 placeholder:text-slate-600 outline-none transition-all duration-300 focus:shadow-[0_0_15px_rgba(99,102,241,0.1)]"
              />
            </div>
          </div>

          {/* Submit Button */}
          <button 
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 bg-indigo-600 hover:bg-indigo-500 border border-indigo-500/30 text-white font-bold py-3.5 px-4 rounded-xl text-xs uppercase tracking-widest shadow-lg hover:shadow-indigo-500/25 transition-all duration-300 hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
          >
            {isLoading ? 'Memvalidasi Sesi...' : 'Masuk Sistem'}
          </button>
        </form>

        {/* Info Footnote */}
        <div className="mt-8 text-center bg-slate-950/30 border border-slate-800/40 rounded-2xl p-3 text-[10px] font-semibold text-slate-500">
          <p>Seeder Otomatis Aktif: Jika database kosong, gunakan <code className="text-indigo-400 font-bold">admin@parking.com</code> &amp; password <code className="text-indigo-400 font-bold">admin123</code></p>
        </div>

      </div>
    </main>
  );
}
