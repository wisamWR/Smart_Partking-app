import { ScanEye, Database, Server } from 'lucide-react';
import { reportSystemStatus, SystemStatusItem } from '@/lib/mock/reports';

const ICONS: Record<SystemStatusItem['icon'], typeof ScanEye> = {
  ai: ScanEye,
  db: Database,
  server: Server,
};

const DOT: Record<SystemStatusItem['tone'], string> = {
  green: 'bg-green-500',
  gold: 'bg-brand-gold',
};

const TEXT: Record<SystemStatusItem['tone'], string> = {
  green: 'text-green-600',
  gold: 'text-brand-gold',
};

export default function SystemStatusCard() {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <h3 className="text-sm font-bold text-brand-navy mb-4">System Status</h3>
      <ul className="flex flex-col gap-3">
        {reportSystemStatus.map((s) => {
          const Icon = ICONS[s.icon];
          return (
            <li key={s.label} className="flex items-center gap-3 rounded-lg bg-page px-3 py-2.5">
              <Icon size={16} className="text-ink-muted" />
              <span className="flex-1 text-sm text-ink">{s.label}</span>
              <span className={`flex items-center gap-1.5 text-xs font-bold ${TEXT[s.tone]}`}>
                <span className={`h-2 w-2 rounded-full ${DOT[s.tone]}`} />
                {s.status}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
