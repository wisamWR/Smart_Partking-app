import type { ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';

/** Amber box for anything that needs attention. Red is not used here: on every page red means "occupied". */
export default function Warning({
  title, children, id, role = 'status',
}: { title: string; children: ReactNode; id?: string; role?: 'status' | 'alert' }) {
  return (
    <div id={id} role={role} className="flex gap-3 rounded-[10px] bg-state-warning-bg px-3.5 py-3">
      <TriangleAlert size={24} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-state-warning" />
      <div className="flex flex-col gap-0.5">
        <strong className="text-[15px]/[22px] font-bold text-state-warning">{title}</strong>
        <span className="text-body-sm text-ink-body">{children}</span>
      </div>
    </div>
  );
}
