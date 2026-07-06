import { LogIn, Car, CheckCircle2 } from 'lucide-react';
import type { ActivityEvent } from '@/types/parking';

const ICON_FOR = (t: ActivityEvent['type']) =>
  t === 'slot_occupied' ? Car : t === 'slot_freed' ? LogIn : CheckCircle2;
const TONE_FOR = (t: ActivityEvent['type']) =>
  t === 'slot_occupied' ? 'bg-brand-gold/15 text-brand-gold'
  : t === 'slot_freed' ? 'bg-blue-50 text-blue-600'
  : 'bg-green-50 text-green-600';

export default function AIActivityStream({ events }: { events: ActivityEvent[] }) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <h3 className="text-base font-bold text-ink mb-4">AI Activity Stream</h3>
      {events.length === 0 ? (
        <p className="text-xs text-ink-muted">No recent activity.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {events.map((e, i) => {
            const Icon = ICON_FOR(e.type);
            return (
              <li key={i} className="flex gap-3">
                <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONE_FOR(e.type)}`}>
                  <Icon size={15} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink">{e.message}</p>
                  <p className="text-xs text-ink-muted">{new Date(e.timestamp).toLocaleTimeString()}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
