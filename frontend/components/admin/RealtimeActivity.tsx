'use client';
import { LogIn, LogOut } from 'lucide-react';
import { useReportHistory } from '@/lib/use-report-history';
import { relTime } from '@/lib/admin-view';

export default function RealtimeActivity() {
  const { logs, loading, error } = useReportHistory();
  const rows = logs.slice(0, 8);

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200 h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-brand-navy">Recent Slot Activity</h3>
      </div>

      {loading && <p className="text-xs text-ink-muted">Loading…</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
      {!loading && !error && rows.length === 0 && (
        <p className="text-xs text-ink-muted">No slot activity recorded yet.</p>
      )}

      <ul className="flex flex-col">
        {rows.map((a) => {
          const occupied = a.status === 'occupied';
          return (
            <li key={a.id} className="flex items-center gap-3 py-3 border-b border-slate-100 last:border-0">
              <span className={`inline-flex rounded-lg p-2 ${occupied ? 'bg-rose-50 text-rose-500' : 'bg-green-50 text-green-600'}`}>
                {occupied ? <LogIn size={16} /> : <LogOut size={16} />}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-ink">
                  Slot <span className="font-bold">{a.slot_id}</span> {occupied ? 'occupied' : 'freed'}
                </p>
                <p className="text-xs text-ink-faint">{relTime(a.timestamp)}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
