'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export interface TrendPoint {
  hour: string;
  occupancy: number;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export function useOccupancyTrend() {
  const router = useRouter();
  const [points, setPoints] = useState<TrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const token = localStorage.getItem('admin_token');
    setLoading(true);
    fetch(`${API_BASE_URL}/reports/trend`, {
      headers: { Authorization: `Bearer ${token || ''}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          localStorage.removeItem('admin_token');
          router.push('/admin/login');
          return null;
        }
        if (!res.ok) throw new Error('Gagal memuat tren okupansi.');
        return res.json();
      })
      .then((data) => { if (alive && data) setPoints(data); })
      .catch((e: Error) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [router]);
  return { points, loading, error };
}
