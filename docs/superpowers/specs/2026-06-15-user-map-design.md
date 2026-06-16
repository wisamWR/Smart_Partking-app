# User Map Page — Design Spec

**Date:** 2026-06-15
**Scope:** Phase 1 (UI, dummy data). Build the user-side **Map** page (`/map`) matching `docs/asset/map-user.png`: a real interactive map centered on UDINUS Semarang, with parking-location cards anchored to real coordinates, plus a Zones panel, availability legend, and status bar.

## Confirmed decisions
1. **Map library:** Leaflet + react-leaflet (v5, React 19 compatible) + OpenStreetMap tiles (free, no API key).
2. **Cards:** geo-anchored to real lat/lng → move WITH the map on pan/zoom, constant pixel size (don't scale). When a card goes outside the visible frame, an edge **arrow** appears pointing toward it; clicking the arrow `flyTo`s the map to that card's location.
3. **Shell:** remove `CampusSidebar` from the shared `(user)/layout.tsx`; move it into the Dashboard page only. Map is full-bleed (no sidebar).
4. Dummy data; reuse the existing 5 zones (Gate 1, Building A, Computer Science, Engineering, Library). Center map on UDINUS Semarang.

## Visual reference (`docs/asset/map-user.png`)
- Shared TopNav at top (Map link active).
- Full-area map canvas below it.
- Floating **parking-location cards** scattered over the map: each has an icon (top-left), a status dot (top-right), the location name + a status line ("24 Open" / "2 Left" / "Offline"), and a colored bottom underline (green/gold/red/gray by availability).
- Top-left: map zoom controls (+ / − / layers).
- Top-right: **Zones** panel (white card) — title "Zones" + kebab menu; list rows (icon, name, sub-area, big count number on the right); "Refresh All Zones" navy button.
- Bottom-left: **AVAILABILITY** legend — High (>20) green, Medium (5-20) gold, Critical (<5) red, No Signal gray.
- Bottom-center: dark pill status bar — "Live Monitoring Active" · "Sync 2s ago" · "System Health: 100%".
- Footer: "DinusPark © 2026 Smart Campus" + Support / System Status / University Policy links.

## Data model
Extend `Zone` (in `types/parking.ts`) with optional map fields:
```ts
interface Zone {
  // ...existing...
  lat?: number;
  lng?: number;
  online?: boolean;   // default true; Library = false
  subArea?: string;   // e.g. "Main Entrance", "Faculty Area", "North Wing"
}
```
Add lat/lng to all 5 zones, scattered within ~600m of UDINUS Semarang main campus (≈ `-6.9832, 110.4096`). Set `library.online = false`. Add `subArea` strings (from design: Gate 1 "Main Entrance", Building A "Faculty Area", Computer Science "North Wing", etc.).

Availability helper (in `lib/zones.ts`):
```ts
export type AvailabilityLevel = 'high' | 'medium' | 'critical' | 'offline';
export function availabilityLevel(openCount: number, online: boolean): AvailabilityLevel {
  if (!online) return 'offline';
  if (openCount > 20) return 'high';
  if (openCount >= 5) return 'medium';
  return 'critical';
}
```
"Open count" for a zone = available slots. NOTE: phase-1 mock zones have small slot arrays (6–18). To make the design numbers believable (24 Open, 45 Open), give each zone an explicit `openCount` dummy field OR derive from a larger number. Simplest: add an `openCount?: number` dummy to each zone for the map display (Gate 1 = 24, Building A = 2, Computer Science = 45, Engineering = 12, Library = offline). Use `openCount` for map display; the schematic/dashboard continue using the slots array.

Card status line: offline → "Offline"; critical → `${openCount} Left`; else → `${openCount} Open`. Underline + dot color by level (green/gold/red/gray).

## Architecture

### Shell refactor
- `(user)/layout.tsx`: keep `ZoneProvider` + `UserTopNav`; replace the sidebar+main split with a full-width `<main>` (no sidebar, no default padding so the map can be full-bleed). Add `<UserFooter />` if it should appear site-wide (design shows footer on Map; Dashboard can include it too — keep footer in layout, below main).
- `app/(user)/page.tsx` (Dashboard): wrap its content in the two-column `<CampusSidebar /> + content` layout itself (move the sidebar markup here). Dashboard keeps its current look.
- Map page provides its own padding/layout (full-bleed map fills the area).

### Components (`components/user/map/`)
| Component | Responsibility | Notes |
|-----------|----------------|-------|
| `MapView` (client) | `MapContainer` + OSM `TileLayer`, centered UDINUS, default/custom zoom controls; hosts overlay children | dynamic import with `ssr:false`; import `leaflet/dist/leaflet.css` |
| `AnchoredCards` (client) | inside MapContainer; `useMap()`; on `move`/`zoom`/`resize`/`load` recompute each zone's `map.latLngToContainerPoint([lat,lng])`; render `ParkingLocationCard` at that pixel point if inside the frame, else hand it to `OffscreenArrow` | constant pixel size; `position:absolute; transform: translate(-50%,-100%)` (anchor bottom-center to point) |
| `ParkingLocationCard` | the card visual (icon, status dot, name, status line, colored underline) | presentational; props: zone + level |
| `OffscreenArrow` | for off-frame cards: an arrow pinned to the frame edge in the direction of the card; click → `map.flyTo([lat,lng], targetZoom)` | compute edge intersection from frame center toward the point |
| `ZonesPanel` | top-right floating panel; list zones (icon, name, subArea, count) + "Refresh All Zones" button (non-functional / re-reads mock this phase) | uses `useZones()` |
| `AvailabilityLegend` | bottom-left legend, 4 levels | static |
| `MapStatusBar` | bottom-center dark pill (Live Monitoring / Sync / System Health) | static dummy |
| `UserFooter` | shared footer | put in shell layout |

### Leaflet / Next 16 specifics
- react-leaflet components are client-only. The `/map` page imports `MapView` via `next/dynamic` with `{ ssr: false }`, OR `MapView` is a `'use client'` component that internally guards. Confirm the Next 16 dynamic-import API in `node_modules/next/dist/docs/` before writing.
- Import `import 'leaflet/dist/leaflet.css'` (in the client map component or globals).
- Leaflet's default marker icon assets break under bundlers; since cards are custom overlays (not default `<Marker>`), this may not matter — but if any default marker is used, fix the icon path.
- The overlay-cards approach uses a pane/div positioned over the map via `latLngToContainerPoint`; re-render on map events using `useMap()` + `useEffect` event listeners and React state, or a Leaflet custom layer. Prefer the React-state-on-events approach for full control of the card JSX and off-screen arrows.

## Off-screen arrow detail
- Frame = the map container's pixel rect (0..width, 0..height).
- For each zone, compute `pt = map.latLngToContainerPoint([lat,lng])`.
- If `pt` inside [0,w]×[0,h] → render card at `pt`.
- Else → render an `OffscreenArrow`: clamp the point to the frame edge along the line from frame center to `pt`; place a small arrow there rotated toward `pt`; onClick `map.flyTo([lat,lng], Math.max(currentZoom, 16))`.

## Out of scope (this spec)
- Real backend wiring / real-time (phase 2).
- Real per-stall geo positions (cards are per-zone points).
- Layers control functionality beyond the visual button (a basic layer toggle is optional; static button acceptable this phase).
- Contact page.

## Success criteria
- `/map` shows a real pannable/zoomable OSM map centered on UDINUS Semarang.
- 5 location cards anchored to coordinates, moving with the map, constant size.
- Panning a card off-frame shows an edge arrow; clicking it flies the map to that card.
- Zones panel, availability legend, and status bar render per design; footer present.
- Dashboard still renders correctly after the shell refactor (sidebar now lives in the dashboard page). No admin regressions.
- Typecheck + lint clean (the `<img>` warning is acceptable).
