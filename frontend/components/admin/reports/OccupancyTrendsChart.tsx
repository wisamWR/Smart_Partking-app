import { occupancyTrendBars } from '@/lib/mock/reports';

export default function OccupancyTrendsChart() {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200 h-full">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h3 className="text-sm font-bold text-brand-navy">Occupancy Trends</h3>
          <p className="text-xs text-ink-muted">Real-time capacity tracking across all campus zones</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="flex items-center gap-1.5 text-ink">
            <span className="h-2 w-2 rounded-full bg-brand-navy" /> Today
          </span>
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2 w-2 rounded-full bg-slate-300" /> Average
          </span>
        </div>
      </div>

      <div className="flex items-end justify-between gap-3 h-48">
        {occupancyTrendBars.map((b) => (
          <div key={b.h} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
            <div
              className={`w-full rounded-t-md ${b.peak ? 'bg-brand-navy' : 'bg-slate-200'}`}
              style={{ height: `${b.v}%` }}
            />
            <span className="text-[10px] font-semibold text-ink-faint">{b.h}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
