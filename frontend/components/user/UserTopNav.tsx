'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_LINKS = [
  { href: '/', label: 'Dashboard' },
  { href: '/map', label: 'Map' },
  { href: '/contact', label: 'Contact' },
];

export default function UserTopNav() {
  const pathname = usePathname();

  return (
    <header className="h-16 bg-surface border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
      {/* Left: Logo + Wordmark */}
      <div className="flex items-center gap-2 flex-1">
        <span className="relative flex items-center justify-center h-10 w-14 overflow-hidden shrink-0">
          <img
            src="/brand-logo.svg"
            alt="DinusPark logo"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[350%] max-w-none"
            style={{ left: '65%' }}
          />
        </span>
        <span className="font-bold text-lg leading-none">
          <span className="text-brand-navy">Dinus</span>
          <span className="text-brand-gold">Park</span>
        </span>
      </div>

      {/* Center: Nav links */}
      <nav className="flex items-center gap-1 shrink-0">
        {NAV_LINKS.map(({ href, label }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={[
                'relative px-4 py-2 text-sm font-medium rounded-md transition-colors',
                isActive
                  ? 'text-brand-navy'
                  : 'text-ink-muted hover:text-ink',
              ].join(' ')}
            >
              {label}
              {isActive && (
                <span className="absolute -bottom-0.5 left-4 right-4 h-0.5 bg-brand-navy rounded-full" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Right: Live Status pill */}
      <div className="flex items-center justify-end gap-2 flex-1">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-medium text-ink-muted">
          <span className="relative flex h-2 w-2">
            <span className="animate-pulse absolute inline-flex h-full w-full rounded-full bg-live opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-live" />
          </span>
          Live Status
        </div>
      </div>
    </header>
  );
}
