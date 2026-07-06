'use client';

import { Car, CheckCircle2 } from 'lucide-react';
import { Slot as ParkingSlot } from '@/types/parking';

function SlotItem({ slot }: { slot: ParkingSlot }) {
  const isOccupied = slot.status === 'occupied';
  return (
    <div className="flex flex-col">
      <span className="text-[10px] font-bold text-center mb-1 text-brand-navy">
        {slot.id}
      </span>
      <div
        className={`h-16 w-full rounded-xl flex items-center justify-center transition-all ${
          isOccupied
            ? 'bg-status-occupied text-slate-500 border border-slate-200'
            : 'bg-brand-navy text-white'
        }`}
      >
        {isOccupied ? (
          <Car size={20} strokeWidth={1.75} />
        ) : (
          <CheckCircle2 size={20} strokeWidth={2} />
        )}
      </div>
    </div>
  );
}

function groupSlotsByRow(slots: ParkingSlot[]): Map<string, ParkingSlot[]> {
  const sorted = [...slots].sort((a, b) => a.id.localeCompare(b.id));
  const groups = new Map<string, ParkingSlot[]>();
  for (const slot of sorted) {
    const rowKey = slot.id.split('-')[0] || 'A';
    if (!groups.has(rowKey)) {
      groups.set(rowKey, []);
    }
    groups.get(rowKey)!.push(slot);
  }
  return groups;
}

export default function LiveTopologyView({
  slots, zoneName, zoneBlock,
}: { slots: ParkingSlot[]; zoneName: string; zoneBlock: string }) {
  const groups = groupSlotsByRow(slots);
  const rowEntries = Array.from(groups.entries());

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h3 className="text-sm font-bold text-brand-navy">Live Topology View</h3>
          <p className="text-xs text-ink-muted">{zoneName} - {zoneBlock}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-navy" /> Available
          </span>
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 rounded-full bg-status-occupied border border-slate-300" /> Occupied
          </span>
        </div>
      </div>

      <div className="rounded-xl bg-page/60 p-4 flex flex-col gap-5">
        {rowEntries.map(([rowKey, slots], rowIndex) => (
          <div key={rowKey} className="flex flex-col gap-1">
            <div
              className="grid gap-2.5"
              style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))` }}
            >
              {slots.map((slot) => (
                <SlotItem key={slot.id} slot={slot} />
              ))}
            </div>

            {/* Show traffic divider if there are multiple rows and this is the first row */}
            {rowEntries.length > 1 && rowIndex === 0 && (
              <div className="relative my-2 flex items-center justify-center">
                <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-300" />
                <span className="relative z-10 rounded-full bg-brand-navy px-3 py-0.5 text-[9px] font-semibold text-white">
                  Inbound Traffic
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
