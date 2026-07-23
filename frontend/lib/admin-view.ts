import type { ZoneApi } from "@/types/parking";

// ---- presentational helpers ----
export type BarColor = "red" | "navy" | "gold";
export function barColor(pct: number): BarColor {
  if (pct >= 80) return "red";
  if (pct >= 60) return "gold";
  return "navy";
}

export function relTime(iso: string | null): string {
  if (!iso) return "never";
  const secs = Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 1000),
  );
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  return `${Math.floor(secs / 3600)}h ago`;
}

// ---- dashboard / reports view-models ----
export interface AdminStat {
  key: string;
  label: string;
  value: string;
  badge?: string;
  icon: "parking" | "check" | "car" | "signal";
  delta?: string;
  deltaUp?: boolean;
}

export interface ZoneOverviewItem {
  name: string;
  pct: number;
  color: BarColor;
}

export interface ReportStat {
  label: string;
  value: string;
  badge?: string;
  icon: "vehicles" | "rate" | "peak" | "sessions";
}

export type CamTone = "navy" | "red" | "green" | "gray";
export interface Camera {
  slug: string;
  name: string;
  cam: string;
  metric: string;
  value: string;
  valueLabel: string;
  tone: CamTone;
  status: "live" | "offline";
  streamUrl: string | null;
}

// ---- aggregate stats from zones ----
export interface ZoneTotals {
  total: number;
  available: number;
  occupied: number;
  rate: number;
  busiestName: string;
}
export function zoneTotals(zones: ZoneApi[]): ZoneTotals {
  const total = zones.reduce((a, z) => a + z.summary.total, 0);
  const available = zones.reduce((a, z) => a + z.summary.available, 0);
  const occupied = zones.reduce((a, z) => a + z.summary.occupied, 0);
  const rate = total > 0 ? Math.round((occupied / total) * 100) : 0;
  const busiest = [...zones].sort(
    (a, b) => b.summary.occupancy_rate - a.summary.occupancy_rate,
  )[0];
  return {
    total,
    available,
    occupied,
    rate,
    busiestName: busiest?.name ?? "-",
  };
}

// ---- system health (derived from device online/last_seen) ----
export interface HealthItem {
  label: string;
  status: string;
  ok: boolean;
}
export interface SystemHealthVM {
  items: HealthItem[];
  lastSync: string;
}
export function deriveSystemHealth(zones: ZoneApi[]): SystemHealthVM {
  const online = zones.filter((z) => z.online).length;
  const total = zones.length;
  const newest =
    zones
      .map((z) => z.last_seen)
      .filter((s): s is string => !!s)
      .sort()
      .at(-1) ?? null;
  return {
    items: [
      {
        label: "Edge Devices",
        status: `${online}/${total} online`,
        ok: online === total,
      },
      {
        label: "Data Pipeline",
        status: online > 0 ? "Active" : "No signal",
        ok: online > 0,
      },
      { label: "Last Update", status: relTime(newest), ok: !!newest },
    ],
    lastSync: relTime(newest),
  };
}

// ---- critical alerts (derived: full zone or offline device) ----
export interface AlertItem {
  severity: "danger" | "warning";
  title: string;
  desc: string;
}
export function deriveAlerts(zones: ZoneApi[]): AlertItem[] {
  const alerts: AlertItem[] = [];
  for (const z of zones) {
    if (!z.online) {
      alerts.push({
        severity: "warning",
        title: `${z.name} device offline`,
        desc: `No signal since ${relTime(z.last_seen)}.`,
      });
    } else if (z.summary.occupancy_rate >= 95) {
      alerts.push({
        severity: "danger",
        title: `${z.name} full`,
        desc: `${z.summary.occupied}/${z.summary.total} occupied (${Math.round(z.summary.occupancy_rate)}%).`,
      });
    }
  }
  return alerts;
}
