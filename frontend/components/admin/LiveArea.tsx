'use client';
import Link from 'next/link';
import { useZones } from '@/lib/use-zones';
import { useNow } from '@/lib/use-now';
import { cameraStatus } from '@/lib/camera-status';
import { isFree, planRows } from '@/lib/zones';
import ParkingPlanWide from '@/components/parking/ParkingPlanWide';

/** Navy panel beside the login form: the lot as it is now. */
export default function LiveArea() {
  const { zones, feed } = useZones();
  const now = useNow();
  const withSlots = zones.filter((z) => z.slots.length > 0);
  const zone = withSlots.find((z) => z.online) ?? withSlots[0];

  const publicLink = (
    <Link
      href="/"
      className="inline-flex min-h-11 shrink-0 items-center text-[14px]/[20px] font-semibold text-night-link underline underline-offset-4 lg:text-[15px]/[24px]"
    >
      Lihat halaman publik
    </Link>
  );

  if (!zone) {
    return (
      <section className="on-dark flex flex-col justify-center bg-surface-inverse px-4 py-4 text-ink-inverse lg:flex-auto lg:px-8 xl:px-10">
        {feed.failing && (
          <p className="text-body-base text-night-muted">Data parkir belum bisa dimuat. Server belum menjawab.</p>
        )}
        <div>{publicLink}</div>
      </section>
    );
  }

  const total = zone.slots.length;
  const free = zone.slots.filter(isFree).length;
  const status = cameraStatus({ online: zone.online, lastSeen: zone.last_seen }, feed, now);

  return (
    <section className="on-dark flex min-w-0 flex-col justify-center gap-3 bg-surface-inverse px-4 pt-4 pb-5 text-ink-inverse lg:flex-auto lg:gap-7 lg:px-8 lg:py-12 xl:px-10">
      <div className="flex items-center justify-between gap-3 lg:items-end">
        <div>
          <p className="text-[15px]/[22px] font-semibold lg:mb-1.5 lg:text-heading-md">{zone.name}</p>
          <p className="text-body-sm text-night-muted lg:hidden">
            {free} dari {total} slot kosong{status.note && `, ${status.note}`}
          </p>
          <p className="hidden items-baseline gap-3 lg:flex">
            <span
              className={`font-mono text-[64px]/[64px] font-bold tracking-[-0.02em] ${
                status.live ? 'text-night-available' : 'text-night-muted'
              }`}
            >
              {free}
            </span>
            <span className="text-[17px]/[28px] text-night-muted">dari {total} slot kosong</span>
          </p>
        </div>
        {publicLink}
      </div>

      <ParkingPlanWide
        rows={planRows(zone)}
        stale={!status.live}
        label={`Denah ${zone.name}, ${free} dari ${total} slot kosong`}
      />

      <p className="hidden items-center gap-2 text-body-sm text-night-muted lg:flex">
        {status.live && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-night-available" />}
        <span>
          <span className={`font-semibold ${status.live ? 'text-night-available' : 'text-ink-inverse'}`}>
            {status.title}
          </span>
          {status.live ? status.detail && `, ${status.detail}` : `. ${status.detail}`}
        </span>
      </p>
    </section>
  );
}
