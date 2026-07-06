import { ScanEye, Activity, Clock } from 'lucide-react';
import type { SystemHealthVM } from '@/lib/admin-view';

const ICONS = [ScanEye, Activity, Clock];

export default function SystemHealth({ health }: { health: SystemHealthVM }) {
  return (
    <div className="rounded-2xl bg-brand-navy text-white p-5 shadow-sm h-full flex flex-col">
      <h3 className="text-sm font-bold mb-4">System Health</h3>

      <ul className="flex flex-col gap-4">
        {health.items.map((h, i) => {
          const Icon = ICONS[i] ?? Activity;
          return (
            <li key={h.label} className="flex items-center gap-3">
              <span className="inline-flex rounded-lg bg-white/10 p-2 text-white/80">
                <Icon size={16} />
              </span>
              <span className="flex-1 text-sm text-white/90">{h.label}</span>
              <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full text-white ${h.ok ? 'bg-green-500' : 'bg-amber-500'}`}>
                {h.status}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 pt-4 border-t border-white/10">
        <p className="text-xs text-white/60">Last device sync</p>
        <p className="text-sm font-semibold text-white/90">{health.lastSync}</p>
      </div>
    </div>
  );
}
