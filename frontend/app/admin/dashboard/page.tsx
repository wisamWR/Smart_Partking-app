import { TrendingUp, Percent } from 'lucide-react';
import { adminStats, adminMeta } from '@/lib/mock/admin';
import AdminStatCard from '@/components/admin/AdminStatCard';
import OccupancyTrendChart from '@/components/admin/OccupancyTrendChart';
import ZoneOverview from '@/components/admin/ZoneOverview';
import RealtimeActivity from '@/components/admin/RealtimeActivity';
import SystemHealth from '@/components/admin/SystemHealth';

function nowLabel() {
  return 'Thursday • May 28, 05:53 PM';
}

export default function AdminDashboardPage() {
  return (
    <div className="p-6 md:p-7 flex flex-col gap-5 max-w-[1400px] mx-auto w-full">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm font-bold text-brand-navy">Management Dashboard</h1>
          <div className="mt-1 flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-600">
              <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              System Online
            </span>
            <span className="text-xs text-ink-muted">{nowLabel()}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 rounded-xl bg-surface border border-slate-200 px-4 py-2.5 shadow-sm">
            <span className="inline-flex rounded-lg bg-brand-gold/15 text-brand-gold p-1.5">
              <TrendingUp size={15} />
            </span>
            <div className="leading-tight">
              <p className="text-[10px] text-ink-muted">Busiest Area</p>
              <p className="text-sm font-bold text-ink">{adminMeta.busiestArea}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl bg-surface border border-slate-200 px-4 py-2.5 shadow-sm">
            <span className="inline-flex rounded-lg bg-brand-navy/10 text-brand-navy p-1.5">
              <Percent size={15} />
            </span>
            <div className="leading-tight">
              <p className="text-[10px] text-ink-muted">Current Rate</p>
              <p className="text-sm font-bold text-ink">{adminMeta.currentRate}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Stat cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {adminStats.map((s) => (
          <AdminStatCard key={s.key} stat={s} />
        ))}
      </section>

      {/* Chart + Zone overview */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        <div className="lg:col-span-2">
          <OccupancyTrendChart />
        </div>
        <ZoneOverview />
      </section>

      {/* Activity + System health */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        <div className="lg:col-span-2">
          <RealtimeActivity />
        </div>
        <SystemHealth />
      </section>
    </div>
  );
}
