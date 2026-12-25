'use client';
import { useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import type { SlotStatus } from '@/types/parking';
import { useZones } from '@/lib/use-zones';
import { useNow } from '@/lib/use-now';
import { useLaptop } from '@/lib/use-laptop';
import { useLogout } from '@/lib/use-logout';
import { cameraStatus } from '@/lib/camera-status';
import { addSlot, deleteSlot, saveSlot, type SlotError } from '@/lib/slot-api';
import { planRows } from '@/lib/zones';
import Button from '@/components/Button';
import Warning from '@/components/Warning';
import ParkingPlan from '@/components/parking/ParkingPlan';
import CameraView from '@/components/admin/slots/CameraView';
import Sheet from '@/components/admin/slots/Sheet';
import SlotPanel, { PANEL_TITLE_ID, type Panel, type Problem } from '@/components/admin/slots/SlotPanel';
import SlotTable from '@/components/admin/slots/SlotTable';

export default function AdminSlotsPage() {
  const { zones, feed, refresh } = useZones();
  const now = useNow();
  const laptop = useLaptop();
  const logout = useLogout();
  const [zoneId, setZoneId] = useState('');
  const [panel, setPanel] = useState<Panel | null>(null);
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState<Problem | null>(null);
  const [busy, setBusy] = useState(false);

  const zone = zones.find((z) => z.id === zoneId) ?? zones[0];
  if (!zone) {
    return (
      <div className="p-4 lg:px-8 lg:py-6">
        <h1 className="mb-3 text-heading-lg text-ink-strong lg:text-display-md">Kelola slot</h1>
        {feed.failing ? (
          <Warning title="Data slot belum bisa dimuat">Server belum menjawab. Halaman ini mencoba lagi otomatis.</Warning>
        ) : (
          <p className="text-body-base text-ink-body">
            {feed.lastPoll ? 'Belum ada area parkir yang terdaftar.' : 'Memuat data slot…'}
          </p>
        )}
      </div>
    );
  }

  const status = cameraStatus({ online: zone.online, lastSeen: zone.last_seen }, feed, now);
  const selected = panel && panel.mode !== 'add' ? panel.slot : undefined;
  const empty = zone.slots.length === 0;

  const show = (next: Panel | null, done = '') => {
    setPanel(next);
    setMessage(done);
    setProblem(null);
  };

  const openZone = (id: string) => {
    setZoneId(id);
    show(null);
  };

  /** Sends a change and shows how it went. `next` is where the laptop's form goes from there. */
  const send = async (change: () => Promise<void>, done: string, next: Panel | null) => {
    setBusy(true);
    setMessage('');
    setProblem(null);
    const error = await change().then(() => null, (e: SlotError) => e);
    if (!error) {
      await refresh();
      show(laptop ? next : null, done);
    } else if (error.status === 401) {
      logout();
    } else {
      setPanel(panel); // It may have been closed in the meantime.
      setProblem({ text: error.message, code: error.status === 400 });
    }
    setBusy(false);
    return !error;
  };

  const save = async (typed: string, slotStatus: SlotStatus) => {
    const trimmed = typed.trim();
    // A code that was not touched stays as the camera writes it, also in lower case.
    const code = trimmed === selected?.id ? trimmed : trimmed.toUpperCase();
    if (!code) {
      setProblem({ text: 'Isi kode slot dulu.', code: true });
      return false;
    }
    return send(
      () => (selected ? saveSlot(selected.id, code, slotStatus) : addSlot(zone.id, code, slotStatus)),
      selected ? `${code} tersimpan sebagai ${slotStatus === 'available' ? 'kosong' : 'terisi'}.` : `${code} ditambahkan.`,
      { mode: 'edit', slot: { id: code, status: slotStatus } },
    );
  };

  const remove = () => {
    if (selected) send(() => deleteSlot(selected.id), `${selected.id} dihapus.`, null);
  };

  const form = panel && (
    <SlotPanel
      key={`${panel.mode} ${selected?.id}`}
      zone={zone}
      panel={panel}
      problem={problem}
      busy={busy}
      onSave={save}
      onDelete={remove}
      onShow={show}
    />
  );

  const warning = !status.live && <Warning title={status.title}>{status.detail}</Warning>;

  if (!laptop) {
    return (
      <div className="flex flex-col gap-2.5 px-4 py-3 text-ink-body">
        <div className="-mb-0.5 flex items-center gap-4">
          <h1 className="shrink-0 text-heading-lg text-ink-strong">Kelola slot</h1>
          <div className="relative min-w-0 flex-1">
            <select
              aria-label="Area"
              value={zone.id}
              onChange={(e) => openZone(e.target.value)}
              // iOS zooms the page in on fields with text smaller than 16px.
              className="h-11 w-full appearance-none truncate rounded-md border border-ink-muted bg-surface-card pr-9 pl-3 text-[14px]/[20px] font-semibold text-ink-strong supports-[-webkit-touch-callout:none]:text-[16px]"
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>{z.name}</option>
              ))}
            </select>
            <ChevronDown size={20} strokeWidth={1.75} aria-hidden="true" className="pointer-events-none absolute top-3 right-2.5" />
          </div>
        </div>

        <p role="status" className={`text-body-sm ${message ? 'font-bold text-ink-strong' : 'text-ink-muted'}`}>
          {message || (empty ? 'Belum ada slot di area ini.' : `${zone.slots.length} slot. Ketuk slot untuk mengubah atau menghapusnya.`)}
        </p>
        {warning}

        <ParkingPlan
          rows={planRows(zone)}
          stale={!status.live}
          onPick={(slot) => show({ mode: 'edit', slot })}
          onAdd={() => show({ mode: 'add' })}
        />

        {form && (
          <Sheet labelledBy={PANEL_TITLE_ID} onClose={() => show(null)}>{form}</Sheet>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] px-6 pt-6 pb-10 text-ink-body xl:px-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h1 className="text-display-md text-ink-strong">Kelola slot</h1>
        <Button onClick={() => show({ mode: 'add' })}>
          <Plus size={20} aria-hidden="true" />
          Tambah slot
        </Button>
      </div>

      <div role="group" aria-label="Area" className="mb-5 flex flex-wrap gap-x-7 border-b border-border-subtle">
        {zones.map((z) => (
          <button
            key={z.id}
            type="button"
            aria-pressed={z === zone}
            onClick={() => openZone(z.id)}
            className={`min-h-12 cursor-pointer text-body-base font-semibold ${
              z === zone
                ? 'text-brand-700 shadow-[inset_0_-3px_0_var(--color-accent-500)]'
                : 'text-ink-muted hover:text-ink-strong'
            }`}
          >
            {z.name}
          </button>
        ))}
      </div>

      {warning && <div className="mb-5">{warning}</div>}

      <div className="grid grid-cols-2 items-start gap-5 xl:grid-cols-[minmax(0,12fr)_minmax(0,13fr)] xl:gap-6">
        <div className="overflow-x-auto rounded-2xl border border-border-subtle bg-surface-card pt-1">
          <SlotTable
            slots={zone.slots}
            stale={!status.live}
            selectedId={selected?.id}
            now={now}
            onPick={(slot) => show({ mode: 'edit', slot })}
          />
        </div>

        <div className="sticky top-5 flex flex-col gap-5">
          <section aria-label="Formulir slot" className="flex flex-col gap-4.5 rounded-2xl border border-border-subtle bg-surface-card p-5">
            <p
              role="status"
              className={
                message
                  ? 'rounded-[10px] bg-brand-100 px-3.5 py-2.5 text-[14px]/[20px] font-semibold text-brand-700'
                  : 'sr-only'
              }
            >
              {message}
            </p>
            {form ?? (
              <p className="text-body-base">
                {empty
                  ? 'Belum ada slot di area ini. Tambahkan yang pertama lewat tombol Tambah slot.'
                  : 'Pilih Ubah pada salah satu slot di tabel, atau tambah slot baru.'}
              </p>
            )}
          </section>
          <CameraView zone={zone} status={status} selectedId={selected?.id} />
        </div>
      </div>
    </div>
  );
}
