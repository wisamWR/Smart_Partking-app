'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export interface HistoryLog {
  id: number;
  slot_id: string;
  status: string;
  timestamp: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export function useReportHistory(opts?: { start?: string; end?: string }) {
  const router = useRouter();
  const [logs, setLogs] = useState<HistoryLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const start = opts?.start;
  const end = opts?.end;
  useEffect(() => {
    let alive = true;
    const doFetch = () => {
      const token = localStorage.getItem('admin_token');
      const qs = new URLSearchParams();
      if (start) qs.set('start_date', start);
      if (end) qs.set('end_date', end);
      const url = `${API_BASE_URL}/reports${qs.toString() ? `?${qs.toString()}` : ''}`;
      fetch(url, { headers: { Authorization: `Bearer ${token || ''}` } })
        .then(async (res) => {
          if (res.status === 401 || res.status === 403) {
            localStorage.removeItem('admin_token');
            router.push('/admin/login');
            return null;
          }
          if (!res.ok) throw new Error('Gagal memuat riwayat aktivitas.');
          return res.json();
        })
        .then((data) => { if (alive && data) setLogs(data); })
        .catch((e: Error) => { if (alive) setError(e.message); })
        .finally(() => { if (alive) setLoading(false); });
    };
    doFetch();
    const id = setInterval(doFetch, 5000);
    return () => { alive = false; clearInterval(id); };
  }, [start, end, router]);
  return { logs, loading, error };
}
