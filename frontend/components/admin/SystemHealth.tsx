import { ScanEye, Cctv, Server } from 'lucide-react';
import { systemHealth, adminMeta, HealthItem } from '@/lib/mock/admin';

const ICONS: Record<HealthItem['icon'], typeof ScanEye> = {
  ai: ScanEye,
  cctv: Cctv,
  server: Server,
};

export default function SystemHealth() {
  return (
    <div className="rounded-2xl bg-brand-navy text-white p-5 shadow-sm h-full flex flex-col">
      <h3 className="text-sm font-bold mb-4">System Health</h3>

      <ul className="flex flex-col gap-4">
        {systemHealth.map((h) => {
          const Icon = ICONS[h.icon];
          return (
            <li key={h.label} className="flex items-center gap-3">
              <span className="inline-flex rounded-lg bg-white/10 p-2 text-white/80">
                <Icon size={16} />
              </span>
              <span className="flex-1 text-sm text-white/90">{h.label}</span>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-green-500 text-white">
                {h.status}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 pt-4 border-t border-white/10">
        <p className="text-xs text-white/60">Last maintenance check:</p>
        <p className="text-sm font-semibold text-white/90 mb-3">{adminMeta.lastMaintenance}</p>
        <button
          type="button"
          className="w-full rounded-lg bg-white text-brand-navy text-sm font-semibold py-2.5 hover:bg-white/90 transition-colors"
        >
          Run Diagnostics
        </button>
      </div>
    </div>
  );
}
