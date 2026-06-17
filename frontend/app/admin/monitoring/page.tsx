import { Plus, Circle, Activity, RefreshCw } from 'lucide-react';
import { fetchZones } from '@/lib/api';
import type { Camera, CamTone } from '@/lib/mock/monitoring';
import CameraCard from '@/components/admin/monitoring/CameraCard';
import CriticalAlerts from '@/components/admin/monitoring/CriticalAlerts';
import ActivityStream from '@/components/admin/monitoring/ActivityStream';

export const dynamic = 'force-dynamic';

// Derive a CameraCard view-model from a real zone (same source as the user dashboard).
function zoneToCamera(z: Awaited<ReturnType<typeof fetchZones>>[number]): Camera {
  const rate = Math.round(z.summary.occupancy_rate);
  let tone: CamTone = 'navy';
  if (!z.online) tone = 'gray';
  else if (rate >= 90) tone = 'red';
  else if (rate <= 40) tone = 'green';
  return {
    slug: z.camera_slug ?? z.id,
    name: z.name,
    cam: z.block ?? z.sub_area ?? '',
    metric: z.online
      ? `${z.summary.occupied}/${z.summary.total} occupied`
      : 'Waiting for device…',
    value: z.online ? `${rate}%` : '--',
    valueLabel: z.online ? 'Occupancy' : 'Offline',
    tone,
    status: z.online ? 'live' : 'offline',
  };
}

export default async function AdminMonitoringPage() {
  const zones = await fetchZones();
  const cameras = zones.map(zoneToCamera);
  const onlineCount = cameras.filter((c) => c.status === 'live').length;

  return (
    <div className="p-6 md:p-7 flex flex-col gap-5 max-w-[1400px] mx-auto w-full">
      {/* Header */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-brand-navy">Live Monitoring Center</h1>
          <p className="mt-1 text-xs text-ink-muted">
            Real-time surveillance and AI-driven parking analytics
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface border border-slate-200 px-3 py-2 text-xs font-semibold text-ink">
            <Activity size={14} className="text-green-500" /> Cameras Online: {onlineCount}/{cameras.length}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface border border-slate-200 px-3 py-2 text-xs font-semibold text-ink">
            <RefreshCw size={14} className="text-green-500" /> Server Sync: Active
          </span>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg bg-brand-navy px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-navy-deep transition-colors"
          >
            <Circle size={12} className="fill-red-500 text-red-500" /> Record All Streams
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        {/* Left: cameras + topology */}
        <div className="xl:col-span-2 flex flex-col gap-5">
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cameras.map((c) => (
              <CameraCard key={c.slug} cam={c} />
            ))}
            <button
              type="button"
              className="rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-2 text-ink-muted hover:border-brand-navy/30 hover:text-brand-navy transition-colors min-h-40"
            >
              <Plus size={22} />
              <span className="text-sm font-semibold">Add New Camera</span>
            </button>
          </section>
        </div>

        {/* Right: alerts + activity */}
        <div className="flex flex-col gap-5">
          <CriticalAlerts />
          <ActivityStream />
        </div>
      </div>
    </div>
  );
}
