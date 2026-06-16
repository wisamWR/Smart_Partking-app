import React, { useState } from 'react';

interface ChartDataPoint {
  hour: string;
  occupancy: number;
}

interface OccupancyChartProps {
  data: ChartDataPoint[];
}

export default function OccupancyChart({ data }: OccupancyChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-slate-500 font-bold uppercase tracking-wider">
        Tidak ada data analitik
      </div>
    );
  }

  // Dimension settings
  const width = 600;
  const height = 240;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Max value is 100 (percentage)
  const maxVal = 100;

  // Calculate coordinates
  const points = data.map((dp, idx) => {
    const x = paddingLeft + (idx / (data.length - 1)) * chartWidth;
    const y = paddingTop + chartHeight - (dp.occupancy / maxVal) * chartHeight;
    return { x, y, ...dp };
  });

  // Create SVG path string for the line
  const linePath = points.reduce((path, p, idx) => {
    return idx === 0 ? `M ${p.x} ${p.y}` : `${path} L ${p.x} ${p.y}`;
  }, '');

  // Create SVG path string for the closed area fill
  const areaPath = points.length > 0 
    ? `${linePath} L ${points[points.length - 1].x} ${paddingTop + chartHeight} L ${points[0].x} ${paddingTop + chartHeight} Z`
    : '';

  return (
    <div className="w-full relative bg-slate-900/50 backdrop-blur-md border border-slate-800/80 rounded-2xl p-6 shadow-xl transition-all duration-300 hover:border-slate-700/60 select-none">
      <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4">
        Fluktuasi Okupansi Harian (%)
      </h3>

      <div className="w-full overflow-x-auto overflow-y-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[500px] h-64 overflow-visible">
          <defs>
            {/* Indigo Glowing Area Gradient */}
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
            </linearGradient>
            
            {/* Filter for glowing line shadow */}
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#6366f1" floodOpacity="0.5" />
            </filter>
          </defs>

          {/* Grid lines (horizontal) */}
          {[0, 25, 50, 75, 100].map((val) => {
            const y = paddingTop + chartHeight - (val / 100) * chartHeight;
            return (
              <g key={val}>
                <line 
                  x1={paddingLeft} 
                  y1={y} 
                  x2={width - paddingRight} 
                  y2={y} 
                  className="stroke-slate-800/60" 
                  strokeWidth={1}
                  strokeDasharray={val === 0 || val === 100 ? '0' : '4 4'}
                />
                <text 
                  x={paddingLeft - 10} 
                  y={y + 4} 
                  className="fill-slate-500 text-[10px] font-bold text-right"
                  textAnchor="end"
                >
                  {val}%
                </text>
              </g>
            );
          })}

          {/* Glowing Area Fill */}
          <path d={areaPath} fill="url(#areaGrad)" className="transition-all duration-500" />

          {/* Stroke Line */}
          <path 
            d={linePath} 
            fill="none" 
            className="stroke-indigo-500 transition-all duration-500" 
            strokeWidth={3} 
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#glow)"
          />

          {/* X Axis Labels */}
          {points.map((p, idx) => (
            <text 
              key={idx} 
              x={p.x} 
              y={paddingTop + chartHeight + 18} 
              className="fill-slate-500 text-[10px] font-bold"
              textAnchor="middle"
            >
              {p.hour}
            </text>
          ))}

          {/* Interactive Node Circles */}
          {points.map((p, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <g key={idx}>
                {/* Bigger invisible trigger circle for easy hover */}
                <circle 
                  cx={p.x} 
                  cy={p.y} 
                  r={15} 
                  fill="transparent" 
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />
                {/* Glowing center dot */}
                <circle 
                  cx={p.x} 
                  cy={p.y} 
                  r={isHovered ? 6 : 4} 
                  className={`fill-indigo-400 stroke-slate-900 transition-all duration-200 pointer-events-none`}
                  strokeWidth={isHovered ? 3 : 2}
                  filter={isHovered ? 'url(#glow)' : ''}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Floating Dynamic Tooltip Card */}
      {hoveredIndex !== null && (
        <div 
          className="absolute z-20 bg-slate-950/90 border border-slate-700/60 rounded-xl p-3 shadow-2xl flex flex-col pointer-events-none transition-all duration-200 animate-in fade-in zoom-in-95 duration-100"
          style={{
            left: `${Math.min(
              Math.max(
                (hoveredIndex / (data.length - 1)) * 85 + 5, 
                10
              ), 
              80
            )}%`,
            bottom: '75px'
          }}
        >
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            Waktu: {data[hoveredIndex].hour}
          </span>
          <span className="text-sm font-black text-indigo-400 mt-1">
            Okupansi: {data[hoveredIndex].occupancy}%
          </span>
        </div>
      )}
    </div>
  );
}
