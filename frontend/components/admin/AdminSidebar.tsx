'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import Logo from '@/components/Logo';
import { isCurrent } from '@/components/TabBar';
import { useLogout } from '@/lib/use-logout';
import { ADMIN_NAV } from './nav';

const ITEM = 'flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-[15px]/[20px] font-semibold transition-colors';

export default function AdminSidebar() {
  const pathname = usePathname();
  const logout = useLogout();

  return (
    <div className="sticky top-0 hidden h-dvh w-54 shrink-0 flex-col gap-7 overflow-y-auto border-r border-border-subtle bg-surface-card px-4 py-6 lg:flex">
      <div className="px-3">
        <Logo />
      </div>

      <nav aria-label="Menu admin" className="flex flex-col gap-1">
        {ADMIN_NAV.map(({ href, label, longLabel, icon: Icon }) => {
          const current = isCurrent(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={current ? 'page' : undefined}
              className={`${ITEM} ${current ? 'bg-brand-100 text-brand-700' : 'text-ink-body hover:bg-surface-muted'}`}
            >
              <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
              {longLabel ?? label}
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={logout}
        className={`${ITEM} mt-auto shrink-0 cursor-pointer text-ink-body hover:bg-surface-muted`}
      >
        <LogOut size={22} strokeWidth={1.75} aria-hidden="true" />
        Keluar
      </button>
    </div>
  );
}
