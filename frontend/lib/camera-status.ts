import { ago, clock } from '@/lib/time';

const SERVER_TIMEOUT_MS = 15_000;
const CAMERA_TIMEOUT_MS = 60_000; // same limit as the backend's OFFLINE_SECONDS

/** When the page last heard from the backend. */
export interface Feed {
  lastPoll: number; // epoch ms of the last answer, 0 if there was none
  failing: boolean; // the latest request got no answer
}

export interface CameraStatus {
  /** False when the numbers and the plan may no longer be true. */
  live: boolean;
  /** Short note behind "dari 18 slot". Empty while live. */
  note: string;
  title: string;
  detail: string;
}

/** What to tell people about how fresh an area's data is. `now` is null until the page has mounted. */
export function cameraStatus(
  zone: { online?: boolean; lastSeen?: string | null },
  feed: Feed,
  now: number | null,
): CameraStatus {
  if (feed.failing && now !== null && now - feed.lastPoll > SERVER_TIMEOUT_MS) {
    const time = feed.lastPoll ? clock(feed.lastPoll, now) : '';
    return {
      live: false,
      note: time && `data pukul ${time}`,
      title: 'Tidak bisa terhubung ke server',
      detail: `Data ini ${time ? `dari pukul ${time} dan ` : ''}bisa sudah berubah. Halaman ini mencoba lagi otomatis.`,
    };
  }

  if (zone.online) {
    // The two clocks can differ. Trust the camera's time only where it fits "online".
    const sinceCamera = now !== null && zone.lastSeen ? now - Date.parse(zone.lastSeen) : -1;
    const fits = sinceCamera >= 0 && sinceCamera <= CAMERA_TIMEOUT_MS;
    const age = fits ? sinceCamera : now !== null && feed.lastPoll ? Math.max(0, now - feed.lastPoll) : null;
    return { live: true, note: '', title: 'Kamera aktif', detail: age === null ? '' : `diperbarui ${ago(age)}` };
  }

  if (zone.lastSeen) {
    const time = now === null ? '' : clock(zone.lastSeen, now);
    return {
      live: false,
      note: time && `data pukul ${time}`,
      title: `Kamera terputus${time && ` sejak pukul ${time}`}`,
      detail: 'Denah ini data terakhir dan bisa sudah berubah. Cek langsung di lokasi.',
    };
  }

  return {
    live: false,
    note: 'kamera belum terhubung',
    title: 'Kamera belum terhubung',
    detail: 'Status di denah ini belum berasal dari kamera. Cek langsung di lokasi.',
  };
}
