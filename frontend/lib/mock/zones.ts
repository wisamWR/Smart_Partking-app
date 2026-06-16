import { Zone, Slot } from '@/types/parking';

// Phase-1 mock: `capacity` (physical max stalls) equals each zone's slots.length —
// the rendered grid IS the whole zone. Phase 2 (real backend) may decouple them.

// x coords for 9 columns, evenly spaced from 8 to 92
// step = (92 - 8) / 8 = 10.5
const X = [8, 18.5, 29, 39.5, 50, 60.5, 71, 81.5, 92] as const;

export const ZONES: Zone[] = [
  {
    id: 'gate-1',
    name: 'Gate 1',
    icon: 'gate',
    block: 'North Parking Block',
    capacity: 18,
    lat: -6.9825, lng: 110.4085, online: true, subArea: 'Main Entrance', openCount: 24,
    slots: [
      // Top row A-01..A-09. `coord` (percent x/y over the isometric scene) is only
      // used by the Animated View for OCCUPIED slots, hand-placed onto the lot stalls.
      { id: 'A-01', status: 'available', coord: { x: X[0], y: 40 } },
      { id: 'A-02', status: 'occupied',  coord: { x: 33, y: 69 } },
      { id: 'A-03', status: 'available', coord: { x: X[2], y: 40 } },
      { id: 'A-04', status: 'occupied',  coord: { x: 44, y: 66 } },
      { id: 'A-05', status: 'available', coord: { x: X[4], y: 40 } },
      { id: 'A-06', status: 'occupied',  coord: { x: 55, y: 63 } },
      { id: 'A-07', status: 'reserved',  coord: { x: X[6], y: 40 } },
      { id: 'A-08', status: 'available', coord: { x: X[7], y: 40 } },
      { id: 'A-09', status: 'occupied',  coord: { x: 67, y: 54 } },
      // Bottom row B-01..B-09
      { id: 'B-01', status: 'available', coord: { x: X[0], y: 70 } },
      { id: 'B-02', status: 'occupied',  coord: { x: 60, y: 58 } },
      { id: 'B-03', status: 'available', coord: { x: X[2], y: 70 } },
      { id: 'B-04', status: 'reserved',  coord: { x: X[3], y: 70 } },
      { id: 'B-05', status: 'available', coord: { x: X[4], y: 70 } },
      { id: 'B-06', status: 'available', coord: { x: X[5], y: 70 } },
      { id: 'B-07', status: 'available', coord: { x: X[6], y: 70 } },
      { id: 'B-08', status: 'available', coord: { x: X[7], y: 70 } },
      { id: 'B-09', status: 'available', coord: { x: X[8], y: 70 } },
    ] satisfies Slot[],
  },
  {
    id: 'building-a',
    name: 'Building A',
    icon: 'building',
    block: 'West Parking Block',
    capacity: 8,
    lat: -6.9840, lng: 110.4102, online: true, subArea: 'Faculty Area', openCount: 2,
    slots: [
      { id: 'C-01', status: 'available' },
      { id: 'C-02', status: 'occupied' },
      { id: 'C-03', status: 'available' },
      { id: 'C-04', status: 'occupied' },
      { id: 'C-05', status: 'reserved' },
      { id: 'C-06', status: 'available' },
      { id: 'C-07', status: 'available' },
      { id: 'C-08', status: 'occupied' },
    ] satisfies Slot[],
  },
  {
    id: 'computer-science',
    name: 'Computer Science',
    icon: 'cpu',
    block: 'East Parking Block',
    capacity: 10,
    lat: -6.9818, lng: 110.4108, online: true, subArea: 'North Wing', openCount: 45,
    slots: [
      { id: 'D-01', status: 'occupied' },
      { id: 'D-02', status: 'occupied' },
      { id: 'D-03', status: 'occupied' },
      { id: 'D-04', status: 'available' },
      { id: 'D-05', status: 'reserved' },
      { id: 'D-06', status: 'available' },
      { id: 'D-07', status: 'available' },
      { id: 'D-08', status: 'occupied' },
      { id: 'D-09', status: 'available' },
      { id: 'D-10', status: 'available' },
    ] satisfies Slot[],
  },
  {
    id: 'engineering',
    name: 'Engineering',
    icon: 'cog',
    block: 'South Parking Block',
    capacity: 12,
    lat: -6.9845, lng: 110.4080, online: true, subArea: 'Engineering Block', openCount: 12,
    slots: [
      { id: 'E-01', status: 'occupied' },
      { id: 'E-02', status: 'occupied' },
      { id: 'E-03', status: 'occupied' },
      { id: 'E-04', status: 'occupied' },
      { id: 'E-05', status: 'occupied' },
      { id: 'E-06', status: 'reserved' },
      { id: 'E-07', status: 'available' },
      { id: 'E-08', status: 'available' },
      { id: 'E-09', status: 'available' },
      { id: 'E-10', status: 'occupied' },
      { id: 'E-11', status: 'available' },
      { id: 'E-12', status: 'occupied' },
    ] satisfies Slot[],
  },
  {
    id: 'library',
    name: 'Library',
    icon: 'book',
    block: 'Central Parking Block',
    capacity: 6,
    lat: -6.9830, lng: 110.4120, online: false, subArea: 'Central Library', openCount: 0,
    slots: [
      { id: 'F-01', status: 'available' },
      { id: 'F-02', status: 'available' },
      { id: 'F-03', status: 'occupied' },
      { id: 'F-04', status: 'available' },
      { id: 'F-05', status: 'reserved' },
      { id: 'F-06', status: 'available' },
    ] satisfies Slot[],
  },
];

export default ZONES;
