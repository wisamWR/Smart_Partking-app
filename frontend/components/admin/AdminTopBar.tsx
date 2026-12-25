'use client';
import { LogOut } from 'lucide-react';
import Logo from '@/components/Logo';
import { useLogout } from '@/lib/use-logout';

/** Phones only. On laptops the sidebar has the logo and the logout button. */
export default function AdminTopBar() {
  const logout = useLogout();

  return (
    <header className="flex h-14 shrink-0 items-center gap-2.5 border-b border-border-subtle bg-surface-card pr-1 pl-4 lg:hidden">
      <Logo />
      <span className="rounded-md border border-border-subtle bg-surface-muted px-2 py-0.5 text-[12px]/[18px] font-semibold text-ink-body">
        Admin
      </span>
      <button
        type="button"
        onClick={logout}
        className="ml-auto inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[10px] px-3 text-[14px]/[20px] font-semibold text-ink-body hover:text-ink-strong"
      >
        <LogOut size={20} strokeWidth={1.75} aria-hidden="true" />
        Keluar
      </button>
    </header>
  );
}
