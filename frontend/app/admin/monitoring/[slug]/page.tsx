import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, RefreshCcw, Download } from 'lucide-react';
import { getCamera } from '@/lib/mock/monitoring';
import CctvFeed from '@/components/admin/monitoring/detail/CctvFeed';
import RealtimeStats from '@/components/admin/monitoring/detail/RealtimeStats';
import CameraTopology from '@/components/admin/monitoring/detail/CameraTopology';
import AIActivityStream from '@/components/admin/monitoring/detail/AIActivityStream';

export default async function CctvDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cam = getCamera(slug);
  if (!cam) notFound();

  return (
    <div className="p-6 md:p-7 flex flex-col gap-5 max-w-[1400px] mx-auto w-full">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1 text-xs text-ink-muted mb-1">
            <Link href="/admin/monitoring" className="hover:text-brand-navy">
              Live Monitoring
            </Link>
            <ChevronRight size={12} />
            <span className="font-semibold text-brand-navy">
              {cam.name} ({cam.cam})
            </span>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2">
          <CctvFeed cam={cam} />
        </div>
        <div className="flex flex-col gap-5">
          <RealtimeStats />
          <CameraTopology zoneName={cam.cam} />
          <AIActivityStream />
        </div>
      </div>
    </div>
  );
}
