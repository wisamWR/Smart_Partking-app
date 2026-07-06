'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Eye, FileText, FlaskConical, Settings, LogOut } from 'lucide-react';

const NAV = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/monitoring', label: 'Live Monitoring', icon: Eye },
  { href: '/admin/reports', label: 'Reports', icon: FileText },
  { href: '/admin/testing', label: 'Testing', icon: FlaskConical },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const logout = () => {
    localStorage.removeItem('admin_token');
    router.push('/admin/login');
  };

  return (
    <aside className="w-60 shrink-0 bg-surface border-r border-slate-200 flex flex-col">
      <div className="px-5 py-5">
        <p className="text-sm font-bold text-brand-navy">Parking Admin</p>
        <p className="text-xs text-ink-muted">Central Zone Control</p>
      </div>

      <nav className="flex flex-col gap-1 px-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={[
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                active ? 'bg-brand-navy text-white' : 'text-ink-muted hover:bg-slate-100',
              ].join(' ')}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-1 px-3 pb-5">
        <Link
          href="/admin/slots"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-ink-muted hover:bg-slate-100 transition-colors"
        >
          <Settings size={18} />
          Settings
        </Link>
        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-ink-muted hover:bg-rose-50 hover:text-rose-500 transition-colors text-left"
        >
          <LogOut size={18} />
          Log Out
        </button>
      </div>
    </aside>
  );
}
