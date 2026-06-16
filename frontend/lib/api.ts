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
