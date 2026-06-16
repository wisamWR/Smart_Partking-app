import { camTopoDots } from '@/lib/mock/monitoring';

export default function CameraTopology({ zoneName }: { zoneName: string }) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-bold text-ink">{zoneName} Topology</h3>
        <button type="button" className="text-xs font-semibold text-brand-navy hover:underline">
          Full Map
        </button>
      </div>

      <div className="relative rounded-xl bg-page h-44 overflow-hidden">
        {camTopoDots.map((d, i) => (
          <span
            key={i}
            className={`absolute h-2.5 w-2.5 rounded-full ${d.occupied ? 'bg-red-500' : 'bg-green-500'}`}
            style={{ left: `${d.x}%`, top: `${d.y}%`, transform: 'translate(-50%, -50%)' }}
          />
        ))}

        {/* Camera field-of-view box */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-20 w-40 rounded-lg border-2 border-dashed border-brand-navy/50 flex items-center justify-center">
          <span className="text-[10px] font-bold uppercase tracking-wide text-brand-navy/70">Cam View</span>
        </div>
      </div>
    </div>
  );
}
