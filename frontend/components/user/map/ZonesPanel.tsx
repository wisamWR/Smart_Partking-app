'use client';
import { MoreVertical } from 'lucide-react';
import { useZones } from '@/lib/zone-context';
import { availabilityLevel, AVAILABILITY_STYLES } from '@/lib/zones';
import { ZoneIcon } from '@/lib/zone-icons';

export default function ZonesPanel() {
  const { zones } = useZones();
  const top = zones.slice(0, 3);

  return (
    <div className="absolute right-4 top-4 z-[500] w-72 rounded-2xl bg-surface shadow-xl border border-slate-100 p-4 pointer-events-auto">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-ink">Zones</h3>
        <MoreVertical size={16} className="text-ink-muted" />
      </div>

      <ul className="flex flex-col gap-3">
        {top.map((z) => {
          const level = availabilityLevel(z.openCount ?? 0, z.online !== false);
          const s = AVAILABILITY_STYLES[level];
          return (
            <li key={z.id} className="flex items-center gap-3">
              <span className="rounded-lg bg-slate-100 p-2 text-ink-muted">
                <ZoneIcon iconKey={z.icon} size={16} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-ink truncate">{z.name}</p>
                <p className="text-xs text-ink-muted truncate">{z.subArea}</p>
              </div>
              <span className={`text-sm font-bold ${s.text}`}>
                {String(z.openCount ?? 0).padStart(2, '0')}
              </span>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        title="Coming soon"
        className="mt-4 w-full rounded-xl bg-brand-navy text-white text-xs font-semibold py-2.5 hover:bg-brand-navy-deep transition-colors"
      >
        Refresh All Zones
      </button>
    </div>
  );
}
