import { camDetail } from '@/lib/mock/monitoring';

export default function RealtimeStats() {
  const pct = (camDetail.capacityUsed / camDetail.capacityTotal) * 100;
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <h3 className="text-base font-bold text-ink mb-4">Real-time Stats</h3>

      <div className="flex items-center justify-between text-sm mb-1.5">
        <span className="text-ink-muted font-semibold">Capacity Usage</span>
        <span className="font-bold text-brand-navy">
          {camDetail.capacityUsed} / {camDetail.capacityTotal}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden mb-4">
        <div className="h-full rounded-full bg-brand-navy" style={{ width: `${pct}%` }} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-page p-3">
          <p className="text-xs text-ink-muted">Available</p>
          <p className="text-2xl font-bold text-green-600">{camDetail.available}</p>
        </div>
        <div className="rounded-xl bg-page p-3">
          <p className="text-xs text-ink-muted">Occupied</p>
          <p className="text-2xl font-bold text-red-500">{camDetail.occupied}</p>
        </div>
      </div>
    </div>
  );
}
