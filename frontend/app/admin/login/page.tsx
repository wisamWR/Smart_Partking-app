'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/Button';
import Logo from '@/components/Logo';
import Warning from '@/components/Warning';
import LiveArea from '@/components/admin/LiveArea';
import { FIELD, FIELD_LABEL } from '@/components/field';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

const WRONG = { title: 'Email atau kata sandi salah', detail: 'Periksa lagi keduanya, lalu coba masuk.' };
const INACTIVE = { title: 'Akun ini tidak aktif', detail: 'Minta pengelola DinusPark untuk mengaktifkannya.' };
const NO_SERVER = { title: 'Server tidak menjawab', detail: 'Tunggu sebentar, lalu coba masuk lagi.' };

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<typeof WRONG | null>(null);

  // If already logged in, redirect straight to dashboard
  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      router.push('/admin/dashboard');
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('admin_token', data.access_token);
        router.push('/admin/dashboard');
        return; // The button stays off until the next page opens.
      }
      setProblem(res.status === 400 ? INACTIVE : res.status >= 500 ? NO_SERVER : WRONG);
    } catch {
      setProblem(NO_SERVER);
    }
    setBusy(false);
  };

  const wrong = problem === WRONG;
  const field = `${FIELD} ${wrong ? 'border-[1.5px] border-state-warning' : 'border-ink-muted'}`;
  const invalid = wrong ? { 'aria-invalid': true, 'aria-describedby': 'login-problem' } : {};

  return (
    <main className="flex min-h-dvh flex-col bg-page text-ink-body lg:flex-row">
      <div className="flex flex-auto flex-col lg:w-90 lg:flex-none lg:px-8 lg:pt-7 lg:pb-10 xl:w-100 xl:px-10">
        <div className="flex h-14 items-center border-b border-border-subtle bg-surface-card px-4 lg:h-auto lg:border-0 lg:bg-transparent lg:px-0">
          <Logo />
        </div>

        <div className="mx-auto flex w-full max-w-[432px] flex-auto flex-col px-4 pt-7 pb-6 lg:justify-center lg:px-0 lg:py-10">
          <h1 className="text-display-md text-ink-strong">Masuk sebagai admin</h1>
          <p className="mt-2 mb-7 text-body-base text-balance">Untuk petugas pengelola slot dan laporan.</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {problem && (
              <Warning id="login-problem" role="alert" title={problem.title}>
                {problem.detail}
              </Warning>
            )}

            <div className="flex flex-col gap-2">
              <label htmlFor="email" className={FIELD_LABEL}>Email</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={field}
                {...invalid}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="password" className={FIELD_LABEL}>Kata sandi</label>
              <div className="relative">
                <input
                  id="password"
                  type={visible ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${field} pr-[124px]`}
                  {...invalid}
                />
                <button
                  type="button"
                  onClick={() => setVisible(!visible)}
                  aria-pressed={visible}
                  className="absolute top-1 right-1 h-11 cursor-pointer rounded-md px-3 text-[14px]/[20px] font-semibold text-brand-500"
                >
                  {visible ? 'Sembunyikan' : 'Tampilkan'}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={busy} className="min-h-[52px] text-[16px]/[22px]">
              {busy ? 'Memeriksa…' : 'Masuk'}
            </Button>
          </form>
        </div>
      </div>

      <LiveArea />
    </main>
  );
}
