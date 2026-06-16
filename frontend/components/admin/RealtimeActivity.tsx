import { LogIn, LogOut } from 'lucide-react';
import { realtimeActivity } from '@/lib/mock/admin';

export default function RealtimeActivity() {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200 h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-brand-navy">Real-time Activity</h3>
        <button type="button" className="text-xs font-semibold text-brand-navy hover:underline">
          View All Logs
        </button>
      </div>

      <ul className="flex flex-col">
        {realtimeActivity.map((a, i) => {
          const isIn = a.dir === 'in';
          return (
            <li
              key={i}
              className="flex items-center gap-3 py-3 border-b border-slate-100 last:border-0"
            >
              <span
                className={`inline-flex rounded-lg p-2 ${
                  isIn ? 'bg-green-50 text-green-600' : 'bg-rose-50 text-rose-500'
                }`}
              >
                {isIn ? <LogIn size={16} /> : <LogOut size={16} />}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-ink">
                  Vehicle <span className="font-bold">{a.plate}</span> {a.action}
                </p>
                <p className="text-xs text-ink-faint">Today • {a.time}</p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-ink-muted whitespace-nowrap">
                {a.tag}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
