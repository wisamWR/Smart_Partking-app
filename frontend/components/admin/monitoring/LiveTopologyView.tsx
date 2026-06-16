import { Car } from 'lucide-react';
import { topology, TopoSlot } from '@/lib/mock/monitoring';

function Slot({ slot }: { slot: TopoSlot }) {
  return (
    <div
      className={`relative h-16 rounded-lg border flex items-center justify-center text-[11px] font-bold ${
        slot.occupied
          ? 'bg-red-100 border-red-300 text-red-500'
          : 'bg-green-100 border-green-300 text-green-600'
      }`}
    >
      {slot.occupied && <Car size={12} className="absolute top-1 right-1 opacity-70" />}
      {slot.id}
    </div>
  );
}

export default function LiveTopologyView() {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h3 className="text-sm font-bold text-brand-navy">Live Topology View</h3>
          <p className="text-xs text-ink-muted">{topology.zone}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2 w-2 rounded-full bg-green-500" /> Available
          </span>
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2 w-2 rounded-full bg-red-500" /> Occupied
          </span>
        </div>
      </div>

      <div className="rounded-xl bg-page/60 p-4">
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {topology.rowA.map((s) => (
            <Slot key={s.id} slot={s} />
          ))}
        </div>

        <div className="relative my-4 flex items-center justify-center">
          <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-300" />
          <span className="relative z-10 rounded-full bg-brand-navy px-3 py-0.5 text-[10px] font-semibold text-white">
            Inbound Traffic
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {topology.rowB.map((s) => (
            <Slot key={s.id} slot={s} />
          ))}
        </div>
      </div>
    </div>
  );
}
