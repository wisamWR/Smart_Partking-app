import { SquareParking, CheckCircle2, Car, RadioTower, ArrowUpRight } from 'lucide-react';
import type { AdminStat } from '@/lib/admin-view';

const ICONS = {
  parking: SquareParking,
  check: CheckCircle2,
  car: Car,
  signal: RadioTower,
} as const;

const ICON_TONE: Record<AdminStat['icon'], string> = {
  parking: 'bg-brand-navy/10 text-brand-navy',
  check: 'bg-green-100 text-green-600',
  car: 'bg-brand-navy/10 text-brand-navy',
  signal: 'bg-brand-gold/15 text-brand-gold',
};

export default function AdminStatCard({ stat }: { stat: AdminStat }) {
  const Icon = ICONS[stat.icon];
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <div className="flex items-start justify-between">
        <span className={`inline-flex rounded-xl p-2.5 ${ICON_TONE[stat.icon]}`}>
          <Icon size={20} />
        </span>
        {stat.delta && (
          <span
            className={`inline-flex items-center gap-0.5 text-[11px] font-bold px-2 py-0.5 rounded-full ${
              stat.deltaUp ? 'bg-green-50 text-green-600' : 'bg-rose-50 text-rose-500'
            }`}
          >
            <ArrowUpRight size={11} />
            {stat.delta}
          </span>
        )}
        {stat.badge && (
          <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-slate-100 text-ink-muted">
            {stat.badge}
          </span>
        )}
      </div>
      <p className="mt-4 text-sm text-ink-muted">{stat.label}</p>
      <p className="text-2xl font-bold text-ink">{stat.value}</p>
    </div>
  );
}
