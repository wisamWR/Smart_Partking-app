'use client';
import { createContext, useContext, useState, ReactNode } from 'react';
import { Zone } from '@/types/parking';

interface ZoneCtx {
  zones: Zone[];
  activeZoneId: string;
  setActiveZoneId: (id: string) => void;
  activeZone: Zone;
}

const ZoneContext = createContext<ZoneCtx | null>(null);

export function ZoneProvider({ zones, children }: { zones: Zone[]; children: ReactNode }) {
  const [activeZoneId, setActiveZoneId] = useState(zones[0].id);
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
