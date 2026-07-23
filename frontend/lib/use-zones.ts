'use client';
import { useEffect, useState } from 'react';
import { fetchZones } from '@/lib/api';
import type { ZoneApi } from '@/types/parking';

export function useZones() {
  const [zones, setZones] = useState<ZoneApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const doFetch = () => {
      fetchZones()
        .then((z) => { if (alive) { setZones(z); setLoading(false); } })
        .catch((e: Error) => { if (alive) setError(e.message); });
    };
    doFetch();
    const id = setInterval(doFetch, 3000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  return { zones, loading, error };
}
