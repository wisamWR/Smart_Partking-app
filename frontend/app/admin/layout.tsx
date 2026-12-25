'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import AdminTopBar from '@/components/admin/AdminTopBar';
import AdminSidebar from '@/components/admin/AdminSidebar';
import TabBar from '@/components/TabBar';
import { ADMIN_NAV } from '@/components/admin/nav';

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
      <div className="min-h-dvh bg-page flex flex-col items-center justify-center gap-4">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-brand-700" />
        <p className="text-body-sm text-ink-muted">Memeriksa sesi admin…</p>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-page text-ink lg:flex-row">
      <AdminTopBar />
      <AdminSidebar />
      <main className="min-w-0 flex-1">{children}</main>
      <TabBar items={ADMIN_NAV} label="Menu admin" className="lg:hidden" />
    </div>
  );
}
