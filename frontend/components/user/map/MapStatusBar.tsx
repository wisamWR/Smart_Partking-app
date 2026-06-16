import { RefreshCw, ShieldCheck } from 'lucide-react';

export default function MapStatusBar() {
  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[500] pointer-events-auto">
      <div className="flex items-center gap-4 rounded-full bg-slate-800 text-white text-xs px-5 py-2.5 shadow-lg">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
          Live Monitoring Active
        </span>
        <span className="h-4 w-px bg-white/20" />
        <span className="flex items-center gap-1.5">
          <RefreshCw size={13} />
          Sync 2s ago
        </span>
        <span className="h-4 w-px bg-white/20" />
        <span className="flex items-center gap-1.5">
          <ShieldCheck size={13} className="text-green-400" />
          System Health: 100%
        </span>
      </div>
    </div>
  );
}
