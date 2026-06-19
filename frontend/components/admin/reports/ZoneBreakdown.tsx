import type { ZoneApi } from '@/types/parking';
import { barColor } from '@/lib/admin-view';

const BAR: Record<string, string> = {
  navy: 'bg-brand-navy',
  red: 'bg-red-500',
  gold: 'bg-brand-gold',
};
const PCT: Record<string, string> = {
  navy: 'text-brand-navy',
  red: 'text-red-500',
  gold: 'text-brand-gold',
};

export default function ZoneBreakdown({ zones }: { zones: ZoneApi[] }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-ink">Zone Breakdown</h3>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {zones.map((z) => {
          const pct = Math.round(z.summary.occupancy_rate);
          const color = barColor(pct);
          return (
            <div key={z.id} className="rounded-2xl bg-surface p-4 shadow-sm border border-slate-200">
              <p className="text-sm font-bold text-ink">{z.name}</p>
              <p className="text-[11px] text-ink-muted mb-3">{z.sub_area ?? z.block ?? ''}</p>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-ink-muted">{z.summary.occupied}/{z.summary.total} spots</span>
                <span className={`font-bold ${PCT[color]}`}>{pct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className={`h-full rounded-full ${BAR[color]}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
