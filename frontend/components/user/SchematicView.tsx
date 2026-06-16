import { Zone, Slot } from '@/types/parking';
import SlotCard from '@/components/user/SlotCard';

interface SchematicViewProps {
  zone: Zone;
}

/**
 * Groups slots by the leading letter of their id (e.g. "A" from "A-02").
 * Returns a Map preserving insertion order (sorted by id so groups are stable).
 */
function groupSlotsByRow(slots: Slot[]): Map<string, Slot[]> {
  const sorted = [...slots].sort((a, b) => a.id.localeCompare(b.id));
  const groups = new Map<string, Slot[]>();
  for (const slot of sorted) {
    const rowKey = slot.id.split('-')[0];
    if (!groups.has(rowKey)) {
      groups.set(rowKey, []);
    }
    groups.get(rowKey)!.push(slot);
  }
  return groups;
}

export default function SchematicView({ zone }: SchematicViewProps) {
  const groups = groupSlotsByRow(zone.slots);
  const rowEntries = Array.from(groups.entries());

  return (
    <div className="relative rounded-2xl bg-page/60 border border-slate-100 p-6 overflow-hidden">
      {/* Watermark — sits behind everything */}
      <div
        aria-hidden
        className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
      >
        <span className="text-6xl md:text-7xl font-black text-slate-200/60 tracking-tight">
          FLOOR 01
        </span>
      </div>

      {/* Slot grid — above the watermark */}
      <div className="relative z-10 flex flex-col gap-6">
        {rowEntries.map(([rowKey, slots], rowIndex) => (
          <div key={rowKey}>
            {/* Column id labels row */}
            <div className="overflow-x-auto">
              <div
                className="grid gap-3"
                style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(3.5rem, 1fr))` }}
              >
                {slots.map((slot, slotIdx) => (
                  <div key={slot.id} className="flex flex-col">
                    {/* Label above card */}
                    <span
                      className={`text-xs font-semibold text-center mb-1 ${
                        slot.status === 'reserved'
                          ? 'text-brand-gold'
                          : 'text-brand-navy'
                      }`}
                    >
                      {slot.status === 'reserved' ? 'RESERVED' : slot.id}
                    </span>

                    {/* Slot card */}
                    <SlotCard slot={slot} />

                    {/* Bottom-left row label on first slot of last row */}
                    {rowIndex === rowEntries.length - 1 && slotIdx === 0 && (
                      <span className="mt-1 text-[10px] text-ink-faint font-medium">
                        {slot.id}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
