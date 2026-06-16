'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import AdminTopBar from '@/components/admin/AdminTopBar';
import AdminSidebar from '@/components/admin/AdminSidebar';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);

  useEffect(() => {
    // Auth depends on client-only localStorage, so it must be resolved in an effect.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (pathname === '/admin/login') {
      setIsAuthorized(true);
      return;
    }
    const token = localStorage.getItem('admin_token');
    if (!token) {
      router.push('/admin/login');
    } else {
      setIsAuthorized(true);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [router, pathname]);

  // Login page renders without the admin shell.
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-page flex flex-col items-center justify-center gap-4">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-brand-navy" />
        <p className="text-xs font-bold text-ink-muted uppercase tracking-widest">Memeriksa Otorisasi...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink">
      <AdminTopBar />
      <div className="flex flex-1 min-h-0">
        <AdminSidebar />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
