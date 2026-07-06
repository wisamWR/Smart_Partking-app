import { Zone, Slot } from '@/types/parking';
import SlotCard from '@/components/user/SlotCard';

interface SchematicViewProps {
  zone: Zone;
}

// Left→right order value: use ROI polygon centroid x when present (so the grid
// mirrors the real camera layout), else fall back to the slot number.
function orderX(s: Slot): number {
  if (s.roi_polygon && s.roi_polygon.length) {
    return s.roi_polygon.reduce((a, p) => a + p.x, 0) / s.roi_polygon.length;
  }
  const n = parseInt(s.id.replace(/\D/g, ''), 10) || 0;
  return 100 - n;
}

/**
 * Groups slots into display rows.
 * - ROI cases (ids like "S1".."S18"): two rows — S8+ on top, S1–S7 on the
 *   bottom — matching the physical lot (ROI file order). Each row is ordered
 *   left→right by ROI x.
 * - Other zones: grouped by the leading letter of their id (e.g. "A" from "A-02").
 */
function groupSlotsByRow(slots: Slot[]): Map<string, Slot[]> {
  const isRoiCase = slots.length > 0 && slots.every((s) => /^S\d+$/.test(s.id));
  if (isRoiCase) {
    const num = (s: Slot) => parseInt(s.id.slice(1), 10);
    const top = slots.filter((s) => num(s) >= 8).sort((a, b) => orderX(a) - orderX(b));
    const bottom = slots.filter((s) => num(s) < 8).sort((a, b) => orderX(a) - orderX(b));
    const groups = new Map<string, Slot[]>();
    groups.set('top', top); // rendered first = top row
    groups.set('bottom', bottom);
    return groups;
  }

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
                className="grid gap-3 justify-start"
                style={{ gridTemplateColumns: `repeat(${slots.length}, 5.5rem)` }}
              >
                {slots.map((slot, slotIdx) => (
                  <div key={slot.id} className="flex flex-col">
                    {/* Label above card */}
                    <span className="text-xs font-semibold text-center mb-1 text-brand-navy">
                      {slot.id}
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
