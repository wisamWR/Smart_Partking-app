"use client";
import { useEffect, useState } from "react";
import type { ZoneDetailApi, Slot, ActivityEvent } from "@/types/parking";
import { connectParkingWebSocket } from "@/lib/socket";
import RoiOverlay from "./RoiOverlay";
import CctvFeed from "./CctvFeed";
import RealtimeStats from "./RealtimeStats";
import AIActivityStream from "./AIActivityStream";

// Holds the server-fetched Case 1 zone as initial state and recolors live as
// the parking WebSocket pushes status updates for this zone.
export default function CaseLiveView({
  initialZone,
}: {
  initialZone: ZoneDetailApi;
}) {
  const [zone, setZone] = useState<ZoneDetailApi>(initialZone);

  useEffect(() => {
    const ws = connectParkingWebSocket((data) => {
      if (data?.zone_id !== initialZone.id) return;
      setZone((prev) => ({
        ...prev,
        // merge: keep roi_polygon/coord from prev (not in broadcast), update status
        slots: data.slots
          ? (data.slots as Slot[]).map((s) => {
              const old = prev.slots.find((p) => p.id === s.id);
              return old ? { ...old, ...s } : s;
            })
          : prev.slots,
        summary: data.summary ?? prev.summary,
        online: true,
        events: (data.events as ActivityEvent[]) ?? prev.events,
      }));
    });
    return () => ws.close();
  }, [initialZone.id]);

  const occ = zone.summary?.occupied ?? 0;
  const tot = zone.summary?.total ?? 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
      <div className="lg:col-span-2 flex flex-col gap-5">
        {/* Live MJPEG stream - Jetson already draws ROI+boxes overlay */}
        <CctvFeed
          name={zone.name}
          cam={zone.block ?? ""}
          online={zone.online}
          occupancyPct={
            zone.summary ? Math.round(zone.summary.occupancy_rate) : 0
          }
          vehicles={occ}
          lastSync="live"
          streamUrl={zone.stream_url}
        />
      </div>
      <div className="flex flex-col gap-5">
        <RealtimeStats summary={zone.summary} />
        <AIActivityStream events={zone.events} />
      </div>
    </div>
  );
}
