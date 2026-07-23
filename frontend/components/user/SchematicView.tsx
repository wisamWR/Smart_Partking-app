import { Zone, Slot } from "@/types/parking";
import SlotCard from "@/components/user/SlotCard";

interface SchematicViewProps {
  zone: Zone;
}

// Left→right order value: use ROI polygon centroid x when present (so the grid
// mirrors the real camera layout), else fall back to the slot number.
function orderX(s: Slot): number {
  if (s.roi_polygon && s.roi_polygon.length) {
    return s.roi_polygon.reduce((a, p) => a + p.x, 0) / s.roi_polygon.length;
  }
  const n = parseInt(s.id.replace(/\D/g, ""), 10) || 0;
  return 100 - n;
}

// Extract slot number from ids like "S3", "C2-S10", etc.
function slotNum(s: Slot): number {
  const m = s.id.match(/S(\d+)$/);
  return m ? parseInt(m[1], 10) : 0;
}

/**
 * Groups slots into display rows.
 * - ROI cases (ids ending in S<n>): split by half - first half top row,
 *   second half bottom row, each sorted by ROI x position.
 * - Other zones: grouped by leading letter of id.
 */
function groupSlotsByRow(slots: Slot[]): Map<string, Slot[]> {
  // Any zone with slot ids containing S<number> → split into 2 rows
  const hasSlotNums = slots.length > 0 && slots.some((s) => slotNum(s) > 0);
  if (hasSlotNums) {
    const sorted = [...slots].sort((a, b) => slotNum(a) - slotNum(b));
    const half = Math.ceil(sorted.length / 2);
    const row1 = sorted.slice(0, half).sort((a, b) => slotNum(a) - slotNum(b));
    const row2 = sorted.slice(half).sort((a, b) => slotNum(b) - slotNum(a));
    const groups = new Map<string, Slot[]>();
    groups.set("row1", row1);
    if (row2.length) groups.set("row2", row2);
    return groups;
  }

  const sorted = [...slots].sort((a, b) => a.id.localeCompare(b.id));
  const groups = new Map<string, Slot[]>();
  for (const slot of sorted) {
    const rowKey = slot.id.split("-")[0];
    if (!groups.has(rowKey)) groups.set(rowKey, []);
    groups.get(rowKey)!.push(slot);
  }
  return groups;
}

export default function SchematicView({ zone }: SchematicViewProps) {
  const groups = groupSlotsByRow(zone.slots);
  const rowEntries = Array.from(groups.entries());

  return (
    <div className="relative rounded-2xl bg-page/60 border border-slate-100 p-6 overflow-hidden">
      {/* Watermark - sits behind everything */}
      <div
        aria-hidden
        className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
      >
        <span className="text-6xl md:text-7xl font-black text-slate-200/60 tracking-tight">
          PARKING AREA
        </span>
      </div>

      {/* Slot grid - above the watermark */}
      <div className="relative z-10 flex flex-col gap-6">
        {rowEntries.map(([rowKey, slots], rowIndex) => (
          <div key={rowKey}>
            {/* Column id labels row */}
            <div className="overflow-x-auto">
              <div
                className="grid gap-3 justify-start"
                style={{
                  gridTemplateColumns: `repeat(${slots.length}, 5.5rem)`,
                }}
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
