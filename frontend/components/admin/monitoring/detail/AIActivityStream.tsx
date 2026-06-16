import { LogIn, Car, CheckCircle2 } from 'lucide-react';
import { aiActivity, AIActivity } from '@/lib/mock/monitoring';

const ICONS: Record<AIActivity['icon'], typeof LogIn> = {
  enter: LogIn,
  slot: Car,
  ok: CheckCircle2,
};

const TONE: Record<AIActivity['icon'], string> = {
  enter: 'bg-blue-50 text-blue-600',
  slot: 'bg-brand-gold/15 text-brand-gold',
  ok: 'bg-green-50 text-green-600',
};

export default function AIActivityStream() {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <h3 className="text-base font-bold text-ink mb-4">AI Activity Stream</h3>
      <ul className="flex flex-col gap-4">
        {aiActivity.map((a, i) => {
          const Icon = ICONS[a.icon];
          return (
            <li key={i} className="flex gap-3">
              <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONE[a.icon]}`}>
                <Icon size={15} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink">{a.title}</p>
                <p className="text-xs text-ink-muted">{a.meta}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
