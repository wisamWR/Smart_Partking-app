import { ReactNode } from 'react';

interface Row {
  icon: ReactNode;
  text: string;
  strong?: boolean;
}

interface ContactInfoCardProps {
  icon: ReactNode;
  tone: 'blue' | 'gold' | 'gray';
  title: string;
  rows: Row[];
  highlighted?: boolean;
}

const TONE_CHIP: Record<ContactInfoCardProps['tone'], string> = {
  blue: 'bg-brand-navy/10 text-brand-navy',
  gold: 'bg-brand-gold text-white',
  gray: 'bg-slate-200 text-slate-600',
};

export default function ContactInfoCard({ icon, tone, title, rows, highlighted }: ContactInfoCardProps) {
  return (
    <div
      className={`rounded-2xl bg-surface p-5 shadow-sm border ${
        highlighted ? 'border-brand-gold' : 'border-slate-200'
      }`}
    >
      <span className={`inline-flex rounded-xl p-2.5 ${TONE_CHIP[tone]}`}>{icon}</span>
      <h3 className="mt-4 font-bold text-ink">{title}</h3>
      <ul className="mt-3 flex flex-col gap-2.5">
        {rows.map((r, i) => (
          <li key={i} className="flex items-center gap-2.5 text-sm text-ink-muted">
            <span className="text-ink-faint shrink-0">{r.icon}</span>
            <span className={r.strong ? 'font-bold text-ink' : ''}>{r.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
