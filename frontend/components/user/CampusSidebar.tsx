'use client';
import { useZones } from '@/lib/zone-context';
import { ZoneIcon } from '@/lib/zone-icons';

export default function CampusSidebar() {
  const { zones, activeZoneId, setActiveZoneId } = useZones();

  return (
    <div className="flex flex-col h-full p-4">
      {/* Header */}
      <div className="mb-4 px-2">
        <p className="font-bold text-sm text-ink">Campus Zones</p>
        <p className="text-xs text-ink-muted mt-0.5">Select Location</p>
      </div>

      {/* Zone list */}
      <ul className="flex flex-col gap-1">
        {zones.map((zone) => {
          const isActive = activeZoneId === zone.id;

          return (
            <li key={zone.id}>
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveZoneId(zone.id)}
                className={[
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-navy text-white'
                    : 'text-ink-muted hover:bg-slate-100',
                ].join(' ')}
              >
                <ZoneIcon
                  iconKey={zone.icon}
                  size={16}
                  className={isActive ? 'text-white' : 'text-ink-muted'}
                />
                {zone.name}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
