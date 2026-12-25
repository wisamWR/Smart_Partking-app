'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from '@/components/Logo';
import { isCurrent } from '@/components/TabBar';
import { USER_NAV } from './nav';

export default function UserTopNav() {
  const pathname = usePathname();

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border-subtle bg-surface-card px-4 md:h-16 md:px-8">
      <Logo />

      {/* On phones these links are in the tab bar at the bottom. */}
      <nav aria-label="Menu utama" className="hidden h-full gap-8 md:flex">
        {USER_NAV.map(({ href, label }) => {
          const current = isCurrent(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={current ? 'page' : undefined}
              className={`flex min-w-11 items-center justify-center text-body-base font-semibold ${
                current
                  ? 'text-brand-700 shadow-[inset_0_-3px_0_var(--color-accent-500)]'
                  : 'text-ink-muted hover:text-ink-strong'
              }`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
