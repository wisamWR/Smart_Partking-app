import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, RefreshCcw, Download } from 'lucide-react';
import { fetchZones, fetchZone } from '@/lib/api';
import CctvFeed from '@/components/admin/monitoring/detail/CctvFeed';
import RealtimeStats from '@/components/admin/monitoring/detail/RealtimeStats';
import LiveTopologyView from '@/components/admin/monitoring/LiveTopologyView';
import AIActivityStream from '@/components/admin/monitoring/detail/AIActivityStream';
import CaseLiveView from '@/components/admin/monitoring/detail/CaseLiveView';

export const dynamic = 'force-dynamic';

function relTime(iso: string | null): string {
  if (!iso) return 'never';
  const secs = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  return `${Math.floor(secs / 3600)}h ago`;
}

export default async function CctvDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const zones = await fetchZones();
  const match = zones.find((z) => z.camera_slug === slug);
  if (!match) notFound();
  const zone = await fetchZone(match.id);
  const hasRoi = zone.slots.some((s) => Array.isArray(s.roi_polygon) && s.roi_polygon.length >= 3);

  return (
    <div className="p-6 md:p-7 flex flex-col gap-5 max-w-[1400px] mx-auto w-full">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1 text-xs text-ink-muted mb-1">
            <Link href="/admin/monitoring" className="hover:text-brand-navy">Live Monitoring</Link>
            <ChevronRight size={12} />
            <span className="font-semibold text-brand-navy">{zone.name}</span>
          </nav>
          <h1 className="text-xl font-bold text-brand-navy">CCTV Analysis Detail</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-surface px-3.5 py-2 text-sm font-semibold text-ink-muted hover:bg-slate-50 transition-colors">
            <RefreshCcw size={15} /> Switch Camera
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-lg bg-brand-navy px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-navy-deep transition-colors">
            <Download size={15} /> Export Footage
          </button>
        </div>
      </header>

      {hasRoi ? (
        <CaseLiveView initialZone={zone} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <div className="lg:col-span-2 flex flex-col gap-5">
            <CctvFeed
              name={zone.name}
              cam={zone.block ?? ''}
              online={zone.online}
              occupancyPct={Math.round(zone.summary.occupancy_rate)}
              vehicles={zone.summary.occupied}
              lastSync={relTime(zone.last_seen)}
            />
            <LiveTopologyView slots={zone.slots} zoneName={zone.name} zoneBlock={zone.block ?? ''} />
          </div>
          <div className="flex flex-col gap-5">
            <RealtimeStats summary={zone.summary} />
            <AIActivityStream events={zone.events} />
          </div>
        </div>
      )}
    </div>
  );
}
