'use client';
import { useReportHistory } from '@/lib/use-report-history';

const COLS = ['Slot', 'Status', 'Time'];

function fmt(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export default function ActivityLogTable() {
  const { logs, loading, error } = useReportHistory();

  return (
    <div className="rounded-2xl bg-surface shadow-sm border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4">
        <h3 className="text-sm font-bold text-ink">Recent Slot Transitions</h3>
      </div>

      {loading && <p className="px-5 pb-4 text-xs text-ink-muted">Loading…</p>}
      {error && <p className="px-5 pb-4 text-xs text-red-500">{error}</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-page text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              {COLS.map((c) => (
                <th key={c} className="px-5 py-3 whitespace-nowrap">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody className="text-sm">
            {logs.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-5 py-3.5 font-semibold text-ink whitespace-nowrap">{r.slot_id}</td>
                <td className="px-5 py-3.5">
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    r.status === 'occupied' ? 'bg-rose-50 text-rose-600' : 'bg-green-50 text-green-600'
                  }`}>
                    {r.status === 'occupied' ? 'Occupied' : 'Available'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-ink-muted whitespace-nowrap">{fmt(r.timestamp)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && !error && (
        <div className="px-5 py-4 border-t border-slate-100">
          <p className="text-xs text-ink-muted">Showing {logs.length} transitions</p>
        </div>
      )}
    </div>
  );
}
