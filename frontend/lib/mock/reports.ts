// Dummy data for the admin Reports & Analytics page (phase 1).

export interface ReportStat {
  label: string;
  value: string;
  delta?: string;
  up?: boolean;
  badge?: string;
  icon: 'vehicles' | 'rate' | 'peak' | 'sessions';
}

export const reportStats: ReportStat[] = [
  { label: 'Total Vehicles Today', value: '1,240', delta: '+12%', up: true, icon: 'vehicles' },
  { label: 'Avg. Occupancy Rate', value: '68%', delta: '-2%', up: false, icon: 'rate' },
  { label: 'Peak Parking Hour', value: '10:00 AM', badge: 'Static', icon: 'peak' },
  { label: 'Total Active Sessions', value: '450', badge: 'Active', icon: 'sessions' },
];

export interface TrendBar {
  h: string;
  v: number; // 0-100
  peak?: boolean;
}

export const occupancyTrendBars: TrendBar[] = [
  { h: '06:00', v: 42 },
  { h: '08:00', v: 58 },
  { h: '10:00', v: 96, peak: true },
  { h: '12:00', v: 72 },
  { h: '14:00', v: 64 },
  { h: '16:00', v: 50 },
  { h: '18:00', v: 34 },
];

export type StatusTone = 'green' | 'gold';
export interface SystemStatusItem {
  label: string;
  status: string;
  tone: StatusTone;
  icon: 'ai' | 'db' | 'server';
}

export const reportSystemStatus: SystemStatusItem[] = [
  { label: 'AI Recognition', status: 'Active', tone: 'green', icon: 'ai' },
  { label: 'DB Sync Rate', status: '99.6%', tone: 'green', icon: 'db' },
  { label: 'Server Health', status: 'Optimal', tone: 'gold', icon: 'server' },
];

export const busiestZone = {
  name: 'Computer Science',
  occupancy: 92,
  avgDuration: '2h 15m',
  turnover: '4.2/day',
};

export type ZoneBarColor = 'navy' | 'red';
export interface ZoneBreakdownItem {
  name: string;
  area: string;
  filled: number;
  total: number;
  pct: number;
  color: ZoneBarColor;
}

export const zoneBreakdown: ZoneBreakdownItem[] = [
  { name: 'Gate 1', area: 'Main Entrance', filled: 45, total: 60, pct: 75, color: 'navy' },
  { name: 'Building A', area: 'Rectorate', filled: 22, total: 40, pct: 65, color: 'navy' },
  { name: 'Comp Science', area: 'Faculty Wing', filled: 82, total: 100, pct: 92, color: 'red' },
  { name: 'Engineering', area: 'South Wing', filled: 30, total: 80, pct: 37, color: 'navy' },
  { name: 'Library', area: 'Public Zone', filled: 42, total: 50, pct: 84, color: 'navy' },
];

export type LogStatus = 'Completed' | 'Active';
export interface LogRow {
  id: string;
  entry: string;
  exit: string;
  duration: string;
  zone: string;
  status: LogStatus;
}

export const activityLog: LogRow[] = [
  { id: 'H 1234 ABC', entry: '08:12 AM', exit: '11:45 AM', duration: '3h 33m', zone: 'Gate 1', status: 'Completed' },
  { id: 'B 9999 XYZ', entry: '10:05 AM', exit: '--:--', duration: '4h 27m+', zone: 'Comp Science', status: 'Active' },
  { id: 'AD 4567 JK', entry: '11:30 AM', exit: '01:15 PM', duration: '1h 45m', zone: 'Library', status: 'Completed' },
  { id: 'K 8812 RR', entry: '12:20 PM', exit: '--:--', duration: '2h 12m+', zone: 'Engineering', status: 'Active' },
  { id: 'AB 1221 NM', entry: '01:45 PM', exit: '02:15 PM', duration: '30m', zone: 'Gate 1', status: 'Completed' },
];

export const reportFilters = ['Today (Oct 24, 2025)', 'All Parking Zones', 'All Occupancy Status'];
