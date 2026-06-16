import { ScanLine, HeartPulse, Gauge, Circle, RefreshCw } from 'lucide-react';
import type { Camera } from '@/lib/mock/monitoring';
import { camDetail } from '@/lib/mock/monitoring';

export default function CctvFeed({ cam }: { cam: Camera }) {
  return (
    <div className="rounded-2xl bg-surface p-3 shadow-sm border border-slate-200">
      {/* Feed */}
      <div className="relative aspect-video rounded-xl overflow-hidden bg-gradient-to-br from-slate-700 to-slate-900">
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" /> LIVE
        </span>
        <span className="absolute left-1/2 -translate-x-1/2 top-3 rounded bg-black/40 px-2 py-0.5 text-[10px] font-semibold text-white/90">
          {cam.name} - {cam.cam}
        </span>
        <span className="absolute right-3 top-3 rounded bg-brand-navy/80 px-2 py-0.5 text-[10px] font-bold text-white">
          {camDetail.occupancyPct}% Occupancy
        </span>
        <span className="absolute right-3 top-10 rounded bg-brand-gold px-2 py-0.5 text-[10px] font-bold text-white">
          {camDetail.vehicles} Vehicles
        </span>

        {/* AI bounding boxes (decorative) */}
        <div className="absolute left-[16%] top-[34%] h-20 w-28 rounded border-2 border-red-400/80">
          <span className="absolute -top-5 left-0 rounded bg-red-500 px-1.5 py-0.5 text-[8px] font-bold text-white">
            BUSY ZONE
          </span>
        </div>
        <div className="absolute left-[44%] top-[46%] h-16 w-24 rounded border-2 border-blue-400/80">
          <span className="absolute -top-5 left-0 rounded bg-blue-500 px-1.5 py-0.5 text-[8px] font-bold text-white whitespace-nowrap">
            TRACKING: WHITE SEDAN [ID 1234]
          </span>
        </div>

        <ScanLine size={34} className="absolute inset-0 m-auto text-white/10" />
      </div>

      {/* Status row */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-2 pt-3 pb-1 text-[11px] font-semibold text-ink-muted">
        <span className="flex items-center gap-1.5">
          <HeartPulse size={13} className="text-green-500" /> Camera Health: {camDetail.health}
        </span>
        <span className="flex items-center gap-1.5">
          <Gauge size={13} className="text-brand-navy" /> AI Latency: {camDetail.latency}
        </span>
        <span className="flex items-center gap-1.5">
          <Circle size={9} className="fill-red-500 text-red-500" /> Recording: {camDetail.recording}
        </span>
        <span className="flex items-center gap-1.5">
          <RefreshCw size={13} /> Last Sync: {camDetail.lastSync}
        </span>
      </div>
    </div>
  );
}
