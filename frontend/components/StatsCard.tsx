import React from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: 'blue' | 'emerald' | 'rose' | 'amber';
  subtext?: string;
  progress?: number; // Optional percentage (0 to 100) to render a modern visual bar
}

export default function StatsCard({ title, value, icon, color, subtext, progress }: StatsCardProps) {
  const colorMap = {
    blue: {
      text: 'text-blue-400',
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/20',
      glow: 'shadow-[0_0_15px_rgba(59,130,246,0.1)]',
      progressBg: 'bg-blue-500',
    },
    emerald: {
      text: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/20',
      glow: 'shadow-[0_0_15px_rgba(16,185,129,0.1)]',
      progressBg: 'bg-emerald-500',
    },
    rose: {
      text: 'text-rose-400',
      bg: 'bg-rose-500/10',
      border: 'border-rose-500/20',
      glow: 'shadow-[0_0_15px_rgba(244,63,94,0.1)]',
      progressBg: 'bg-rose-500',
    },
    amber: {
      text: 'text-amber-400',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/20',
      glow: 'shadow-[0_0_15px_rgba(245,158,11,0.1)]',
      progressBg: 'bg-amber-500',
    },
  };

  const currentTheme = colorMap[color];

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-slate-900/50 backdrop-blur-md border border-slate-800/80 p-6 ${currentTheme.glow} transition-all duration-300 hover:scale-[1.02] hover:border-slate-700/60`}>
      {/* Decorative gradient overlay */}
      <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full blur-3xl opacity-20 ${currentTheme.bg}`} />

      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-400 uppercase tracking-wider">{title}</p>
          <h3 className="mt-2 text-3xl font-extrabold text-slate-100 tracking-tight">{value}</h3>
        </div>
        <div className={`rounded-xl p-3 border ${currentTheme.bg} ${currentTheme.border} ${currentTheme.text}`}>
          {icon}
        </div>
      </div>

      {progress !== undefined && (
        <div className="mt-4">
          <div className="flex justify-between text-xs font-semibold text-slate-400 mb-1">
            <span>Rasio Okupansi</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
            <div 
              className={`h-full ${currentTheme.progressBg} rounded-full transition-all duration-1000 ease-out`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {subtext && !progress && (
        <p className="mt-3 text-xs font-medium text-slate-400 flex items-center">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-indigo-500 mr-2" />
          {subtext}
        </p>
      )}
    </div>
  );
}
