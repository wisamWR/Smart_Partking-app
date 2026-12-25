'use client';
import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Zone } from '@/types/parking';
import { useLiveZones } from '@/lib/use-live-zones';
import { fetchZones } from '@/lib/api';
import { toZone } from '@/lib/zones';
import type { Feed } from '@/lib/camera-status';

const POLL_MS = 2000;

interface ZoneCtx {
  zones: Zone[];
  activeZoneId: string;
  setActiveZoneId: (id: string) => void;
  activeZone: Zone | undefined; // undefined while there are no zones
  feed: Feed;
}

const ZoneContext = createContext<ZoneCtx | null>(null);

/** `zones` is null when the server could not load them. The page then waits for the first poll that succeeds. */
export function ZoneProvider({ zones: initial, children }: { zones: Zone[] | null; children: ReactNode }) {
  const [zones, setZones] = useState<Zone[]>(initial ?? []);
  const [activeZoneId, setActiveZoneId] = useState(initial?.[0]?.id ?? '');
  const [feed, setFeed] = useState<Feed>(() => ({
    lastPoll: initial ? Date.now() : 0,
    failing: !initial,
  }));

  // WebSocket: push updates from Jetson ingest broadcast
  const update = useCallback((fn: (prev: Zone[]) => Zone[]) => setZones(fn), []);
  useLiveZones(update);

  // Polling: re-fetch zones every 2s
  useEffect(() => {
    const poll = () => {
      fetchZones()
        .then((api) => {
          setZones(api.map(toZone));
          setFeed({ lastPoll: Date.now(), failing: false });
        })
        .catch(() => setFeed((prev) => ({ ...prev, failing: true })));
    };
    poll(); // initial fetch
    const id = setInterval(poll, POLL_MS);
    return () => clearInterval(id);
  }, []);

  const activeZone = zones.find((z) => z.id === activeZoneId) ?? zones[0];
  return (
    <ZoneContext.Provider value={{ zones, activeZoneId, setActiveZoneId, activeZone, feed }}>
      {children}
    </ZoneContext.Provider>
  );
}

export function useZones() {
  const c = useContext(ZoneContext);
  if (!c) throw new Error('useZones must be used within ZoneProvider');
  return c;
}
