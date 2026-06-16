const legendItems = [
  { label: 'Available', dotClass: 'bg-brand-navy' },
  { label: 'Occupied', dotClass: 'bg-status-occupied' },
  { label: 'Reserved', dotClass: 'bg-status-reserved' },
] as const;

export default function Legend() {
  return (
    <div className="flex items-center gap-4 text-xs text-ink-muted">
      {legendItems.map(({ label, dotClass }) => (
        <span key={label} className="flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
          {label}
        </span>
      ))}
    </div>
  );
}
