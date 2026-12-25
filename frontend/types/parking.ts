export type SlotStatus = 'available' | 'occupied' | 'reserved';

export interface ParkingSlot {
  slot_id: string;
  status: SlotStatus;
}

export interface IngestPayload {
  device_id: string;
  timestamp: string;
  slots: ParkingSlot[];
}

export interface ParkingSummary {
  total_slots: number;
  available_slots: number;
  occupied_slots: number;
  occupancy_rate: number;
}

export interface Slot {
  id: string;                 // e.g. "A-02"
  status: SlotStatus;
  coord?: { x: number; y: number }; // percent position over animated scene
  roi_polygon?: { x: number; y: number }[]; // normalized 0-1 ROI polygon (Case 1)
  updated_at?: string;        // ISO time of the last change, not in live updates
}

export interface Zone {
  id: string;                 // "gate-1"
  name: string;               // "Gate 1"
  icon: string;               // lucide icon name key (see lib/zone-icons)
  block: string;              // "North Parking Block"
  capacity: number;           // e.g. 60
  slots: Slot[];
  rows?: string[][];          // slot ids per row of bays, in plan order
  lastSeen?: string | null;   // ISO time of the camera's last report
  // Map page (optional, dummy in phase 1)
  lat?: number;
  lng?: number;
  online?: boolean;           // default true; false = no signal
  subArea?: string;           // e.g. "Main Entrance"
  openCount?: number;         // available slots shown on the map card
}

export type AvailabilityLevel = 'high' | 'medium' | 'critical' | 'offline';

export interface ZoneSummaryApi {
  total: number;
  occupied: number;
  available: number;
  capacity: number;
  occupancy_rate: number;
}

export interface ZoneApi {
  id: string;
  name: string;
  block: string | null;
  icon: string | null;
  capacity: number;
  lat: number | null;
  lng: number | null;
  sub_area: string | null;
  device_id: string;
  camera_slug: string | null;
  stream_url: string | null;
  online: boolean;
  last_seen: string | null;
  summary: ZoneSummaryApi;
  slots: Slot[];
  rows?: string[][];          // missing while the backend is older than the frontend
}

export interface ActivityEvent {
  type: 'slot_occupied' | 'slot_freed' | 'vehicle_count' | 'device_health';
  zone_id: string;
  slot_id?: string;
  message: string;
  timestamp: string;
}

export interface ZoneDetailApi extends ZoneApi {
  events: ActivityEvent[];
}
