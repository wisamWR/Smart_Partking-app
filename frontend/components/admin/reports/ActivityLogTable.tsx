import { SlidersHorizontal, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { activityLog } from '@/lib/mock/reports';

const COLS = ['Vehicle ID', 'Entry Time', 'Exit Time', 'Duration', 'Zone', 'Status'];

export default function ActivityLogTable() {
  return (
    <div className="rounded-2xl bg-surface shadow-sm border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4">
        <h3 className="text-sm font-bold text-ink">Recent Activity Log</h3>
        <div className="flex items-center gap-2 text-ink-muted">
          <button type="button" aria-label="Filter" className="hover:text-ink">
            <SlidersHorizontal size={16} />
          </button>
          <button type="button" aria-label="Download" className="hover:text-ink">
            <Download size={16} />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-page text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              {COLS.map((c) => (
                <th key={c} className="px-5 py-3 whitespace-nowrap">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-sm">
            {activityLog.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-5 py-3.5 font-semibold text-ink whitespace-nowrap">{r.id}</td>
                <td className="px-5 py-3.5 text-ink-muted whitespace-nowrap">{r.entry}</td>
                <td className="px-5 py-3.5 text-ink-muted whitespace-nowrap">{r.exit}</td>
                <td className="px-5 py-3.5 text-ink-muted whitespace-nowrap">{r.duration}</td>
                <td className="px-5 py-3.5 text-ink-muted whitespace-nowrap">{r.zone}</td>
                <td className="px-5 py-3.5">
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                      r.status === 'Completed'
                        ? 'bg-green-50 text-green-600'
                        : 'bg-blue-50 text-blue-600'
                    }`}
                  >
                    {r.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100">
        <p className="text-xs text-ink-muted">Showing 5 of 1,240 records</p>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Previous" className="h-7 w-7 grid place-items-center rounded-md border border-slate-200 text-ink-muted hover:bg-slate-50">
            <ChevronLeft size={14} />
          </button>
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              type="button"
              className={`h-7 w-7 grid place-items-center rounded-md text-xs font-semibold ${
                n === 1 ? 'bg-brand-navy text-white' : 'border border-slate-200 text-ink-muted hover:bg-slate-50'
              }`}
            >
              {n}
            </button>
          ))}
          <button type="button" aria-label="Next" className="h-7 w-7 grid place-items-center rounded-md border border-slate-200 text-ink-muted hover:bg-slate-50">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
