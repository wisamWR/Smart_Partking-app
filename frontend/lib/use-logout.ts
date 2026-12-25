'use client';
import { useCallback } from 'react';
import { useRouter } from 'next/navigation';

/** Forgets the admin's token and opens the login page. */
export function useLogout() {
  const router = useRouter();
  return useCallback(() => {
    localStorage.removeItem('admin_token');
    router.push('/admin/login');
  }, [router]);
}
