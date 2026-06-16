import { LogIn, LayoutGrid, Wifi } from 'lucide-react';
import { activityStream, ActivityEntry } from '@/lib/mock/monitoring';

const ICONS: Record<ActivityEntry['icon'], typeof LogIn> = {
  enter: LogIn,
  zone: LayoutGrid,
  camera: Wifi,
};

export default function ActivityStream() {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-brand-navy">Activity Stream</h3>
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
          Live
        </span>
      </div>

      <ul className="flex flex-col">
        {activityStream.map((a, i) => {
          const Icon = ICONS[a.icon];
          return (
            <li key={i} className="flex gap-3 py-3 border-b border-slate-100 last:border-0">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-ink-muted">
                <Icon size={15} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-ink">{a.title}</p>
                  <span className="text-[10px] text-ink-faint whitespace-nowrap">{a.time}</span>
                </div>
                <p className={`text-xs ${a.warn ? 'text-red-500' : 'text-ink-muted'}`}>{a.desc}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        className="mt-4 w-full rounded-lg border border-slate-200 py-2.5 text-xs font-semibold text-ink-muted hover:bg-slate-50 transition-colors"
      >
        View Full History
      </button>
    </div>
  );
}
