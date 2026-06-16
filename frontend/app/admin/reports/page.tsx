import { Clock, FileText, Sheet, Printer, Filter, ChevronDown } from 'lucide-react';
import { reportStats, reportFilters } from '@/lib/mock/reports';
import ReportStatCard from '@/components/admin/reports/ReportStatCard';
import OccupancyTrendsChart from '@/components/admin/reports/OccupancyTrendsChart';
import SystemStatusCard from '@/components/admin/reports/SystemStatusCard';
import BusiestZoneCard from '@/components/admin/reports/BusiestZoneCard';
import ZoneBreakdown from '@/components/admin/reports/ZoneBreakdown';
import ActivityLogTable from '@/components/admin/reports/ActivityLogTable';

export default function AdminReportsPage() {
  return (
    <div className="p-6 md:p-7 flex flex-col gap-5 max-w-[1400px] mx-auto w-full">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-brand-navy">Parking Reports &amp; Analytics</h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
            <Clock size={13} />
            Last Updated: 14:32 PM
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-surface px-3.5 py-2 text-sm font-semibold text-ink-muted hover:bg-slate-50 transition-colors">
            <FileText size={15} /> Export PDF
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-surface px-3.5 py-2 text-sm font-semibold text-ink-muted hover:bg-slate-50 transition-colors">
            <Sheet size={15} /> Export Excel
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-lg bg-brand-navy px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-navy-deep transition-colors">
            <Printer size={15} /> Print Report
          </button>
        </div>
      </header>

      {/* Filter bar */}
      <div className="rounded-2xl bg-surface p-3 shadow-sm border border-slate-200 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink px-2">
          <Filter size={15} className="text-ink-muted" /> Filters:
        </span>
        {reportFilters.map((f) => (
          <button
            key={f}
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-page px-3 py-2 text-xs font-medium text-ink-muted hover:border-brand-navy/30 transition-colors"
          >
            {f}
            <ChevronDown size={14} />
          </button>
        ))}
        <button type="button" className="ml-auto text-xs font-semibold text-brand-navy hover:underline">
          Clear All Filters
        </button>
      </div>

      {/* Stat cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {reportStats.map((s) => (
          <ReportStatCard key={s.label} stat={s} />
        ))}
      </section>

      {/* Trends + side cards */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2">
          <OccupancyTrendsChart />
        </div>
        <div className="flex flex-col gap-5">
          <SystemStatusCard />
          <BusiestZoneCard />
        </div>
      </section>

      {/* Zone breakdown */}
      <ZoneBreakdown />

      {/* Activity log */}
      <ActivityLogTable />
    </div>
  );
}
