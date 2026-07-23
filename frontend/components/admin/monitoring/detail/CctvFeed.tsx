import { ScanLine, HeartPulse, Circle, RefreshCw } from "lucide-react";
import MjpegStream from "./MjpegStream";

interface CctvFeedProps {
  name: string;
  cam: string;
  online: boolean;
  occupancyPct: number;
  vehicles: number;
  lastSync: string;
  streamUrl?: string | null;
}

export default function CctvFeed({
  name,
  cam,
  online,
  occupancyPct,
  vehicles,
  lastSync,
  streamUrl,
}: CctvFeedProps) {
  const hasStream = !!streamUrl;

  return (
    <div className="rounded-2xl bg-surface p-3 shadow-sm border border-slate-200">
      <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-gradient-to-br from-slate-700 to-slate-900">
        {hasStream && (
          <MjpegStream
            src={streamUrl!}
            alt={`Live feed - ${name}`}
            className="absolute inset-0 h-full w-full object-contain"
          />
        )}
        <span
          className={`absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold text-white ${online ? "bg-red-500" : "bg-slate-500"}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />{" "}
          {online ? "LIVE" : "OFFLINE"}
        </span>
        <span className="absolute left-1/2 -translate-x-1/2 top-3 z-10 rounded bg-black/40 px-2 py-0.5 text-[10px] font-semibold text-white/90">
          {name} - {cam}
        </span>
        <span className="absolute right-3 top-3 z-10 rounded bg-brand-navy/80 px-2 py-0.5 text-[10px] font-bold text-white">
          {occupancyPct}% Occupancy
        </span>
        <span className="absolute right-3 top-10 z-10 rounded bg-brand-gold px-2 py-0.5 text-[10px] font-bold text-white">
          {vehicles} Vehicles
        </span>
        {!hasStream && (
          <ScanLine
            size={34}
            className="absolute inset-0 m-auto text-white/10"
          />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-2 pt-3 pb-1 text-[11px] font-semibold text-ink-muted">
        <span className="flex items-center gap-1.5">
          <HeartPulse
            size={13}
            className={online ? "text-green-500" : "text-slate-400"}
          />{" "}
          Camera Health: {online ? "Online" : "Offline"}
        </span>
        <span className="flex items-center gap-1.5">
          <Circle size={9} className="fill-red-500 text-red-500" /> Recording:
          Active
        </span>
        <span className="flex items-center gap-1.5">
          <RefreshCw size={13} /> Last Sync: {lastSync}
        </span>
      </div>
    </div>
  );
}
