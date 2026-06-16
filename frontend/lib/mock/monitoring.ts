// Dummy data for the admin Live Monitoring page (phase 1).

export type CamTone = 'navy' | 'red' | 'green' | 'gray';
export interface Camera {
  slug: string;
  name: string;
  cam: string;
  metric: string;
  value: string;
  valueLabel: string;
  tone: CamTone;
  status: 'live' | 'offline';
}

export const cameras: Camera[] = [
  { slug: 'main-entrance', name: 'Main Entrance', cam: 'Gate 1', metric: '82 Vehicles Today', value: '82%', valueLabel: 'Flow Rate', tone: 'navy', status: 'live' },
  { slug: 'admin-block', name: 'Admin Block', cam: 'Building A', metric: 'Vehicles: 24', value: '76%', valueLabel: 'Occupancy', tone: 'navy', status: 'live' },
  { slug: 'tech-hub', name: 'Tech Hub', cam: 'CS Wing', metric: 'Vehicles: 58', value: '94%', valueLabel: 'Occupancy', tone: 'red', status: 'live' },
  { slug: 'faculty-lot', name: 'Faculty Lot', cam: 'Lot D', metric: 'Reconnecting...', value: '--', valueLabel: 'N/A', tone: 'gray', status: 'offline' },
  { slug: 'central-library', name: 'Central Library', cam: 'Library', metric: 'Vehicles: 12', value: '34%', valueLabel: 'Available', tone: 'green', status: 'live' },
];

export function getCamera(slug: string): Camera | undefined {
  return cameras.find((c) => c.slug === slug);
}

// CCTV detail (dummy, shared across cameras for phase 1)
export const camDetail = {
  occupancyPct: 87,
  vehicles: 42,
  capacityUsed: 58,
  capacityTotal: 70,
  available: 12,
  occupied: 58,
  health: '100%',
  latency: '42ms',
  recording: 'Active',
  lastSync: '2s ago',
};

export interface TopoDot {
  x: number;
  y: number;
  occupied: boolean;
}

export const camTopoDots: TopoDot[] = [
  { x: 18, y: 16, occupied: true },
  { x: 38, y: 14, occupied: true },
  { x: 50, y: 16, occupied: false },
  { x: 66, y: 14, occupied: true },
  { x: 84, y: 16, occupied: true },
  { x: 14, y: 84, occupied: false },
  { x: 86, y: 82, occupied: true },
];

export interface AIActivity {
  icon: 'enter' | 'slot' | 'ok';
  title: string;
  meta: string;
}

export const aiActivity: AIActivity[] = [
  { icon: 'enter', title: 'White Sedan Entered', meta: 'H-1234-XYZ • 12:44:02' },
  { icon: 'slot', title: 'Slot A12 Occupied', meta: 'Duration tracking started • 12:43:55' },
  { icon: 'ok', title: 'AI Status: Healthy', meta: 'Neural processing optimal • 12:40:00' },
];

export interface TopoSlot {
  id: string;
  occupied: boolean;
}

export const topology = {
  zone: 'Zone B - Main Academic Plaza',
  rowA: [
    { id: 'A1', occupied: true },
    { id: 'A2', occupied: false },
    { id: 'A3', occupied: true },
    { id: 'A4', occupied: true },
    { id: 'A5', occupied: false },
    { id: 'A6', occupied: false },
    { id: 'A7', occupied: true },
    { id: 'A8', occupied: true },
  ] as TopoSlot[],
  rowB: [
    { id: 'B1', occupied: false },
    { id: 'B2', occupied: true },
    { id: 'B3', occupied: false },
    { id: 'B4', occupied: false },
    { id: 'B5', occupied: true },
    { id: 'B6', occupied: false },
    { id: 'B7', occupied: false },
    { id: 'B8', occupied: true },
  ] as TopoSlot[],
};

export interface Alert {
  type: 'danger' | 'warning';
  title: string;
  desc: string;
}

export const criticalAlerts: Alert[] = [
  { type: 'danger', title: 'CS Building Full', desc: 'Rerouting traffic to Central Lot...' },
  { type: 'warning', title: 'Maintenance Scheduled', desc: 'Gate 3 sensors at 22:00 tonight.' },
];

export interface ActivityEntry {
  icon: 'enter' | 'zone' | 'camera';
  title: string;
  time: string;
  desc: string;
  warn?: boolean;
}

export const activityStream: ActivityEntry[] = [
  { icon: 'enter', title: 'Vehicle ABC-1234', time: '2m ago', desc: 'Entered Gate 1. VIP Permit detected.' },
  { icon: 'zone', title: 'Zone B Occupancy', time: '5m ago', desc: 'Reached 90% capacity. Alert sent.', warn: true },
  { icon: 'camera', title: 'Camera Eng-1', time: '12m ago', desc: 'Connection re-established successfully.' },
];
