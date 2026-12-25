'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** True on the page itself and on the pages below it. */
export function isCurrent(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** Main navigation on phones, at the bottom of the screen. */
export default function TabBar({ items, label, className }: { items: NavItem[]; label: string; className: string }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={label}
      className={`sticky bottom-0 z-10 flex h-16 shrink-0 border-t border-border-subtle bg-surface-card ${className}`}
    >
      {items.map(({ href, label, icon: Icon }) => {
        const current = isCurrent(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-[3px] text-[12px]/[16px] ${
              current ? 'font-bold text-brand-700 shadow-[inset_0_3px_0_var(--color-accent-500)]' : 'font-semibold text-ink-muted'
            }`}
          >
            <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
