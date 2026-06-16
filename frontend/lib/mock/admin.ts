// Dummy data for the admin dashboard (phase 1 — replaced by real backend in phase 2).

export interface AdminStat {
  key: string;
  label: string;
  value: string;
  delta?: string;
  deltaUp?: boolean;
  badge?: string;
  icon: 'parking' | 'check' | 'car' | 'signal';
}

export const adminStats: AdminStat[] = [
  { key: 'total', label: 'Total Slots', value: '1,200', delta: '+2%', deltaUp: true, icon: 'parking' },
  { key: 'available', label: 'Available', value: '450', delta: '+5%', deltaUp: true, icon: 'check' },
  { key: 'occupied', label: 'Occupied', value: '750', delta: '+12%', deltaUp: true, icon: 'car' },
  { key: 'vehicles', label: 'Active Vehicles', value: '680', badge: 'Real-time', icon: 'signal' },
];

export const occupancyTrend = [
  { h: '06:00', v: 30 },
  { h: '09:00', v: 55 },
  { h: '12:00', v: 78 },
  { h: '15:00', v: 60 },
  { h: '18:00', v: 72 },
  { h: '21:00', v: 38 },
];

export type BarColor = 'red' | 'navy' | 'gold';
export interface ZoneOverviewItem {
  name: string;
  pct: number;
  color: BarColor;
}

export const zoneOverview: ZoneOverviewItem[] = [
  { name: 'Gate 1', pct: 88, color: 'red' },
  { name: 'Building A', pct: 45, color: 'navy' },
  { name: 'Computer Science', pct: 92, color: 'red' },
  { name: 'Engineering', pct: 64, color: 'gold' },
  { name: 'Library', pct: 30, color: 'navy' },
];

export interface ActivityItem {
  plate: string;
  action: string;
  dir: 'in' | 'out';
  time: string;
  tag: string;
}

export const realtimeActivity: ActivityItem[] = [
  { plate: 'ABC-1234', action: 'entered Gate 1', dir: 'in', time: '2 mins ago', tag: 'Staff Access' },
  { plate: 'XYZ-9876', action: 'exited Zone B', dir: 'out', time: '5 mins ago', tag: 'General' },
  { plate: 'D-202-CS', action: 'entered Gate 2', dir: 'in', time: '12 mins ago', tag: 'Student' },
];

export interface HealthItem {
  label: string;
  status: string;
  icon: 'ai' | 'cctv' | 'server';
}

export const systemHealth: HealthItem[] = [
  { label: 'AI Detection', status: 'Active', icon: 'ai' },
  { label: 'CCTV Network', status: '98% Live', icon: 'cctv' },
  { label: 'Main Server', status: 'Stable', icon: 'server' },
];

export const adminMeta = {
  busiestArea: 'CS Building',
  currentRate: '62.5%',
  lastMaintenance: '04:00 AM',
};
