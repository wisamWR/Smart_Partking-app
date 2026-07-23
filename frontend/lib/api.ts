import type { ZoneApi, ZoneDetailApi } from '@/types/parking';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export async function fetchParkingStatus() {
  try {
    const res = await fetch(`${API_BASE_URL}/parking/status`, {
      cache: 'no-store'
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch parking status: ${res.statusText}`);
    }
    return await res.json();
  } catch (error) {
    console.error('Error fetching parking status:', error);
    throw error;
  }
}

export async function fetchZones(): Promise<ZoneApi[]> {
  // cache-bust: Next.js patches fetch() and may dedupe/cache even with no-store
  const res = await fetch(`${API_BASE_URL}/zones?_t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch zones: ${res.statusText}`);
  return res.json();
}

export async function fetchZone(id: string): Promise<ZoneDetailApi> {
  const res = await fetch(`${API_BASE_URL}/zones/${id}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch zone ${id}: ${res.statusText}`);
  return res.json();
}
