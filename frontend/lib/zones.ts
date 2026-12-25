import type { AvailabilityLevel, Slot, Zone, ZoneApi } from '@/types/parking';

export function toZone(z: ZoneApi): Zone {
  return {
    id: z.id,
    name: z.name,
    icon: z.icon ?? 'gate',
    block: z.block ?? '',
    capacity: z.capacity,
    slots: z.slots,
    rows: z.rows,
    lat: z.lat ?? undefined,
    lng: z.lng ?? undefined,
    online: z.online,
    lastSeen: z.last_seen,
    subArea: z.sub_area ?? undefined,
    openCount: z.summary.available,
  };
}

export function isFree(slot: Slot): boolean {
  return slot.status === 'available';
}

export function statusLabel(slot: Slot): string {
  return isFree(slot) ? 'Kosong' : 'Terisi';
}

/** "Case 2" for "Case 2 - Parkiran Uji 2" */
export function shortName(zone: { name: string }): string {
  return zone.name.split(' - ')[0];
}

/** Slot codes in reading order: S2 before S10. */
export function bySlotCode(a: Slot, b: Slot): number {
  return a.id.localeCompare(b.id, 'id', { numeric: true });
}

/**
 * The slots of an area per row of bays, in the order the plan draws them. The order comes
 * from the backend (`rows`). Live updates can bring a slot that is not in it yet: those go last.
 */
export function planRows({ slots, rows }: { slots: Slot[]; rows?: string[][] }): Slot[][] {
  const left = new Map(slots.map((slot) => [slot.id, slot]));
  const plan = (rows ?? []).map((ids) =>
    ids.flatMap((id) => {
      const slot = left.get(id);
      left.delete(id);
      return slot ? [slot] : [];
    }),
  );
  const rest = [...left.values()].sort(bySlotCode);
  if (plan.length === 0) {
    const half = Math.ceil(rest.length / 2);
    return [rest.slice(0, half), rest.slice(half)];
  }
  plan[plan.length - 1].push(...rest);
  return plan;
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
