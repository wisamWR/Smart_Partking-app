'use client';
import { useRef } from 'react';
import type { Zone } from '@/types/parking';
import { useZones } from '@/lib/zone-context';
import { useNow } from '@/lib/use-now';
import { cameraStatus } from '@/lib/camera-status';
import { isFree, planRows, shortName } from '@/lib/zones';
import AreaBoard from '@/components/user/AreaBoard';
import ParkingPlan from '@/components/parking/ParkingPlan';
import Button from '@/components/Button';
import Warning from '@/components/Warning';

const freeSlots = (zone: Zone) => zone.slots.filter(isFree).length;

export default function DashboardPage() {
  const { zones, activeZone, setActiveZoneId, feed } = useZones();
  const now = useNow();
  const planTitle = useRef<HTMLHeadingElement>(null);

  if (!activeZone) {
    return (
      <div className="mx-auto w-full max-w-xl p-4 lg:py-10">
        {feed.failing ? (
          <Warning title="Data parkir belum bisa dimuat">
            Server belum menjawab. Halaman ini mencoba lagi otomatis.
          </Warning>
        ) : (
          <p className="text-body-base text-ink-body">Belum ada area parkir yang terdaftar.</p>
        )}
      </div>
    );
  }

  const status = cameraStatus(activeZone, feed, now);
  const full = status.live && activeZone.slots.length > 0 && freeSlots(activeZone) === 0;
  // Only send people to an area whose camera is watching right now.
  const [alternative] = zones
    .filter((zone) => zone !== activeZone && freeSlots(zone) > 0 && cameraStatus(zone, feed, now).live)
    .sort((a, b) => freeSlots(b) - freeSlots(a));

  return (
    <div className="mx-auto w-full max-w-[1120px] lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-8 lg:px-8 lg:py-8">
      <AreaBoard
        zones={zones}
        activeId={activeZone.id}
        feed={feed}
        now={now}
        onSelect={setActiveZoneId}
      />

      <section className="px-4 pt-3.5 pb-3 lg:p-0">
        <h2 ref={planTitle} tabIndex={-1} className="text-heading-md text-ink-strong outline-none lg:text-heading-lg">
          Denah {activeZone.name}
        </h2>

        {status.live ? (
          <p className="mb-2.5 flex items-center gap-2 text-body-sm text-ink-muted">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-state-available" />
            <span>
              <span className="font-semibold text-state-available">{status.title}</span>
              {status.detail && `, ${status.detail}`}
            </span>
          </p>
        ) : (
          <div className="mt-2 mb-3">
            <Warning title={status.title}>{status.detail}</Warning>
          </div>
        )}

        {full && (
          <div className="mb-3 flex flex-col gap-3 rounded-2xl border border-border-subtle bg-surface-card px-4 pt-3.5 pb-4">
            <p className="text-body-base text-ink-body">
              Semua slot di sini terisi.
              {alternative && (
                <>
                  {' '}
                  Masih ada{' '}
                  <strong className="font-bold text-state-available">{freeSlots(alternative)} slot kosong</strong> di{' '}
                  {alternative.name}.
                </>
              )}
            </p>
            {alternative && (
              <Button
                onClick={() => {
                  setActiveZoneId(alternative.id);
                  // This button goes away with the switch, so hand the focus to the plan it opened.
                  planTitle.current?.focus();
                }}
              >
                Lihat denah {shortName(alternative)}
              </Button>
            )}
          </div>
        )}

        {activeZone.slots.length > 0 ? (
          <ParkingPlan rows={planRows(activeZone)} stale={!status.live} />
        ) : (
          <p className="text-body-base text-ink-body">Belum ada slot di area ini.</p>
        )}
      </section>
    </div>
  );
}
