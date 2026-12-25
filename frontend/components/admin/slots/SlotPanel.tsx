'use client';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Trash2, TriangleAlert, X } from 'lucide-react';
import type { Slot, SlotStatus, ZoneApi } from '@/types/parking';
import { isFree, planRows } from '@/lib/zones';
import Button from '@/components/Button';
import { FIELD, FIELD_LABEL } from '@/components/field';

/** What the admin is doing. Every mode but "add" is about one slot. */
export type Panel = { mode: 'add' } | { mode: 'edit' | 'delete'; slot: Slot };

export interface Problem {
  text: string;
  /** The code itself is wrong, so the message belongs to that field. */
  code?: boolean;
}

export const PANEL_TITLE_ID = 'slot-panel-title';

interface SlotPanelProps {
  zone: ZoneApi;
  panel: Panel;
  problem: Problem | null;
  busy: boolean;
  /** Resolves to true once the slot is saved. */
  onSave: (code: string, status: SlotStatus) => Promise<boolean>;
  onDelete: () => void;
  onShow: (next: Panel | null) => void;
}

const STATUSES = [
  {
    value: 'available',
    label: 'Kosong',
    look: 'bg-state-available-bg text-state-available accent-state-available inset-ring-[1.5px] inset-ring-state-available',
  },
  {
    value: 'occupied',
    label: 'Terisi',
    look: 'bg-state-occupied-bg text-state-occupied accent-state-occupied inset-ring-[1.5px] inset-ring-state-occupied',
  },
] as const;

const HINT = 'text-body-sm text-ink-muted';
const ACTIONS = 'flex flex-col gap-2.5 lg:flex-row';
const ACTION = 'max-lg:min-h-[52px] max-lg:text-[16px]/[22px] lg:flex-1';

function ProblemLine({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p id={id} role="alert" className="flex items-start gap-2 text-[14px]/[20px] font-semibold text-state-warning">
      <TriangleAlert size={20} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      {children}
    </p>
  );
}

/** Where the plan shows a new slot. */
function newSlotPlace(zone: ZoneApi): string {
  const [left = [], right = []] = planRows(zone);
  const last = (right.length ? right : left).at(-1);
  return last ? `${zone.name}, baris ${right.length ? 'kanan' : 'kiri'} setelah ${last.id}` : zone.name;
}

/** Form to add, change or delete one slot. Give it a new `key` for another slot or mode. */
export default function SlotPanel(props: SlotPanelProps) {
  const { zone, panel, problem, busy, onDelete, onShow } = props;
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  let title = 'Tambah slot';
  if (panel.mode === 'edit') title = `Ubah ${panel.slot.id}`;
  if (panel.mode === 'delete') title = `Hapus ${panel.slot.id}?`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            ref={heading}
            id={PANEL_TITLE_ID}
            tabIndex={-1}
            className="text-heading-lg wrap-anywhere text-ink-strong outline-none"
          >
            {title}
          </h2>
          <p className={`mt-0.5 lg:hidden ${HINT}`}>{panel.mode === 'add' ? newSlotPlace(zone) : zone.name}</p>
        </div>
        <button
          type="button"
          aria-label="Tutup"
          onClick={() => onShow(null)}
          className="-mt-1 -mr-2.5 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-ink-body lg:hidden"
        >
          <X size={24} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      {panel.mode === 'delete' ? (
        <>
          <p className="text-body-base">
            {panel.slot.id} akan hilang dari denah publik. Kalau kamera masih mengirim data {panel.slot.id}, slot ini
            akan muncul lagi.
          </p>
          {problem && <ProblemLine>{problem.text}</ProblemLine>}
          <div className={ACTIONS}>
            <Button onClick={onDelete} disabled={busy} className={ACTION}>
              {busy ? 'Menghapus…' : `Hapus slot ${panel.slot.id}`}
            </Button>
            <Button look="secondary" onClick={() => onShow({ mode: 'edit', slot: panel.slot })} className={ACTION}>
              Batal
            </Button>
          </div>
        </>
      ) : (
        <SlotForm {...props} slot={panel.mode === 'edit' ? panel.slot : undefined} />
      )}
    </div>
  );
}

function SlotForm({ zone, slot, problem, busy, onSave, onShow }: SlotPanelProps & { slot?: Slot }) {
  const [draft, setDraft] = useState(slot?.id ?? '');
  // Until the admin picks a status, the form shows what the camera sees.
  const [picked, setPicked] = useState<SlotStatus>();
  const current = slot && (zone.slots.find((s) => s.id === slot.id) ?? slot);
  const status = picked ?? (!current || isFree(current) ? 'available' : 'occupied');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await onSave(draft, status)) setPicked(undefined);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-5">
        <div className="flex min-w-0 flex-[1_1_180px] flex-col gap-2">
          <label htmlFor="slot-code" className={FIELD_LABEL}>Kode slot</label>
          <input
            id="slot-code"
            type="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-describedby={problem?.code ? 'slot-code-problem' : 'slot-code-hint'}
            aria-invalid={problem?.code}
            className={`${FIELD} font-mono font-bold ${problem?.code ? 'border-[1.5px] border-state-warning' : 'border-ink-muted'}`}
          />
          <p id="slot-code-hint" className={HINT}>
            {slot ? 'Harus sama dengan kode yang dikirim kamera.' : 'Pakai kode yang sama dengan kode di kamera.'}
          </p>
          {problem?.code && <ProblemLine id="slot-code-problem">{problem.text}</ProblemLine>}
        </div>

        <fieldset className="flex min-w-0 flex-[1.4_1_240px] flex-col gap-2">
          <legend className={`mb-2 ${FIELD_LABEL}`}>Status</legend>
          <div className="flex gap-2.5">
            {STATUSES.map(({ value, label, look }) => (
              <label
                key={value}
                className={`flex min-h-[52px] min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-[10px] px-3.5 text-[15px]/[20px] font-semibold ${
                  status === value ? look : 'inset-ring inset-ring-ink-muted'
                }`}
              >
                <input
                  type="radio"
                  name="slot-status"
                  value={value}
                  checked={status === value}
                  onChange={() => setPicked(value)}
                  className="size-5 shrink-0"
                />
                {label}
              </label>
            ))}
          </div>
          <p className={HINT}>
            {zone.online
              ? 'Kamera sedang aktif. Status bisa berubah lagi pada pembacaan berikutnya.'
              : 'Kamera sedang tidak terhubung. Status ini bertahan sampai kamera mengirim data lagi.'}
          </p>
        </fieldset>
      </div>

      {problem && !problem.code && <ProblemLine>{problem.text}</ProblemLine>}

      <div className={ACTIONS}>
        <Button type="submit" disabled={busy} className={ACTION}>
          {busy ? 'Menyimpan…' : slot ? 'Simpan' : 'Tambah slot'}
        </Button>
        {slot ? (
          <Button look="secondary" onClick={() => onShow({ mode: 'delete', slot })} className={ACTION}>
            <Trash2 size={20} strokeWidth={1.75} aria-hidden="true" />
            Hapus slot
          </Button>
        ) : (
          <Button look="secondary" onClick={() => onShow(null)} className={`max-lg:hidden ${ACTION}`}>
            Batal
          </Button>
        )}
      </div>
    </form>
  );
}
