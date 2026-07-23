import React from "react";

interface SummaryCardProps {
  label: string;
  value: string;
  unit?: string;
  icon: React.ReactNode;
  barColor: "navy" | "gray" | "gold";
  barPercent: number;
  badge?: { text: string; tone: "low" | "moderate" | "high" };
}

const barColorClass: Record<SummaryCardProps["barColor"], string> = {
  navy: "bg-brand-navy",
  gray: "bg-status-occupied",
  gold: "bg-brand-gold",
};

const badgeClass: Record<
  NonNullable<SummaryCardProps["badge"]>["tone"],
  string
> = {
  // bg-demand-low/10 uses color-mix in Tailwind v4 - works with hex tokens.
  low: "bg-demand-low/10 text-demand-low",
  moderate: "bg-brand-gold/10 text-brand-gold",
  high: "bg-demand-low text-white",
};

export default function SummaryCard({
  label,
  value,
  unit,
  icon,
  barColor,
  barPercent,
  badge,
}: SummaryCardProps) {
  const clampedPercent = Math.min(Math.max(barPercent, 0), 100);

  return (
    <div className="bg-surface rounded-2xl border border-slate-200 p-5 shadow-sm">
      {/* Top row: label + icon chip */}
      <div className="flex justify-between items-start">
        <span className="text-xs font-semibold tracking-wide uppercase text-ink-muted">
          {label}
        </span>
        <span className="rounded-lg bg-slate-100 p-2 text-ink-muted leading-none">
          {icon}
        </span>
      </div>

      {/* Value row */}
      <div className="mt-3 flex items-baseline gap-2 flex-wrap">
        <span className="text-3xl font-bold text-ink leading-none">
          {value}
        </span>
        {unit && <span className="text-sm text-ink-muted">{unit}</span>}
        {badge && (
          <span
            className={[
              "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ml-auto",
              badgeClass[badge.tone],
            ].join(" ")}
          >
            {badge.text}
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full rounded-full bg-slate-100 mt-4 overflow-hidden">
        <div
          className={[
            "h-full rounded-full transition-all duration-500",
            barColorClass[barColor],
          ].join(" ")}
          style={{ width: `${clampedPercent}%` }}
        />
      </div>
    </div>
  );
}
