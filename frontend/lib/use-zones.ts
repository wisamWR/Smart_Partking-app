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
    fetchZones()
      .then((z) => { if (alive) setZones(z); })
      .catch((e: Error) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  return { zones, loading, error };
}
