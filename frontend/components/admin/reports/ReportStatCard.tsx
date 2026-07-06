import { Car, Percent, Clock, Activity } from 'lucide-react';
import type { ReportStat } from '@/lib/admin-view';

const ICONS = { vehicles: Car, rate: Percent, peak: Clock, sessions: Activity } as const;

const ICON_TONE: Record<ReportStat['icon'], string> = {
  vehicles: 'bg-brand-navy/10 text-brand-navy',
  rate: 'bg-brand-navy/10 text-brand-navy',
  peak: 'bg-brand-gold/15 text-brand-gold',
  sessions: 'bg-green-100 text-green-600',
};

export default function ReportStatCard({ stat }: { stat: ReportStat }) {
  const Icon = ICONS[stat.icon];
  return (
    <div className="rounded-2xl bg-surface p-4 shadow-sm border border-slate-200">
      <div className="flex items-start justify-between">
        <span className={`inline-flex rounded-xl p-2 ${ICON_TONE[stat.icon]}`}>
          <Icon size={18} />
        </span>
        {stat.badge && (
          <span
            className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${
              stat.badge === 'Active' ? 'bg-green-50 text-green-600' : 'bg-slate-100 text-ink-muted'
            }`}
          >
            {stat.badge}
          </span>
        )}
      </div>
      <p className="mt-3 text-xs text-ink-muted">{stat.label}</p>
      <p className="text-xl font-bold text-ink">{stat.value}</p>
    </div>
  );
}
