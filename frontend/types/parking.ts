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
}

export interface Zone {
  id: string;                 // "gate-1"
  name: string;               // "Gate 1"
  icon: string;               // lucide icon name key (see CampusSidebar)
  block: string;              // "North Parking Block"
  capacity: number;           // e.g. 60
  slots: Slot[];
  // Map page (optional, dummy in phase 1)
  lat?: number;
  lng?: number;
  online?: boolean;           // default true; false = no signal
  subArea?: string;           // e.g. "Main Entrance"
  openCount?: number;         // available slots shown on the map card
}

export interface ZoneSummary {
  available: number;
  occupied: number;
  reserved: number;
  total: number;              // slots.length
  capacity: number;
  occupancyRate: number;      // 0-100, rounded
}

export type DemandLevel = 'low' | 'moderate' | 'high';

export type AvailabilityLevel = 'high' | 'medium' | 'critical' | 'offline';
