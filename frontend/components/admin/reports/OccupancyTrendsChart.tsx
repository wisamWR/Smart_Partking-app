'use client';
import { useOccupancyTrend } from '@/lib/use-occupancy-trend';

export default function OccupancyTrendsChart() {
  const { points, loading, error } = useOccupancyTrend();
  const peak = points.reduce((m, p) => (p.occupancy > m ? p.occupancy : m), 0);

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200 h-full">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h3 className="text-sm font-bold text-brand-navy">Occupancy Trends</h3>
          <p className="text-xs text-ink-muted">Average occupancy per hour, from recorded history</p>
        </div>
      </div>

      {loading && <p className="text-xs text-ink-muted">Loading…</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
      {!loading && !error && points.length === 0 && (
        <p className="text-xs text-ink-muted">No occupancy history recorded yet.</p>
      )}

      {points.length > 0 && (
        <div className="flex items-end justify-between gap-3 h-48">
          {points.map((b) => (
            <div key={b.hour} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
              <div
                className={`w-full rounded-t-md ${b.occupancy === peak ? 'bg-brand-navy' : 'bg-slate-200'}`}
                style={{ height: `${b.occupancy}%` }}
              />
              <span className="text-[10px] font-semibold text-ink-faint">{b.hour}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
