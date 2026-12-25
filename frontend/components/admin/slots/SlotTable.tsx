import type { Slot } from '@/types/parking';
import { bySlotCode, isFree, statusLabel } from '@/lib/zones';
import { clock } from '@/lib/time';

interface SlotTableProps {
  slots: Slot[];
  /** The camera is silent, so no status is shown in the colours that promise it is current. */
  stale: boolean;
  selectedId?: string;
  now: number | null;
  onPick: (slot: Slot) => void;
}

const CELL = 'px-3 xl:px-4';

export default function SlotTable({ slots, stale, selectedId, now, onPick }: SlotTableProps) {
  return (
    <table className="w-full text-left text-[14px]/[20px] text-ink-body">
      <thead>
        <tr className="h-11 text-body-sm text-ink-muted">
          {['Kode', 'Status', 'Terakhir berubah', 'Aksi'].map((title) => (
            <th key={title} scope="col" className={`font-semibold ${CELL}`}>{title}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {[...slots].sort(bySlotCode).map((slot) => {
          const selected = slot.id === selectedId;
          const color = stale ? 'text-ink-body' : isFree(slot) ? 'text-state-available' : 'text-state-occupied';
          return (
            <tr key={slot.id} className={`h-[46px] border-t border-border-subtle ${selected ? 'bg-brand-100' : ''}`}>
              <th scope="row" className={`font-mono text-[15px] font-bold wrap-anywhere text-ink-strong ${CELL}`}>
                {slot.id}
              </th>
              <td className={CELL}>
                <span className={`inline-flex items-center gap-2 font-semibold ${color}`}>
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-current" />
                  {statusLabel(slot)}
                </span>
              </td>
              <td className={`font-mono ${CELL}`}>{slot.updated_at && now !== null && clock(slot.updated_at, now)}</td>
              <td className={CELL}>
                <button
                  type="button"
                  onClick={() => onPick(slot)}
                  aria-label={`Ubah ${slot.id}`}
                  aria-pressed={selected}
                  className="-ml-3 min-h-11 cursor-pointer rounded-[10px] px-3 font-semibold text-brand-500 hover:text-brand-700"
                >
                  Ubah
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
