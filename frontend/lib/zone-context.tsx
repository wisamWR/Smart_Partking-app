'use client';
import { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { Zone } from '@/types/parking';
import { useLiveZones } from '@/lib/use-live-zones';

interface ZoneCtx {
  zones: Zone[];
  activeZoneId: string;
  setActiveZoneId: (id: string) => void;
  activeZone: Zone;
}

const ZoneContext = createContext<ZoneCtx | null>(null);

export function ZoneProvider({ zones: initial, children }: { zones: Zone[]; children: ReactNode }) {
  const [zones, setZones] = useState<Zone[]>(initial);
  const [activeZoneId, setActiveZoneId] = useState(initial[0]?.id ?? '');
  const update = useCallback((fn: (prev: Zone[]) => Zone[]) => setZones(fn), []);
  useLiveZones(update);
  const activeZone = zones.find((z) => z.id === activeZoneId) ?? zones[0];
  return (
    <ZoneContext.Provider value={{ zones, activeZoneId, setActiveZoneId, activeZone }}>
      {children}
    </ZoneContext.Provider>
  );
}

export function useZones() {
  const c = useContext(ZoneContext);
  if (!c) throw new Error('useZones must be used within ZoneProvider');
  return c;
}
