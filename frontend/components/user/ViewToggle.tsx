'use client';

export type ViewMode = 'schematic' | 'animated';

interface ViewToggleProps {
  mode: ViewMode;
  onChange: (m: ViewMode) => void;
}

const TABS: { label: string; value: ViewMode }[] = [
  { label: 'Schematic View', value: 'schematic' },
  { label: 'Animated View', value: 'animated' },
];

export default function ViewToggle({ mode, onChange }: ViewToggleProps) {
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-1">
      {TABS.map(({ label, value }) => {
        const active = mode === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(value)}
            className={[
              'text-xs font-semibold px-3 py-1.5 rounded-md transition-colors',
              active
                ? 'bg-surface text-brand-navy shadow-sm'
                : 'text-ink-muted hover:text-ink',
            ].join(' ')}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
