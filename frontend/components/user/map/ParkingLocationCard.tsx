import { Zone, AvailabilityLevel } from '@/types/parking';
import { AVAILABILITY_STYLES } from '@/lib/zones';
import { ZoneIcon } from '@/lib/zone-icons';

interface ParkingLocationCardProps {
  zone: Zone;
  level: AvailabilityLevel;
}

export default function ParkingLocationCard({ zone, level }: ParkingLocationCardProps) {
  const s = AVAILABILITY_STYLES[level];
  const open = zone.openCount ?? 0;
  const statusText =
    level === 'offline' ? 'Offline' : level === 'critical' ? `${open} Left` : `${open} Open`;

  return (
    <div className="w-44 rounded-2xl bg-surface shadow-lg border border-slate-100 overflow-hidden">
      <div className="p-4 pb-3">
        <div className="flex items-start justify-between">
          <span className="rounded-lg bg-slate-100 p-1.5 text-ink-muted">
            <ZoneIcon iconKey={zone.icon} size={16} />
          </span>
          <span className={`h-2.5 w-2.5 rounded-full ${s.dot}`} />
        </div>
        <div className="mt-8">
          <p className="text-sm font-bold text-ink leading-tight">{zone.name}</p>
          <p className={`text-xs font-semibold ${s.text}`}>{statusText}</p>
        </div>
      </div>
      <div className={`h-1 w-full ${s.underline}`} />
    </div>
  );
}
