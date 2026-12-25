import { Plus } from 'lucide-react';
import type { Slot } from '@/types/parking';
import { isFree, statusLabel } from '@/lib/zones';
import CarTop from './CarTop';

interface ParkingPlanProps {
  rows: Slot[][];
  /** The camera is silent: same plan, without the green that promises a free slot. */
  stale?: boolean;
  /** Makes every slot a button. */
  onPick?: (slot: Slot) => void;
  /** Adds an "add slot" space where a new slot would appear. */
  onAdd?: () => void;
}

const TILE = 'm-0.5 flex min-w-0 flex-auto items-center rounded-[7px]';

function Bay({
  slot, mirrored, stale, onPick,
}: { slot: Slot; mirrored: boolean; stale?: boolean; onPick?: (slot: Slot) => void }) {
  const free = isFree(slot);
  const surface = !free
    ? ''
    : stale
      ? 'bg-surface-page inset-ring-[1.5px] inset-ring-border-strong'
      : 'bg-state-available-bg inset-ring-[1.5px] inset-ring-state-available';
  const tile = `${TILE} justify-between px-2 ${mirrored ? 'flex-row-reverse' : ''} ${surface}`;

  const content = (
    <>
      <span className={`flex min-w-0 flex-col ${mirrored ? 'items-end' : 'items-start'}`}>
        <span className="max-w-full truncate font-mono text-[15px]/[18px] font-bold tracking-[0.02em] text-ink-strong">
          {slot.id}
        </span>
        {!free && (
          <span className={`text-[12px]/[14px] font-semibold ${stale ? 'text-ink-body' : 'text-state-occupied'}`}>
            {statusLabel(slot)}
          </span>
        )}
      </span>
      {free ? (
        <span
          className={`w-[62px] shrink-0 text-center text-[14px]/[18px] font-semibold ${
            stale ? 'text-ink-muted' : 'text-state-available'
          }`}
        >
          {statusLabel(slot)}
        </span>
      ) : (
        <CarTop
          facing={mirrored ? 'left' : 'right'}
          ground="var(--color-lot)"
          className="h-7 w-[62px] shrink-0 text-lot-car"
        />
      )}
    </>
  );

  return (
    <li className={`flex border-t-2 border-white ${onPick ? 'h-[50px]' : 'h-10'}`}>
      {onPick ? (
        <button
          type="button"
          onClick={() => onPick(slot)}
          aria-label={`Ubah ${slot.id}, ${statusLabel(slot).toLowerCase()}`}
          className={`cursor-pointer ${tile}`}
        >
          {content}
        </button>
      ) : (
        <div className={tile}>{content}</div>
      )}
    </li>
  );
}

/** The lot from above: two rows of bays with the lane between them. */
export default function ParkingPlan({ rows, stale, onPick, onAdd }: ParkingPlanProps) {
  const [left = [], right = []] = rows;
  const addAt = right.length ? 1 : 0;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)] rounded-2xl bg-lot px-2 py-[7px]">
      {[left, right].map((row, side) => (
        <ul
          key={side}
          aria-label={side === 0 ? 'Baris kiri' : 'Baris kanan'}
          className={`flex flex-col ${side === 0 ? 'col-start-1' : 'col-start-3'} row-start-1`}
        >
          {row.map((slot) => (
            <Bay key={slot.id} slot={slot} mirrored={side === 1} stale={stale} onPick={onPick} />
          ))}
          {onAdd && side === addAt ? (
            <li className="flex h-[50px] border-t-2 border-white">
              <button
                type="button"
                onClick={onAdd}
                className={`${TILE} cursor-pointer justify-center gap-1.5 border-[1.5px] border-dashed border-brand-500 bg-surface-page text-[14px]/[18px] font-semibold text-brand-700`}
              >
                <Plus size={18} aria-hidden="true" />
                Tambah slot
              </button>
            </li>
          ) : (
            row.length > 0 && <li aria-hidden="true" className="border-t-2 border-white" />
          )}
        </ul>
      ))}
      <div aria-hidden="true" className="col-start-2 row-start-1 flex justify-center">
        <div className="border-l-2 border-dashed border-white" />
      </div>
    </div>
  );
}
