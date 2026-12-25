import type { SlotStatus } from '@/types/parking';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

/** A change that did not go through. The message is written for the admin. */
export class SlotError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

async function send(method: string, path: string, body?: object): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/slots${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('admin_token') ?? ''}`,
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  if (res?.ok) return;

  // The backend explains 400 and 404 in Indonesian.
  const known = res && (res.status === 400 || res.status === 404);
  const answer = known ? await res.json().catch(() => null) : null;
  throw new SlotError(answer?.detail ?? 'Server tidak menjawab. Coba lagi.', res?.status);
}

export const addSlot = (zoneId: string, code: string, status: SlotStatus) =>
  send('POST', '', { zone_id: zoneId, slot_id: code, status });

export const saveSlot = (id: string, code: string, status: SlotStatus) =>
  send('PUT', `/${encodeURIComponent(id)}`, { slot_id: code, status });

export const deleteSlot = (id: string) => send('DELETE', `/${encodeURIComponent(id)}`);
