import { AlertTriangle, CircleAlert, Info } from 'lucide-react';
import { criticalAlerts } from '@/lib/mock/monitoring';

export default function CriticalAlerts() {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <h3 className="flex items-center gap-2 text-sm font-bold text-red-500 mb-4">
        <AlertTriangle size={16} />
        Critical Alerts
      </h3>
      <div className="flex flex-col gap-3">
        {criticalAlerts.map((a) =>
          a.type === 'danger' ? (
            <div key={a.title} className="rounded-lg bg-red-50 border-l-4 border-red-500 p-3">
              <p className="flex items-center gap-1.5 text-sm font-bold text-red-600">
                <CircleAlert size={14} />
                {a.title}
              </p>
              <p className="mt-0.5 text-xs text-red-500/80">{a.desc}</p>
            </div>
          ) : (
            <div key={a.title} className="rounded-lg bg-brand-gold p-3">
              <p className="flex items-center gap-1.5 text-sm font-bold text-white">
                <Info size={14} />
                {a.title}
              </p>
              <p className="mt-0.5 text-xs text-white/85">{a.desc}</p>
            </div>
          ),
        )}
      </div>
    </div>
  );
}
