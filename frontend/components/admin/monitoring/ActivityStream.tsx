'use client';
import { LogIn, LogOut } from 'lucide-react';
import { useReportHistory } from '@/lib/use-report-history';
import { relTime } from '@/lib/admin-view';

export default function ActivityStream() {
  const { logs, loading, error } = useReportHistory();
  const rows = logs.slice(0, 10);

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-brand-navy">Activity Stream</h3>
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
          Live
        </span>
      </div>

      {loading && <p className="text-xs text-ink-muted">Loading…</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
      {!loading && !error && rows.length === 0 && (
        <p className="text-xs text-ink-muted">No activity recorded yet.</p>
      )}

      <ul className="flex flex-col">
        {rows.map((a) => {
          const occupied = a.status === 'occupied';
          return (
            <li key={a.id} className="flex gap-3 py-3 border-b border-slate-100 last:border-0">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-ink-muted">
                {occupied ? <LogIn size={15} /> : <LogOut size={15} />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-ink">Slot {a.slot_id} {occupied ? 'occupied' : 'freed'}</p>
                  <span className="text-[10px] text-ink-faint whitespace-nowrap">{relTime(a.timestamp)}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
