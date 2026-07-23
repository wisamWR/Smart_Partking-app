'use client';
import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Zone } from '@/types/parking';
import { useLiveZones } from '@/lib/use-live-zones';
import { fetchZones } from '@/lib/api';

const POLL_MS = 2000;

interface ZoneCtx {
  zones: Zone[];
  activeZoneId: string;
  setActiveZoneId: (id: string) => void;
  activeZone: Zone;
  lastPoll: number; // epoch ms of last successful poll
}

const ZoneContext = createContext<ZoneCtx | null>(null);

export function ZoneProvider({ zones: initial, children }: { zones: Zone[]; children: ReactNode }) {
  const [zones, setZones] = useState<Zone[]>(initial);
  const [activeZoneId, setActiveZoneId] = useState(initial[0]?.id ?? '');
  const [lastPoll, setLastPoll] = useState(0);

  // WebSocket: push updates from Jetson ingest broadcast
  const update = useCallback((fn: (prev: Zone[]) => Zone[]) => setZones(fn), []);
  useLiveZones(update);

  // Polling: re-fetch zones every 2s
  useEffect(() => {
    const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
    const poll = () => {
      fetch(`${API}/zones?_t=${Date.now()}`, { cache: 'no-store' })
        .then((r) => r.ok ? r.json() : null)
        .then((api) => {
          if (!api) return;
          setZones(api.map((a: any) => ({
            id: a.id, name: a.name, icon: a.icon ?? 'gate',
            block: a.block ?? '', capacity: a.capacity, slots: a.slots,
            lat: a.lat ?? undefined, lng: a.lng ?? undefined,
            online: a.online, subArea: a.sub_area ?? undefined,
            openCount: a.summary?.available ?? 0,
          })));
          setLastPoll(Date.now());
        })
        .catch(() => {});
    };
    poll(); // initial fetch
    const id = setInterval(poll, POLL_MS);
    return () => clearInterval(id);
  }, []);

  const activeZone = zones.find((z) => z.id === activeZoneId) ?? zones[0];
  return (
    <ZoneContext.Provider value={{ zones, activeZoneId, setActiveZoneId, activeZone, lastPoll }}>
      {children}
    </ZoneContext.Provider>
  );
}

export function useZones() {
  const c = useContext(ZoneContext);
  if (!c) throw new Error('useZones must be used within ZoneProvider');
  return c;
}
