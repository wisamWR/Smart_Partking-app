import { Cpu, Activity, Clock } from 'lucide-react';
import type { SystemHealthVM } from '@/lib/admin-view';

const ICONS = [Cpu, Activity, Clock];

export default function SystemStatusCard({ health }: { health: SystemHealthVM }) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <h3 className="text-sm font-bold text-brand-navy mb-4">System Status</h3>
      <ul className="flex flex-col gap-3">
        {health.items.map((s, i) => {
          const Icon = ICONS[i] ?? Activity;
          return (
            <li key={s.label} className="flex items-center gap-3 rounded-lg bg-page px-3 py-2.5">
              <Icon size={16} className="text-ink-muted" />
              <span className="flex-1 text-sm text-ink">{s.label}</span>
              <span className={`flex items-center gap-1.5 text-xs font-bold ${s.ok ? 'text-green-600' : 'text-amber-600'}`}>
                <span className={`h-2 w-2 rounded-full ${s.ok ? 'bg-green-500' : 'bg-amber-500'}`} />
                {s.status}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
