import { busiestZone } from '@/lib/mock/reports';

export default function BusiestZoneCard() {
  return (
    <div className="rounded-2xl bg-brand-navy text-white p-5 shadow-sm">
      <p className="text-xs text-white/70">Busiest Zone</p>
      <h3 className="text-base font-bold mb-4">{busiestZone.name}</h3>

      <div className="mb-1 flex items-center justify-between text-xs text-white/80">
        <span>Occupancy</span>
        <span className="font-bold">{busiestZone.occupancy}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden mb-4">
        <div className="h-full rounded-full bg-brand-gold" style={{ width: `${busiestZone.occupancy}%` }} />
      </div>

      <div className="grid grid-cols-2 gap-3 text-center">
        <div className="rounded-lg bg-white/10 py-2">
          <p className="text-[10px] text-white/60">Avg. Duration</p>
          <p className="text-sm font-bold">{busiestZone.avgDuration}</p>
        </div>
        <div className="rounded-lg bg-white/10 py-2">
          <p className="text-[10px] text-white/60">Turnover</p>
          <p className="text-sm font-bold">{busiestZone.turnover}</p>
        </div>
      </div>
    </div>
  );
}
