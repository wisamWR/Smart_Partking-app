import { zoneBreakdown, ZoneBarColor } from '@/lib/mock/reports';

const BAR: Record<ZoneBarColor, string> = {
  navy: 'bg-brand-navy',
  red: 'bg-red-500',
};
const PCT: Record<ZoneBarColor, string> = {
  navy: 'text-brand-navy',
  red: 'text-red-500',
};

export default function ZoneBreakdown() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-ink">Zone Breakdown</h3>
        <button type="button" className="text-xs font-semibold text-brand-navy hover:underline">
          View All Zones
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {zoneBreakdown.map((z) => (
          <div key={z.name} className="rounded-2xl bg-surface p-4 shadow-sm border border-slate-200">
            <p className="text-sm font-bold text-ink">{z.name}</p>
            <p className="text-[11px] text-ink-muted mb-3">{z.area}</p>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-ink-muted">
                {z.filled}/{z.total} spots
              </span>
              <span className={`font-bold ${PCT[z.color]}`}>{z.pct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div className={`h-full rounded-full ${BAR[z.color]}`} style={{ width: `${z.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
