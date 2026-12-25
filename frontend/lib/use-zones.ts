'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchZones } from '@/lib/api';
import type { Feed } from '@/lib/camera-status';
import type { ZoneApi } from '@/types/parking';

export function useZones() {
  const [zones, setZones] = useState<ZoneApi[]>([]);
  const [feed, setFeed] = useState<Feed>({ lastPoll: 0, failing: false });
  const sent = useRef(0);
  const shown = useRef(0);

  /** Loads the zones now. Never rejects: a failure shows in `feed`. */
  const refresh = useCallback(() => {
    const request = ++sent.current;
    return fetchZones().then(
      (next) => {
        // A poll that was already under way must not undo what a later request showed.
        if (request < shown.current) return;
        shown.current = request;
        setZones(next);
        setFeed({ lastPoll: Date.now(), failing: false });
      },
      () => setFeed((prev) => ({ ...prev, failing: true })),
    );
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 3000);
    return () => clearInterval(id);
  }, [refresh]);

  return { zones, feed, refresh };
}
