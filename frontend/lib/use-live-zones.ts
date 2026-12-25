'use client';
import { useEffect } from 'react';
import { connectParkingWebSocket, type WsController } from '@/lib/socket';
import type { Zone, Slot } from '@/types/parking';

type ZoneUpdate = { zone_id: string; slots: Slot[]; rows?: string[][]; online?: boolean };

// Subscribes to the parking WebSocket and merges incoming zone slot updates
// into the provided setZones updater.
export function useLiveZones(setZones: (updater: (prev: Zone[]) => Zone[]) => void) {
  useEffect(() => {
    const ws: WsController = connectParkingWebSocket((data) => {
      if (data?.type === 'snapshot' && Array.isArray(data.zones)) {
        setZones((prev) =>
          prev.map((z) => {
            const snap = data.zones.find((s: ZoneUpdate) => s.zone_id === z.id);
            return snap
              ? { ...z, slots: snap.slots, rows: snap.rows ?? z.rows, online: snap.online ?? z.online }
              : z;
          })
        );
      } else if (data?.zone_id && Array.isArray(data.slots)) {
        // Sent for every camera report, so the camera is alive.
        setZones((prev) =>
          prev.map((z) =>
            z.id === data.zone_id ? { ...z, slots: data.slots, online: true, lastSeen: data.timestamp } : z
          )
        );
      }
    });
    return () => ws.close();
  }, [setZones]);
}
