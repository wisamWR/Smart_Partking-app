import { Zone, ZoneSummary, DemandLevel, Slot, AvailabilityLevel } from '@/types/parking';

export function summarize(zone: Zone): ZoneSummary {
  const available = zone.slots.filter((s) => s.status === 'available').length;
  const occupied = zone.slots.filter((s) => s.status === 'occupied').length;
  const reserved = zone.slots.filter((s) => s.status === 'reserved').length;
  const total = zone.slots.length;
  // Occupancy is measured against physical capacity (the design shows 18/60 = 30%).
  // In phase-1 mock data capacity equals slots.length, so total and capacity agree.
  const occupancyRate = zone.capacity > 0 ? Math.round((occupied / zone.capacity) * 100) : 0;
  return { available, occupied, reserved, total, capacity: zone.capacity, occupancyRate };
}

// Demand bands: low = 0–39, moderate = 40–75, high = 76–100.
export function demandLevel(occupancyRate: number): DemandLevel {
  if (occupancyRate < 40) return 'low';
  if (occupancyRate <= 75) return 'moderate';
  return 'high';
}

// Map availability bands by open-slot count. Offline overrides everything.
export function availabilityLevel(openCount: number, online: boolean): AvailabilityLevel {
  if (!online) return 'offline';
  if (openCount > 20) return 'high';
  if (openCount >= 5) return 'medium';
  return 'critical';
}

// Tailwind classes per availability level (dot, status text, card underline).
export const AVAILABILITY_STYLES: Record<AvailabilityLevel, { dot: string; text: string; underline: string }> = {
  high:     { dot: 'bg-green-500',  text: 'text-green-600',  underline: 'bg-green-500' },
  medium:   { dot: 'bg-brand-gold', text: 'text-brand-gold', underline: 'bg-brand-gold' },
  critical: { dot: 'bg-red-500',    text: 'text-red-500',    underline: 'bg-red-500' },
  offline:  { dot: 'bg-slate-400',  text: 'text-slate-400',  underline: 'bg-slate-300' },
};

const CARS = ['/mobil1.svg', '/mobil2.svg', '/mobil3.svg', '/mobil4.svg'];

export function carForSlot(slot: Slot): string {
  // deterministic pick from slot id for visual variety
  let h = 0;
  for (const ch of slot.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return CARS[h % CARS.length];
}
