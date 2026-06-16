import { occupancyTrend } from '@/lib/mock/admin';

const W = 600;
const H = 220;
const PADX = 30;
const PADY = 24;

export default function OccupancyTrendChart() {
  const data = occupancyTrend;
  const cw = W - PADX * 2;
  const ch = H - PADY * 2;
  const maxV = 100;

  const pts = data.map((d, i) => ({
    x: PADX + (i / (data.length - 1)) * cw,
    y: PADY + ch - (d.v / maxV) * ch,
    ...d,
  }));

  const line = pts.reduce((s, p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `${s} L ${p.x} ${p.y}`), '');
  const area = `${line} L ${pts[pts.length - 1].x} ${PADY + ch} L ${pts[0].x} ${PADY + ch} Z`;

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-brand-navy">Occupancy Throughout the Day</h3>
          <p className="text-xs text-ink-muted">Real-time usage trends across all campus zones</p>
        </div>
        <span className="text-xs font-semibold text-ink-muted border border-slate-200 rounded-lg px-3 py-1.5">
          Today ▾
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56">
        <defs>
          <linearGradient id="admGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#003f87" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#003f87" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path d={area} fill="url(#admGrad)" />
        <path d={line} fill="none" stroke="#003f87" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />

        {pts.map((p) => (
          <text key={p.h} x={p.x} y={H - 6} textAnchor="middle" className="fill-slate-400 text-[10px] font-semibold">
            {p.h}
          </text>
        ))}
      </svg>
    </div>
  );
}
