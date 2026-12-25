'use client';
import { useOccupancyTrend } from '@/lib/use-occupancy-trend';

const W = 600;
const H = 220;
const PADX = 30;
const PADY = 24;

export default function OccupancyTrendChart() {
  const { points, loading, error } = useOccupancyTrend();

  const body = () => {
    if (loading) return <p className="text-xs text-ink-muted">Loading trend…</p>;
    if (error) return <p className="text-xs text-red-500">{error}</p>;
    if (points.length < 2) {
      return (
        <p className="text-xs text-ink-muted">
          Collecting occupancy history… the trend appears once more data is recorded.
        </p>
      );
    }
    const cw = W - PADX * 2;
    const ch = H - PADY * 2;
    const maxV = 100;
    const pts = points.map((d, i) => ({
      x: PADX + (i / (points.length - 1)) * cw,
      y: PADY + ch - (d.occupancy / maxV) * ch,
      label: d.hour,
    }));
    const line = pts.reduce((s, p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `${s} L ${p.x} ${p.y}`), '');
    const area = `${line} L ${pts[pts.length - 1].x} ${PADY + ch} L ${pts[0].x} ${PADY + ch} Z`;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56">
        <defs>
          <linearGradient id="admGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-brand-700)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--color-brand-700)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#admGrad)" />
        <path d={line} fill="none" stroke="var(--color-brand-700)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p) => (
          <text key={p.label} x={p.x} y={H - 6} textAnchor="middle" className="fill-slate-400 text-[10px] font-semibold">
            {p.label}
          </text>
        ))}
      </svg>
    );
  };

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-brand-navy">Occupancy Throughout the Day</h3>
          <p className="text-xs text-ink-muted">Average occupancy per hour, from recorded history</p>
        </div>
      </div>
      <div className="min-h-56 flex items-center justify-center">{body()}</div>
    </div>
  );
}
