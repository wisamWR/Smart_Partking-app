import type { BarColor, ZoneOverviewItem } from '@/lib/admin-view';

const BAR: Record<BarColor, string> = {
  red: 'bg-red-500',
  navy: 'bg-brand-navy',
  gold: 'bg-brand-gold',
};

export default function ZoneOverview({ items }: { items: ZoneOverviewItem[] }) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200 h-full">
      <h3 className="text-sm font-bold text-brand-navy mb-4">Zone Overview</h3>
      <ul className="flex flex-col gap-4">
        {items.map((z) => (
          <li key={z.name}>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="font-semibold text-ink">{z.name}</span>
              <span className="text-ink-muted font-semibold">{z.pct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div className={`h-full rounded-full ${BAR[z.color]}`} style={{ width: `${z.pct}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
