"use client";
import { Clock, Sheet } from "lucide-react";
import { useZones } from "@/lib/use-zones";
import { useOccupancyTrend } from "@/lib/use-occupancy-trend";
import { zoneTotals, deriveSystemHealth } from "@/lib/admin-view";
import type { ReportStat } from "@/lib/admin-view";
import ReportStatCard from "@/components/admin/reports/ReportStatCard";
import OccupancyTrendsChart from "@/components/admin/reports/OccupancyTrendsChart";
import SystemStatusCard from "@/components/admin/reports/SystemStatusCard";
import BusiestZoneCard from "@/components/admin/reports/BusiestZoneCard";
import ZoneBreakdown from "@/components/admin/reports/ZoneBreakdown";
import ActivityLogTable from "@/components/admin/reports/ActivityLogTable";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export default function AdminReportsPage() {
  const { zones } = useZones();
  const { points } = useOccupancyTrend();

  const { available, occupied, rate } = zoneTotals(zones);
  const health = deriveSystemHealth(zones);
  const busiest =
    [...zones].sort(
      (a, b) => b.summary.occupancy_rate - a.summary.occupancy_rate,
    )[0] ?? null;
  const peak = points.reduce((m, p) => (p.occupancy > m.occupancy ? p : m), {
    hour: "-",
    occupancy: -1,
  });

  const reportStats: ReportStat[] = [
    { label: "Avg. Occupancy Rate", value: `${rate}%`, icon: "rate" },
    {
      label: "Occupied Now",
      value: occupied.toLocaleString(),
      badge: "Active",
      icon: "sessions",
    },
    {
      label: "Available Now",
      value: available.toLocaleString(),
      icon: "vehicles",
    },
    {
      label: "Peak Hour",
      value: peak.occupancy >= 0 ? peak.hour : "-",
      badge: "From history",
      icon: "peak",
    },
  ];

  const onExport = () => {
    const token = localStorage.getItem("admin_token") || "";
    window.open(
      `${API_BASE_URL}/reports/export?token=${encodeURIComponent(token)}`,
      "_blank",
    );
  };

  return (
    <div className="p-6 md:p-7 flex flex-col gap-5 max-w-[1400px] mx-auto w-full">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-brand-navy">
            Parking Reports &amp; Analytics
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
            <Clock size={13} />
            Last device sync: {health.lastSync}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExport}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-navy px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-navy-deep transition-colors"
          >
            <Sheet size={15} /> Export CSV
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {reportStats.map((s) => (
          <ReportStatCard key={s.label} stat={s} />
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2">
          <OccupancyTrendsChart />
        </div>
        <div className="flex flex-col gap-5">
          <SystemStatusCard health={health} />
          <BusiestZoneCard zone={busiest} />
        </div>
      </section>

      <ZoneBreakdown zones={zones} />

      <ActivityLogTable />
    </div>
  );
}
