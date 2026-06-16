const ITEMS = [
  { label: 'High (>20)', dot: 'bg-green-500' },
  { label: 'Medium (5-20)', dot: 'bg-brand-gold' },
  { label: 'Critical (<5)', dot: 'bg-red-500' },
  { label: 'No Signal', dot: 'bg-slate-400' },
];

export default function AvailabilityLegend() {
  return (
    <div className="absolute left-4 bottom-4 z-[500] rounded-2xl bg-surface/95 backdrop-blur shadow-lg border border-slate-100 p-4 pointer-events-auto">
      <p className="text-[10px] font-bold uppercase tracking-wide text-ink-muted mb-2">Availability</p>
      <ul className="flex flex-col gap-1.5">
        {ITEMS.map((i) => (
          <li key={i.label} className="flex items-center gap-2 text-xs text-ink">
            <span className={`h-2.5 w-2.5 rounded-full ${i.dot}`} />
            {i.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
