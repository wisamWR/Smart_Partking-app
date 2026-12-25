'use client';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { Zone } from '@/types/parking';
import { cameraStatus, type Feed } from '@/lib/camera-status';
import { isFree } from '@/lib/zones';

interface AreaBoardProps {
  zones: Zone[];
  activeId: string;
  feed: Feed;
  now: number | null;
  onSelect: (id: string) => void;
}

/** Free slots per area, large enough to read at a glance. Choosing an area shows its plan. */
export default function AreaBoard({ zones, activeId, feed, now, onSelect }: AreaBoardProps) {
  return (
    <section className="on-dark overflow-hidden bg-surface-inverse text-ink-inverse lg:rounded-2xl">
      <h1 className="px-4 pt-3 pb-2.5 text-heading-lg lg:px-5 lg:pt-5 lg:pb-4">Slot kosong sekarang</h1>
      {zones.map((zone) => {
        const total = zone.slots.length;
        const free = zone.slots.filter(isFree).length;
        const { live, note } = cameraStatus(zone, feed, now);
        const active = zone.id === activeId;
        const Chevron = active ? ChevronDown : ChevronRight;

        return (
          <button
            key={zone.id}
            type="button"
            onClick={() => onSelect(zone.id)}
            aria-pressed={active}
            aria-label={`${zone.name}, ${free} dari ${total} slot kosong${note && `, ${note}`}. Lihat denah`}
            className={`flex min-h-[66px] w-full cursor-pointer items-center gap-3 border-t border-night-line px-4 py-2 text-left -outline-offset-2 lg:px-5 ${
              active ? 'bg-brand-700' : 'hover:bg-night-line'
            }`}
          >
            <span className="flex min-w-0 flex-auto flex-col gap-0.5">
              <span className="text-[15px]/[22px] font-semibold">{zone.name}</span>
              <span className="text-body-sm text-night-muted">
                {total ? `dari ${total} slot` : 'belum ada slot'}
                {note && `, ${note}`}
              </span>
            </span>
            {total > 0 && free === 0 && live ? (
              <span className="text-[22px]/[44px] font-bold text-night-occupied">Penuh</span>
            ) : (
              <span
                className={`font-mono text-[40px]/[44px] font-bold tracking-[-0.02em] ${
                  live && total ? 'text-night-available' : 'text-night-muted'
                }`}
              >
                {free}
              </span>
            )}
            <Chevron size={22} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-night-muted" />
          </button>
        );
      })}
    </section>
  );
}
