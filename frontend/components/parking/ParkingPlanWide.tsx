import type { Slot } from '@/types/parking';
import { isFree, statusLabel } from '@/lib/zones';
import CarTop from './CarTop';

interface ParkingPlanWideProps {
  rows: Slot[][];
  /** The camera is silent: same plan, without the green that promises a free slot. */
  stale?: boolean;
  /** The plan is a picture, so this has to say what it shows. */
  label: string;
}

function Bay({ slot, far, stale, column }: { slot: Slot; far: boolean; stale?: boolean; column: number }) {
  const free = isFree(slot);
  const surface = !free
    ? 'justify-between'
    : stale
      ? 'inset-ring-[1.5px] inset-ring-night-lane'
      : 'bg-night-available-bg inset-ring-[1.5px] inset-ring-night-available';
  const statusColor = stale ? 'text-night-muted' : free ? 'text-night-available' : 'text-night-occupied';

  return (
    <li className="flex h-[58px] border-l-2 border-night-lane p-0.5 lg:h-32" style={{ gridColumnStart: column }}>
      <div
        className={`flex min-w-0 flex-auto items-center rounded-md py-[5px] ${far ? 'flex-col' : 'flex-col-reverse'} ${surface}`}
      >
        <span className={`flex max-w-full items-center ${far ? 'flex-col' : 'flex-col-reverse'}`}>
          <span className="max-w-full truncate font-mono text-[11px]/[14px] font-bold lg:text-[13px]/[16px]">{slot.id}</span>
          <span className={`hidden text-[12px]/[16px] font-semibold lg:block ${statusColor}`}>{statusLabel(slot)}</span>
        </span>
        {!free && (
          <CarTop
            facing={far ? 'down' : 'up'}
            ground="var(--color-surface-inverse)"
            className="w-[17px] text-night-car lg:w-[30px]"
          />
        )}
      </div>
    </li>
  );
}

/** The lot as the camera sees it, far row on top. Made for navy panels. */
export default function ParkingPlanWide({ rows, stale, label }: ParkingPlanWideProps) {
  const columns = Math.max(1, ...rows.map((row) => row.length));

  return (
    <div className="overflow-x-auto">
      <div role="img" aria-label={label} className="border-r-2 border-night-lane lg:min-w-[540px]">
        {rows.map((row, i) => (
          <div key={i}>
            {i > 0 && (
              <div className="-mr-0.5 flex h-5 items-center bg-surface-inverse lg:h-14">
                <div className="flex-auto border-t-2 border-dashed border-night-lane" />
              </div>
            )}
            {/* The plan lists each row from the right side of the photo to the left. */}
            <ul className="grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
              {[...row].reverse().map((slot, j) => (
                <Bay key={slot.id} slot={slot} far={i === 0} stale={stale} column={columns - row.length + j + 1} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
